import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { getFavorites, quickRebook } from '../services/api';

export function FavouritesScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  
  const [favorites, setFavorites] = useState<any[]>([]);
  const [insight, setInsight] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRebooking, setIsRebooking] = useState<string | null>(null);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    setIsLoading(true);
    const res = await getFavorites();
    if (res.success) {
      setFavorites(res.data.favorites);
      setInsight(res.data.insight);
    }
    setIsLoading(false);
  };

  const handleBookAgain = (fav: any) => {
    navigation.navigate('ServiceBooking', {
      prefillWorkshopId: fav.workshopId._id,
      prefillWorkshopName: fav.workshopId.name,
      prefillService: fav.serviceId,
      prefillDay: fav.preferredDay,
      prefillSlot: fav.preferredSlot
    });
  };

  const handleQuickRebook = async (favId: string) => {
    Alert.alert(
      'Quick Rebook',
      'This will instantly book your preferred time slot at this workshop. Proceed?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm Booking', 
          onPress: async () => {
            setIsRebooking(favId);
            const res = await quickRebook(favId);
            setIsRebooking(null);
            
            if (res.success) {
              Alert.alert('Booking Confirmed!', 'Your slot is reserved. The workshop has been notified.', [
                { text: 'View Bookings', onPress: () => navigation.navigate('ServiceHistory') },
                { text: 'OK' }
              ]);
            } else {
              Alert.alert('Slot Unavailable', res.error || 'Your preferred slot is taken.', [
                { text: 'Choose Another Time', onPress: () => handleBookAgain(favorites.find(f => f._id === favId)) },
                { text: 'Cancel', style: 'cancel' }
              ]);
            }
          } 
        }
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Smart Favorites</Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Your frequently used services</Text>
          </View>
          <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.headerIcon}>
            <Ionicons name="sparkles" size={20} color="#fff" />
          </LinearGradient>
        </View>
        
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {isLoading ? (
            <ActivityIndicator size="large" color={accent.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {insight && (
                <View style={[styles.insightCard, { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: 'rgba(59, 130, 246, 0.3)' }]}>
                  <Ionicons name="bulb" size={24} color={accent.blue || '#3b82f6'} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.insightTitle, { color: colors.text }]}>AI Insight</Text>
                    <Text style={[styles.insightText, { color: colors.textSecondary }]}>{insight}</Text>
                  </View>
                </View>
              )}

              {favorites.map(item => (
                <Card key={item._id} style={styles.favCard}>
                  <View style={styles.favHeader}>
                    {item.workshopId.logo ? (
                      <Image source={{ uri: item.workshopId.logo }} style={styles.wsLogo} />
                    ) : (
                      <View style={[styles.wsLogoPlaceholder, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                        <Ionicons name="business" size={20} color={accent.primary} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.wsName, { color: colors.text }]} numberOfLines={1}>
                        {item.workshopId.name}
                        {item.workshopId.isVerified && <Ionicons name="checkmark-circle" size={14} color={accent.primary} />}
                      </Text>
                      <Text style={[styles.serviceName, { color: accent.primary }]}>{item.serviceId}</Text>
                    </View>
                  </View>
                  
                  <View style={[styles.statsRow, { borderTopColor: colors.headerBorder, borderBottomColor: colors.headerBorder }]}>
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: colors.text }]}>{item.bookingCount}</Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Times Booked</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: colors.text }]}>{item.preferredDay || '-'}</Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Usual Day</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                      <Text style={[styles.statValue, { color: colors.text }]}>{item.preferredSlot || '-'}</Text>
                      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Usual Time</Text>
                    </View>
                  </View>
                  
                  <View style={styles.footerRow}>
                    <Text style={[styles.lastVisit, { color: colors.textSecondary }]}>
                      Last Visit: {new Date(item.lastBookingDate).toLocaleDateString()}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Button 
                      title="Book Again" 
                      onPress={() => handleBookAgain(item)} 
                      icon="calendar" 
                      variant="outline"
                      style={{ flex: 1 }} 
                    />
                    <Button 
                      title="Quick Rebook" 
                      onPress={() => handleQuickRebook(item._id)} 
                      icon="flash" 
                      loading={isRebooking === item._id}
                      style={{ flex: 1 }} 
                    />
                  </View>
                </Card>
              ))}

              {favorites.length === 0 && (
                <Card>
                  <View style={styles.emptyState}>
                    <Ionicons name="star-outline" size={48} color={colors.textMuted} />
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>No Smart Favorites Yet</Text>
                    <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                      EasyCar learns your preferences automatically. Book the same service at a workshop twice, and it will appear here for 1-tap rebooking!
                    </Text>
                    <Button 
                      title="Book a Service" 
                      onPress={() => navigation.navigate('Book')} 
                    />
                  </View>
                </Card>
              )}
              <View style={{ height: 30 }} />
            </>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSub: { fontSize: 13 },
  headerIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, gap: 16 },
  
  insightCard: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1 },
  insightTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  insightText: { fontSize: 13, lineHeight: 20 },

  favCard: { padding: 16, gap: 16 },
  favHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  wsLogo: { width: 44, height: 44, borderRadius: 10 },
  wsLogoPlaceholder: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  wsName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  serviceName: { fontSize: 14, fontWeight: '600' },

  statsRow: { flexDirection: 'row', paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1 },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  statLabel: { fontSize: 11 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },

  footerRow: { flexDirection: 'row', justifyContent: 'center' },
  lastVisit: { fontSize: 12 },

  actionRow: { flexDirection: 'row', gap: 12 },
  
  emptyState: { alignItems: 'center', padding: 40, gap: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '600' },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
