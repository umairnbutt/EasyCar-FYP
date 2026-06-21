import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { getServiceHistory } from '../services/api';

export function ServiceHistoryScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const [filter, setFilter] = useState<'all' | 'completed' | 'upcoming'>('all');
  const [services, setServices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch service history on mount
  useEffect(() => {
    const fetchHistory = async () => {
      console.log('[ServiceHistory] Fetching service history...');
      setIsLoading(true);
      setError(null);

      try {
        const response = await getServiceHistory();
        console.log('[ServiceHistory] Response:', response);

        if (response.success) {
          setServices(response.data.services);
        } else {
          setError(response.error || 'Failed to load service history');
        }
      } catch (err: any) {
        console.error('[ServiceHistory] Error:', err.message);
        setError('Failed to load service history');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filtered = services.filter(s => filter === 'all' || s.status === filter);
  const totalSpent = services.filter(s => s.status === 'completed').reduce((sum, s) => sum + s.cost, 0);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={colors.textSecondary} /></TouchableOpacity>
          <View><Text style={[styles.headerTitle, { color: colors.text }]}>Service History</Text><Text style={[styles.headerSub, { color: colors.textSecondary }]}>Track all your services</Text></View>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Loading State */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={accent.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading service history...</Text>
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
                  getServiceHistory().then(r => {
                    if (r.success) setServices(r.data.services);
                    else setError(r.error || 'Failed');
                    setIsLoading(false);
                  });
                }} size="sm" />
              </View>
            </Card>
          )}

          {/* Content */}
          {!isLoading && !error && (
            <>
              <View style={styles.statsRow}>
                <Card style={{ flex: 1 }}><View style={styles.statContent}><Ionicons name="checkmark-circle" size={20} color={accent.lime} /><Text style={[styles.statLabel, { color: colors.textSecondary }]}>Completed</Text><Text style={[styles.statValue, { color: colors.text }]}>{services.filter(s => s.status === 'completed').length}</Text></View></Card>
                <Card style={{ flex: 1 }}><View style={styles.statContent}><Ionicons name="cash" size={20} color={colors.textAccent} /><Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Spent</Text><Text style={[styles.statValue, { color: colors.text }]}>Rs {totalSpent.toLocaleString()}</Text></View></Card>
              </View>
              <View style={styles.filterRow}>
                {(['all', 'completed', 'upcoming'] as const).map(f => (
                  <TouchableOpacity key={f} onPress={() => setFilter(f)}>
                    {filter === f ? (
                      <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.filterBtn}><Text style={styles.filterBtnTextActive}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text></LinearGradient>
                    ) : (
                      <View style={[styles.filterBtn, styles.filterBtnInactive, { borderColor: colors.cardBorder }]}><Text style={[styles.filterBtnText, { color: colors.textSecondary }]}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text></View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              {filtered.map((service: any) => (
                <Card key={service.id}>
                  <View style={styles.serviceContent}>
                    <View style={styles.serviceRow}>
                      <View style={[styles.serviceIcon, { backgroundColor: service.status === 'completed' ? 'rgba(132,204,22,0.1)' : 'rgba(6,182,212,0.1)', borderColor: service.status === 'completed' ? 'rgba(132,204,22,0.3)' : 'rgba(6,182,212,0.3)' }]}>
                        <Ionicons name={service.icon as any} size={22} color={service.status === 'completed' ? accent.lime : accent.cyan} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.nameRow}><Text style={[styles.serviceName, { color: colors.text }]}>{service.type}</Text><Badge text={service.status} variant={service.status === 'completed' ? 'lime' : 'cyan'} /></View>
                        <Text style={[styles.serviceDesc, { color: colors.textSecondary }]}>{service.desc}</Text>
                        <View style={styles.metaRow}>
                          <View style={styles.metaItem}><Ionicons name="calendar-outline" size={14} color={colors.textAccent} /><Text style={[styles.metaText, { color: colors.textSecondary }]}>{service.date}</Text></View>
                          <View style={styles.metaItem}><Ionicons name="location-outline" size={14} color={colors.textAccent} /><Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>{service.location}</Text></View>
                        </View>
                      </View>
                    </View>
                    <View style={[styles.costRow, { borderTopColor: colors.cardBorder }]}>
                      <View><Text style={[styles.costLabel, { color: colors.textSecondary }]}>Total Cost</Text><Text style={[styles.costValue, { color: colors.text }]}>Rs {service.cost.toLocaleString()}</Text></View>
                      {service.status === 'completed' && <Button title="Invoice" onPress={() => Alert.alert('Download', 'Downloading invoice...')} variant="outline" size="sm" icon={<Ionicons name="download-outline" size={14} color={colors.textAccent} />} />}
                    </View>
                  </View>
                </Card>
              ))}
            </>
          )}
          <View style={{ height: 30 }} />
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12 },
  scrollContent: { padding: 16, gap: 14 },
  loadingContainer: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  loadingText: { fontSize: 14 },
  errorCard: { borderColor: 'rgba(239,68,68,0.3)' },
  errorContent: { alignItems: 'center', padding: 24, gap: 12 },
  errorText: { fontSize: 14, textAlign: 'center' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statContent: { padding: 14, gap: 6 },
  statLabel: { fontSize: 12 },
  statValue: { fontSize: 20, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  filterBtnInactive: { borderWidth: 1 },
  filterBtnText: { fontSize: 13 },
  filterBtnTextActive: { color: '#fff', fontSize: 13, fontWeight: '600' },
  serviceContent: { padding: 16, gap: 14 },
  serviceRow: { flexDirection: 'row', gap: 12 },
  serviceIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  serviceName: { fontSize: 15, fontWeight: '600' },
  serviceDesc: { fontSize: 12, marginTop: 4 },
  metaRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, maxWidth: 120 },
  costRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 12 },
  costLabel: { fontSize: 11 },
  costValue: { fontSize: 18, fontWeight: '700' },
});
