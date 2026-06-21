import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { getWorkshops, getWorkshopSlots, bookService } from '../services/api';

export function ServiceBookingScreen({ route, navigation }: any) {
  const { colors, accent, gradients } = useTheme();

  // State
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [loadingWorkshops, setLoadingWorkshops] = useState(true);

  const [selectedWorkshopId, setSelectedWorkshopId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');

  const [timeSlots, setTimeSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [isBooking, setIsBooking] = useState(false);

  // Generate next 7 days for Date Picker
  const [dates, setDates] = useState<{ dateString: string; displayDay: string; displayDate: string }[]>([]);

  useEffect(() => {
    // Generate dates
    const upcoming = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      upcoming.push({
        dateString: d.toISOString().split('T')[0],
        displayDay: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        displayDate: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        fullDayName: d.toLocaleDateString('en-US', { weekday: 'long' }) // Used for pre-filling
      });
    }
    setDates(upcoming);

    // Check for pre-filled data
    const prefillParams = route?.params || {};
    
    if (prefillParams.prefillDay) {
      // Find the date string for the preferred day in the upcoming week
      const targetDateObj = upcoming.find(d => d.fullDayName === prefillParams.prefillDay);
      if (targetDateObj) setSelectedDate(targetDateObj.dateString);
      else setSelectedDate(upcoming[0].dateString);
    } else {
      setSelectedDate(upcoming[0].dateString);
    }

    // Fetch Workshops
    fetchWorkshops(prefillParams);
  }, []);

  const fetchWorkshops = async (prefillParams: any = {}) => {
    setLoadingWorkshops(true);
    const res = await getWorkshops();
    if (res.success && res.data?.workshops) {
      setWorkshops(res.data.workshops);
      applyPrefill(res.data.workshops, prefillParams);
    } else if (res.success && Array.isArray(res.data)) {
      setWorkshops(res.data);
      applyPrefill(res.data, prefillParams);
    } else {
      setWorkshops([]);
    }
    setLoadingWorkshops(false);
  };

  const applyPrefill = (workshopsData: any[], prefillParams: any) => {
    if (prefillParams.prefillWorkshopId) {
      const w = workshopsData.find((ws: any) => ws._id === prefillParams.prefillWorkshopId);
      if (w) {
        setSelectedWorkshopId(w._id);
        
        // Also prefill service if specified
        if (prefillParams.prefillService && w.services) {
          // prefillService is a string like "Oil Change"
          const s = w.services.find((sv: any) => sv.category === prefillParams.prefillService || sv.description === prefillParams.prefillService);
          if (s) {
            setSelectedServiceId(s._id);
          }
        }
      }
    }
  };

  useEffect(() => {
    if (selectedWorkshopId && selectedDate) {
      fetchSlots();
    } else {
      setTimeSlots([]);
      setSelectedTime('');
    }
  }, [selectedWorkshopId, selectedDate]);

  const fetchSlots = async () => {
    setLoadingSlots(true);
    setSelectedTime('');
    const res = await getWorkshopSlots(selectedWorkshopId, selectedDate);
    if (res.success && res.data?.slots) {
      setTimeSlots(res.data.slots);
      
      // Auto-select preferred slot if passed
      const prefillParams = route?.params || {};
      if (prefillParams.prefillSlot) {
        const slotMatch = res.data.slots.find((s: any) => s.time === prefillParams.prefillSlot && s.available);
        if (slotMatch) setSelectedTime(slotMatch.time);
      }
    } else {
      setTimeSlots([]);
    }
    setLoadingSlots(false);
  };

  const selectedWorkshop = workshops.find(w => w._id === selectedWorkshopId);
  const workshopServices = selectedWorkshop?.services || [];
  const selectedService = workshopServices.find((s: any) => s._id === selectedServiceId);

  const handleConfirm = async () => {
    if (!selectedWorkshopId || !selectedServiceId || !selectedDate || !selectedTime) {
      Alert.alert('Error', 'Please complete all booking details');
      return;
    }

    setIsBooking(true);
    try {
      const response = await bookService({
        workshopId: selectedWorkshopId,
        serviceId: selectedServiceId,
        serviceType: selectedService.category || 'custom',
        scheduledDate: selectedDate,
        timeSlot: selectedTime,
        notes,
      });

      if (response.success) {
        Alert.alert('Success', `Booking confirmed!\n${selectedService.name} at ${selectedWorkshop.name}\nOn ${selectedDate} at ${selectedTime}`);
        navigation.goBack();
      } else {
        Alert.alert('Error', response.error || 'Booking failed. Please try again.');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  // Helper for gradient mapping
  const getGradientForCategory = (cat: string) => {
    if (cat === 'oil_change') return gradients.cyan;
    if (cat === 'engine_diagnostics') return gradients.violet;
    if (cat === 'tire_service') return gradients.orange;
    if (cat === 'car_wash' || cat === 'ac_repair') return gradients.blue;
    return gradients.lime;
  };

  const getIconForCategory = (cat: string) => {
    if (cat === 'oil_change') return 'water';
    if (cat === 'engine_diagnostics') return 'speedometer';
    if (cat === 'tire_service') return 'disc';
    if (cat === 'ac_repair') return 'snow';
    if (cat === 'brake_service') return 'warning';
    return 'build';
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Book Service</Text>
              <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Schedule an Appointment</Text>
            </View>
          </View>
        </View>

        {loadingWorkshops ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={accent.primary} />
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            
            {/* 1. Service Centers (Workshops) */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>1. Select Workshop</Text>
            {workshops.map((workshop) => (
              <TouchableOpacity key={workshop._id} activeOpacity={0.8} onPress={() => { setSelectedWorkshopId(workshop._id); setSelectedServiceId(''); }}>
                <Card style={selectedWorkshopId === workshop._id ? styles.selectedCard : {}}>
                  <View style={styles.centerContent}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.serviceNameRow}>
                        <Text style={[styles.serviceName, { color: colors.text }]}>{workshop.name}</Text>
                        {selectedWorkshopId === workshop._id && <Ionicons name="checkmark-circle" size={18} color={colors.textAccent} />}
                      </View>
                      <View style={styles.metaItem}>
                        <Ionicons name="location-outline" size={14} color={colors.textAccent} />
                        <Text style={[styles.centerLocation, { color: colors.textAccent }]}>{workshop.address || workshop.city}</Text>
                      </View>
                    </View>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={14} color={accent.yellow} />
                      <Text style={[styles.ratingText, { color: colors.text }]}>{workshop.rating || 'New'}</Text>
                      {workshop.totalRatings > 0 && <Text style={[styles.reviewsText, { color: colors.textSecondary }]}>({workshop.totalRatings})</Text>}
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}

            {/* 2. Services */}
            {selectedWorkshopId !== '' && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>2. Select Service</Text>
                {workshopServices.length === 0 ? (
                  <Text style={{ color: colors.textSecondary, padding: 8 }}>This workshop has not added any services yet.</Text>
                ) : (
                  workshopServices.map((service: any) => (
                    <TouchableOpacity key={service._id} activeOpacity={0.8} onPress={() => setSelectedServiceId(service._id)}>
                      <Card style={selectedServiceId === service._id ? styles.selectedCard : {}}>
                        <View style={styles.serviceContent}>
                          <LinearGradient colors={getGradientForCategory(service.category)} style={styles.serviceIcon}>
                            <Ionicons name={getIconForCategory(service.category) as any} size={24} color="#fff" />
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <View style={styles.serviceNameRow}>
                              <Text style={[styles.serviceName, { color: colors.text }]}>{service.name}</Text>
                              {selectedServiceId === service._id && <Ionicons name="checkmark-circle" size={20} color={colors.textAccent} />}
                            </View>
                            {service.description ? <Text style={[styles.serviceDesc, { color: colors.textAccent }]}>{service.description}</Text> : null}
                            <View style={styles.serviceMetaRow}>
                              <View style={styles.metaItem}>
                                <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{service.estimatedDuration} min</Text>
                              </View>
                              <Text style={[styles.servicePrice, { color: colors.text }]}>Rs {service.price}</Text>
                            </View>
                          </View>
                        </View>
                      </Card>
                    </TouchableOpacity>
                  ))
                )}
              </>
            )}

            {/* 3. Date & Time */}
            {selectedServiceId !== '' && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>3. Select Date</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
                  {dates.map((d) => (
                    <TouchableOpacity key={d.dateString} activeOpacity={0.8} onPress={() => setSelectedDate(d.dateString)}
                      style={[styles.dateBox, { backgroundColor: colors.surface, borderColor: colors.cardBorder }, selectedDate === d.dateString && { borderColor: 'rgba(59,130,246,0.5)', backgroundColor: 'rgba(59,130,246,0.1)', borderWidth: 2 }]}>
                      <Text style={[styles.dateDay, { color: selectedDate === d.dateString ? colors.text : colors.textSecondary }]}>{d.displayDay}</Text>
                      <Text style={[styles.dateDate, { color: selectedDate === d.dateString ? colors.text : colors.textAccent }]}>{d.displayDate}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 12 }]}>4. Select Time</Text>
                <Card>
                  {loadingSlots ? (
                    <ActivityIndicator size="small" color={accent.primary} style={{ padding: 20 }} />
                  ) : timeSlots.length === 0 ? (
                    <Text style={{ color: colors.textSecondary, textAlign: 'center', padding: 20 }}>No slots available for this date.</Text>
                  ) : (
                    <View style={styles.timeGrid}>
                      {timeSlots.map((slot) => (
                        <TouchableOpacity key={slot.time} activeOpacity={0.7} 
                          onPress={() => {
                            if (slot.available) setSelectedTime(slot.time);
                          }}
                          style={[
                            styles.timeSlot, 
                            { borderColor: colors.cardBorder, backgroundColor: colors.surface }, 
                            selectedTime === slot.time && styles.selectedTimeSlot,
                            !slot.available && { opacity: 0.5, backgroundColor: 'rgba(0,0,0,0.1)' }
                          ]}>
                          <Text style={[
                            styles.timeText, 
                            { color: colors.textSecondary }, 
                            selectedTime === slot.time && { color: colors.text, fontWeight: '600' },
                            !slot.available && { textDecorationLine: 'line-through' }
                          ]}>{slot.time}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </Card>
              </>
            )}

            {/* 5. Notes & Confirm */}
            {selectedTime !== '' && (
              <>
                <Card>
                  <View style={styles.notesContent}>
                    <Text style={[styles.notesLabel, { color: colors.text }]}>Additional Notes (Optional)</Text>
                    <TextInput
                      style={[styles.notesInput, { backgroundColor: colors.surface, borderColor: colors.cardBorder, color: colors.text }]}
                      placeholder="Any specific requirements..."
                      placeholderTextColor={colors.textMuted}
                      value={notes}
                      onChangeText={setNotes}
                      multiline
                      numberOfLines={3}
                    />
                    <View style={[styles.priceSection, { borderTopColor: colors.cardBorder }]}>
                      <View style={styles.priceRow}>
                        <Text style={[styles.priceLabel, { color: colors.textAccent }]}>Service Fee</Text>
                        <Text style={[styles.priceValue, { color: colors.text }]}>Rs {selectedService?.price}</Text>
                      </View>
                      <View style={[styles.priceRow, styles.totalRow, { borderTopColor: colors.cardBorder }]}>
                        <Text style={[styles.totalLabel, { color: colors.text }]}>Total</Text>
                        <Text style={[styles.totalValue, { color: colors.text }]}>Rs {selectedService?.price}</Text>
                      </View>
                    </View>
                    <Button title={isBooking ? 'Confirming...' : 'Confirm Booking'} onPress={handleConfirm} loading={isBooking} fullWidth size="lg" />
                  </View>
                </Card>
              </>
            )}
            <View style={{ height: 30 }} />
          </ScrollView>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12 },
  scrollContent: { padding: 16, gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '600', marginTop: 8 },
  selectedCard: { borderColor: 'rgba(59,130,246,0.5)', borderWidth: 2 },
  serviceContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16 },
  serviceIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  serviceNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  serviceName: { fontSize: 15, fontWeight: '600' },
  serviceDesc: { fontSize: 12, marginTop: 4 },
  serviceMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12 },
  servicePrice: { fontSize: 14, fontWeight: '600' },
  centerContent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  centerLocation: { fontSize: 12 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '600' },
  reviewsText: { fontSize: 12 },
  dateBox: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center', minWidth: 70 },
  dateDay: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  dateDate: { fontSize: 12 },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 },
  timeSlot: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, width: '48%', alignItems: 'center' },
  selectedTimeSlot: { backgroundColor: 'rgba(59,130,246,0.3)', borderColor: 'rgba(96,165,250,0.5)' },
  timeText: { fontSize: 13 },
  notesContent: { padding: 16, gap: 14 },
  notesLabel: { fontSize: 14, fontWeight: '500' },
  notesInput: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 14, textAlignVertical: 'top', minHeight: 80 },
  priceSection: { borderTopWidth: 1, paddingTop: 14, gap: 8 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  priceLabel: { fontSize: 14 },
  priceValue: { fontSize: 14 },
  totalRow: { borderTopWidth: 1, paddingTop: 10 },
  totalLabel: { fontSize: 15, fontWeight: '600' },
  totalValue: { fontSize: 20, fontWeight: '700' },
});
