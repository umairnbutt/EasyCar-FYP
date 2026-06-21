import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';
import { useAuth } from '../context/AuthContext';

export function SignupScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const { signUp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    carMake: '',
    carModel: '',
    carYear: '',
    password: '',
  });

  const update = (field: string, value: string) =>
    setFormData((p) => ({ ...p, [field]: value }));

  const handleSignup = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim() || !formData.password) {
      Alert.alert('Missing Fields', 'Please fill in all required fields');
      return;
    }
    if (!formData.email.includes('@') || !formData.email.includes('.')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }
    if (formData.password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters');
      return;
    }
    if (!/[A-Z]/.test(formData.password)) {
      Alert.alert('Weak Password', 'Password must contain at least one uppercase letter');
      return;
    }
    if (!/[0-9]/.test(formData.password)) {
      Alert.alert('Weak Password', 'Password must contain at least one number');
      return;
    }

    setIsLoading(true);
    try {
      const result = await signUp({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        carMake: formData.carMake.trim(),
        carModel: formData.carModel.trim(),
        carYear: formData.carYear.trim(),
      });

      if (result.success) {
        // Navigation handled automatically by AppNavigator (auth state change)
        console.log('[Auth] Signup success — navigating to main app');
      } else {
        Alert.alert('Registration Failed', result.error || 'Could not create account');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient colors={[colors.authGradientStart, colors.authGradientMid, colors.authGradientEnd]} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Logo */}
          <View style={styles.logoContainer}>
            <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.logoBox}>
              <Ionicons name="car-sport" size={36} color="#fff" />
            </LinearGradient>
            <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: colors.authSubtext }]}>Join the smart car revolution</Text>
          </View>

          <Card style={{ backgroundColor: colors.authCard, borderColor: colors.authCardBorder }}>
            <View style={styles.formContent}>
              <InputField
                label="Full Name"
                placeholder="Enter your full name"
                value={formData.name}
                onChangeText={(v) => update('name', v)}
                icon={<Ionicons name="person-outline" size={20} color={colors.textAccent} />}
              />
              <InputField
                label="Email Address"
                placeholder="Enter your email address"
                value={formData.email}
                onChangeText={(v) => update('email', v)}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={<Ionicons name="mail-outline" size={20} color={colors.textAccent} />}
              />
              <InputField
                label="Phone Number"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChangeText={(v) => update('phone', v)}
                keyboardType="phone-pad"
                icon={<Ionicons name="call-outline" size={20} color={colors.textAccent} />}
              />

              <Text style={[styles.sectionLabel, { color: colors.text }]}>Car Details (Optional)</Text>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <InputField
                    placeholder="Make (e.g. Toyota)"
                    value={formData.carMake}
                    onChangeText={(v) => update('carMake', v)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <InputField
                    placeholder="Model (e.g. Corolla)"
                    value={formData.carModel}
                    onChangeText={(v) => update('carModel', v)}
                  />
                </View>
              </View>
              <InputField
                placeholder="Year (e.g. 2020)"
                value={formData.carYear}
                onChangeText={(v) => update('carYear', v)}
                keyboardType="numeric"
              />

              <View>
                <InputField
                  label="Password"
                  placeholder="Create a strong password"
                  value={formData.password}
                  onChangeText={(v) => update('password', v)}
                  secureTextEntry={!showPassword}
                  icon={<Ionicons name="lock-closed-outline" size={20} color={colors.textAccent} />}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={colors.textAccent}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.passwordHint, { color: colors.textMuted }]}>
                Must be 6+ characters with uppercase letter and number
              </Text>

              <Text style={[styles.terms, { color: colors.authSubtext }]}>
                By signing up, you agree to our{' '}
                <Text style={{ color: colors.textAccent }}>Terms of Service</Text> and{' '}
                <Text style={{ color: colors.textAccent }}>Privacy Policy</Text>
              </Text>

              <Button
                title={isLoading ? 'Creating Account...' : 'Create Account'}
                onPress={handleSignup}
                loading={isLoading}
                fullWidth
                size="lg"
              />
            </View>
          </Card>

          <View style={styles.loginRow}>
            <Text style={[styles.loginText, { color: colors.authSubtext }]}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={[styles.loginLink, { color: colors.textAccent }]}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 20, paddingTop: 50 },
  logoContainer: { alignItems: 'center', marginBottom: 24, gap: 6 },
  logoBox: {
    width: 64, height: 64, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgb(99, 84, 255)', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
  },
  title: { fontSize: 24, fontWeight: '700', marginTop: 6 },
  subtitle: { fontSize: 14 },
  formContent: { padding: 20, gap: 14 },
  sectionLabel: { fontWeight: '600', fontSize: 14, marginTop: 4 },
  row: { flexDirection: 'row', gap: 12 },
  eyeButton: { position: 'absolute', right: 12, bottom: 12, padding: 4 },
  passwordHint: { fontSize: 11 },
  terms: { fontSize: 12, lineHeight: 18 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20, marginBottom: 30 },
  loginText: { fontSize: 14 },
  loginLink: { fontSize: 14, fontWeight: '600' },
});
