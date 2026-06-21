import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, TextInput, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { getDiagnostics, getVehicleData } from '../services/api';
import { ProviderType } from '../services/obd';
import { useOBD } from '../context/OBDContext';

export function OBDDiagnosticScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const { 
    obdManager, isConnected, isConnecting, connMessage, 
    connType, setConnType, diagnosticData, rawLogs, 
    healthScore, connect, disconnect, clearLogs 
  } = useOBD();

  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [errorCodes, setErrorCodes] = useState<any[]>([]);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [mlAnalysis, setMlAnalysis] = useState<any>(null);
  const [wifiSettings, setWifiSettings] = useState({ host: '192.168.0.10', port: 35000 });
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem('easycar_preferences');
      if (saved) {
        const prefs = JSON.parse(saved);
        setWifiSettings({
          host: prefs.wifiHost || '192.168.0.10',
          port: parseInt(prefs.wifiPort) || 35000
        });
      }
    } catch {}
  };

  const saveSettings = async (host: string, port: number) => {
    setWifiSettings({ host, port });
    try {
      const saved = await AsyncStorage.getItem('easycar_preferences');
      const prefs = saved ? JSON.parse(saved) : {};
      prefs.wifiHost = host;
      prefs.wifiPort = port;
      await AsyncStorage.setItem('easycar_preferences', JSON.stringify(prefs));
    } catch {}
    setShowSettings(false);
  };

  const handleConnect = async () => {
    if (isConnected || isConnecting) {
      disconnect();
      return;
    }

    if (!obdManager.isAvailable(connType)) {
      // Fallback to fetching latest from server if hardware isn't available (e.g. Expo Go)
      Alert.alert(
        `${connType.toUpperCase()} Unavailable`,
        `Real ${connType.toUpperCase()} OBD-II requires a development build. Fetching latest diagnostic data from cloud instead...`,
        [{ text: 'OK' }]
      );
      await fetchServerDiagnostics();
      return;
    }

    // Try hardware connection
    if (connType === 'bluetooth') {
      setIsScanning(true);
      const devices = await obdManager.scanDevices(5000);
      setIsScanning(false);
      
      if (devices.length > 0) {
        setDeviceInfo(devices[0]);
        await connect(devices[0].id);
      } else {
        Alert.alert('No Devices', 'No Bluetooth OBD-II devices found in range.');
      }
    } else if (connType === 'wifi') {
      await connect({ ip: wifiSettings.host, port: wifiSettings.port });
    }
  };

  const fetchServerDiagnostics = async () => {
    setIsLoading(true);
    try {
      const response = await getDiagnostics();
      if (response.success && response.data && response.data.connected !== false) {
        const d = response.data;
        const liveItems: any[] = [];
        const colorSets = [gradients.cyan, gradients.lime, gradients.blue, gradients.violet, gradients.pink];
        
        if (d.rpm != null) liveItems.push({ icon: 'speedometer', label: 'Engine RPM', value: String(d.rpm), unit: 'RPM', colors: colorSets[0], status: d.rpm > 6000 ? 'Warning' : 'Normal' });
        if (d.engineTemp != null) liveItems.push({ icon: 'thermometer', label: 'Engine Temp', value: String(d.engineTemp), unit: '°C', colors: colorSets[1], status: d.engineTemp > 100 ? 'Warning' : 'Normal' });
        
        if (liveItems.length === 0 && d.liveData?.length > 0) {
          d.liveData.forEach((item: any, i: number) => {
            liveItems.push({ ...item, colors: colorSets[i % colorSets.length], status: 'Normal' });
          });
        }
        
        setErrorCodes(d.errorCodes || []);
        setDeviceInfo(d.device?.name ? d.device : null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (obdManager.isDeviceConnected()) {
      setIsScanning(true);
      const codes = await obdManager.readDTCCodes();
      if (codes.length > 0) {
        setErrorCodes(codes.map(c => ({ code: c, desc: 'DTC Code detected', severity: 'warning' })));
      }
      setIsScanning(false);
    } else {
      setIsScanning(true);
      await fetchServerDiagnostics();
      setIsScanning(false);
    }
  };

  const severityVariant = (s: string) => s === 'critical' ? 'red' : s === 'warning' ? 'orange' : 'lime';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>OBD-II Diagnostic</Text>
              <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Real-time Vehicle Data</Text>
            </View>
          </View>
          <Button
            title={isConnected ? 'Disconnect' : 'Connect OBD'}
            onPress={handleConnect}
            variant={isConnected ? 'outline' : 'primary'}
            size="sm"
            loading={isConnecting || isLoading || isScanning}
            icon={<Ionicons name={connType === 'bluetooth' ? 'bluetooth' : 'wifi'} size={16} color={isConnected ? accent.red : '#fff'} />}
            style={isConnected ? { borderColor: accent.red } : {}}
            textStyle={isConnected ? { color: accent.red } : {}}
          />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Card>
            <View style={styles.connectionContent}>
              <View style={styles.connHeader}>
                <Text style={[styles.connTitle, { color: colors.text }]}>Connection Status</Text>
                {isConnected && <Badge text="Connected" variant="lime" icon={<Ionicons name="checkmark-circle" size={12} color="#a3e635" />} />}
              </View>
              
              {!isConnected && !isLoading && !isConnecting && (
                <View style={styles.typeSelector}>
                  <TouchableOpacity onPress={() => setConnType('bluetooth')} style={[styles.typeButton, connType === 'bluetooth' && { backgroundColor: accent.primary }]}>
                    <Ionicons name="bluetooth" size={18} color={connType === 'bluetooth' ? '#fff' : colors.textSecondary} />
                    <Text style={[styles.typeText, { color: connType === 'bluetooth' ? '#fff' : colors.textSecondary }]}>Bluetooth</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setConnType('wifi')} style={[styles.typeButton, connType === 'wifi' && { backgroundColor: accent.primary }]}>
                    <Ionicons name="wifi" size={18} color={connType === 'wifi' ? '#fff' : colors.textSecondary} />
                    <Text style={[styles.typeText, { color: connType === 'wifi' ? '#fff' : colors.textSecondary }]}>WiFi</Text>
                  </TouchableOpacity>
                </View>
              )}

              {!isConnected ? (
                <View style={styles.disconnectedView}>
                  <Ionicons name={connType === 'bluetooth' ? 'bluetooth' : 'wifi'} size={64} color={colors.textMuted} />
                  {connType === 'wifi' ? (
                    <>
                      <Text style={[styles.connText, { color: colors.textAccent }]}>
                        Connect your phone's Wi-Fi to your OBD-II adapter's network before connecting.
                      </Text>
                      {showSettings ? (
                        <View style={{ width: '100%', gap: 12, paddingHorizontal: 16 }}>
                          <View>
                            <Text style={{ color: colors.textSecondary, marginBottom: 4, fontSize: 12 }}>Adapter IP Address</Text>
                            <TextInput
                              style={[styles.input, { color: colors.text, borderColor: colors.headerBorder }]}
                              value={wifiSettings.host}
                              onChangeText={host => setWifiSettings({ ...wifiSettings, host })}
                              placeholderTextColor={colors.textMuted}
                            />
                          </View>
                          <View>
                            <Text style={{ color: colors.textSecondary, marginBottom: 4, fontSize: 12 }}>TCP Port</Text>
                            <TextInput
                              style={[styles.input, { color: colors.text, borderColor: colors.headerBorder }]}
                              value={String(wifiSettings.port)}
                              onChangeText={p => setWifiSettings({ ...wifiSettings, port: parseInt(p) || 35000 })}
                              keyboardType="numeric"
                              placeholderTextColor={colors.textMuted}
                            />
                          </View>
                          <Button title="Save Settings" onPress={() => saveSettings(wifiSettings.host, wifiSettings.port)} size="sm" variant="outline" />
                        </View>
                      ) : (
                        <TouchableOpacity onPress={() => setShowSettings(true)}>
                          <Text style={{ color: accent.primary, fontSize: 14 }}>Advanced Settings</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : (
                    <Text style={[styles.connText, { color: colors.textAccent }]}>
                      No vehicle connected yet. Please plug in your Bluetooth OBD-II device.
                    </Text>
                  )}
                  <Button title={`Connect via ${connType === 'bluetooth' ? 'Bluetooth' : 'WiFi'}`} onPress={handleConnect} icon={<Ionicons name={connType === 'bluetooth' ? 'bluetooth' : 'wifi'} size={16} color="#fff" />} />
                </View>
              ) : (
                <View style={styles.connectedInfo}>
                  <View style={styles.connInfoRow}>
                    <Text style={[styles.connInfoLabel, { color: colors.textAccent }]}>Device: {deviceInfo?.name || 'OBD-II Adapter'}</Text>
                    <Text style={[styles.connInfoLabel, { color: accent.lime }]}>Signal: {deviceInfo?.signal || 'Active'}</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.surface }]}>
                    <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.progressBar} />
                  </View>
                  <Text style={{ fontSize: 11, color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                    Live Streaming via {connType === 'bluetooth' ? 'Bluetooth' : 'WiFi'}
                  </Text>
                </View>
              )}
            </View>
          </Card>

          {isConnected && (
            <>
              {isLoading && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={accent.primary} />
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{connMessage || 'Waiting for real-time vehicle diagnostics...'}</Text>
                </View>
              )}

              {!isLoading && diagnosticData && diagnosticData.length > 0 && (
                <>
                  <View style={styles.dataHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Real-time Data</Text>
                    <Button title={isScanning ? 'Scanning...' : 'Refresh'} onPress={handleRefresh} size="sm" loading={isScanning} icon={<Ionicons name="refresh" size={14} color="#fff" />} />
                  </View>

                  <View style={styles.dataGrid}>
                    {diagnosticData.map((item: any, i: number) => (
                      <View key={i} style={{ width: '48%' }}>
                        <Card>
                          <View style={styles.dataCardContent}>
                            <View style={styles.dataCardHeader}>
                              <LinearGradient colors={item.colors} style={styles.dataIcon}>
                                <Ionicons name={item.icon as any} size={22} color="#fff" />
                              </LinearGradient>
                              <Badge text={item.status || 'Normal'} variant={item.status === 'Critical' ? 'red' : item.status === 'Warning' || item.status === 'Low' ? 'orange' : 'lime'} />
                            </View>
                            <Text style={[styles.dataLabel, { color: colors.textAccent }]}>{item.label}</Text>
                            <View style={styles.dataValueRow}>
                              <Text style={[styles.dataValue, { color: colors.text }]}>{item.value}</Text>
                              <Text style={[styles.dataUnit, { color: colors.textSecondary }]}>{item.unit}</Text>
                            </View>
                          </View>
                        </Card>
                      </View>
                    ))}
                  </View>

                  {/* ML Analysis Section */}
                  {mlAnalysis && (
                    <>
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>AI Prediction</Text>
                      <Card>
                        <View style={{ padding: 16, gap: 10 }}>
                          <View style={styles.mlRow}><Text style={[styles.mlLabel, { color: colors.textAccent }]}>Risk Level</Text><Badge text={mlAnalysis.riskLevel?.toUpperCase() || 'N/A'} variant={mlAnalysis.riskLevel === 'high' ? 'red' : mlAnalysis.riskLevel === 'medium' ? 'orange' : 'lime'} /></View>
                          <View style={styles.mlRow}><Text style={[styles.mlLabel, { color: colors.textAccent }]}>Predicted Failure</Text><Text style={[styles.mlValue, { color: colors.text }]}>{mlAnalysis.predictedFailure || 'None'}</Text></View>
                          <View style={styles.mlRow}><Text style={[styles.mlLabel, { color: colors.textAccent }]}>Health Score</Text><Text style={[styles.mlValue, { color: colors.text }]}>{mlAnalysis.predictedHealthScore || 'N/A'}/100</Text></View>
                          <View style={styles.mlRow}><Text style={[styles.mlLabel, { color: colors.textAccent }]}>Confidence</Text><Text style={[styles.mlValue, { color: colors.text }]}>{mlAnalysis.confidenceScore ? (mlAnalysis.confidenceScore * 100).toFixed(0) + '%' : 'N/A'}</Text></View>
                        </View>
                      </Card>
                    </>
                  )}

                  {errorCodes.length > 0 && (
                    <>
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Diagnostic Trouble Codes</Text>
                      {errorCodes.map((error: any, i: number) => (
                        <Card key={i} style={{ backgroundColor: 'rgba(249,115,22,0.08)', borderColor: 'rgba(249,115,22,0.3)' }}>
                          <View style={styles.errorContent}>
                            <View style={[styles.errorIcon, { backgroundColor: error.severity === 'critical' ? 'rgba(239,68,68,0.15)' : 'rgba(249,115,22,0.15)', borderColor: error.severity === 'critical' ? 'rgba(239,68,68,0.3)' : 'rgba(249,115,22,0.3)' }]}>
                              <Ionicons name={error.severity === 'critical' ? 'close-circle' : 'warning'} size={20} color={error.severity === 'critical' ? accent.red : accent.orange} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={styles.errorCodeRow}>
                                <Text style={[styles.errorCode, { color: colors.text }]}>{error.code}</Text>
                                <Badge text={error.severity} variant={severityVariant(error.severity)} />
                              </View>
                              <Text style={[styles.errorDesc, { color: colors.textSecondary }]}>{error.desc}</Text>
                            </View>
                            <Button 
                              title="Ask AI" 
                              onPress={() => {
                                const aiPayload = {
                                  dtc: error.code,
                                  rpm: diagnosticData?.find(d => d.icon === 'speedometer')?.rawValue || null,
                                  temperature: diagnosticData?.find(d => d.icon === 'thermometer')?.rawValue || null,
                                  battery: diagnosticData?.find(d => d.icon === 'flash')?.rawValue || null,
                                  vehicle: deviceInfo?.name || 'Unknown Vehicle'
                                };
                                navigation.navigate('Main', { 
                                  screen: 'HomeTabs',
                                  params: {
                                    screen: 'AIChat',
                                    params: {
                                      question: `Please analyze this DTC code with the current vehicle context:\n\n${JSON.stringify(aiPayload, null, 2)}\n\nPlease provide: Fault Explanation, Severity, Possible Causes, Repair Recommendations, and Estimated Urgency.` 
                                    }
                                  }
                                });
                              }} 
                              size="sm" 
                            />
                          </View>
                        </Card>
                      ))}
                    </>
                  )}
                </>
              )}

              {!isLoading && !diagnosticData && (
                <View style={styles.loadingContainer}>
                  <Ionicons name="car-sport" size={64} color={colors.textMuted} />
                  <Text style={[styles.connText, { color: colors.textAccent }]}>No diagnostic data yet. Adapter is connected but no data received.</Text>
                  
                  {rawLogs.length > 0 && (
                    <View style={{ width: '100%', padding: 16, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 12, marginTop: 16 }}>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 8, fontWeight: 'bold' }}>RAW CONSOLE LOGS (Debug):</Text>
                      {rawLogs.map((log, i) => (
                        <Text key={i} style={{ color: '#00ff00', fontFamily: 'monospace', fontSize: 10, marginBottom: 4 }}>
                          {log}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 30 },
  connectionContent: { padding: 16, gap: 14 },
  connHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  connTitle: { fontSize: 16, fontWeight: '600' },
  typeSelector: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4, marginTop: 4 },
  typeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 8, borderRadius: 8 },
  typeText: { fontSize: 14, fontWeight: '500' },
  disconnectedView: { alignItems: 'center', paddingVertical: 24, gap: 16 },
  connText: { textAlign: 'center', paddingHorizontal: 20 },
  connectedInfo: { gap: 12 },
  connInfoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  connInfoLabel: { fontSize: 13 },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 4, width: '100%' },
  loadingContainer: { alignItems: 'center', paddingVertical: 30, gap: 12 },
  loadingText: { fontSize: 14, textAlign: 'center' },
  dataHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  dataGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dataCardContent: { padding: 16, gap: 8 },
  dataCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dataIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dataLabel: { fontSize: 12 },
  dataValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  dataValue: { fontSize: 28, fontWeight: '700' },
  dataUnit: { fontSize: 14 },
  errorContent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  errorIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  errorCodeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  errorCode: { fontSize: 15, fontWeight: '600' },
  errorDesc: { fontSize: 12 },
  mlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mlLabel: { fontSize: 14 },
  mlValue: { fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 }
});
