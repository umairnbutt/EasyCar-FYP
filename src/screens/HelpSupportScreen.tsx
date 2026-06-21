import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Linking, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export function HelpSupportScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [selectedFaq, setSelectedFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const supportOptions = [
    { icon: 'chatbubble-ellipses', title: 'Live Chat', desc: 'Chat with our AI assistant', colors: gradients.cyan, action: () => navigation.navigate('Main', { screen: 'HomeTabs', params: { screen: 'AIChat' } }) },
    { icon: 'call', title: 'Call Support', desc: '+92 300 1234567', colors: gradients.lime, action: () => Linking.openURL('tel:+923001234567') },
    { icon: 'mail', title: 'Email Us', desc: 'support@easycar.pk', colors: gradients.violet, action: () => Linking.openURL('mailto:support@easycar.pk') },
    { icon: 'videocam', title: 'Video Tutorials', desc: 'Watch how-to guides', colors: gradients.orange, action: () => navigation.navigate('VideoTutorials') },
  ];

  const faqs = [
    { category: 'OBD-II Diagnostics', icon: 'book-outline', questions: [
      { q: 'How do I connect my OBD-II device?', a: 'Locate the OBD-II port under your dashboard. Plug in the adapter, turn on ignition, open EasyCar app and tap "Connect to OBD".' },
      { q: 'What should I do if error codes appear?', a: "Don't panic. Use our AI Report feature for explanations. Critical issues need immediate service; warnings allow scheduling." },
    ]},
    { category: 'Service Booking', icon: 'document-text-outline', questions: [
      { q: 'How do I book a service?', a: 'Go to Service Booking, select service type, choose center and time, review pricing and confirm.' },
      { q: 'Can I cancel or reschedule?', a: 'Yes. Go to Service History, tap the appointment, and select Reschedule or Cancel. 24-hour cancellations are free.' },
    ]},
    { category: 'AR Repair Guides', icon: 'videocam-outline', questions: [
      { q: 'How does AR repair guide work?', a: 'Select a repair task, point your camera at the car part, and follow step-by-step AR instructions on screen.' },
    ]},
  ];

  const filteredFaqs = faqs.map(cat => ({
    ...cat, questions: cat.questions.filter(faq =>
      !searchQuery || faq.q.toLowerCase().includes(searchQuery.toLowerCase()) || faq.a.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter(cat => cat.questions.length > 0);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={colors.textSecondary} /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={[styles.headerTitle, { color: colors.text }]}>Help & Support</Text><Text style={[styles.headerSub, { color: colors.textSecondary }]}>We're here to help</Text></View>
          <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.headerIcon}><Ionicons name="help-circle" size={20} color="#fff" /></LinearGradient>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Contact Support</Text>
          <View style={styles.supportGrid}>
            {supportOptions.map((opt, i) => (
              <TouchableOpacity key={i} activeOpacity={0.8} onPress={opt.action} style={{ width: '48%' }}>
                <Card>
                  <View style={styles.supportContent}>
                    <LinearGradient colors={opt.colors} style={styles.supportIcon}><Ionicons name={opt.icon as any} size={24} color="#fff" /></LinearGradient>
                    <Text style={[styles.supportTitle, { color: colors.text }]}>{opt.title}</Text>
                    <Text style={[styles.supportDesc, { color: colors.textAccent }]}>{opt.desc}</Text>
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>

          <Card><View style={styles.hoursContent}>
            <View style={[styles.hoursIcon, { backgroundColor: 'rgba(132,204,22,0.1)', borderColor: 'rgba(132,204,22,0.3)' }]}><Ionicons name="time" size={22} color={accent.lime} /></View>
            <View style={{ flex: 1 }}><Text style={[styles.hoursTitle, { color: colors.text }]}>Support Hours</Text><Text style={[styles.hoursText, { color: colors.textSecondary }]}>Mon-Sat: 9:00 AM - 8:00 PM</Text><Text style={[styles.hoursText, { color: colors.textSecondary }]}>Sunday: 10:00 AM - 6:00 PM</Text></View>
            <View style={styles.onlineRow}><Ionicons name="checkmark-circle" size={16} color={accent.lime} /><Text style={{ color: accent.lime, fontSize: 12 }}>Online</Text></View>
          </View></Card>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>FAQs</Text>
          <Card><View style={{ padding: 14 }}>
            <View style={[styles.searchRow, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Search FAQs..." placeholderTextColor={colors.textMuted} style={[styles.searchInput, { color: colors.text }]} />
            </View>
          </View></Card>

          {filteredFaqs.map((cat, catI) => (
            <View key={catI} style={{ gap: 8 }}>
              <View style={styles.catHeader}><Ionicons name={cat.icon as any} size={18} color={colors.textAccent} /><Text style={[styles.catTitle, { color: colors.text }]}>{cat.category}</Text></View>
              {cat.questions.map((faq, faqI) => {
                const idx = catI * 100 + faqI;
                const open = selectedFaq === idx;
                return (
                  <TouchableOpacity key={faqI} activeOpacity={0.8} onPress={() => setSelectedFaq(open ? null : idx)}>
                    <Card>
                      <View style={styles.faqContent}>
                        <View style={styles.faqRow}><Text style={[styles.faqQuestion, { color: colors.text }]}>{faq.q}</Text><Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={18} color={colors.textMuted} /></View>
                        {open && <Text style={[styles.faqAnswer, { color: colors.textSecondary }]}>{faq.a}</Text>}
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}

          <Card style={{ backgroundColor: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.3)' }}>
            <View style={styles.ctaContent}>
              <Text style={[styles.ctaTitle, { color: colors.text }]}>Still Need Help?</Text>
              <Text style={[styles.ctaDesc, { color: colors.textSecondary }]}>Our support team is ready to assist you</Text>
              <View style={styles.ctaButtons}>
                <Button title="Start Live Chat" onPress={() => navigation.navigate('Main', { screen: 'HomeTabs', params: { screen: 'AIChat' } })} icon={<Ionicons name="chatbubble-ellipses" size={14} color="#fff" />} />
                <Button title="Call Now" onPress={() => Linking.openURL('tel:+923001234567')} variant="outline" icon={<Ionicons name="call" size={14} color={colors.text} />} />
              </View>
            </View>
          </Card>
          <View style={{ height: 30 }} />
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  headerSub: { fontSize: 12 },
  headerIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, gap: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  supportGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  supportContent: { padding: 16, gap: 8, alignItems: 'center' },
  supportIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  supportTitle: { fontSize: 14, fontWeight: '600' },
  supportDesc: { fontSize: 11, textAlign: 'center' },
  hoursContent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  hoursIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  hoursTitle: { fontSize: 14, fontWeight: '500' },
  hoursText: { fontSize: 12 },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 10 },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  catTitle: { fontSize: 14, fontWeight: '500' },
  faqContent: { padding: 14, gap: 10 },
  faqRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  faqQuestion: { fontSize: 14, flex: 1 },
  faqAnswer: { fontSize: 13, lineHeight: 20 },
  ctaContent: { padding: 20, alignItems: 'center', gap: 10 },
  ctaTitle: { fontSize: 17, fontWeight: '600' },
  ctaDesc: { fontSize: 13 },
  ctaButtons: { flexDirection: 'row', gap: 12 },
});
