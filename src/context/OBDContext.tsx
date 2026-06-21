import React, { createContext, useContext, useState, useEffect } from 'react';
import { obdManager, ProviderType, OBDReading } from '../services/obd';

interface OBDContextProps {
  obdManager: typeof obdManager;
  isConnected: boolean;
  isConnecting: boolean;
  connMessage: string;
  connType: ProviderType;
  setConnType: (type: ProviderType) => void;
  diagnosticData: any[] | null;
  rawLogs: string[];
  healthScore: number | null;
  dtcCodes: any[];
  connect: (config?: any) => Promise<void>;
  disconnect: () => void;
  clearLogs: () => void;
}

const OBDContext = createContext<OBDContextProps | null>(null);

export const OBDProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connMessage, setConnMessage] = useState('');
  const [connType, setConnType] = useState<ProviderType>('wifi');
  const [diagnosticData, setDiagnosticData] = useState<any[] | null>(null);
  const [rawLogs, setRawLogs] = useState<string[]>([]);
  const [healthScore, setHealthScore] = useState<number | null>(null);
  const [dtcCodes, setDtcCodes] = useState<any[]>([]);

  // Function to calculate health dynamically
  const calculateHealth = (reading: OBDReading, dtcs: any[]) => {
    let score = 100;

    // Deduct for DTCs
    if (dtcs.length > 0) {
      score -= dtcs.length * 10;
      if (dtcs.some(c => c.severity === 'critical')) score -= 20;
    }

    // Deduct for abnormal values
    if (reading.engineTemp && reading.engineTemp > 105) score -= 15;
    else if (reading.engineTemp && reading.engineTemp > 100) score -= 5;

    if (reading.batteryVoltage && reading.batteryVoltage < 11.8) score -= 10;
    
    if (reading.rpm && reading.rpm > 6000) score -= 5;

    return Math.max(0, Math.min(100, score));
  };

  useEffect(() => {
    // Single global listener
    obdManager.setOnStatus((status, message) => {
      if (status === 'log' && message) {
        setRawLogs(prev => [message, ...prev].slice(0, 50));
        return;
      }
      
      setConnMessage(message || '');
      
      if (status === 'connected') {
        setIsConnected(true);
        setIsConnecting(false);
        obdManager.startStreaming(2000);
      } else if (status === 'disconnected' || status === 'error') {
        setIsConnected(false);
        setIsConnecting(false);
        setDiagnosticData(null);
      } else {
        setIsConnecting(true);
      }
    });

    obdManager.setOnData((reading: OBDReading) => {
      // Create UI items
      const colorSets = [
        ['#06b6d4', '#0891b2'], // cyan
        ['#84cc16', '#65a30d'], // lime
        ['#3b82f6', '#2563eb'], // blue
        ['#8b5cf6', '#7c3aed'], // violet
        ['#ec4899', '#db2777'], // pink
      ];
      
      const liveItems: any[] = [];
      if (reading.rpm != null) liveItems.push({ icon: 'speedometer', label: 'Engine RPM', value: String(reading.rpm), unit: 'RPM', colors: colorSets[0], status: reading.rpm > 6000 ? 'Warning' : 'Normal', rawValue: reading.rpm });
      if (reading.engineTemp != null) liveItems.push({ icon: 'thermometer', label: 'Engine Temp', value: String(reading.engineTemp), unit: '°C', colors: colorSets[1], status: reading.engineTemp > 100 ? (reading.engineTemp > 105 ? 'Critical' : 'Warning') : 'Normal', rawValue: reading.engineTemp });
      if (reading.batteryVoltage != null) liveItems.push({ icon: 'flash', label: 'Battery', value: String(reading.batteryVoltage), unit: 'V', colors: colorSets[2], status: reading.batteryVoltage < 11.8 ? 'Warning' : 'Normal', rawValue: reading.batteryVoltage });
      if (reading.fuelLevel != null) liveItems.push({ icon: 'water', label: 'Fuel Level', value: String(reading.fuelLevel), unit: '%', colors: colorSets[3], status: reading.fuelLevel < 15 ? 'Low' : 'Normal', rawValue: reading.fuelLevel });
      if (reading.speed != null) liveItems.push({ icon: 'car-sport', label: 'Speed', value: String(reading.speed), unit: 'km/h', colors: colorSets[4], status: 'Normal', rawValue: reading.speed });
      if (reading.throttlePosition != null) liveItems.push({ icon: 'analytics', label: 'Throttle', value: String(reading.throttlePosition), unit: '%', colors: colorSets[0], status: 'Normal', rawValue: reading.throttlePosition });

      setDiagnosticData(liveItems.length > 0 ? liveItems : null);
      
      // Dynamic Health Calc
      setHealthScore(prev => calculateHealth(reading, dtcCodes));

      // Store latest reading for background sync
      latestReadingRef.current = reading;
    });

    // 5-Second Background Sync to ML Service
    const syncInterval = setInterval(() => {
      if (latestReadingRef.current) {
        import('../services/api').then(({ submitDiagnostics }) => {
          submitDiagnostics(latestReadingRef.current).catch(err => console.log('[OBD Sync Error]', err));
        });
      }
    }, 5000);

    // Cleanup on unmount (only when App closes)
    return () => {
      clearInterval(syncInterval);
      obdManager.disconnect();
    };
  }, [dtcCodes]); 

  const latestReadingRef = React.useRef<OBDReading | null>(null);

  const connect = async (config?: any) => {
    setIsConnecting(true);
    setRawLogs([]);
    try {
      await obdManager.connect(connType, config);
    } catch (e) {
      console.error(e);
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    obdManager.disconnect();
  };

  const clearLogs = () => {
    setRawLogs([]);
  };

  return (
    <OBDContext.Provider value={{
      obdManager,
      isConnected,
      isConnecting,
      connMessage,
      connType,
      setConnType,
      diagnosticData,
      rawLogs,
      healthScore,
      dtcCodes,
      connect,
      disconnect,
      clearLogs
    }}>
      {children}
    </OBDContext.Provider>
  );
};

export const useOBD = () => {
  const context = useContext(OBDContext);
  if (!context) {
    throw new Error('useOBD must be used within an OBDProvider');
  }
  return context;
};
