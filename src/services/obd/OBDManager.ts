import { ProviderType, DataCallback, StatusCallback } from './obd.types';
import { BluetoothProvider } from './BluetoothProvider';
import { WiFiProvider } from './WiFiProvider';
import { DiagnosticProvider } from './DiagnosticProvider';

class OBDManager {
  private bluetoothProvider: BluetoothProvider;
  private wifiProvider: WiFiProvider;
  private currentProvider: DiagnosticProvider | null = null;
  private activeType: ProviderType = 'bluetooth';

  private externalDataCallback: DataCallback | null = null;
  private externalStatusCallback: StatusCallback | null = null;

  constructor() {
    this.bluetoothProvider = new BluetoothProvider();
    this.wifiProvider = new WiFiProvider();
  }

  isAvailable(type: ProviderType): boolean {
    return type === 'bluetooth' ? this.bluetoothProvider.isAvailable() : this.wifiProvider.isAvailable();
  }

  isDeviceConnected(): boolean {
    return this.currentProvider?.isDeviceConnected() || false;
  }

  setOnData(cb: DataCallback) {
    this.externalDataCallback = cb;
    this.bluetoothProvider.setOnData(this.handleData.bind(this));
    this.wifiProvider.setOnData(this.handleData.bind(this));
  }

  setOnStatus(cb: StatusCallback) {
    this.externalStatusCallback = cb;
    this.bluetoothProvider.setOnStatus(this.handleStatus.bind(this));
    this.wifiProvider.setOnStatus(this.handleStatus.bind(this));
  }

  private async handleData(reading: any) {
    // Forward to UI Context where the 5-second background sync handles API submission
    this.externalDataCallback?.(reading);
  }

  private handleStatus(status: any, message?: string) {
    this.externalStatusCallback?.(status, message);
  }

  async connect(type: ProviderType, config?: any): Promise<boolean> {
    // Disconnect existing if switching
    if (this.currentProvider && this.activeType !== type) {
      await this.currentProvider.disconnect();
    }

    this.activeType = type;
    this.currentProvider = type === 'bluetooth' ? this.bluetoothProvider : this.wifiProvider;

    if (!this.currentProvider.isAvailable()) {
      this.handleStatus('error', `${type.toUpperCase()} OBD-II requires a development build with native modules.`);
      return false;
    }

    return await this.currentProvider.connect(config);
  }

  async disconnect(): Promise<void> {
    if (this.currentProvider) {
      await this.currentProvider.disconnect();
      this.currentProvider = null;
    }
  }

  startStreaming(intervalMs: number = 4000) {
    this.currentProvider?.startStreaming(intervalMs);
  }

  stopStreaming() {
    this.currentProvider?.stopStreaming();
  }

  async readDTCCodes(): Promise<string[]> {
    return this.currentProvider?.readDTCCodes() || [];
  }

  // Backwards compatibility proxy for old bluetooth usage
  async scanDevices(timeout?: number) {
    return this.bluetoothProvider.scanDevices(timeout);
  }

  isBLEAvailable() {
    return this.bluetoothProvider.isAvailable();
  }
}

export const obdManager = new OBDManager();
export default obdManager;
