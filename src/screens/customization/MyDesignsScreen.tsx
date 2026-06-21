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
import { Badge } from '../../components/Badge';
import { getCustomizationProjects } from '../../services/api';

export function MyDesignsScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, favorites, quoted

  const fetchProjects = async () => {
    try {
      let query = '';
      if (filter === 'favorites') query = '?favorite=true';
      if (filter === 'quoted') query = '?status=quoted';
      
      const res = await getCustomizationProjects(query);
      if (res.success) setProjects(res.data.projects);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [filter]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchProjects();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>My Designs</Text>
          <View style={styles.headerBtn} />
        </View>

        {/* Filter Tabs */}
        <View style={[styles.tabsContainer, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity 
            style={[styles.tab, filter === 'all' && [styles.activeTab, { borderBottomColor: accent.primary }]]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.tabText, { color: filter === 'all' ? accent.primary : colors.textSecondary }]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, filter === 'favorites' && [styles.activeTab, { borderBottomColor: accent.primary }]]}
            onPress={() => setFilter('favorites')}
          >
            <Text style={[styles.tabText, { color: filter === 'favorites' ? accent.primary : colors.textSecondary }]}>Favorites</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, filter === 'quoted' && [styles.activeTab, { borderBottomColor: accent.primary }]]}
            onPress={() => setFilter('quoted')}
          >
            <Text style={[styles.tabText, { color: filter === 'quoted' ? accent.primary : colors.textSecondary }]}>Quoted</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={styles.gridContainer}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={accent.primary} />}
        >
          {isLoading ? (
            <ActivityIndicator size="large" color={accent.primary} style={{ marginTop: 40 }} />
          ) : projects.length > 0 ? (
            <View style={styles.grid}>
              {projects.map((project) => {
                const imageUri = project.generatedImages?.length > 0 
                  ? project.generatedImages[project.generatedImages.length - 1].url 
                  : project.originalImage?.url;

                return (
                  <TouchableOpacity
                    key={project._id}
                    style={styles.gridItemWrapper}
                    onPress={() => navigation.navigate('ProjectDetail', { projectId: project._id })}
                  >
                    <Card style={styles.gridItem}>
                      <View style={styles.imageContainer}>
                        {imageUri ? (
                          <Image source={{ uri: imageUri }} style={styles.image} />
                        ) : (
                          <View style={[styles.placeholder, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                            <Ionicons name="car" size={32} color={colors.textSecondary} />
                          </View>
                        )}
                        <View style={styles.badgeContainer}>
                          <Badge text={project.status.toUpperCase()} variant={project.status === 'completed' ? 'lime' : 'blue'} />
                        </View>
                        {project.isFavorite && (
                          <View style={styles.favIcon}>
                            <Ionicons name="heart" size={16} color={accent.pink} />
                          </View>
                        )}
                      </View>
                      <View style={styles.info}>
                        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{project.title}</Text>
                        <Text style={[styles.date, { color: colors.textSecondary }]}>
                          {new Date(project.createdAt).toLocaleDateString()}
                        </Text>
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="albums-outline" size={64} color={colors.textSecondary} style={{ opacity: 0.5 }} />
              <Text style={[styles.emptyText, { color: colors.text }]}>No designs found</Text>
            </View>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  
  tabsContainer: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: {},
  tabText: { fontSize: 14, fontWeight: '600' },
  
  gridContainer: { padding: 16, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItemWrapper: { width: '48%', marginBottom: 16 },
  gridItem: { padding: 0, overflow: 'hidden' },
  imageContainer: { height: 120, width: '100%', position: 'relative' },
  image: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  badgeContainer: { position: 'absolute', top: 8, left: 8 },
  favIcon: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 12, padding: 4 },
  info: { padding: 12 },
  title: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  date: { fontSize: 11 },
  
  emptyContainer: { alignItems: 'center', marginTop: 100, gap: 16 },
  emptyText: { fontSize: 16, fontWeight: '600', opacity: 0.7 },
});
