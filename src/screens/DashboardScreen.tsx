import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { getVehicleData } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useOBD } from '../context/OBDContext';

export function DashboardScreen({ navigation, route }: any) {
  const { colors, accent, gradients } = useTheme();
  const { user } = useAuth();
  const { isConnected, diagnosticData: liveOBDData, healthScore: liveHealthScore } = useOBD();
  const userName = user?.name || route?.params?.userName || 'User';

  // State for API data
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vehicleData, setVehicleData] = useState<any>(null);

  // Fetch vehicle data on mount
  useEffect(() => {
    const fetchData = async () => {
      console.log('[Dashboard] Fetching vehicle data...');
      setIsLoading(true);
      setError(null);

      try {
        const response = await getVehicleData();
        console.log('[Dashboard] Vehicle data response:', response);

        if (response.success) {
          console.log('[Dashboard] Setting vehicle data (NEW BUILD V2)');
          setVehicleData(response.data);
        } else {
          setError(response.error || 'Failed to load vehicle data');
        }
      } catch (err: any) {
        console.error('[Dashboard] Error:', err.message);
        setError('Failed to load data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Derived data from API response, overridden by live OBD data if connected
  const carHealthScore = isConnected && liveHealthScore !== null ? liveHealthScore : (vehicleData?.healthScore ?? null);
  const carName = vehicleData?.car?.displayName ?? 'Loading...';
  
  // Transform live OBD data to statusGrid format if available
  let statusGrid = vehicleData?.statusGrid ?? [];
  if (isConnected && liveOBDData) {
    statusGrid = liveOBDData.map((d: any) => ({
      icon: d.icon,
      label: d.label,
      value: `${d.value} ${d.unit}`,
      bg: 'rgba(6,182,212,0.1)',
      color: '#06b6d4'
    }));
  }

  const alertData = vehicleData?.alert;
  const recentActivities = vehicleData?.recentActivities ?? [];
  const nextMaintenance = vehicleData?.nextMaintenance;
  const mlAnalysis = vehicleData?.mlAnalysis;
  const liveData = vehicleData?.liveData;

  // Dynamic health badge
  const getHealthBadge = () => {
    if (carHealthScore == null) return { text: 'No Data', variant: 'blue' as const, icon: 'help-circle' };
    if (carHealthScore >= 80) return { text: 'Good', variant: 'lime' as const, icon: 'checkmark-circle' };
    if (carHealthScore >= 60) return { text: 'Fair', variant: 'orange' as const, icon: 'alert-circle' };
    return { text: 'Critical', variant: 'red' as const, icon: 'close-circle' };
  };
  const healthBadge = getHealthBadge();

  const quickActions = [
    { icon: 'chatbubble-ellipses', label: 'AI Assistant', desc: 'Chat with AI Bot', colors: gradients.pink, screen: 'AIChat' },
    { icon: 'scan', label: 'OBD Scanner', desc: 'Run Diagnostics', colors: gradients.cyan, screen: 'OBDDiagnostic' },
    { icon: 'color-wand', label: '3D Customizer', desc: 'Design your car', colors: gradients.lime, screen: 'NewCustomization' },
    { icon: 'time', label: 'History', desc: 'Service Records', colors: gradients.orange, screen: 'ServiceHistory' },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => {
              console.log('[Nav] Opening drawer');
              navigation.openDrawer?.();
            }}>
              <Ionicons name="menu" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.welcomeText, { color: colors.text }]}>Welcome back, {userName}</Text>
              <Text style={[styles.carText, { color: colors.textSecondary }]}>{carName}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => {
              console.log('[Nav] Navigating to: Notifications');
              navigation.navigate('Notifications');
            }}>
              <View>
                <Ionicons name="notifications-outline" size={22} color={colors.textSecondary} />
                <View style={[styles.notifDot, { backgroundColor: accent.pink }]} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              console.log('[Nav] Navigating to: Settings tab');
              navigation.navigate('Settings');
            }}>
              <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Loading State */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={accent.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading vehicle data...</Text>
            </View>
          )}

          {/* Error State */}
          {error && !isLoading && (
            <Card style={styles.errorCard}>
              <View style={styles.errorContent}>
                <Ionicons name="alert-circle" size={24} color="#ef4444" />
                <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
                <Button title="Retry" onPress={() => {
                  setError(null);
                  setIsLoading(true);
                  getVehicleData().then(r => {
                    if (r.success) setVehicleData(r.data);
                    else setError(r.error || 'Failed');
                    setIsLoading(false);
                  });
                }} size="sm" />
              </View>
            </Card>
          )}

          {/* Main Content — only show when data is loaded */}
          {!isLoading && !error && vehicleData && (
            <>
              {/* Alert */}
              {alertData && (
                <LinearGradient
                  colors={['rgba(249,115,22,0.15)', 'rgba(236,72,153,0.15)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.alertCard}
                >
                  <Ionicons name="warning" size={20} color={accent.orange} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.alertText, { color: colors.text }]}>{alertData.message}</Text>
                    <Text style={[styles.alertTime, { color: colors.textSecondary }]}>{alertData.time}</Text>
                  </View>
                </LinearGradient>
              )}

              {/* Live OBD Indicator */}
              {isConnected && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, backgroundColor: 'rgba(6,182,212,0.15)', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(6,182,212,0.3)' }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#06b6d4', marginRight: 8, shadowColor: '#06b6d4', shadowOpacity: 0.8, shadowRadius: 4, elevation: 2 }} />
                  <Text style={{ color: '#06b6d4', fontWeight: 'bold', fontSize: 14 }}>Live OBD Active</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, marginLeft: 'auto' }}>Streaming Data</Text>
                </View>
              )}

              {/* Vehicle Health */}
              <Card style={styles.healthCard}>
                <View style={styles.healthContent}>
                  <View style={styles.healthHeader}>
                    <View style={styles.healthHeaderLeft}>
                      <LinearGradient colors={gradients.primary} style={styles.healthIcon}>
                        <Ionicons name="car-sport" size={24} color="#fff" />
                      </LinearGradient>
                      <View>
                        <Text style={[styles.healthTitle, { color: colors.text }]}>Vehicle Health</Text>
                        <Text style={[styles.healthSubtitle, { color: colors.textSecondary }]}>Overall status</Text>
                      </View>
                    </View>
                    <Badge text={healthBadge.text} variant={healthBadge.variant} icon={<Ionicons name={healthBadge.icon as any} size={14} color={healthBadge.variant === 'lime' ? '#a3e635' : healthBadge.variant === 'orange' ? '#fb923c' : healthBadge.variant === 'red' ? '#ef4444' : '#60a5fa'} />} />
                  </View>

                  {/* Score */}
                  <View style={styles.scoreRow}>
                    <Text style={[styles.scoreLabel, { color: colors.text }]}>Health Score</Text>
                    <Text style={[styles.scoreValue, { color: colors.text }]}>{carHealthScore != null ? `${carHealthScore}%` : 'N/A'}</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.surface }]}>
                    <LinearGradient
                      colors={['#06b6d4', '#84cc16']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.progressBar, { width: `${carHealthScore || 0}%` }]}
                    />
                  </View>

                  {/* ML Analysis Section */}
                  {mlAnalysis && (
                    <View style={styles.mlSection}>
                      <View style={[styles.mlDivider, { backgroundColor: colors.headerBorder }]} />
                      <Text style={[styles.mlTitle, { color: colors.text }]}>AI Prediction</Text>
                      <View style={styles.mlGrid}>
                        <View style={styles.mlItem}>
                          <Text style={[styles.mlItemLabel, { color: colors.textAccent }]}>Risk Level</Text>
                          <Badge text={(mlAnalysis.riskLevel || 'N/A').toUpperCase()} variant={mlAnalysis.riskLevel === 'high' ? 'red' : mlAnalysis.riskLevel === 'medium' ? 'orange' : 'lime'} />
                        </View>
                        <View style={styles.mlItem}>
                          <Text style={[styles.mlItemLabel, { color: colors.textAccent }]}>Predicted Failure</Text>
                          <Text style={[styles.mlItemValue, { color: colors.text }]}>{mlAnalysis.predictedFailure || 'None'}</Text>
                        </View>
                        <View style={styles.mlItem}>
                          <Text style={[styles.mlItemLabel, { color: colors.textAccent }]}>Confidence</Text>
                          <Text style={[styles.mlItemValue, { color: colors.text }]}>{mlAnalysis.confidenceScore ? `${(mlAnalysis.confidenceScore * 100).toFixed(0)}%` : 'N/A'}</Text>
                        </View>
                        <View style={styles.mlItem}>
                          <Text style={[styles.mlItemLabel, { color: colors.textAccent }]}>Source</Text>
                          <Text style={[styles.mlItemValue, { color: colors.text }]}>{mlAnalysis.source || 'N/A'}</Text>
                        </View>
                      </View>
                    </View>
                  )}

                  {/* Status Grid */}
                  <View style={styles.statusGrid}>
                    {statusGrid?.map((item: any, i: number) => (
                      <View key={i} style={styles.statusItem}>
                        <View style={[styles.statusIconBox, { backgroundColor: item.bg }]}>
                          <Ionicons name={item.icon as any} size={20} color={item.color} />
                        </View>
                        <Text style={[styles.statusLabel, { color: colors.textAccent }]}>{item.label}</Text>
                        <Text style={[styles.statusValue, { color: colors.text }]}>{item.value}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </Card>

              {/* Quick Actions */}
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
              <View style={styles.actionsGrid}>
                {quickActions?.map((action, i) => (
                  <TouchableOpacity
                    key={i}
                    activeOpacity={0.7}
                    onPress={() => {
                      console.log('[Nav] Navigating to:', action.screen);
                      navigation.navigate(action.screen);
                    }}
                    style={styles.actionCardWrapper}
                  >
                    <Card>
                      <View style={styles.actionContent}>
                        <LinearGradient colors={action.colors} style={styles.actionIcon}>
                          <Ionicons name={action.icon as any} size={24} color="#fff" />
                        </LinearGradient>
                        <Text style={[styles.actionLabel, { color: colors.text }]}>{action.label}</Text>
                        <Text style={[styles.actionDesc, { color: colors.textAccent }]}>{action.desc}</Text>
                      </View>
                    </Card>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Recent Activity */}
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Activity</Text>
              <Card>
                {recentActivities?.map((activity: any, i: number) => (
                  <View key={i} style={[styles.activityRow, i > 0 && [styles.activityBorder, { borderTopColor: colors.headerBorder }]]}>
                    <View
                      style={[
                        styles.activityIcon,
                        {
                          backgroundColor:
                            activity.status === 'completed' ? 'rgba(132,204,22,0.1)' : 'rgba(6,182,212,0.1)',
                          borderColor:
                            activity.status === 'completed' ? 'rgba(132,204,22,0.3)' : 'rgba(6,182,212,0.3)',
                        },
                      ]}
                    >
                      <Ionicons
                        name={activity.icon as any}
                        size={18}
                        color={activity.status === 'completed' ? accent.lime : accent.cyan}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.activityTitle, { color: colors.text }]}>{activity.title}</Text>
                      <Text style={[styles.activityDesc, { color: colors.textAccent }]}>{activity.desc}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Badge
                        text={activity.status}
                        variant={activity.status === 'completed' ? 'lime' : 'cyan'}
                      />
                      <Text style={[styles.activityDate, { color: colors.textSecondary }]}>{activity.date}</Text>
                    </View>
                  </View>
                ))}
              </Card>

              {/* Next Maintenance */}
              {nextMaintenance && (
                <Card style={{ marginBottom: 30 }}>
                  <View style={styles.maintenanceRow}>
                    <LinearGradient colors={gradients.primary} style={styles.maintenanceIcon}>
                      <Ionicons name="calendar" size={24} color="#fff" />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.maintenanceTitle, { color: colors.text }]}>Next Maintenance Due</Text>
                      <Text style={[styles.maintenanceDesc, { color: colors.textAccent }]}>Scheduled in {nextMaintenance.daysUntil} days - {nextMaintenance.description}</Text>
                    </View>
                  </View>
                  <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                    <Button
                      title="Schedule Now"
                      onPress={() => {
                        console.log('[Nav] Navigating to: ServiceBooking');
                        navigation.navigate('ServiceBooking');
                      }}
                      fullWidth
                    />
                  </View>
                </Card>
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
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  welcomeText: { fontSize: 15, fontWeight: '600' },
  carText: { fontSize: 12 },
  headerRight: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  notifDot: {
    position: 'absolute', top: -1, right: -1,
    width: 8, height: 8, borderRadius: 4,
  },
  scrollContent: { padding: 16, gap: 16 },
  loadingContainer: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 60, gap: 12,
  },
  loadingText: { fontSize: 14 },
  errorCard: { borderColor: 'rgba(239,68,68,0.3)' },
  errorContent: { alignItems: 'center', padding: 24, gap: 12 },
  errorText: { fontSize: 14, textAlign: 'center' },
  alertCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(249,115,22,0.3)',
  },
  alertText: { fontSize: 14 },
  alertTime: { fontSize: 12, marginTop: 2 },
  healthCard: {},
  healthContent: { padding: 16, gap: 14 },
  healthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  healthHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  healthIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgb(99, 84, 255)', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  healthTitle: { fontSize: 16, fontWeight: '600' },
  healthSubtitle: { fontSize: 12 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scoreLabel: { fontSize: 14 },
  scoreValue: { fontSize: 14, fontWeight: '600' },
  progressTrack: {
    height: 10, borderRadius: 5, overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 5 },
  statusGrid: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8 },
  statusItem: { alignItems: 'center', gap: 6 },
  statusIconBox: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  statusLabel: { fontSize: 12 },
  statusValue: { fontSize: 13, fontWeight: '600' },
  mlSection: { gap: 10 },
  mlDivider: { height: 1, marginVertical: 4 },
  mlTitle: { fontSize: 14, fontWeight: '600' },
  mlGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mlItem: { width: '47%', gap: 4 },
  mlItemLabel: { fontSize: 11 },
  mlItemValue: { fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  actionsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12,
  },
  actionCardWrapper: { width: '47%' },
  actionContent: { padding: 16, gap: 6 },
  actionIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
    marginBottom: 4,
  },
  actionLabel: { fontSize: 14, fontWeight: '600' },
  actionDesc: { fontSize: 12 },
  activityRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
  },
  activityBorder: { borderTopWidth: 1 },
  activityIcon: {
    width: 38, height: 38, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  activityTitle: { fontSize: 14, fontWeight: '500' },
  activityDesc: { fontSize: 12 },
  activityDate: { fontSize: 11, marginTop: 4 },
  maintenanceRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16,
  },
  maintenanceIcon: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center',
  },
  maintenanceTitle: { fontSize: 14, fontWeight: '600' },
  maintenanceDesc: { fontSize: 12, marginTop: 2 },
});
