export interface OBDReading {
  rpm: number | null;
  engineTemp: number | null;
  speed: number | null;
  fuelLevel: number | null;
  throttlePosition: number | null;
  batteryVoltage: number | null;
  timestamp: Date;
}

export interface OBDDevice {
  id: string;
  name: string;
  rssi?: number;
  ip?: string;
  port?: number;
}

export type ConnectionStatus = 'scanning' | 'connecting' | 'connected' | 'disconnected' | 'error' | 'log';
export type ProviderType = 'bluetooth' | 'wifi';

export type DataCallback = (reading: OBDReading) => void;
export type StatusCallback = (status: ConnectionStatus, message?: string) => void;
