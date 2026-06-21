import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { getCustomizationProjects, getCustomizationStats } from '../../services/api';

export function CustomizationStudioScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setError(null);
      const [statsRes, projectsRes] = await Promise.all([
        getCustomizationStats(),
        getCustomizationProjects('?limit=5')
      ]);

      if (statsRes.success) setStats(statsRes.data.stats);
      if (projectsRes.success) setRecentProjects(projectsRes.data.projects);
    } catch (err: any) {
      setError('Failed to load studio data');
      console.error(err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchData();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchData();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]}
        style={styles.container}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>AI Customization Studio</Text>
          <View style={styles.headerBtn} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={accent.primary} />}
        >
          {/* Hero Section */}
          <View style={styles.heroSection}>
            <LinearGradient
              colors={gradients.primary}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroContent}>
                <View style={styles.heroTextContainer}>
                  <Text style={styles.heroTitle}>Design Your Dream Car</Text>
                  <Text style={styles.heroSubtitle}>Upload a photo and let AI generate realistic modifications instantly.</Text>
                </View>
                <Ionicons name="color-wand" size={48} color="rgba(255,255,255,0.8)" style={styles.heroIcon} />
              </View>
              <TouchableOpacity
                style={styles.heroBtn}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('NewCustomization')}
              >
                <Text style={styles.heroBtnText}>Start New Project</Text>
                <Ionicons name="arrow-forward" size={18} color="#000" />
              </TouchableOpacity>
            </LinearGradient>
          </View>

          {/* Stats Row */}
          {(!isLoading && stats) ? (
            <View style={styles.statsRow}>
              <Card style={styles.statCard}>
                <Ionicons name="folder-open" size={20} color={accent.blue} />
                <Text style={[styles.statValue, { color: colors.text }]}>{stats.totalProjects}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Projects</Text>
              </Card>
              <Card style={styles.statCard}>
                <Ionicons name="images" size={20} color={accent.pink} />
                <Text style={[styles.statValue, { color: colors.text }]}>{stats.totalGenerations}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Generated</Text>
              </Card>
              <Card style={styles.statCard}>
                <Ionicons name="pricetag" size={20} color={accent.lime} />
                <Text style={[styles.statValue, { color: colors.text }]}>{stats.quotedCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Quotes</Text>
              </Card>
            </View>
          ) : null}

          {/* Quick Actions */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Studio Tools</Text>
          <View style={styles.toolsGrid}>
            <TouchableOpacity
              style={[styles.toolCard, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('MyDesigns')}
            >
              <LinearGradient colors={gradients.blue} style={styles.toolIcon}>
                <Ionicons name="albums" size={22} color="#fff" />
              </LinearGradient>
              <Text style={[styles.toolTitle, { color: colors.text }]}>My Designs</Text>
              <Text style={[styles.toolDesc, { color: colors.textSecondary }]}>View saved projects</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolCard, { backgroundColor: colors.surface }]}
              onPress={() => navigation.navigate('ModificationLibrary')}
            >
              <LinearGradient colors={gradients.pink} style={styles.toolIcon}>
                <Ionicons name="list" size={22} color="#fff" />
              </LinearGradient>
              <Text style={[styles.toolTitle, { color: colors.text }]}>Mod Library</Text>
              <Text style={[styles.toolDesc, { color: colors.textSecondary }]}>Browse categories</Text>
            </TouchableOpacity>
          </View>

          {/* Recent Projects */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Recent Projects</Text>
            {recentProjects.length > 0 ? (
              <TouchableOpacity onPress={() => navigation.navigate('MyDesigns')}>
                <Text style={[styles.seeAllText, { color: accent.primary }]}>See All</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {isLoading ? (
            <ActivityIndicator size="large" color={accent.primary} style={{ marginTop: 20 }} />
          ) : recentProjects.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentScroll}>
              {recentProjects.map(project => (
                <TouchableOpacity
                  key={project._id}
                  style={[styles.projectCard, { backgroundColor: colors.surface }]}
                  onPress={() => navigation.navigate('ProjectDetail', { projectId: project._id })}
                >
                  <View style={styles.projectImageContainer}>
                    {project.generatedImages?.length > 0 ? (
                      <Image source={{ uri: project.generatedImages[project.generatedImages.length - 1].url }} style={styles.projectImage} />
                    ) : project.originalImage?.url ? (
                      <Image source={{ uri: project.originalImage.url }} style={styles.projectImage} />
                    ) : (
                      <View style={[styles.projectImagePlaceholder, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                        <Ionicons name="car" size={32} color={colors.textSecondary} />
                      </View>
                    )}
                    <View style={styles.projectStatusBadge}>
                      <Badge 
                        text={project.status.toUpperCase()} 
                        variant={project.status === 'completed' ? 'lime' : project.status === 'quoted' ? 'blue' : 'orange'} 
                      />
                    </View>
                  </View>
                  <View style={styles.projectInfo}>
                    <Text style={[styles.projectTitle, { color: colors.text }]} numberOfLines={1}>{project.title}</Text>
                    <Text style={[styles.projectDate, { color: colors.textSecondary }]}>
                      {new Date(project.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Card style={styles.emptyCard}>
              <View style={[styles.emptyIcon, { backgroundColor: 'rgba(99, 84, 255, 0.1)' }]}>
                <Ionicons name="images-outline" size={32} color={accent.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Projects Yet</Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>Start your first customization project to see it here.</Text>
            </Card>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  headerBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 40, gap: 20 },
  heroSection: { borderRadius: 16, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  heroCard: { padding: 24, gap: 20 },
  heroContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroTextContainer: { flex: 1, paddingRight: 16 },
  heroTitle: { color: '#fff', fontSize: 24, fontWeight: '800', marginBottom: 8 },
  heroSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 20 },
  heroIcon: { opacity: 0.6, marginTop: 4 },
  heroBtn: { backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  heroBtnText: { color: '#000', fontSize: 16, fontWeight: '700' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  statCard: { flex: 1, alignItems: 'center', padding: 12, gap: 6 },
  statValue: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 11, fontWeight: '500' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  seeAllText: { fontSize: 14, fontWeight: '600' },
  toolsGrid: { flexDirection: 'row', gap: 12 },
  toolCard: { flex: 1, padding: 16, borderRadius: 16, gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  toolIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  toolTitle: { fontSize: 15, fontWeight: '600' },
  toolDesc: { fontSize: 12 },
  recentScroll: { gap: 16, paddingRight: 16 },
  projectCard: { width: 220, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  projectImageContainer: { height: 140, width: '100%', position: 'relative' },
  projectImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  projectImagePlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  projectStatusBadge: { position: 'absolute', top: 10, right: 10 },
  projectInfo: { padding: 12 },
  projectTitle: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  projectDate: { fontSize: 12 },
  emptyCard: { alignItems: 'center', padding: 32, gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
