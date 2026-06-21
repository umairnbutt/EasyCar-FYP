import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Dimensions, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeContext';
import { getWorkshopAnalytics } from '../../services/api';

const { width } = Dimensions.get('window');

export function WorkshopAnalyticsScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [analytics, setAnalytics] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const res = await getWorkshopAnalytics();
    if (res.success) setAnalytics(res.data);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  const onRefresh = async () => { setRefreshing(true); await loadData(); setRefreshing(false); };

  const barMaxWidth = width - 120;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Analytics</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}>
        {/* Revenue Card */}
        <LinearGradient colors={gradients.primary} style={styles.revenueCard}>
          <View style={styles.revenueRow}>
            <View>
              <Text style={styles.revenueLabel}>Total Revenue</Text>
              <Text style={styles.revenueValue}>₨ {(analytics?.revenue || 0).toLocaleString()}</Text>
              <Text style={styles.revenueSubtext}>{analytics?.revenueBookings || 0} completed bookings</Text>
            </View>
            <View style={styles.revenueIcon}>
              <Ionicons name="trending-up" size={32} color="rgba(255,255,255,0.9)" />
            </View>
          </View>
        </LinearGradient>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          {[
            { label: 'Total', value: analytics?.totalBookings || 0, icon: 'calendar', color: accent.blue, gradient: gradients.cyan },
            { label: 'Completed', value: analytics?.completedBookings || 0, icon: 'checkmark-circle', color: accent.emerald, gradient: gradients.lime },
            { label: 'Pending', value: analytics?.pendingBookings || 0, icon: 'time', color: accent.warning, gradient: gradients.orange },
            { label: 'Rate', value: `${analytics?.completionRate || 0}%`, icon: 'analytics', color: accent.primary, gradient: gradients.violet },
          ].map(s => (
            <View key={s.label} style={[styles.quickCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <LinearGradient colors={s.gradient} style={styles.quickIcon}>
                <Ionicons name={s.icon as any} size={18} color="#fff" />
              </LinearGradient>
              <Text style={[styles.quickValue, { color: colors.text }]}>{s.value}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Booking Status Distribution */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Booking Status</Text>
          {(analytics?.bookingsByStatus || []).map((s: any) => {
            const total = analytics?.totalBookings || 1;
            const pct = ((s.count / total) * 100).toFixed(0);
            const color = { pending: accent.warning, accepted: accent.blue, completed: accent.emerald, rejected: accent.red, cancelled: '#888' }[s._id as string] || accent.primary;
            return (
              <View key={s._id} style={styles.barRow}>
                <Text style={[styles.barLabel, { color: colors.text }]}>{(s._id || '').charAt(0).toUpperCase() + (s._id || '').slice(1)}</Text>
                <View style={[styles.barTrack, { backgroundColor: `${color}20` }]}>
                  <View style={[styles.barFill, { width: `${Math.max(pct as any, 5)}%`, backgroundColor: color }]} />
                </View>
                <Text style={[styles.barValue, { color }]}>{s.count} ({pct}%)</Text>
              </View>
            );
          })}
        </View>

        {/* Popular Services */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Popular Services</Text>
          {(analytics?.popularServices || []).length === 0 ? (
            <Text style={{ color: colors.textMuted, textAlign: 'center', padding: 20 }}>No data yet</Text>
          ) : (
            (analytics?.popularServices || []).map((s: any, i: number) => {
              const maxCount = analytics?.popularServices?.[0]?.count || 1;
              const pctWidth = (s.count / maxCount) * barMaxWidth;
              return (
                <View key={s._id || i} style={styles.serviceRow}>
                  <View style={styles.serviceRank}>
                    <Text style={[styles.rankNum, { color: i < 3 ? accent.primary : colors.textMuted }]}>#{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.serviceName, { color: colors.text }]}>{s._id}</Text>
                    <View style={[styles.serviceBar, { backgroundColor: `${accent.primary}15` }]}>
                      <LinearGradient colors={gradients.primary} style={[styles.serviceBarFill, { width: Math.max(pctWidth, 20) }]} />
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.serviceCount, { color: colors.text }]}>{s.count}</Text>
                    <Text style={{ color: accent.emerald, fontSize: 11 }}>₨{(s.revenue || 0).toLocaleString()}</Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Rating Card */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Customer Satisfaction</Text>
          <View style={styles.ratingCenter}>
            <Text style={[styles.ratingBig, { color: accent.warning }]}>{analytics?.avgRating?.toFixed(1) || '0.0'}</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(i => (
                <Ionicons key={i} name={i <= Math.round(analytics?.avgRating || 0) ? 'star' : 'star-outline'} size={22} color={accent.warning} />
              ))}
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>{analytics?.totalRatings || 0} reviews</Text>
          </View>
        </View>

        {/* Daily Trends */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>30-Day Trend</Text>
          {(analytics?.bookingTrends || []).length === 0 ? (
            <Text style={{ color: colors.textMuted, textAlign: 'center', padding: 20 }}>No trend data yet</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.trendContainer}>
                {(analytics?.bookingTrends || []).map((t: any, i: number) => {
                  const maxCount = Math.max(...(analytics?.bookingTrends || []).map((x: any) => x.count || 0), 1);
                  const height = Math.max(((t.count / maxCount) * 80), 4);
                  return (
                    <View key={i} style={styles.trendBar}>
                      <Text style={{ color: colors.textMuted, fontSize: 9 }}>{t.count}</Text>
                      <LinearGradient colors={gradients.primary} style={[styles.trendFill, { height }]} />
                      <Text style={{ color: colors.textMuted, fontSize: 8 }}>{t._id?.slice(5) || ''}</Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingBottom: 12, paddingHorizontal: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  content: { padding: 16 },
  revenueCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  revenueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  revenueLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14 },
  revenueValue: { color: '#fff', fontSize: 32, fontWeight: '800', marginTop: 4 },
  revenueSubtext: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 4 },
  revenueIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  quickStats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  quickCard: { width: (width - 54) / 2, padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  quickIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  quickValue: { fontSize: 20, fontWeight: '700' },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  barLabel: { width: 70, fontSize: 12, fontWeight: '600' },
  barTrack: { flex: 1, height: 16, borderRadius: 8, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 8 },
  barValue: { fontSize: 12, fontWeight: '600', width: 60, textAlign: 'right' },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  serviceRank: { width: 28, alignItems: 'center' },
  rankNum: { fontSize: 14, fontWeight: '700' },
  serviceName: { fontSize: 13, fontWeight: '600', marginBottom: 4 },
  serviceBar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  serviceBarFill: { height: '100%', borderRadius: 4 },
  serviceCount: { fontSize: 15, fontWeight: '700' },
  ratingCenter: { alignItems: 'center', paddingVertical: 8 },
  ratingBig: { fontSize: 48, fontWeight: '800' },
  starsRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  trendContainer: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingVertical: 8 },
  trendBar: { alignItems: 'center', gap: 2, width: 24 },
  trendFill: { width: 16, borderRadius: 4 },
});
