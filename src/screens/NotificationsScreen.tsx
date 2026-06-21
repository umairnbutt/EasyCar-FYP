import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { getNotifications, markAllNotificationsRead, apiRequest, ENDPOINTS } from '../services/api';
import socketService from '../services/socket';

interface Notification {
  _id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  icon: string;
}

export function NotificationsScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await getNotifications();
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const handleNewNotification = (data: any) => {
      if (data.notification) {
        setNotifications(prev => [data.notification, ...prev]);
        setUnreadCount(prev => prev + 1);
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

  const getColors = (severity: string) => {
    switch (severity) {
      case 'critical': return { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', icon: accent.red };
      case 'warning': return { bg: 'rgba(249,115,22,0.1)', border: 'rgba(249,115,22,0.3)', icon: accent.orange };
      case 'success': return { bg: 'rgba(132,204,22,0.1)', border: 'rgba(132,204,22,0.3)', icon: accent.lime };
      case 'info': 
      default: return { bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.3)', icon: colors.textAccent };
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await apiRequest(`${ENDPOINTS.notifications}/${id}/read`, { method: 'PATCH' });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {
      console.error('Failed to mark read', e);
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error('Failed to mark all read', e);
    }
  };

  const deleteNotif = async (id: string) => {
    try {
      await apiRequest(`${ENDPOINTS.notifications}/${id}`, { method: 'DELETE' });
      setNotifications(prev => {
        const notif = prev.find(n => n._id === id);
        if (notif && !notif.read) setUnreadCount(c => Math.max(0, c - 1));
        return prev.filter(n => n._id !== id);
      });
    } catch (e) {
      console.error('Failed to delete', e);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={colors.textSecondary} /></TouchableOpacity>
          <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.headerIcon}><Ionicons name="notifications" size={20} color="#fff" /></LinearGradient>
          <View style={{ flex: 1 }}><Text style={[styles.headerTitle, { color: colors.text }]}>Notifications</Text>{unreadCount > 0 && <Text style={{ color: colors.textAccent, fontSize: 12 }}>{unreadCount} unread</Text>}</View>
        </View>
        
        {notifications.length > 0 && (
          <View style={[styles.actionBar, { borderBottomColor: colors.headerBorder }]}>
            {unreadCount > 0 && <Button title="Mark All Read" onPress={markAllRead} variant="outline" size="sm" icon={<Ionicons name="checkmark-circle" size={14} color={colors.textAccent} />} style={{ flex: 1 }} textStyle={{ color: colors.textAccent }} />}
          </View>
        )}

        {loading ? (
          <View style={styles.emptyState}><ActivityIndicator size="large" color={accent.primary} /></View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {notifications.length === 0 ? (
              <View style={styles.emptyState}><Ionicons name="notifications-off" size={64} color={colors.textMuted} /><Text style={[styles.emptyTitle, { color: colors.text }]}>No Notifications</Text><Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>You're all caught up! Check back later.</Text></View>
            ) : (
              notifications.map(notif => {
                const c = getColors(notif.severity);
                return (
                  <Card key={notif._id} style={{ backgroundColor: c.bg, borderColor: c.border }}>
                    <View style={styles.notifContent}>
                      <View style={[styles.notifIcon, { backgroundColor: c.bg, borderColor: c.border }]}><Ionicons name={notif.icon as any} size={20} color={c.icon} /></View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.notifHeader}>
                          <Text style={[styles.notifTitle, { color: colors.text }]}>{notif.title}</Text>
                          {!notif.read && <View style={[styles.unreadDot, { backgroundColor: colors.textAccent }]} />}
                        </View>
                        <Text style={[styles.notifMessage, { color: colors.textSecondary }]}>{notif.message}</Text>
                        <View style={styles.notifFooter}>
                          <Text style={[styles.notifTime, { color: colors.textMuted }]}>{formatDate(notif.createdAt)}</Text>
                          <View style={styles.notifActions}>
                            {!notif.read && <TouchableOpacity onPress={() => markAsRead(notif._id)} style={styles.notifBtn}><Ionicons name="checkmark" size={14} color={c.icon} /><Text style={[styles.notifBtnText, { color: c.icon }]}>Read</Text></TouchableOpacity>}
                            <TouchableOpacity onPress={() => deleteNotif(notif._id)} style={styles.notifBtn}><Ionicons name="trash-outline" size={14} color={accent.red} /></TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  </Card>
                );
              })
            )}
          </ScrollView>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  actionBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  scrollContent: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyDesc: { fontSize: 13 },
  notifContent: { flexDirection: 'row', gap: 12, padding: 14 },
  notifIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  notifHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  notifTitle: { fontSize: 14, fontWeight: '500' },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  notifMessage: { fontSize: 13, marginTop: 4 },
  notifFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  notifTime: { fontSize: 11 },
  notifActions: { flexDirection: 'row', gap: 10 },
  notifBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  notifBtnText: { fontSize: 12 },
});
