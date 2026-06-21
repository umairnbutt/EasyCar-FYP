import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { InputField } from '../../components/InputField';
import { Button } from '../../components/Button';
import { setupWorkshop } from '../../services/api';

const STEPS = ['Info', 'Location', 'Services', 'Timing', 'Review'];
const SERVICE_PRESETS = [
  { name: 'Oil Change', category: 'oil_change', price: 2500, duration: 30 },
  { name: 'Engine Diagnostics', category: 'engine_diagnostics', price: 5000, duration: 60 },
  { name: 'Tire Service', category: 'tire_service', price: 3000, duration: 45 },
  { name: 'AC Repair', category: 'ac_repair', price: 8000, duration: 90 },
  { name: 'Brake Service', category: 'brake_service', price: 6000, duration: 60 },
  { name: 'General Maintenance', category: 'general_maintenance', price: 4000, duration: 45 },
  { name: 'Body Work', category: 'body_work', price: 15000, duration: 180 },
  { name: 'Electrical', category: 'electrical', price: 5000, duration: 60 },
];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };

export function WorkshopSetupScreen() {
  const { colors, accent, gradients } = useTheme();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [info, setInfo] = useState({ name: '', description: '', experience: '', phone: '' });
  const [location, setLocation] = useState({ address: '', city: '', latitude: '31.5204', longitude: '74.3587' });
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [customService, setCustomService] = useState({ name: '', price: '' });
  const [customServices, setCustomServices] = useState<any[]>([]);
  const [schedule, setSchedule] = useState({
    workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    openTime: '09:00', closeTime: '18:00', breakStart: '13:00', breakEnd: '14:00',
    slotDuration: 30, maxDailyBookings: 20,
  });

  const toggleDay = (day: string) => {
    setSchedule(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter(d => d !== day)
        : [...prev.workingDays, day],
    }));
  };

  const toggleService = (idx: number) => {
    setSelectedServices(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]);
  };

  const addCustom = () => {
    if (!customService.name || !customService.price) return;
    setCustomServices(prev => [...prev, { name: customService.name, price: parseInt(customService.price), category: 'custom', estimatedDuration: 30 }]);
    setCustomService({ name: '', price: '' });
  };

  const canNext = () => {
    if (step === 0) return info.name && info.phone;
    if (step === 1) return location.address && location.city;
    if (step === 2) return selectedServices.length > 0 || customServices.length > 0;
    return true;
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const services = [
        ...selectedServices.map(i => ({
          name: SERVICE_PRESETS[i].name,
          price: SERVICE_PRESETS[i].price,
          estimatedDuration: SERVICE_PRESETS[i].duration,
          category: SERVICE_PRESETS[i].category,
          isAvailable: true, description: '',
        })),
        ...customServices.map(s => ({ ...s, isAvailable: true, description: '' })),
      ];

      const result = await setupWorkshop({
        ...info, ...location, services, schedule,
      });

      if (result.success) {
        await refreshUser();
        Alert.alert('Success! 🎉', 'Your workshop is now live!');
      } else {
        Alert.alert('Error', result.error || 'Failed to create workshop');
      }
    } catch {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (step) {
      case 0: return (
        <View style={styles.stepContent}>
          <Text style={[styles.stepTitle, { color: colors.text }]}>Workshop Information</Text>
          <Text style={[styles.stepDesc, { color: colors.authSubtext }]}>Tell us about your workshop</Text>
          <InputField label="Workshop Name *" placeholder="e.g. AutoCare Pro" value={info.name} onChangeText={v => setInfo(p => ({ ...p, name: v }))} icon={<Ionicons name="business-outline" size={20} color={colors.textAccent} />} />
          <InputField label="Description" placeholder="Brief description of your workshop" value={info.description} onChangeText={v => setInfo(p => ({ ...p, description: v }))} icon={<Ionicons name="document-text-outline" size={20} color={colors.textAccent} />} />
          <InputField label="Experience" placeholder="e.g. 5 years" value={info.experience} onChangeText={v => setInfo(p => ({ ...p, experience: v }))} icon={<Ionicons name="trophy-outline" size={20} color={colors.textAccent} />} />
          <InputField label="Phone Number *" placeholder="+92 300 1234567" value={info.phone} onChangeText={v => setInfo(p => ({ ...p, phone: v }))} keyboardType="phone-pad" icon={<Ionicons name="call-outline" size={20} color={colors.textAccent} />} />
        </View>
      );
      case 1: return (
        <View style={styles.stepContent}>
          <Text style={[styles.stepTitle, { color: colors.text }]}>Location</Text>
          <Text style={[styles.stepDesc, { color: colors.authSubtext }]}>Where is your workshop located?</Text>
          <InputField label="Address *" placeholder="Street address" value={location.address} onChangeText={v => setLocation(p => ({ ...p, address: v }))} icon={<Ionicons name="location-outline" size={20} color={colors.textAccent} />} />
          <InputField label="City *" placeholder="e.g. Lahore" value={location.city} onChangeText={v => setLocation(p => ({ ...p, city: v }))} icon={<Ionicons name="map-outline" size={20} color={colors.textAccent} />} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}><InputField label="Latitude" placeholder="31.5204" value={location.latitude} onChangeText={v => setLocation(p => ({ ...p, latitude: v }))} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><InputField label="Longitude" placeholder="74.3587" value={location.longitude} onChangeText={v => setLocation(p => ({ ...p, longitude: v }))} keyboardType="numeric" /></View>
          </View>
        </View>
      );
      case 2: return (
        <View style={styles.stepContent}>
          <Text style={[styles.stepTitle, { color: colors.text }]}>Services</Text>
          <Text style={[styles.stepDesc, { color: colors.authSubtext }]}>Select services you offer</Text>
          <View style={styles.servicesGrid}>
            {SERVICE_PRESETS.map((svc, i) => (
              <TouchableOpacity key={i} style={[styles.serviceChip, { backgroundColor: selectedServices.includes(i) ? accent.primary : colors.card, borderColor: selectedServices.includes(i) ? accent.primary : colors.cardBorder }]} onPress={() => toggleService(i)}>
                <Text style={[styles.serviceChipText, { color: selectedServices.includes(i) ? '#fff' : colors.text }]}>{svc.name}</Text>
                <Text style={[styles.servicePrice, { color: selectedServices.includes(i) ? 'rgba(255,255,255,0.8)' : colors.textMuted }]}>PKR {svc.price}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.customLabel, { color: colors.text }]}>Add Custom Service</Text>
          <View style={styles.row}>
            <View style={{ flex: 2 }}><InputField placeholder="Service name" value={customService.name} onChangeText={v => setCustomService(p => ({ ...p, name: v }))} /></View>
            <View style={{ flex: 1 }}><InputField placeholder="Price" value={customService.price} onChangeText={v => setCustomService(p => ({ ...p, price: v }))} keyboardType="numeric" /></View>
            <TouchableOpacity style={[styles.addBtn, { backgroundColor: accent.primary }]} onPress={addCustom}><Ionicons name="add" size={22} color="#fff" /></TouchableOpacity>
          </View>
          {customServices.map((s, i) => (
            <View key={i} style={[styles.customItem, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={{ color: colors.text, flex: 1 }}>{s.name}</Text>
              <Text style={{ color: accent.emerald }}>PKR {s.price}</Text>
              <TouchableOpacity onPress={() => setCustomServices(p => p.filter((_, j) => j !== i))}><Ionicons name="close-circle" size={20} color={accent.red} /></TouchableOpacity>
            </View>
          ))}
        </View>
      );
      case 3: return (
        <View style={styles.stepContent}>
          <Text style={[styles.stepTitle, { color: colors.text }]}>Working Hours</Text>
          <Text style={[styles.stepDesc, { color: colors.authSubtext }]}>Set your availability</Text>
          <Text style={[styles.label, { color: colors.text }]}>Working Days</Text>
          <View style={styles.daysRow}>
            {DAYS.map(d => (
              <TouchableOpacity key={d} style={[styles.dayChip, { backgroundColor: schedule.workingDays.includes(d) ? accent.primary : colors.card, borderColor: schedule.workingDays.includes(d) ? accent.primary : colors.cardBorder }]} onPress={() => toggleDay(d)}>
                <Text style={{ color: schedule.workingDays.includes(d) ? '#fff' : colors.text, fontSize: 12, fontWeight: '600' }}>{DAY_LABELS[d]}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}><InputField label="Open" placeholder="09:00" value={schedule.openTime} onChangeText={v => setSchedule(p => ({ ...p, openTime: v }))} /></View>
            <View style={{ flex: 1 }}><InputField label="Close" placeholder="18:00" value={schedule.closeTime} onChangeText={v => setSchedule(p => ({ ...p, closeTime: v }))} /></View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}><InputField label="Break Start" placeholder="13:00" value={schedule.breakStart} onChangeText={v => setSchedule(p => ({ ...p, breakStart: v }))} /></View>
            <View style={{ flex: 1 }}><InputField label="Break End" placeholder="14:00" value={schedule.breakEnd} onChangeText={v => setSchedule(p => ({ ...p, breakEnd: v }))} /></View>
          </View>
          <View style={styles.row}>
            <View style={{ flex: 1 }}><InputField label="Slot (mins)" placeholder="30" value={String(schedule.slotDuration)} onChangeText={v => setSchedule(p => ({ ...p, slotDuration: parseInt(v) || 30 }))} keyboardType="numeric" /></View>
            <View style={{ flex: 1 }}><InputField label="Max/Day" placeholder="20" value={String(schedule.maxDailyBookings)} onChangeText={v => setSchedule(p => ({ ...p, maxDailyBookings: parseInt(v) || 20 }))} keyboardType="numeric" /></View>
          </View>
        </View>
      );
      case 4: return (
        <View style={styles.stepContent}>
          <Text style={[styles.stepTitle, { color: colors.text }]}>Review & Launch 🚀</Text>
          <Text style={[styles.stepDesc, { color: colors.authSubtext }]}>Everything looks great!</Text>
          <View style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>Workshop</Text>
            <Text style={[styles.reviewValue, { color: colors.text }]}>{info.name}</Text>
            <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>Location</Text>
            <Text style={[styles.reviewValue, { color: colors.text }]}>{location.address}, {location.city}</Text>
            <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>Services</Text>
            <Text style={[styles.reviewValue, { color: colors.text }]}>{selectedServices.length + customServices.length} services configured</Text>
            <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>Hours</Text>
            <Text style={[styles.reviewValue, { color: colors.text }]}>{schedule.openTime} - {schedule.closeTime}</Text>
            <Text style={[styles.reviewLabel, { color: colors.textMuted }]}>Days</Text>
            <Text style={[styles.reviewValue, { color: colors.text }]}>{schedule.workingDays.map(d => DAY_LABELS[d]).join(', ')}</Text>
          </View>
        </View>
      );
    }
  };

  return (
    <LinearGradient colors={[colors.authGradientStart, colors.authGradientMid, colors.authGradientEnd]} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Progress */}
        <View style={styles.progressContainer}>
          {STEPS.map((s, i) => (
            <View key={s} style={styles.progressItem}>
              <View style={[styles.progressDot, { backgroundColor: i <= step ? accent.primary : colors.cardBorder }]}>
                {i < step ? <Ionicons name="checkmark" size={14} color="#fff" /> : <Text style={{ color: i === step ? '#fff' : colors.textMuted, fontSize: 12, fontWeight: '700' }}>{i + 1}</Text>}
              </View>
              <Text style={{ color: i <= step ? colors.text : colors.textMuted, fontSize: 10, marginTop: 4 }}>{s}</Text>
            </View>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {renderStepContent()}
        </ScrollView>

        {/* Navigation */}
        <View style={[styles.navBar, { borderTopColor: colors.headerBorder }]}>
          {step > 0 && (
            <TouchableOpacity style={[styles.navBtn, { borderColor: colors.cardBorder }]} onPress={() => setStep(s => s - 1)}>
              <Ionicons name="arrow-back" size={20} color={colors.text} />
              <Text style={{ color: colors.text, fontWeight: '600' }}>Back</Text>
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }} />
          {step < 4 ? (
            <TouchableOpacity style={[styles.navBtn, { backgroundColor: canNext() ? accent.primary : colors.cardBorder }]} onPress={() => canNext() && setStep(s => s + 1)} disabled={!canNext()}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Next</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          ) : (
            <Button title={isLoading ? 'Creating...' : 'Launch Workshop 🚀'} onPress={handleSubmit} loading={isLoading} size="lg" />
          )}
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50 },
  progressContainer: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingHorizontal: 20, marginBottom: 8 },
  progressItem: { alignItems: 'center' },
  progressDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20 },
  stepContent: { gap: 14, paddingTop: 8 },
  stepTitle: { fontSize: 22, fontWeight: '700' },
  stepDesc: { fontSize: 14, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-end' },
  label: { fontSize: 14, fontWeight: '600', marginTop: 8 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  serviceChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  serviceChipText: { fontSize: 13, fontWeight: '600' },
  servicePrice: { fontSize: 11, marginTop: 2 },
  customLabel: { fontSize: 14, fontWeight: '600', marginTop: 12 },
  addBtn: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  customItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, marginTop: 6 },
  daysRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  dayChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  reviewCard: { padding: 16, borderRadius: 12, borderWidth: 1, gap: 4 },
  reviewLabel: { fontSize: 12, marginTop: 8 },
  reviewValue: { fontSize: 15, fontWeight: '600' },
  navBar: { flexDirection: 'row', padding: 16, borderTopWidth: 1, alignItems: 'center' },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
});
