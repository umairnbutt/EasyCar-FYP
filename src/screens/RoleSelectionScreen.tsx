import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

export function RoleSelectionScreen() {
  const { colors, accent, gradients } = useTheme();
  const { selectUserRole, user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelect = async (role: string) => {
    setSelected(role);
    setIsLoading(true);
    try {
      const result = await selectUserRole(role);
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to set role');
        setSelected(null);
      }
    } catch {
      Alert.alert('Error', 'Something went wrong');
      setSelected(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.authGradientStart, colors.authGradientMid, colors.authGradientEnd]}
      style={styles.container}
    >
      {/* Header */}
      <View style={styles.header}>
        <LinearGradient colors={gradients.primary} style={styles.logoBox}>
          <Ionicons name="car-sport" size={36} color="#fff" />
        </LinearGradient>
        <Text style={[styles.welcome, { color: colors.text }]}>
          Welcome, {user?.name?.split(' ')[0] || 'there'}! 👋
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>How will you use EasyCar?</Text>
        <Text style={[styles.subtitle, { color: colors.authSubtext }]}>
          Choose your role to get started
        </Text>
      </View>

      {/* Role Cards */}
      <View style={styles.cardsContainer}>
        {/* Customer Card */}
        <TouchableOpacity
          style={[
            styles.card,
            { backgroundColor: colors.authCard, borderColor: selected === 'user' ? accent.primary : colors.authCardBorder },
            selected === 'user' && styles.cardSelected,
          ]}
          activeOpacity={0.8}
          onPress={() => handleSelect('user')}
          disabled={isLoading}
        >
          <LinearGradient colors={gradients.cyan} style={styles.cardIcon}>
            <Ionicons name="person" size={32} color="#fff" />
          </LinearGradient>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Customer</Text>
          <Text style={[styles.cardDesc, { color: colors.authSubtext }]}>
            Find workshops, book services, track your vehicle health with AI diagnostics
          </Text>
          <View style={styles.featureList}>
            {['Book Services', 'AI Diagnostics', 'OBD-II Scanner', 'Vehicle Tracking'].map((f) => (
              <View key={f} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={16} color={accent.cyan} />
                <Text style={[styles.featureText, { color: colors.textSecondary }]}>{f}</Text>
              </View>
            ))}
          </View>
          {selected === 'user' && isLoading && (
            <ActivityIndicator size="small" color={accent.primary} style={{ marginTop: 8 }} />
          )}
        </TouchableOpacity>

        {/* Workshop Owner Card */}
        <TouchableOpacity
          style={[
            styles.card,
            { backgroundColor: colors.authCard, borderColor: selected === 'workshop' ? accent.primary : colors.authCardBorder },
            selected === 'workshop' && styles.cardSelected,
          ]}
          activeOpacity={0.8}
          onPress={() => handleSelect('workshop')}
          disabled={isLoading}
        >
          <LinearGradient colors={gradients.orange} style={styles.cardIcon}>
            <Ionicons name="construct" size={32} color="#fff" />
          </LinearGradient>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Workshop Owner</Text>
          <Text style={[styles.cardDesc, { color: colors.authSubtext }]}>
            Manage your workshop, accept bookings, track revenue and grow your business
          </Text>
          <View style={styles.featureList}>
            {['Manage Bookings', 'Service Catalog', 'Revenue Analytics', 'Schedule Control'].map((f) => (
              <View key={f} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={16} color={accent.orange} />
                <Text style={[styles.featureText, { color: colors.textSecondary }]}>{f}</Text>
              </View>
            ))}
          </View>
          {selected === 'workshop' && isLoading && (
            <ActivityIndicator size="small" color={accent.primary} style={{ marginTop: 8 }} />
          )}
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: { alignItems: 'center', paddingHorizontal: 24, marginBottom: 24 },
  logoBox: {
    width: 64, height: 64, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgb(99, 84, 255)', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
    marginBottom: 16,
  },
  welcome: { fontSize: 16, fontWeight: '500', marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 14, marginTop: 4 },
  cardsContainer: { flex: 1, paddingHorizontal: 20, gap: 16 },
  card: {
    borderRadius: 16, padding: 20, borderWidth: 1.5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 6,
  },
  cardSelected: { borderWidth: 2 },
  cardIcon: {
    width: 56, height: 56, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  cardTitle: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  cardDesc: { fontSize: 13, lineHeight: 18, marginBottom: 12 },
  featureList: { gap: 6 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 13 },
});
