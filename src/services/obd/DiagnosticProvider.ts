import { OBDReading, DataCallback, StatusCallback } from './obd.types';

// OBD-II Standard Service and Characteristic UUIDs (ELM327 BLE adapters)
export const OBD_SERVICE_UUID = '0000fff0-0000-1000-8000-00805f9b34fb';
export const OBD_WRITE_CHAR_UUID = '0000fff2-0000-1000-8000-00805f9b34fb';
export const OBD_NOTIFY_CHAR_UUID = '0000fff1-0000-1000-8000-00805f9b34fb';

// OBD-II PID commands
export const PID_COMMANDS: Record<string, { cmd: string; name: string; unit: string; bytes: number; parse: (hex: string) => number; validate?: (val: number) => boolean }> = {
  rpm: { cmd: '010C', name: 'Engine RPM', unit: 'RPM', bytes: 2, parse: (h) => { const a = parseInt(h.substring(0, 2), 16); const b = parseInt(h.substring(2, 4), 16); return Math.round((a * 256 + b) / 4); }, validate: (v) => v >= 0 && v <= 9000 },
  engineTemp: { cmd: '0105', name: 'Engine Temp', unit: '°C', bytes: 1, parse: (h) => parseInt(h.substring(0, 2), 16) - 40, validate: (v) => v >= -40 && v <= 150 },
  speed: { cmd: '010D', name: 'Vehicle Speed', unit: 'km/h', bytes: 1, parse: (h) => parseInt(h.substring(0, 2), 16), validate: (v) => v >= 0 && v <= 300 },
  fuelLevel: { cmd: '012F', name: 'Fuel Level', unit: '%', bytes: 1, parse: (h) => Math.round(parseInt(h.substring(0, 2), 16) * 100 / 255), validate: (v) => v >= 0 && v <= 100 },
  throttle: { cmd: '0111', name: 'Throttle Position', unit: '%', bytes: 1, parse: (h) => Math.round(parseInt(h.substring(0, 2), 16) * 100 / 255), validate: (v) => v >= 0 && v <= 100 },
  battery: { cmd: '0142', name: 'Battery Voltage', unit: 'V', bytes: 2, parse: (h) => { const a = parseInt(h.substring(0, 2), 16); const b = parseInt(h.substring(2, 4), 16); return Math.round((a * 256 + b) / 1000 * 10) / 10; }, validate: (v) => v >= 0 && v <= 24 },
};

// ELM327 basic initialization commands (no protocol set here — we scan for it)
export const ELM_INIT_COMMANDS = ['ATZ', 'ATE0', 'ATL0', 'ATS0', 'ATH0'];

// OBD-II protocols to try, ordered by popularity (most modern cars use CAN 6/7)
const OBD_PROTOCOLS: { id: string; name: string }[] = [
  { id: '6', name: 'ISO 15765-4 CAN (11bit, 500kbaud)' },
  { id: '7', name: 'ISO 15765-4 CAN (29bit, 500kbaud)' },
  { id: '8', name: 'ISO 15765-4 CAN (11bit, 250kbaud)' },
  { id: '9', name: 'ISO 15765-4 CAN (29bit, 250kbaud)' },
  { id: '5', name: 'ISO 14230-4 KWP (fast init)' },
  { id: '4', name: 'ISO 14230-4 KWP (5 baud init)' },
  { id: '3', name: 'ISO 9141-2' },
  { id: '2', name: 'SAE J1850 VPW' },
  { id: '1', name: 'SAE J1850 PWM' },
  { id: '0', name: 'Auto-detect' },
];

export abstract class DiagnosticProvider {
  protected isConnected: boolean = false;
  protected streamInterval: ReturnType<typeof setInterval> | null = null;
  protected onData: DataCallback | null = null;
  protected onStatus: StatusCallback | null = null;
  protected responseBuffer: string = '';
  protected pendingResolve: ((value: string) => void) | null = null;
  protected pendingTimer: ReturnType<typeof setTimeout> | null = null;
  protected commandLock: boolean = false;
  protected isStreaming: boolean = false;

  abstract connect(deviceId?: string | { ip: string, port: number }): Promise<boolean>;
  abstract disconnect(): Promise<void>;
  abstract sendCommand(command: string, timeoutMs?: number): Promise<string>;
  abstract isAvailable(): boolean;

  isDeviceConnected(): boolean {
    return this.isConnected;
  }

  setOnData(cb: DataCallback) {
    this.onData = cb;
  }

  setOnStatus(cb: StatusCallback) {
    this.onStatus = cb;
  }

  /**
   * Initialize ELM327 adapter with standard AT commands,
   * then scan through all OBD protocols to find the one the car uses.
   */
  protected async initializeELM(): Promise<boolean> {
    // Step 1: Basic ELM327 initialization
    for (const cmd of ELM_INIT_COMMANDS) {
      try {
        const timeout = cmd === 'ATZ' ? 6000 : 3000;
        const response = await this.sendCommand(cmd, timeout);
        const logMsg = `[INIT] ${cmd} => ${response.substring(0, 50)}`;
        console.log(logMsg);
        this.onStatus?.('log', logMsg);

        if (cmd === 'ATZ') {
          await this.delay(1500);
        } else {
          await this.delay(300);
        }
      } catch (e: any) {
        console.warn(`[OBD] ELM init cmd ${cmd} failed:`, e.message);
      }
    }

    // Step 2: Scan OBD protocols to find one that works with this car
    this.onStatus?.('log', '[INIT] Scanning OBD protocols...');
    let protocolFound = false;

    for (const proto of OBD_PROTOCOLS) {
      try {
        const setProtoCmd = `ATSP${proto.id}`;
        const protoResp = await this.sendCommand(setProtoCmd, 3000);
        const logSet = `[PROTO] ${setProtoCmd} (${proto.name}) => "${protoResp.substring(0, 30)}"`;
        console.log(logSet);
        this.onStatus?.('log', logSet);
        await this.delay(500);

        // Test with 0100 (supported PIDs query) — the most universal OBD command
        const testResp = await this.sendCommand('0100', 10000);
        const logTest = `[PROTO] 0100 test => "${testResp.substring(0, 60)}"`;
        console.log(logTest);
        this.onStatus?.('log', logTest);

        // Check if we got a valid response (contains "41 00" pattern)
        const clean = testResp.replace(/[\s\r\n]/g, '').toUpperCase();
        if (clean.includes('4100') && !clean.includes('UNABLE') && !clean.includes('ERROR') && !clean.includes('NODATA')) {
          const successMsg = `[PROTO] SUCCESS! Protocol ${proto.id} (${proto.name}) works!`;
          console.log(successMsg);
          this.onStatus?.('log', successMsg);
          protocolFound = true;
          break;
        }
      } catch (e: any) {
        console.warn(`[PROTO] Protocol ${proto.id} test failed:`, e.message);
      }

      await this.delay(300);
    }

    if (!protocolFound) {
      const failMsg = '[PROTO] No protocol worked. Check OBD adapter is firmly plugged in & ignition is ON.';
      console.warn(failMsg);
      this.onStatus?.('log', failMsg);
      return false;
    }

    console.log('[OBD] ELM327 initialization complete');
    return true;
  }

  /**
   * Handle incoming data from the hardware interface.
   * ELM327 sends data in chunks and terminates with '>' prompt.
   * We must check the FULL buffer for '>', not just the latest chunk.
   */
  protected handleResponse(data: string) {
    this.responseBuffer += data;

    // Check the FULL accumulated buffer for the '>' prompt (not just latest chunk)
    if (this.responseBuffer.includes('>') && this.pendingResolve) {
      const resolve = this.pendingResolve;
      this.pendingResolve = null;

      // Clear the timeout timer to prevent double-resolve
      if (this.pendingTimer) {
        clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
      }

      const result = this.responseBuffer.replace(/>/g, '').trim();
      this.commandLock = false;
      resolve(result);
    }
  }

  /**
   * Parse OBD-II response hex data
   * Response format: "41 0C 1A F8" where 41=mode response, 0C=PID, rest=data
   */
  protected parseOBDResponse(response: string, pid: string): string | null {
    if (!response || response.includes('NO DATA') || response.includes('ERROR') || response.includes('UNABLE') || response.includes('STOPPED') || response.includes('?')) {
      return null;
    }

    // Clean response - remove spaces, carriage returns, line feeds
    const clean = response.replace(/[\s\r\n]/g, '').toUpperCase();

    // Find the response pattern: 41XX... (mode 01 response is 41)
    const pidCode = pid.substring(2); // e.g., '010C' -> '0C'
    const pattern = `41${pidCode}`;
    const idx = clean.indexOf(pattern);

    if (idx === -1) return null;

    const pidInfo = Object.values(PID_COMMANDS).find(p => p.cmd === pid);
    if (!pidInfo) return null;

    // Data starts after the PID echo (41 + 2 char PID = 4 chars)
    const dataStart = idx + 4;
    const expectedHexLength = pidInfo.bytes * 2;
    const dataHex = clean.substring(dataStart, dataStart + expectedHexLength);

    if (dataHex.length < expectedHexLength) {
      return null;
    }

    return dataHex;
  }

  /**
   * Read a single PID value from the vehicle.
   * Uses a longer timeout to accommodate slower ECU responses.
   */
  protected async readPID(key: string): Promise<number | null> {
    const pidInfo = PID_COMMANDS[key];
    if (!pidInfo) return null;

    try {
      const response = await this.sendCommand(pidInfo.cmd, 5000);
      const rawLog = `[OBD] ${pidInfo.cmd} => "${response.replace(/[\r\n]+/g, ' ')}"`;
      console.log(rawLog);
      this.onStatus?.('log', rawLog);
      
      const dataHex = this.parseOBDResponse(response, pidInfo.cmd);
      if (!dataHex) {
        return null;
      }

      const value = pidInfo.parse(dataHex);
      if (isNaN(value)) return null;

      if (pidInfo.validate && !pidInfo.validate(value)) {
        console.warn(`[OBD] Validation failed for PID ${pidInfo.cmd}: ${value}`);
        return null;
      }

      return value;
    } catch (e: any) {
      this.onStatus?.('log', `[OBD] ${pidInfo.cmd} error: ${e.message}`);
      return null;
    }
  }

  /**
   * Start streaming all PIDs.
   * Uses a sequential loop with proper delays instead of a fixed interval
   * to prevent command collisions on the single-threaded ELM327.
   */
  startStreaming(intervalMs: number = 2000) {
    if (this.isStreaming) return;
    this.isStreaming = true;
    if (this.streamInterval) clearInterval(this.streamInterval);

    const readAll = async () => {
      if (!this.isConnected || !this.isStreaming) return;

      const reading: OBDReading = {
        rpm: null, engineTemp: null, speed: null,
        fuelLevel: null, throttlePosition: null, batteryVoltage: null,
        timestamp: new Date(),
      };

      try {
        // Read PIDs sequentially (ELM327 is single-threaded, cannot handle parallel commands)
        // Wait for each to complete before sending the next
        reading.rpm = await this.readPID('rpm');
        if (!this.isConnected || !this.isStreaming) return;
        
        reading.engineTemp = await this.readPID('engineTemp');
        if (!this.isConnected || !this.isStreaming) return;
        
        reading.speed = await this.readPID('speed');
        if (!this.isConnected || !this.isStreaming) return;
        
        reading.fuelLevel = await this.readPID('fuelLevel');
        if (!this.isConnected || !this.isStreaming) return;
        
        reading.throttlePosition = await this.readPID('throttle');
        if (!this.isConnected || !this.isStreaming) return;
        
        reading.batteryVoltage = await this.readPID('battery');

        console.log('[OBD] Stream cycle complete:', JSON.stringify({
          rpm: reading.rpm, temp: reading.engineTemp, speed: reading.speed,
          fuel: reading.fuelLevel, throttle: reading.throttlePosition, battery: reading.batteryVoltage
        }));

        this.onData?.(reading);
      } catch (e: any) {
        console.warn('[OBD] Stream read error:', e.message);
        // Still emit partial data so the UI shows what we got
        this.onData?.(reading);
      }

      // Wait before starting the next cycle (prevents overlap)
      if (this.isConnected && this.isStreaming) {
        await this.delay(intervalMs);
        readAll(); // Loop again (not using setInterval to prevent overlap)
      }
    };

    // Kick off the first read cycle
    readAll();
  }

  stopStreaming() {
    this.isStreaming = false;
    if (this.streamInterval) {
      clearInterval(this.streamInterval);
      this.streamInterval = null;
    }
  }

  /**
   * Read DTC codes from the vehicle (Mode 03)
   */
  async readDTCCodes(): Promise<string[]> {
    if (!this.isConnected) return [];

    try {
      const response = await this.sendCommand('03', 8000);
      return this.parseDTCResponse(response);
    } catch (e: any) {
      console.warn('[OBD] DTC read failed:', e.message);
      return [];
    }
  }

  /**
   * Parse DTC response into code strings
   */
  protected parseDTCResponse(response: string): string[] {
    if (!response || response.includes('NO DATA')) return [];

    const codes: string[] = [];
    const clean = response.replace(/[\s\r\n]/g, '').toUpperCase();

    // Remove '43' prefix (mode 03 response)
    const dataStart = clean.indexOf('43');
    if (dataStart === -1) return [];

    const data = clean.substring(dataStart + 2);

    // Each DTC is 4 hex chars (2 bytes)
    for (let i = 0; i + 3 < data.length; i += 4) {
      const byte1 = parseInt(data.substring(i, i + 2), 16);
      const byte2 = parseInt(data.substring(i + 2, i + 4), 16);
      if (byte1 === 0 && byte2 === 0) continue;

      // First 2 bits determine the letter
      const typeMap: Record<number, string> = { 0: 'P', 1: 'C', 2: 'B', 3: 'U' };
      const firstChar = typeMap[(byte1 >> 6) & 0x03] || 'P';
      const secondChar = ((byte1 >> 4) & 0x03).toString();
      const rest = ((byte1 & 0x0F) << 8 | byte2).toString(16).padStart(2, '0').toUpperCase();

      const code = `${firstChar}${secondChar}${rest.padStart(2, '0')}`;
      if (code !== 'P0000') codes.push(code);
    }

    return codes;
  }

  protected delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
