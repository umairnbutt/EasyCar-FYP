import { DiagnosticProvider } from './DiagnosticProvider';
import { OBDDevice } from './obd.types';
import { Buffer } from 'buffer';

export class BluetoothProvider extends DiagnosticProvider {
  private manager: any = null;
  private device: any = null;
  private writeCharacteristic: any = null;
  private bleAvailable: boolean = false;

  constructor() {
    super();
    this.initBLE();
  }

  private async initBLE() {
    try {
      // Try to import react-native-ble-plx (only available in dev builds)
      const BleModule = require('react-native-ble-plx');
      this.manager = new BleModule.BleManager();
      this.bleAvailable = true;
      console.log('[BLE] BLE manager initialized');
    } catch (e) {
      this.bleAvailable = false;
      console.log('[BLE] BLE not available (Expo Go or web). Real OBD-II requires a development build.');
    }
  }

  isAvailable(): boolean {
    return this.bleAvailable;
  }

  async scanDevices(timeout: number = 10000): Promise<OBDDevice[]> {
    if (!this.bleAvailable || !this.manager) {
      this.onStatus?.('error', 'Bluetooth not available. A development build is required for OBD-II connectivity.');
      return [];
    }

    this.onStatus?.('scanning');
    const devices: OBDDevice[] = [];

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.manager?.stopDeviceScan();
        this.onStatus?.('disconnected');
        resolve(devices);
      }, timeout);

      this.manager.startDeviceScan(null, null, (error: any, device: any) => {
        if (error) {
          clearTimeout(timer);
          this.onStatus?.('error', error.message);
          resolve(devices);
          return;
        }
        if (device?.name && (
          device.name.toLowerCase().includes('obd') ||
          device.name.toLowerCase().includes('elm') ||
          device.name.toLowerCase().includes('vlink') ||
          device.name.toLowerCase().includes('car') ||
          device.name.toLowerCase().includes('v-link') ||
          device.name.toLowerCase().includes('icar')
        )) {
          if (!devices.find((d) => d.id === device.id)) {
            devices.push({ id: device.id, name: device.name, rssi: device.rssi || -50 });
          }
        }
      });
    });
  }

  async connect(deviceId?: string): Promise<boolean> {
    if (!this.bleAvailable || !this.manager || !deviceId) {
      this.onStatus?.('error', 'BLE not available or deviceId missing');
      return false;
    }

    try {
      this.onStatus?.('connecting');
      this.device = await this.manager.connectToDevice(deviceId, { autoConnect: true, requestMTU: 512 });
      await this.device.discoverAllServicesAndCharacteristics();

      // Find the write characteristic for sending PID commands
      const services = await this.device.services();
      for (const service of services) {
        const characteristics = await service.characteristics();
        for (const char of characteristics) {
          if (char.isWritableWithResponse || char.isWritableWithoutResponse) {
            this.writeCharacteristic = char;
          }
          // Subscribe to notifications for responses
          if (char.isNotifiable) {
            char.monitor((error: any, characteristic: any) => {
              if (error) {
                console.warn('[BLE] Notify error:', error.message);
                return;
              }
              if (characteristic?.value) {
                // Decode base64 response
                const decoded = this.decodeBase64(characteristic.value);
                this.handleResponse(decoded);
              }
            });
          }
        }
      }

      this.isConnected = true;
      console.log(`[BLE] Connected to ${deviceId}`);

      // Wait for adapter to be ready
      await this.delay(500);

      // Initialize ELM327 fully BEFORE emitting connected status
      await this.initializeELM();
      
      this.onStatus?.('connected');

      // Monitor disconnection for auto-reconnect
      this.device.onDisconnected(() => {
        console.log('[BLE] Device disconnected');
        this.isConnected = false;
        this.writeCharacteristic = null;
        this.onStatus?.('disconnected', 'Device disconnected. Attempting to reconnect...');
        setTimeout(() => {
          if (!this.isConnected) this.connect(deviceId);
        }, 3000);
      });

      return true;
    } catch (e: any) {
      this.onStatus?.('error', `Connection failed: ${e.message}`);
      return false;
    }
  }

  async sendCommand(command: string, timeoutMs: number = 5000): Promise<string> {
    if (!this.writeCharacteristic) {
      throw new Error('No write characteristic available');
    }

    // Wait for any previous command to finish (simple mutex)
    let waitAttempts = 0;
    while (this.commandLock && waitAttempts < 50) {
      await this.delay(100);
      waitAttempts++;
    }

    this.commandLock = true;

    return new Promise((resolve, reject) => {
      this.responseBuffer = '';
      this.pendingResolve = resolve;

      this.pendingTimer = setTimeout(() => {
        this.pendingResolve = null;
        this.pendingTimer = null;
        this.commandLock = false;
        // Return whatever we got so far
        resolve(this.responseBuffer || '');
      }, timeoutMs);

      // Encode and send command (append \r for ELM327)
      const cmdStr = command + '\r';
      const encoded = this.encodeBase64(cmdStr);

      this.writeCharacteristic.writeWithResponse(encoded)
        .catch((err: any) => {
          clearTimeout(this.pendingTimer!);
          this.pendingTimer = null;
          this.pendingResolve = null;
          this.commandLock = false;
          reject(err);
        });
    });
  }

  async disconnect(): Promise<void> {
    this.stopStreaming();
    if (this.device) {
      try { await this.device.cancelConnection(); } catch {}
    }
    this.isConnected = false;
    this.device = null;
    this.writeCharacteristic = null;
    this.commandLock = false;
    this.onStatus?.('disconnected');
  }

  // Utility functions for Base64 encoding/decoding BLE data
  private encodeBase64(str: string): string {
    try {
      // Use btoa-like encoding for BLE
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      let result = '';
      for (let i = 0; i < str.length; i += 3) {
        const a = str.charCodeAt(i);
        const b = i + 1 < str.length ? str.charCodeAt(i + 1) : 0;
        const c = i + 2 < str.length ? str.charCodeAt(i + 2) : 0;
        result += chars[a >> 2] + chars[((a & 3) << 4) | (b >> 4)] +
          (i + 1 < str.length ? chars[((b & 15) << 2) | (c >> 6)] : '=') +
          (i + 2 < str.length ? chars[c & 63] : '=');
      }
      return result;
    } catch { return ''; }
  }

  private decodeBase64(encoded: string): string {
    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      let result = '';
      const clean = encoded.replace(/[^A-Za-z0-9+/=]/g, '');
      for (let i = 0; i < clean.length; i += 4) {
        const a = chars.indexOf(clean[i]);
        const b = chars.indexOf(clean[i + 1]);
        const c = chars.indexOf(clean[i + 2]);
        const d = chars.indexOf(clean[i + 3]);
        result += String.fromCharCode((a << 2) | (b >> 4));
        if (c !== -1 && clean[i + 2] !== '=') result += String.fromCharCode(((b & 15) << 4) | (c >> 2));
        if (d !== -1 && clean[i + 3] !== '=') result += String.fromCharCode(((c & 3) << 6) | d);
      }
      return result;
    } catch { return ''; }
  }
}
