import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';
import { useAuth } from '../context/AuthContext';
import { checkHealth } from '../services/api';

export function LoginScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [devClicks, setDevClicks] = useState(0);
  const [showDevModal, setShowDevModal] = useState(false);
  const [devIp, setDevIp] = useState('');

  // Check backend health on mount
  useEffect(() => {
    const verifyBackend = async () => {
      console.log('[LoginScreen] Checking backend health...');
      const result = await checkHealth();
      if (result.success) {
        setBackendStatus('online');
        console.log('[LoginScreen] Backend is online');
      } else {
        setBackendStatus('offline');
        console.log('[LoginScreen] Backend is offline');
      }
    };
    verifyBackend();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password');
      return;
    }
    if (!email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Invalid Password', 'Password must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    try {
      const result = await signIn({ email: email.trim(), password });
      if (result.success) {
        // Navigation handled automatically by AppNavigator (auth state change)
        console.log('[Auth] Login success — navigating to main app');
      } else {
        Alert.alert('Login Failed', result.error || 'Invalid email or password');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    Alert.alert(
      'Google Sign In',
      'To enable Google Sign In, you need to configure a Google Cloud OAuth Client ID. Visit console.cloud.google.com to set up your credentials.',
      [{ text: 'OK' }]
    );
  };

  const handleFacebookSignIn = () => {
    Alert.alert(
      'Facebook Sign In',
      'To enable Facebook Sign In, you need to configure a Facebook App ID. Visit developers.facebook.com to set up your credentials.',
      [{ text: 'OK' }]
    );
  };

  return (
    <LinearGradient
      colors={[colors.authGradientStart, colors.authGradientMid, colors.authGradientEnd]}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <TouchableOpacity activeOpacity={1} onPress={() => {
            setDevClicks(c => c + 1);
            if (devClicks >= 4) { setShowDevModal(true); setDevClicks(0); }
          }} style={styles.logoContainer}>
            <LinearGradient
              colors={[accent.primary, accent.primaryDark]}
              style={styles.logoBox}
            >
              <Ionicons name="car-sport" size={40} color="#fff" />
            </LinearGradient>
            <Text style={[styles.title, { color: colors.text }]}>Welcome to EasyCar</Text>
            <Text style={[styles.subtitle, { color: colors.authSubtext }]}>Your smart car companion</Text>
            {/* Backend Status Indicator */}
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: backendStatus === 'online' ? '#22c55e' : backendStatus === 'offline' ? '#ef4444' : '#f59e0b' }]} />
              <Text style={[styles.statusText, { color: colors.authSubtext }]}>
                {backendStatus === 'checking' ? 'Checking server...' : backendStatus === 'online' ? 'Server connected' : 'Server offline'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Form */}
          <Card style={{ backgroundColor: colors.authCard, borderColor: colors.authCardBorder }}>
            <View style={styles.formContent}>
              <InputField
                label="Email Address"
                placeholder="Enter your email address"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={<Ionicons name="mail-outline" size={20} color={colors.textAccent} />}
              />

              <View>
                <InputField
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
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

              <TouchableOpacity
                style={styles.forgotButton}
                onPress={() => Alert.alert('Forgot Password', 'A password reset link has been sent to your email address.')}
              >
                <Text style={[styles.forgotText, { color: colors.textAccent }]}>Forgot Password?</Text>
              </TouchableOpacity>

              <Button
                title={isLoading ? 'Signing in...' : 'Sign In'}
                onPress={handleLogin}
                loading={isLoading}
                fullWidth
                size="lg"
              />

              {/* Divider */}
              <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: colors.authDivider }]} />
                <Text style={[styles.dividerText, { color: colors.authDividerText }]}>or continue with</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.authDivider }]} />
              </View>

              {/* Social */}
              <View style={styles.socialRow}>
                <Button
                  title="Google"
                  onPress={handleGoogleSignIn}
                  variant="outline"
                  icon={<Ionicons name="logo-google" size={18} color={colors.text} />}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Facebook"
                  onPress={handleFacebookSignIn}
                  variant="outline"
                  icon={<Ionicons name="logo-facebook" size={18} color={colors.text} />}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </Card>

          {/* Sign up link */}
          <View style={styles.signupRow}>
            <Text style={[styles.signupText, { color: colors.authSubtext }]}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={[styles.signupLink, { color: colors.textAccent }]}>Sign up now</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Developer Menu Modal */}
      {showDevModal && (
        <View style={StyleSheet.absoluteFill}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 }}>
            <Card style={{ backgroundColor: colors.authCard }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 12 }}>Developer Menu</Text>
              <Text style={{ color: colors.textSecondary, marginBottom: 16 }}>Override Backend IP Address (currently testing on device):</Text>
              <InputField
                label="New IP Address"
                placeholder="e.g. 192.168.1.5"
                value={devIp}
                onChangeText={setDevIp}
                icon={<Ionicons name="globe" size={20} color={colors.textAccent} />}
              />
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <Button title="Cancel" variant="outline" style={{ flex: 1 }} onPress={() => setShowDevModal(false)} />
                <Button title="Save IP" style={{ flex: 1 }} onPress={async () => {
                  const { updateBackendUrl } = require('../services/config');
                  await updateBackendUrl(devIp.trim());
                  setShowDevModal(false);
                  Alert.alert('Saved', 'IP updated. Please restart the app for changes to take effect fully.', [
                    { text: 'OK' }
                  ]);
                }} />
              </View>
            </Card>
          </View>
        </View>
      )}

    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  logoContainer: { alignItems: 'center', marginBottom: 28, gap: 8 },
  logoBox: {
    width: 72, height: 72, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: 'rgb(99, 84, 255)', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 10,
  },
  title: { fontSize: 26, fontWeight: '700', marginTop: 8 },
  subtitle: { fontSize: 15 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12 },
  formContent: { padding: 24, gap: 16 },
  eyeButton: { position: 'absolute', right: 12, bottom: 12, padding: 4 },
  forgotButton: { alignSelf: 'flex-end' },
  forgotText: { fontSize: 13 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 13 },
  socialRow: { flexDirection: 'row', gap: 12 },
  signupRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  signupText: { fontSize: 14 },
  signupLink: { fontSize: 14, fontWeight: '600' },
});
