import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { getNotifications, markAllNotificationsRead } from '../../services/api';
import socketService from '../../services/socket';

export function WorkshopNotificationsScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    const res = await getNotifications();
    if (res.success) setNotifications(res.data?.notifications || []);
  }, []);

  useEffect(() => { 
    loadNotifications(); 

    const handleNewNotification = (data: any) => {
      if (data.notification) {
        setNotifications(prev => [data.notification, ...prev]);
      }
    };

    const socket = socketService.getSocket();
    if (socket) {
      socket.on('notification', handleNewNotification);
    }

    return () => {
      if (socket) {
        socket.off('notification', handleNewNotification);
      }
    };
  }, [loadNotifications]);
  
  const onRefresh = async () => { setRefreshing(true); await loadNotifications(); setRefreshing(false); };

  const handleMarkRead = async () => {
    await markAllNotificationsRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const getColors = (severity: string) => {
    switch (severity) {
      case 'critical': return { iconColor: accent.red, bg: `${accent.red}20` };
      case 'warning': return { iconColor: accent.orange, bg: `${accent.orange}20` };
      case 'success': return { iconColor: accent.emerald, bg: `${accent.emerald}20` };
      case 'info': 
      default: return { iconColor: accent.primary, bg: `${accent.primary}20` };
    }
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>
        <TouchableOpacity onPress={handleMarkRead}><Text style={{ color: accent.primary, fontSize: 13, fontWeight: '600' }}>Read all</Text></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.listContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}>
        {notifications.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, marginTop: 8, fontSize: 15 }}>No notifications yet</Text>
          </View>
        ) : (
          notifications.map((n: any) => {
            const { iconColor, bg } = getColors(n.severity || 'info');
            return (
              <View key={n._id} style={[styles.notifCard, { backgroundColor: n.read ? colors.card : `${accent.primary}08`, borderColor: n.read ? colors.cardBorder : `${accent.primary}30` }]}>
                <View style={[styles.notifIcon, { backgroundColor: bg }]}>
                  <Ionicons name={n.icon as any || 'notifications'} size={20} color={iconColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.notifHeader}>
                    <Text style={[styles.notifTitle, { color: colors.text }]}>{n.title}</Text>
                    {!n.read && <View style={[styles.unreadDot, { backgroundColor: accent.primary }]} />}
                  </View>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 18 }}>{n.message}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 4 }}>{timeAgo(n.createdAt)}</Text>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingBottom: 12, paddingHorizontal: 16, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  listContent: { padding: 16, gap: 8 },
  emptyCard: { padding: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  notifCard: { flexDirection: 'row', padding: 14, borderRadius: 12, borderWidth: 1, gap: 12 },
  notifIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  notifHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  notifTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
});
