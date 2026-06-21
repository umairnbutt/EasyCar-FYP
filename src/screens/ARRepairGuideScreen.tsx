import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';

export function ARRepairGuideScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<number[]>([]);

  const guides = [
    { id: 1, title: 'Oil Change Tutorial', desc: 'Learn how to change engine oil with AR step-by-step guide', difficulty: 'Easy', duration: '15 min', icon: 'build', colors: gradients.cyan, category: 'Maintenance' },
    { id: 2, title: 'Battery Replacement', desc: 'Replace car battery safely with AR assistance', difficulty: 'Easy', duration: '10 min', icon: 'flash', colors: gradients.violet, category: 'Electrical' },
    { id: 3, title: 'Brake Pad Inspection', desc: 'Check and assess brake pad condition', difficulty: 'Medium', duration: '20 min', icon: 'warning', colors: gradients.orange, category: 'Safety' },
    { id: 4, title: 'Air Filter Replacement', desc: 'Replace engine air filter for better performance', difficulty: 'Easy', duration: '8 min', icon: 'checkmark-circle', colors: gradients.lime, category: 'Maintenance' },
  ];

  const filtered = guides.filter(g =>
    g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getDiffColor = (d: string) => d === 'Easy' ? 'lime' : d === 'Medium' ? 'orange' : 'red';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>AR Repair Guides</Text>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Interactive tutorials with augmented reality</Text>
          </View>
          <Button title="Start AR" onPress={() => Alert.alert('AR', 'Point camera at engine to begin')} size="sm" icon={<Ionicons name="camera" size={14} color="#fff" />} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Card>
            <View style={{ padding: 14 }}>
              <InputField placeholder="Search repair guides..." value={searchQuery} onChangeText={setSearchQuery} icon={<Ionicons name="search" size={18} color={colors.textMuted} />} />
            </View>
          </Card>

          {/* Featured */}
          <Card>
            <LinearGradient colors={['rgba(6,182,212,0.08)', 'rgba(59,130,246,0.08)']} style={styles.featuredContent}>
              <Badge text="Featured" variant="blue" />
              <Text style={[styles.featuredTitle, { color: colors.text }]}>Oil Change Tutorial</Text>
              <Text style={[styles.featuredDesc, { color: colors.textAccent }]}>Learn how to change your engine oil with our interactive AR guide.</Text>
              <View style={styles.metaRow}>
                <View style={styles.metaItem}><Ionicons name="time-outline" size={14} color={colors.textSecondary} /><Text style={[styles.metaText, { color: colors.textSecondary }]}>15 minutes</Text></View>
                <Badge text="Easy" variant="lime" />
              </View>
              <Button title="Start AR Guide" onPress={() => Alert.alert('AR', 'Starting Oil Change Tutorial')} icon={<Ionicons name="play" size={16} color="#fff" />} />
            </LinearGradient>
          </Card>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>All Repair Guides</Text>
          {filtered.map((guide) => (
            <TouchableOpacity key={guide.id} activeOpacity={0.8} onPress={() => Alert.alert('AR', `Starting ${guide.title}`)}>
              <Card>
                <View style={styles.guideContent}>
                  <View style={styles.guideHeader}>
                    <LinearGradient colors={guide.colors} style={styles.guideIcon}>
                      <Ionicons name={guide.icon as any} size={24} color="#fff" />
                    </LinearGradient>
                    <View style={styles.guideHeaderRight}>
                      <TouchableOpacity onPress={() => {
                        if (favorites.includes(guide.id)) setFavorites(favorites.filter(id => id !== guide.id));
                        else setFavorites([...favorites, guide.id]);
                      }}>
                        <Ionicons name={favorites.includes(guide.id) ? 'heart' : 'heart-outline'} size={22} color={favorites.includes(guide.id) ? accent.pink : colors.textMuted} />
                      </TouchableOpacity>
                      <Badge text={guide.difficulty} variant={getDiffColor(guide.difficulty) as any} />
                    </View>
                  </View>
                  <Text style={[styles.guideTitle, { color: colors.text }]}>{guide.title}</Text>
                  <Text style={[styles.guideDesc, { color: colors.textAccent }]}>{guide.desc}</Text>
                  <View style={styles.guideFooter}>
                    <View style={styles.metaRow}>
                      <View style={styles.metaItem}><Ionicons name="time-outline" size={14} color={colors.textSecondary} /><Text style={[styles.metaText, { color: colors.textSecondary }]}>{guide.duration}</Text></View>
                      <Badge text={guide.category} variant="blue" />
                    </View>
                    <Button title="Start" onPress={() => Alert.alert('AR', `Starting ${guide.title}`)} size="sm" icon={<Ionicons name="play" size={12} color="#fff" />} />
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          ))}

          {/* Instructions */}
          <Card>
            <View style={styles.howItWorks}>
              <Text style={[styles.howTitle, { color: colors.text }]}>How AR Guides Work</Text>
              {['Select a Guide', 'Point Your Camera', 'Follow AR Instructions'].map((step, i) => (
                <View key={i} style={styles.stepRow}>
                  <View style={styles.stepCircle}><Text style={[styles.stepNum, { color: colors.textAccent }]}>{i + 1}</Text></View>
                  <View>
                    <Text style={[styles.stepTitle, { color: colors.text }]}>{step}</Text>
                    <Text style={[styles.stepDesc, { color: colors.textAccent }]}>{['Choose the repair task', 'Aim at the relevant car part', 'See step-by-step AR overlays'][i]}</Text>
                  </View>
                </View>
              ))}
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
  scrollContent: { padding: 16, gap: 14 },
  featuredContent: { padding: 20, gap: 12 },
  featuredTitle: { fontSize: 20, fontWeight: '700' },
  featuredDesc: { fontSize: 14, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  guideContent: { padding: 16, gap: 10 },
  guideHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  guideIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  guideHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  guideTitle: { fontSize: 16, fontWeight: '600' },
  guideDesc: { fontSize: 13 },
  guideFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  howItWorks: { padding: 16, gap: 14 },
  howTitle: { fontSize: 16, fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(59,130,246,0.15)', borderWidth: 1, borderColor: 'rgba(59,130,246,0.3)', alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontWeight: '600' },
  stepTitle: { fontSize: 14, fontWeight: '500' },
  stepDesc: { fontSize: 12 },
});
