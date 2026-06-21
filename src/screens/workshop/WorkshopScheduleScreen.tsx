import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { InputField } from '../../components/InputField';
import { Button } from '../../components/Button';
import { getMyWorkshop, updateWorkshopSchedule } from '../../services/api';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };

export function WorkshopScheduleScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const [schedule, setSchedule] = useState({
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    openTime: '09:00', closeTime: '18:00', breakStart: '13:00', breakEnd: '14:00',
    slotDuration: 30, maxDailyBookings: 20,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSchedule = useCallback(async () => {
    const res = await getMyWorkshop();
    if (res.success && res.data?.workshop?.schedule) {
      const s = res.data.workshop.schedule;
      setSchedule({
        workingDays: s.workingDays || schedule.workingDays,
        openTime: s.openTime || '09:00', closeTime: s.closeTime || '18:00',
        breakStart: s.breakStart || '13:00', breakEnd: s.breakEnd || '14:00',
        slotDuration: s.slotDuration || 30, maxDailyBookings: s.maxDailyBookings || 20,
      });
    }
  }, []);

  useEffect(() => { loadSchedule(); }, [loadSchedule]);
  const onRefresh = async () => { setRefreshing(true); await loadSchedule(); setRefreshing(false); };

  const toggleDay = (day: string) => {
    setSchedule(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day) ? prev.workingDays.filter(d => d !== day) : [...prev.workingDays, day],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await updateWorkshopSchedule(schedule);
    setSaving(false);
    if (res.success) Alert.alert('Success', 'Schedule updated');
    else Alert.alert('Error', res.error || 'Failed to update');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Schedule</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Working Days</Text>
        <View style={styles.daysGrid}>
          {DAYS.map(d => (
            <TouchableOpacity key={d} style={[styles.dayCard, { backgroundColor: schedule.workingDays.includes(d) ? `${accent.primary}20` : colors.card, borderColor: schedule.workingDays.includes(d) ? accent.primary : colors.cardBorder }]} onPress={() => toggleDay(d)}>
              <Ionicons name={schedule.workingDays.includes(d) ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={schedule.workingDays.includes(d) ? accent.primary : colors.textMuted} />
              <Text style={{ color: schedule.workingDays.includes(d) ? colors.text : colors.textMuted, fontWeight: '600', fontSize: 14 }}>{DAY_LABELS[d]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Working Hours</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="Opening Time" placeholder="09:00" value={schedule.openTime} onChangeText={v => setSchedule(p => ({ ...p, openTime: v }))} icon={<Ionicons name="sunny-outline" size={18} color={accent.warning} />} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Closing Time" placeholder="18:00" value={schedule.closeTime} onChangeText={v => setSchedule(p => ({ ...p, closeTime: v }))} icon={<Ionicons name="moon-outline" size={18} color={accent.violet} />} />
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Break Time</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="Break Start" placeholder="13:00" value={schedule.breakStart} onChangeText={v => setSchedule(p => ({ ...p, breakStart: v }))} icon={<Ionicons name="cafe-outline" size={18} color={accent.orange} />} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Break End" placeholder="14:00" value={schedule.breakEnd} onChangeText={v => setSchedule(p => ({ ...p, breakEnd: v }))} icon={<Ionicons name="cafe-outline" size={18} color={accent.orange} />} />
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Booking Settings</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="Slot Duration (min)" placeholder="30" value={String(schedule.slotDuration)} onChangeText={v => setSchedule(p => ({ ...p, slotDuration: parseInt(v) || 30 }))} keyboardType="numeric" icon={<Ionicons name="time-outline" size={18} color={accent.cyan} />} />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Max Bookings/Day" placeholder="20" value={String(schedule.maxDailyBookings)} onChangeText={v => setSchedule(p => ({ ...p, maxDailyBookings: parseInt(v) || 20 }))} keyboardType="numeric" icon={<Ionicons name="people-outline" size={18} color={accent.blue} />} />
            </View>
          </View>
        </View>

        <View style={{ marginTop: 20 }}>
          <Button title={saving ? 'Saving...' : 'Save Schedule'} onPress={handleSave} loading={saving} fullWidth size="lg" />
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
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  daysGrid: { gap: 6 },
  dayCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, borderWidth: 1 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1 },
  row: { flexDirection: 'row', gap: 12 },
});
