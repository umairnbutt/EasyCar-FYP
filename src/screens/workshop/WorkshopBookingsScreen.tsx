import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert, TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { getWorkshopBookings, updateWorkshopBookingStatus } from '../../services/api';

const TABS = ['all', 'pending', 'accepted', 'completed', 'rejected'];

export function WorkshopBookingsScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [tab, setTab] = useState('all');
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadBookings = useCallback(async () => {
    try {
      const res = await getWorkshopBookings(tab === 'all' ? '' : tab);
      if (res.success) setBookings(res.data?.bookings || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [tab]);

  useEffect(() => { setLoading(true); loadBookings(); }, [loadBookings]);

  const onRefresh = async () => { setRefreshing(true); await loadBookings(); setRefreshing(false); };

  const handleAction = async (bookingId: string, status: string) => {
    const labels: Record<string, string> = { accepted: 'Accept', rejected: 'Reject', completed: 'Complete' };
    Alert.alert(`${labels[status]} Booking?`, `Are you sure you want to ${labels[status].toLowerCase()} this booking?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: labels[status], onPress: async () => {
          const res = await updateWorkshopBookingStatus(bookingId, status);
          if (res.success) {
            Alert.alert('Success', `Booking ${status}`);
            loadBookings();
          } else {
            Alert.alert('Error', res.error || 'Failed');
          }
        },
      },
    ]);
  };

  const statusColor = (s: string) => {
    const map: Record<string, string> = { pending: accent.warning, accepted: accent.blue, completed: accent.emerald, rejected: accent.red, cancelled: '#888' };
    return map[s] || accent.primary;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Bookings</Text>
        <TouchableOpacity onPress={onRefresh}><Ionicons name="refresh" size={22} color={colors.textAccent} /></TouchableOpacity>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabsContainer}>
        {TABS.map(t => (
          <TouchableOpacity key={t} style={[styles.tab, { backgroundColor: tab === t ? accent.primary : colors.card, borderColor: tab === t ? accent.primary : colors.cardBorder }]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, { color: tab === t ? '#fff' : colors.text }]}>{t === 'all' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}
      >
        {bookings.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, marginTop: 8, fontSize: 15 }}>No {tab === 'all' ? '' : tab} bookings</Text>
          </View>
        ) : (
          bookings.map((b: any) => (
            <View key={b._id} style={[styles.bookingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={styles.bookingHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceName, { color: colors.text }]}>{b.serviceType}</Text>
                  <Text style={{ color: colors.textAccent, fontSize: 13, fontWeight: '600' }}>₨ {b.cost || b.price || 0}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: `${statusColor(b.status)}20` }]}>
                  <Text style={[styles.statusText, { color: statusColor(b.status) }]}>{b.status}</Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons name="person-outline" size={14} color={colors.textMuted} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{b.userId?.name || 'Customer'}</Text>
                  {b.isRepeatCustomer && (
                    <View style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                      <Text style={{ color: accent.blue || '#3b82f6', fontSize: 10, fontWeight: '700' }}>Loyal</Text>
                    </View>
                  )}
                </View>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="call-outline" size={14} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{b.userId?.phone || b.userId?.email || 'N/A'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  {b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'N/A'} {b.scheduledSlot ? `at ${b.scheduledSlot}` : ''}
                </Text>
              </View>
              {b.notes ? (
                <View style={styles.detailRow}>
                  <Ionicons name="chatbubble-outline" size={14} color={colors.textMuted} />
                  <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1 }}>{b.notes}</Text>
                </View>
              ) : null}

              {/* Action Buttons */}
              {b.status === 'pending' && (
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: accent.emerald }]} onPress={() => handleAction(b._id, 'accepted')}>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={styles.actionBtnText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: accent.red }]} onPress={() => handleAction(b._id, 'rejected')}>
                    <Ionicons name="close" size={16} color="#fff" />
                    <Text style={styles.actionBtnText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
              {b.status === 'accepted' && (
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: accent.primary }]} onPress={() => handleAction(b._id, 'completed')}>
                    <Ionicons name="checkmark-done" size={16} color="#fff" />
                    <Text style={styles.actionBtnText}>Mark Completed</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingBottom: 12, paddingHorizontal: 16, borderBottomWidth: 1, gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  tabsScroll: { maxHeight: 50 },
  tabsContainer: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  tabText: { fontSize: 13, fontWeight: '600' },
  listContent: { padding: 16, gap: 10 },
  emptyCard: { padding: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  bookingCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  bookingHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  serviceName: { fontSize: 16, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
