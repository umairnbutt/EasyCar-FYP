import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch, TextInput, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext';

const PREFS_KEY = 'easycar_preferences';

export function SettingsScreen({ navigation }: any) {
  const { colors, accent, gradients, isDark, toggleTheme, profile } = useTheme();
  const { signOut, updateUserProfile, changePassword, user } = useAuth();

  // Preferences state
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [serviceReminders, setServiceReminders] = useState(true);
  const [obdAutoConnect, setObdAutoConnect] = useState(false);
  const [wifiHost, setWifiHost] = useState('192.168.0.10');
  const [wifiPort, setWifiPort] = useState('35000');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [units, setUnits] = useState('Metric');

  // Modal states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load persisted preferences
  useEffect(() => { loadPreferences(); }, []);

  // Sync edit fields when profile modal opens
  useEffect(() => {
    if (showProfileModal) {
      setEditName(user?.name || profile.name || '');
      setEditPhone(user?.phone || '');
    }
  }, [showProfileModal, user, profile]);

  const loadPreferences = async () => {
    try {
      const saved = await AsyncStorage.getItem(PREFS_KEY);
      if (saved) {
        const prefs = JSON.parse(saved);
        if (prefs.pushEnabled !== undefined) setPushEnabled(prefs.pushEnabled);
        if (prefs.emailEnabled !== undefined) setEmailEnabled(prefs.emailEnabled);
        if (prefs.serviceReminders !== undefined) setServiceReminders(prefs.serviceReminders);
        if (prefs.obdAutoConnect !== undefined) setObdAutoConnect(prefs.obdAutoConnect);
        if (prefs.wifiHost !== undefined) setWifiHost(prefs.wifiHost);
        if (prefs.wifiPort !== undefined) setWifiPort(prefs.wifiPort);
        if (prefs.soundEnabled !== undefined) setSoundEnabled(prefs.soundEnabled);
        if (prefs.units !== undefined) setUnits(prefs.units);
      }
    } catch (e) {
      console.error('[Settings] Failed to load preferences:', e);
    }
  };

  const savePreference = async (key: string, value: any) => {
    try {
      const saved = await AsyncStorage.getItem(PREFS_KEY);
      const prefs = saved ? JSON.parse(saved) : {};
      prefs[key] = value;
      await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.error('[Settings] Failed to save preference:', e);
    }
  };

  const handleToggle = (key: string, setter: (v: boolean) => void, value: boolean) => {
    const newValue = !value;
    setter(newValue);
    savePreference(key, newValue);
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters');
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      Alert.alert('Error', 'New password must contain at least one uppercase letter');
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      Alert.alert('Error', 'New password must contain at least one number');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (result.success) {
        Alert.alert('Success', 'Password changed successfully');
        setShowPasswordModal(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', result.error || 'Failed to change password');
      }
    } catch (e: any) {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProfile = async () => {
    const updates: any = {};
    if (editName.trim() && editName.trim() !== user?.name) updates.name = editName.trim();
    if (editPhone.trim() !== (user?.phone || '')) updates.phone = editPhone.trim();
    if (Object.keys(updates).length === 0) {
      Alert.alert('No Changes', 'No changes to save');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await updateUserProfile(updates);
      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully');
        setShowProfileModal(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnitsToggle = () => {
    const newUnits = units === 'Metric' ? 'Imperial' : 'Metric';
    setUnits(newUnits);
    savePreference('units', newUnits);
  };

  const sections = [
    {
      title: 'Account', icon: 'person', items: [
        { label: 'Profile Information', chevron: true, action: () => setShowProfileModal(true) },
        { label: 'Email Preferences', sublabel: emailEnabled ? 'Enabled' : 'Disabled', toggle: true, value: emailEnabled, onToggle: () => handleToggle('emailEnabled', setEmailEnabled, emailEnabled) },
        { label: 'Change Password', chevron: true, action: () => setShowPasswordModal(true) },
      ],
    },
    {
      title: 'Notifications', icon: 'notifications', items: [
        { label: 'Booking Updates', toggle: true, value: pushEnabled, onToggle: () => handleToggle('pushEnabled', setPushEnabled, pushEnabled) }, // Simplified state mapping for demonstration
        { label: 'Workshop Updates', toggle: true, value: emailEnabled, onToggle: () => handleToggle('emailEnabled', setEmailEnabled, emailEnabled) },
        { label: 'AI Alerts', toggle: true, value: pushEnabled, onToggle: () => {} },
        { label: 'Diagnostic Alerts', toggle: true, value: pushEnabled, onToggle: () => {} },
        { label: 'Service Reminders', toggle: true, value: serviceReminders, onToggle: () => handleToggle('serviceReminders', setServiceReminders, serviceReminders) },
      ],
    },
    {
      title: 'Vehicle & OBD-II', icon: 'car-sport', items: [
        { label: 'My Vehicles', chevron: true, action: () => navigation.navigate('Dashboard') },
        { label: 'Service History', chevron: true, action: () => navigation.navigate('ServiceHistory') },
        { label: 'Auto-Connect OBD-II', toggle: true, value: obdAutoConnect, onToggle: () => handleToggle('obdAutoConnect', setObdAutoConnect, obdAutoConnect) },
        { label: 'WiFi Adapter IP', sublabel: wifiHost, isInput: true, value: wifiHost, onChange: (v: string) => { setWifiHost(v); savePreference('wifiHost', v); } },
        { label: 'WiFi Adapter Port', sublabel: wifiPort, isInput: true, value: wifiPort, onChange: (v: string) => { setWifiPort(v); savePreference('wifiPort', v); } },
      ],
    },
    {
      title: 'Appearance', icon: 'color-palette', items: [
        { label: 'Dark Mode', toggle: true, value: isDark, onToggle: () => toggleTheme() },
      ],
    },
    {
      title: 'General', icon: 'globe', items: [
        { label: 'Sound Effects', toggle: true, value: soundEnabled, onToggle: () => handleToggle('soundEnabled', setSoundEnabled, soundEnabled) },
        { label: 'Units', sublabel: units, chevron: true, action: handleUnitsToggle },
      ],
    },
    {
      title: 'Support', icon: 'help-circle', items: [
        { label: 'Help & Support', chevron: true, action: () => navigation.navigate('HelpSupport') },
        { label: 'Video Tutorials', chevron: true, action: () => navigation.navigate('VideoTutorials') },
      ],
    },
  ];

  const handleLogout = () => {
    Alert.alert('Confirm Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          await signOut();
          // Navigation handled automatically by AppNavigator (auth state change)
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <View><Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text><Text style={[styles.headerSub, { color: colors.textSecondary }]}>Customize your experience</Text></View>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Profile Card */}
          <Card style={{ backgroundColor: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.3)' }}>
            <View style={styles.profileContent}>
              <LinearGradient colors={gradients.primary} style={styles.avatar}><Ionicons name="person" size={34} color="#fff" /></LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.profileName, { color: colors.text }]}>{profile.name}</Text>
                <Text style={[styles.profileEmail, { color: colors.textAccent }]}>{profile.email}</Text>
                <Text style={[styles.profileMember, { color: colors.textSecondary }]}>
                  {profile.memberSince ? `Member since ${profile.memberSince}` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.carInfoRow}>
              <View style={[styles.carInfoItem, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                <Text style={[styles.carInfoLabel, { color: colors.textSecondary }]}>Vehicle</Text>
                <Text style={[styles.carInfoValue, { color: colors.text }]}>{profile.vehicle}</Text>
              </View>
              <View style={[styles.carInfoItem, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder }]}>
                <Text style={[styles.carInfoLabel, { color: colors.textSecondary }]}>Year</Text>
                <Text style={[styles.carInfoValue, { color: colors.text }]}>{profile.vehicleYear || 'N/A'}</Text>
              </View>
            </View>
          </Card>

          {sections.map((section, si) => (
            <View key={si}>
              <View style={styles.sectionHeader}><Ionicons name={section.icon as any} size={18} color={colors.textAccent} /><Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text></View>
              <Card>
                {section.items.map((item: any, ii) => (
                  <TouchableOpacity key={ii} onPress={item.action} disabled={item.toggle} activeOpacity={item.toggle ? 1 : 0.7} style={[styles.settingRow, ii > 0 && [styles.settingBorder, { borderTopColor: colors.headerBorder }]]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingLabel, { color: colors.text }]}>{item.label}</Text>
                      {item.sublabel && <Text style={[styles.settingSub, { color: colors.textSecondary }]}>{item.sublabel}</Text>}
                    </View>
                    {item.toggle ? (
                      <Switch value={item.value} onValueChange={item.onToggle} trackColor={{ false: '#374151', true: 'rgba(59,130,246,0.5)' }} thumbColor={item.value ? colors.textAccent : '#9ca3af'} />
                    ) : item.isInput ? (
                      <TextInput 
                        style={[styles.inlineInput, { color: colors.textAccent, backgroundColor: colors.surface }]} 
                        value={item.value} 
                        onChangeText={item.onChange} 
                        placeholder={item.label}
                        placeholderTextColor={colors.textMuted}
                      />
                    ) : item.chevron ? (
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </Card>
            </View>
          ))}

          <Card>
            <View style={{ padding: 14 }}>
              <Button title="Logout" onPress={handleLogout} variant="danger" fullWidth icon={<Ionicons name="log-out-outline" size={18} color={accent.red} />} />
            </View>
          </Card>

          {/* App Info */}
          <View style={styles.appInfo}>
            <LinearGradient colors={gradients.primary} style={styles.appLogo}><Ionicons name="car-sport" size={28} color="#fff" /></LinearGradient>
            <Text style={[styles.appName, { color: colors.text }]}>EasyCar</Text>
            <Text style={[styles.appVersion, { color: colors.textSecondary }]}>Version 3.0.0</Text>
            <Badge text="AI Platform" variant="blue" />
          </View>
          <View style={{ height: 30 }} />
        </ScrollView>

        {/* Change Password Modal */}
        <Modal visible={showPasswordModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.backgroundGradientEnd }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Change Password</Text>
                <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput placeholder="Enter current password" placeholderTextColor={colors.textMuted} secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, color: colors.text }]} />
              <TextInput placeholder="Enter new password" placeholderTextColor={colors.textMuted} secureTextEntry value={newPassword} onChangeText={setNewPassword} style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, color: colors.text }]} />
              <TextInput placeholder="Confirm new password" placeholderTextColor={colors.textMuted} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, color: colors.text }]} />
              <Text style={[{ fontSize: 11, color: colors.textMuted }]}>Must be 6+ chars with uppercase and number</Text>
              <Button title={isSubmitting ? 'Changing...' : 'Change Password'} onPress={handleChangePassword} fullWidth loading={isSubmitting} />
            </View>
          </View>
        </Modal>

        {/* Profile Edit Modal */}
        <Modal visible={showProfileModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.backgroundGradientEnd }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setShowProfileModal(false)}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.modalFieldLabel, { color: colors.textAccent }]}>Full Name</Text>
              <TextInput placeholder="Enter your full name" placeholderTextColor={colors.textMuted} value={editName} onChangeText={setEditName} style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, color: colors.text }]} />
              <Text style={[styles.modalFieldLabel, { color: colors.textAccent }]}>Phone Number</Text>
              <TextInput placeholder="Enter your phone number" placeholderTextColor={colors.textMuted} value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, color: colors.text }]} />
              <Text style={[styles.modalFieldLabel, { color: colors.textAccent }]}>Email</Text>
              <View style={[styles.modalInput, { backgroundColor: colors.surface, borderColor: colors.surfaceBorder, justifyContent: 'center' }]}>
                <Text style={[{ color: colors.textMuted }]}>{profile.email} (cannot be changed)</Text>
              </View>
              <Button title={isSubmitting ? 'Saving...' : 'Save Changes'} onPress={handleUpdateProfile} fullWidth loading={isSubmitting} />
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12 },
  scrollContent: { padding: 16, gap: 14 },
  profileContent: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 16, fontWeight: '600' },
  profileEmail: { fontSize: 13 },
  profileMember: { fontSize: 11, marginTop: 2 },
  carInfoRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  carInfoItem: { flex: 1, borderRadius: 10, padding: 10, borderWidth: 1 },
  carInfoLabel: { fontSize: 11 },
  carInfoValue: { fontSize: 14, fontWeight: '500' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '600' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  settingBorder: { borderTopWidth: 1 },
  settingLabel: { fontSize: 14 },
  settingSub: { fontSize: 12, marginTop: 2 },
  appInfo: { alignItems: 'center', gap: 6, paddingVertical: 20 },
  appLogo: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  appName: { fontSize: 16, fontWeight: '600' },
  appVersion: { fontSize: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 14, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalFieldLabel: { fontSize: 13, fontWeight: '500' },
  modalInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 14 },
  inlineInput: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, width: 120, textAlign: 'right', fontSize: 14 },
});
