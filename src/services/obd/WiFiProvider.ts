import TcpSocket from 'react-native-tcp-socket';
import { DiagnosticProvider } from './DiagnosticProvider';

export class WiFiProvider extends DiagnosticProvider {
  private client: TcpSocket.Socket | null = null;
  private currentHost: string = '192.168.0.10';
  private currentPort: number = 35000;
  private tcpAvailable: boolean = true;
  private lineEnding: string = '\r';

  constructor() {
    super();
    this.checkAvailability();
  }

  private checkAvailability() {
    try {
      const net = require('react-native-tcp-socket');
      if (!net) this.tcpAvailable = false;
    } catch {
      this.tcpAvailable = false;
      console.log('[WiFi] react-native-tcp-socket native module not available.');
    }
  }

  isAvailable(): boolean {
    return this.tcpAvailable;
  }

  async connect(config?: { ip: string; port: number }): Promise<boolean> {
    if (!this.tcpAvailable) {
      this.onStatus?.('error', 'WiFi OBD-II requires a development build with native TCP modules.');
      return false;
    }

    this.currentHost = config?.ip || this.currentHost;
    this.currentPort = config?.port || this.currentPort;

    // Step 1: Establish TCP connection
    this.onStatus?.('connecting', `Connecting to ${this.currentHost}:${this.currentPort}...`);
    const connected = await this.tryConnect(this.currentHost, this.currentPort);

    if (!connected) {
      this.onStatus?.('error', `Could not connect to ${this.currentHost}:${this.currentPort}. Check WiFi.`);
      return false;
    }

    // Step 2: Detect line ending with ATZ
    await this.delay(500);
    this.onStatus?.('log', '[WiFi] TCP connected. Detecting adapter protocol...');

    const lineEndingFound = await this.detectLineEnding();
    if (!lineEndingFound) {
      this.onStatus?.('log', '[WiFi] Adapter not responding to ATZ. Using default \\r.');
      this.lineEnding = '\r';
    }

    // Step 3: Full ELM327 init + protocol scan (from parent DiagnosticProvider)
    this.onStatus?.('connecting', 'Initializing ELM327 & scanning protocols...');
    const initialized = await this.initializeELM();

    if (!initialized) {
      this.onStatus?.('error', 'Protocol scan failed. Is the car engine ON?');
      this.disconnect();
      return false;
    }

    this.onStatus?.('connected');
    return true;
  }

  /**
   * Try different line endings to find one the adapter responds to.
   */
  private async detectLineEnding(): Promise<boolean> {
    const endings = ['\r', '\r\n', '\n'];

    for (const ending of endings) {
      this.lineEnding = ending;
      const label = ending.replace('\r', '\\r').replace('\n', '\\n');

      try {
        const response = await this.sendRawCommand('ATZ', 6000);
        if (response.length > 0 && (
          response.toUpperCase().includes('ELM') ||
          response.toUpperCase().includes('OK') ||
          response.includes('>')
        )) {
          this.onStatus?.('log', `[WiFi] Line ending "${label}" works!`);
          await this.delay(1000);
          return true;
        }
      } catch {}
      await this.delay(300);
    }
    return false;
  }

  private tryConnect(host: string, port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log(`[WiFi] Connection to ${host}:${port} timed out`);
        try { this.client?.destroy(); } catch {}
        this.client = null;
        resolve(false);
      }, 10000);

      try {
        this.client = TcpSocket.createConnection(
          { port, host },
          () => {
            clearTimeout(timeout);
            console.log(`[WiFi] TCP connected to ${host}:${port}`);
            this.isConnected = true;
            resolve(true);
          }
        );

        this.client.on('data', (data) => {
          const str = data.toString('utf-8');
          console.log(`[WiFi] RAW: "${str.replace(/\r/g, '\\r').replace(/\n/g, '\\n')}"`);
          this.handleResponse(str);
        });

        this.client.on('error', (error: any) => {
          clearTimeout(timeout);
          console.warn(`[WiFi] Error:`, error?.message);
          this.isConnected = false;
          resolve(false);
        });

        this.client.on('close', () => {
          console.log('[WiFi] Connection closed');
          this.isConnected = false;
          this.client = null;
          this.onStatus?.('disconnected', 'WiFi connection closed.');
        });

        this.client.on('timeout', () => {
          clearTimeout(timeout);
          console.warn('[WiFi] Socket timeout');
          this.isConnected = false;
          try { this.client?.destroy(); } catch {}
          resolve(false);
        });
      } catch (e: any) {
        clearTimeout(timeout);
        resolve(false);
      }
    });
  }

  /**
   * Send a raw command (used during line ending detection, before mutex is active).
   */
  private sendRawCommand(command: string, timeoutMs: number): Promise<string> {
    return new Promise((resolve) => {
      if (!this.client || !this.isConnected) {
        resolve('');
        return;
      }

      this.responseBuffer = '';
      this.pendingResolve = resolve;

      this.pendingTimer = setTimeout(() => {
        this.pendingResolve = null;
        this.pendingTimer = null;
        this.commandLock = false;
        resolve(this.responseBuffer || '');
      }, timeoutMs);

      try {
        this.client!.write(command + this.lineEnding, 'utf-8', () => {});
      } catch {
        resolve('');
      }
    });
  }

  async sendCommand(command: string, timeoutMs: number = 5000): Promise<string> {
    if (!this.client || !this.isConnected) {
      throw new Error('WiFi client not connected');
    }

    // Mutex: wait for previous command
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
        console.log(`[WiFi] "${command}" timed out (${timeoutMs}ms), buf: "${this.responseBuffer.substring(0, 60)}"`);
        this.pendingResolve = null;
        this.pendingTimer = null;
        this.commandLock = false;
        resolve(this.responseBuffer || '');
      }, timeoutMs);

      try {
        this.client!.write(command + this.lineEnding, 'utf-8', () => {});
      } catch (err: any) {
        clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
        this.pendingResolve = null;
        this.commandLock = false;
        reject(err);
      }
    });
  }

  async disconnect(): Promise<void> {
    this.stopStreaming();
    if (this.client) {
      try { this.client.destroy(); } catch {}
    }
    this.isConnected = false;
    this.client = null;
    this.commandLock = false;
    this.onStatus?.('disconnected');
  }
}
