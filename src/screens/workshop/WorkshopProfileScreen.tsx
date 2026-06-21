import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { InputField } from '../../components/InputField';
import { Button } from '../../components/Button';
import { getMyWorkshop, updateMyWorkshop } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export function WorkshopProfileScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const { signOut } = useAuth();
  const [workshop, setWorkshop] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', experience: '', phone: '', address: '', city: '', email: '' });
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    const res = await getMyWorkshop();
    if (res.success && res.data?.workshop) {
      const w = res.data.workshop;
      setWorkshop(w);
      setForm({ name: w.name, description: w.description || '', experience: w.experience || '', phone: w.phone, address: w.address, city: w.city, email: w.email || '' });
    }
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);
  const onRefresh = async () => { setRefreshing(true); await loadProfile(); setRefreshing(false); };

  const handleSave = async () => {
    setSaving(true);
    const res = await updateMyWorkshop(form);
    setSaving(false);
    if (res.success) Alert.alert('Success', 'Profile updated');
    else Alert.alert('Error', res.error || 'Update failed');
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Workshop Profile</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}>
        {/* Stats Summary */}
        {workshop && (
          <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <Ionicons name="star" size={18} color={accent.warning} />
                <Text style={[styles.statValue, { color: colors.text }]}>{workshop.rating?.toFixed(1) || '0.0'}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>{workshop.totalRatings} reviews</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="construct" size={18} color={accent.blue} />
                <Text style={[styles.statValue, { color: colors.text }]}>{workshop.services?.length || 0}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Services</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name={workshop.isActive ? 'checkmark-circle' : 'close-circle'} size={18} color={workshop.isActive ? accent.emerald : accent.red} />
                <Text style={[styles.statValue, { color: colors.text }]}>{workshop.isActive ? 'Active' : 'Inactive'}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Status</Text>
              </View>
            </View>
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Basic Info</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <InputField label="Workshop Name" value={form.name} onChangeText={v => setForm(p => ({ ...p, name: v }))} icon={<Ionicons name="business-outline" size={18} color={accent.primary} />} />
          <InputField label="Description" value={form.description} onChangeText={v => setForm(p => ({ ...p, description: v }))} multiline icon={<Ionicons name="document-text-outline" size={18} color={accent.primary} />} />
          <InputField label="Experience" value={form.experience} onChangeText={v => setForm(p => ({ ...p, experience: v }))} icon={<Ionicons name="trophy-outline" size={18} color={accent.warning} />} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Contact</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <InputField label="Phone" value={form.phone} onChangeText={v => setForm(p => ({ ...p, phone: v }))} keyboardType="phone-pad" icon={<Ionicons name="call-outline" size={18} color={accent.emerald} />} />
          <InputField label="Email" value={form.email} onChangeText={v => setForm(p => ({ ...p, email: v }))} keyboardType="email-address" icon={<Ionicons name="mail-outline" size={18} color={accent.blue} />} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Location</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <InputField label="Address" value={form.address} onChangeText={v => setForm(p => ({ ...p, address: v }))} icon={<Ionicons name="location-outline" size={18} color={accent.red} />} />
          <InputField label="City" value={form.city} onChangeText={v => setForm(p => ({ ...p, city: v }))} icon={<Ionicons name="map-outline" size={18} color={accent.orange} />} />
        </View>

        <View style={{ marginTop: 16, gap: 10 }}>
          <Button title={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} loading={saving} fullWidth size="lg" />
          <TouchableOpacity style={[styles.logoutBtn, { borderColor: accent.red }]} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={accent.red} />
            <Text style={{ color: accent.red, fontWeight: '600' }}>Sign Out</Text>
          </TouchableOpacity>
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
  statsCard: { padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  statRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center', gap: 4 },
  statValue: { fontSize: 18, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1.5 },
});
