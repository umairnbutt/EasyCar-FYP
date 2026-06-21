import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeContext';
import { InputField } from '../../components/InputField';
import { Button } from '../../components/Button';
import { getMyWorkshop, addWorkshopService, updateWorkshopService, deleteWorkshopService } from '../../services/api';

const CATEGORIES = ['oil_change', 'engine_diagnostics', 'tire_service', 'ac_repair', 'brake_service', 'general_maintenance', 'body_work', 'electrical', 'custom'];
const CAT_LABELS: Record<string, string> = { oil_change: 'Oil Change', engine_diagnostics: 'Engine', tire_service: 'Tires', ac_repair: 'AC', brake_service: 'Brakes', general_maintenance: 'Maintenance', body_work: 'Body', electrical: 'Electrical', custom: 'Custom' };

export function WorkshopServicesScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [services, setServices] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', estimatedDuration: '30', category: 'custom' });

  const loadServices = useCallback(async () => {
    const res = await getMyWorkshop();
    if (res.success) setServices(res.data?.workshop?.services || []);
  }, []);

  useEffect(() => { loadServices(); }, [loadServices]);
  const onRefresh = async () => { setRefreshing(true); await loadServices(); setRefreshing(false); };

  const openAdd = () => { setEditId(null); setForm({ name: '', description: '', price: '', estimatedDuration: '30', category: 'custom' }); setShowModal(true); };
  const openEdit = (s: any) => { setEditId(s._id); setForm({ name: s.name, description: s.description || '', price: String(s.price), estimatedDuration: String(s.estimatedDuration || 30), category: s.category || 'custom' }); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name || !form.price) { Alert.alert('Error', 'Name and price required'); return; }
    const data = { name: form.name, description: form.description, price: parseFloat(form.price), estimatedDuration: parseInt(form.estimatedDuration) || 30, category: form.category };
    const res = editId ? await updateWorkshopService(editId, data) : await addWorkshopService(data);
    if (res.success) { setShowModal(false); loadServices(); }
    else Alert.alert('Error', res.error || 'Failed');
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Delete Service', `Remove "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteWorkshopService(id); loadServices(); } },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
        <TouchableOpacity onPress={() => navigation?.goBack?.()} style={styles.backBtn}><Ionicons name="arrow-back" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Services</Text>
        <TouchableOpacity onPress={openAdd} style={[styles.addBtn, { backgroundColor: accent.primary }]}><Ionicons name="add" size={20} color="#fff" /></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.listContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.primary} />}>
        {services.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="construct-outline" size={48} color={colors.textMuted} />
            <Text style={{ color: colors.textMuted, marginTop: 8 }}>No services yet. Tap + to add.</Text>
          </View>
        ) : (
          services.map((s: any) => (
            <View key={s._id} style={[styles.serviceCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={styles.serviceRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.serviceName, { color: colors.text }]}>{s.name}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{CAT_LABELS[s.category] || s.category} • {s.estimatedDuration} min</Text>
                  {s.description ? <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>{s.description}</Text> : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.servicePrice, { color: accent.emerald }]}>₨ {s.price}</Text>
                  <View style={[styles.availBadge, { backgroundColor: s.isAvailable ? `${accent.emerald}20` : `${accent.red}20` }]}>
                    <Text style={{ color: s.isAvailable ? accent.emerald : accent.red, fontSize: 10, fontWeight: '600' }}>{s.isAvailable ? 'Active' : 'Inactive'}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.cardAction} onPress={() => openEdit(s)}><Ionicons name="create-outline" size={18} color={accent.blue} /><Text style={{ color: accent.blue, fontSize: 12 }}>Edit</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cardAction} onPress={() => handleDelete(s._id, s.name)}><Ionicons name="trash-outline" size={18} color={accent.red} /><Text style={{ color: accent.red, fontSize: 12 }}>Delete</Text></TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{editId ? 'Edit' : 'Add'} Service</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            </View>
            <ScrollView style={{ gap: 12 }}>
              <InputField label="Name *" placeholder="Service name" value={form.name} onChangeText={v => setForm(p => ({ ...p, name: v }))} />
              <InputField label="Description" placeholder="Brief description" value={form.description} onChangeText={v => setForm(p => ({ ...p, description: v }))} />
              <View style={styles.row}>
                <View style={{ flex: 1 }}><InputField label="Price (PKR) *" placeholder="0" value={form.price} onChangeText={v => setForm(p => ({ ...p, price: v }))} keyboardType="numeric" /></View>
                <View style={{ flex: 1 }}><InputField label="Duration (min)" placeholder="30" value={form.estimatedDuration} onChangeText={v => setForm(p => ({ ...p, estimatedDuration: v }))} keyboardType="numeric" /></View>
              </View>
              <Text style={[styles.catLabel, { color: colors.text }]}>Category</Text>
              <View style={styles.catsWrap}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity key={c} style={[styles.catChip, { backgroundColor: form.category === c ? accent.primary : colors.card, borderColor: form.category === c ? accent.primary : colors.cardBorder }]} onPress={() => setForm(p => ({ ...p, category: c }))}>
                    <Text style={{ color: form.category === c ? '#fff' : colors.text, fontSize: 12 }}>{CAT_LABELS[c]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Button title={editId ? 'Update Service' : 'Add Service'} onPress={handleSave} fullWidth size="lg" />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 50, paddingBottom: 12, paddingHorizontal: 16, borderBottomWidth: 1, gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
  addBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16, gap: 10 },
  emptyCard: { padding: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  serviceCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  serviceRow: { flexDirection: 'row' },
  serviceName: { fontSize: 16, fontWeight: '700' },
  servicePrice: { fontSize: 18, fontWeight: '700' },
  availBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  cardActions: { flexDirection: 'row', gap: 16, borderTopWidth: 1, borderTopColor: 'rgba(100,100,100,0.2)', paddingTop: 8 },
  cardAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, borderWidth: 1, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12 },
  catLabel: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  catsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
});
