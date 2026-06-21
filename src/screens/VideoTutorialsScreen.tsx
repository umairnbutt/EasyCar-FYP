import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

export function VideoTutorialsScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [saved, setSaved] = useState<number[]>([]);

  const toggleSave = (id: number) => {
    if (saved.includes(id)) setSaved(saved.filter(x => x !== id));
    else { setSaved([...saved, id]); Alert.alert('Saved', 'Added to watch later'); }
  };

  const videos = [
    { id: 1, title: 'How to Connect OBD-II Device', category: 'Getting Started', emoji: '🔌', duration: '5:30', views: '12.5K', likes: '856' },
    { id: 2, title: 'Understanding Error Codes', category: 'Diagnostics', emoji: '⚠️', duration: '8:45', views: '24.3K', likes: '1.2K' },
    { id: 3, title: 'AR Repair Guide Tutorial', category: 'Features', emoji: '📱', duration: '6:20', views: '18.7K', likes: '945' },
    { id: 4, title: 'Booking Service Appointments', category: 'Services', emoji: '📅', duration: '4:15', views: '9.8K', likes: '623' },
    { id: 5, title: '3D Car Customization Guide', category: 'Features', emoji: '🎨', duration: '7:30', views: '21.4K', likes: '1.5K' },
    { id: 6, title: 'AI Assistant Overview', category: 'AI Features', emoji: '🤖', duration: '6:00', views: '15.2K', likes: '892' },
    { id: 7, title: 'Engine Health Monitoring', category: 'Diagnostics', emoji: '⚙️', duration: '9:15', views: '19.6K', likes: '1.1K' },
    { id: 8, title: 'Maintenance Schedule Setup', category: 'Maintenance', emoji: '🔧', duration: '5:45', views: '11.3K', likes: '734' },
  ];

  const categories = ['all', 'Getting Started', 'Diagnostics', 'Features', 'Services'];
  const filtered = videos.filter(v => (filterCategory === 'all' || v.category === filterCategory) && (!searchQuery || v.title.toLowerCase().includes(searchQuery.toLowerCase())));
  const featured = videos[4];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={colors.textSecondary} /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={[styles.headerTitle, { color: colors.text }]}>Video Tutorials</Text><Text style={[styles.headerSub, { color: colors.textSecondary }]}>Learn how to use EasyCar</Text></View>
          <Badge text={`${filtered.length} Videos`} variant="blue" />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Card><View style={styles.searchCard}>
            <View style={[styles.searchRow, { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}><Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Search tutorials..." placeholderTextColor={colors.textMuted} style={[styles.searchInput, { color: colors.text }]} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {categories.map(cat => (
                <TouchableOpacity key={cat} onPress={() => setFilterCategory(cat)}>
                  {filterCategory === cat ? (
                    <LinearGradient colors={gradients.primary} style={styles.catBtn}><Text style={styles.catBtnActive}>{cat === 'all' ? 'All' : cat}</Text></LinearGradient>
                  ) : (
                    <View style={[styles.catBtn, styles.catBtnInactive, { borderColor: colors.cardBorder }]}><Text style={[styles.catBtnText, { color: colors.textSecondary }]}>{cat === 'all' ? 'All' : cat}</Text></View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View></Card>

          <Card>
            <TouchableOpacity activeOpacity={0.8} onPress={() => Alert.alert('Playing', featured.title)}>
              <View style={styles.featuredThumbnail}>
                <Text style={{ fontSize: 48 }}>{featured.emoji}</Text>
                <View style={styles.playOverlay}>
                  <LinearGradient colors={gradients.primary} style={styles.playBtn}><Ionicons name="play" size={28} color="#fff" /></LinearGradient>
                </View>
                <Badge text="Featured" variant="blue" style={{ position: 'absolute', top: 12, left: 12 }} />
                <View style={styles.durationBadge}><Text style={{ color: '#fff', fontSize: 12 }}>{featured.duration}</Text></View>
              </View>
            </TouchableOpacity>
            <View style={styles.featuredInfo}>
              <Badge text={featured.category} variant="blue" />
              <Text style={[styles.featuredTitle, { color: colors.text }]}>{featured.title}</Text>
              <View style={styles.statsRow}>
                <View style={styles.stat}><Ionicons name="eye-outline" size={14} color={colors.textSecondary} /><Text style={[styles.statText, { color: colors.textSecondary }]}>{featured.views}</Text></View>
                <View style={styles.stat}><Ionicons name="thumbs-up-outline" size={14} color={colors.textSecondary} /><Text style={[styles.statText, { color: colors.textSecondary }]}>{featured.likes}</Text></View>
              </View>
              <View style={styles.ctaRow}>
                <Button title="Watch Now" onPress={() => Alert.alert('Playing', featured.title)} icon={<Ionicons name="play" size={14} color="#fff" />} />
                <Button title="Save" onPress={() => toggleSave(featured.id)} variant="outline" icon={<Ionicons name={saved.includes(featured.id) ? 'bookmark' : 'bookmark-outline'} size={14} color={colors.text} />} textStyle={saved.includes(featured.id) ? { color: colors.textAccent } : {}} />
              </View>
            </View>
          </Card>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>All Tutorials</Text>
          {filtered.map(video => (
            <TouchableOpacity key={video.id} activeOpacity={0.8} onPress={() => Alert.alert('Playing', video.title)}>
              <Card>
                <View style={styles.videoRow}>
                  <View style={[styles.videoThumb, { backgroundColor: colors.surface }]}><Text style={{ fontSize: 28 }}>{video.emoji}</Text><View style={styles.thumbDuration}><Text style={{ color: '#fff', fontSize: 10 }}>{video.duration}</Text></View></View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.videoTitle, { color: colors.text }]} numberOfLines={2}>{video.title}</Text>
                    <Badge text={video.category} variant="blue" />
                    <View style={styles.statsRow}>
                      <View style={styles.stat}><Ionicons name="eye-outline" size={12} color={colors.textMuted} /><Text style={[styles.statText, { fontSize: 11, color: colors.textMuted }]}>{video.views}</Text></View>
                      <View style={styles.stat}><Ionicons name="thumbs-up-outline" size={12} color={colors.textMuted} /><Text style={[styles.statText, { fontSize: 11, color: colors.textMuted }]}>{video.likes}</Text></View>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => toggleSave(video.id)}>
                    <Ionicons name={saved.includes(video.id) ? 'bookmark' : 'bookmark-outline'} size={20} color={saved.includes(video.id) ? colors.textAccent : colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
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
  searchCard: { padding: 14, gap: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 10 },
  catBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  catBtnInactive: { borderWidth: 1 },
  catBtnActive: { color: '#fff', fontSize: 12, fontWeight: '600' },
  catBtnText: { fontSize: 12 },
  featuredThumbnail: { height: 180, backgroundColor: 'rgba(59,130,246,0.1)', alignItems: 'center', justifyContent: 'center' },
  playOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  playBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  durationBadge: { position: 'absolute', bottom: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  featuredInfo: { padding: 16, gap: 8 },
  featuredTitle: { fontSize: 18, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 12 },
  ctaRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '600' },
  videoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  videoThumb: { width: 80, height: 56, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  thumbDuration: { position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3 },
  videoTitle: { fontSize: 13, fontWeight: '500' },
});
