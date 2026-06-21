import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { getWorkshopAnalytics, getWorkshopBookings } from '../../services/api';

const { width } = Dimensions.get('window');

export function WorkshopDashboardScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const { user, signOut } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [recentBookings, setRecentBookings] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [analyticsRes, bookingsRes] = await Promise.all([
        getWorkshopAnalytics(),
        getWorkshopBookings(''),
      ]);
      if (analyticsRes.success) setAnalytics(analyticsRes.data);
      if (bookingsRes.success) setRecentBookings(bookingsRes.data?.bookings?.slice(0, 5) || []);
    } catch (e) { console.error('[Dashboard] Load error:', e); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const onRefresh = async () => { setRefreshing(true); await loadData(); setRefreshing(false); };

  const statusColor = (s: string) => {
    const map: Record<string, string> = { pending: accent.warning, accepted: accent.blue, completed: accent.emerald, rejected: accent.red, cancelled: accent.red };
    return map[s] || accent.primary;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient colors={gradients.primary} style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation?.openDrawer?.()} style={styles.menuBtn}>
            <Ionicons name="menu" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome back 👋</Text>
            <Text style={styles.headerName}>{user?.name || 'Workshop Owner'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation?.navigate?.('WorkshopNotifications')}>
            <Ionicons name="notifications-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <LinearGradient colors={gradients.cyan} style={styles.statIcon}>
              <Ionicons name="calendar" size={20} color="#fff" />
            </LinearGradient>
            <Text style={[styles.statValue, { color: colors.text }]}>{analytics?.todayBookings || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Today</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <LinearGradient colors={gradients.orange} style={styles.statIcon}>
              <Ionicons name="time" size={20} color="#fff" />
            </LinearGradient>
            <Text style={[styles.statValue, { color: colors.text }]}>{analytics?.pendingBookings || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Pending</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <LinearGradient colors={gradients.lime} style={styles.statIcon}>
              <Ionicons name="cash" size={20} color="#fff" />
            </LinearGradient>
            <Text style={[styles.statValue, { color: colors.text }]}>₨{((analytics?.revenue || 0) / 1000).toFixed(1)}k</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Revenue</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <LinearGradient colors={gradients.violet} style={styles.statIcon}>
              <Ionicons name="star" size={20} color="#fff" />
            </LinearGradient>
            <Text style={[styles.statValue, { color: colors.text }]}>{analytics?.avgRating?.toFixed(1) || '0.0'}</Text>
            <Text style={[styles.statLabel, { color: colors.textMuted }]}>Rating</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          {[
            { icon: 'list', label: 'Bookings', screen: 'WorkshopBookings', gradient: gradients.cyan },
            { icon: 'construct', label: 'Services', screen: 'WorkshopServices', gradient: gradients.orange },
            { icon: 'time', label: 'Schedule', screen: 'WorkshopSchedule', gradient: gradients.lime },
            { icon: 'bar-chart', label: 'Analytics', screen: 'WorkshopAnalytics', gradient: gradients.violet },
          ].map((a) => (
            <TouchableOpacity key={a.label} style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]} onPress={() => navigation?.navigate?.(a.screen)}>
              <LinearGradient colors={a.gradient} style={styles.actionIcon}>
                <Ionicons name={a.icon as any} size={22} color="#fff" />
              </LinearGradient>
              <Text style={[styles.actionLabel, { color: colors.text }]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overview Cards */}
        <View style={[styles.overviewCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.overviewRow}>
            <Text style={[styles.overviewTitle, { color: colors.text }]}>Performance</Text>
          </View>
          <View style={styles.overviewStats}>
            <View style={styles.overviewStat}>
              <Text style={[styles.overviewValue, { color: accent.emerald }]}>{analytics?.completedBookings || 0}</Text>
              <Text style={[styles.overviewLabel, { color: colors.textMuted }]}>Completed</Text>
            </View>
            <View style={[styles.overviewDivider, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.overviewStat}>
              <Text style={[styles.overviewValue, { color: accent.blue }]}>{analytics?.totalBookings || 0}</Text>
              <Text style={[styles.overviewLabel, { color: colors.textMuted }]}>Total</Text>
            </View>
            <View style={[styles.overviewDivider, { backgroundColor: colors.cardBorder }]} />
            <View style={styles.overviewStat}>
              <Text style={[styles.overviewValue, { color: accent.primary }]}>{analytics?.completionRate || 0}%</Text>
              <Text style={[styles.overviewLabel, { color: colors.textMuted }]}>Rate</Text>
            </View>
          </View>
        </View>

        {/* Recent Bookings */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Bookings</Text>
        {recentBookings.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="calendar-outline" size={40} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, marginTop: 8 }}>No bookings yet</Text>
          </View>
        ) : (
          recentBookings.map((b: any, i: number) => (
            <View key={b._id || i} style={[styles.bookingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={styles.bookingRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.bookingService, { color: colors.text }]}>{b.serviceType}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{b.userId?.name || 'Customer'}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                    {b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString() : ''} {b.scheduledSlot || ''}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: `${statusColor(b.status)}20` }]}>
                  <Text style={[styles.statusText, { color: statusColor(b.status) }]}>{b.status}</Text>
                </View>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  greeting: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  headerName: { color: '#fff', fontSize: 20, fontWeight: '700' },
  content: { flex: 1, paddingHorizontal: 16 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  statCard: { width: (width - 54) / 2, padding: 14, borderRadius: 14, borderWidth: 1, gap: 6 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 22, fontWeight: '700' },
  statLabel: { fontSize: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 10 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionCard: { flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center', gap: 8 },
  actionIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 12, fontWeight: '600' },
  overviewCard: { padding: 16, borderRadius: 14, borderWidth: 1, marginTop: 16 },
  overviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  overviewTitle: { fontSize: 16, fontWeight: '700' },
  overviewStats: { flexDirection: 'row', justifyContent: 'space-around' },
  overviewStat: { alignItems: 'center' },
  overviewValue: { fontSize: 24, fontWeight: '700' },
  overviewLabel: { fontSize: 12, marginTop: 2 },
  overviewDivider: { width: 1, height: 40 },
  emptyCard: { padding: 30, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  bookingCard: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  bookingRow: { flexDirection: 'row', alignItems: 'center' },
  bookingService: { fontSize: 15, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
});
