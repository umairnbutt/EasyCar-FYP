import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { getCustomizationProject, toggleCustomizationFavorite, deleteCustomizationProject } from '../../services/api';

export function ProjectDetailScreen({ navigation, route }: any) {
  const { projectId } = route.params;
  const { colors, accent, gradients } = useTheme();
  
  const [project, setProject] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);

  useEffect(() => {
    fetchProject();
  }, [projectId]);

  const fetchProject = async () => {
    try {
      const res = await getCustomizationProject(projectId);
      if (res.success) setProject(res.data.project);
      else Alert.alert('Error', res.error || 'Failed to load project');
    } catch (err) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFavorite = async () => {
    setProject({ ...project, isFavorite: !project.isFavorite });
    await toggleCustomizationFavorite(projectId);
  };

  const handleDelete = () => {
    Alert.alert('Delete Project', 'Are you sure you want to delete this design?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        setIsLoading(true);
        await deleteCustomizationProject(projectId);
        navigation.goBack();
      }}
    ]);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.backgroundGradientStart }]}>
        <ActivityIndicator size="large" color={accent.primary} />
      </View>
    );
  }

  if (!project) return null;

  const currentImage = showOriginal 
    ? project.originalImage?.url 
    : (project.generatedImages?.length > 0 ? project.generatedImages[project.generatedImages.length - 1].url : project.originalImage?.url);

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
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{project.title}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleFavorite} style={styles.iconBtn}>
              <Ionicons name={project.isFavorite ? "heart" : "heart-outline"} size={24} color={project.isFavorite ? accent.pink : colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={24} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {/* Main Image Viewer */}
          <View style={styles.imageViewer}>
            <Image source={{ uri: currentImage }} style={styles.mainImage} />
            
            {/* Before/After Toggle */}
            {project.generatedImages?.length > 0 && (
              <View style={styles.toggleContainer}>
                <TouchableOpacity 
                  style={[styles.toggleBtn, !showOriginal && { backgroundColor: accent.primary }]}
                  onPress={() => setShowOriginal(false)}
                >
                  <Text style={[styles.toggleText, !showOriginal && { color: '#fff' }]}>After</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.toggleBtn, showOriginal && { backgroundColor: 'rgba(255,255,255,0.05)' }]}
                  onPress={() => setShowOriginal(true)}
                >
                  <Text style={[styles.toggleText, showOriginal && { color: '#fff' }]}>Before</Text>
                </TouchableOpacity>
              </View>
            )}
            
            <View style={styles.statusBadge}>
              <Badge 
                text={project.status.toUpperCase()} 
                variant={project.status === 'completed' ? 'lime' : project.status === 'quoted' ? 'blue' : 'orange'} 
              />
            </View>
          </View>

          {/* Project Details */}
          <Card style={styles.detailsCard}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Design Prompt</Text>
            <Text style={[styles.promptText, { color: colors.textSecondary }]}>{project.prompt || 'No prompt provided.'}</Text>
            
            <View style={[styles.divider, { backgroundColor: colors.headerBorder }]} />
            
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Vehicle</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {project.vehicleInfo.year} {project.vehicleInfo.make} {project.vehicleInfo.model}
                </Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Created</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {new Date(project.createdAt).toLocaleDateString()}
                </Text>
              </View>
              {project.generationMeta?.provider && (
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>AI Engine</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {project.generationMeta.provider.charAt(0).toUpperCase() + project.generationMeta.provider.slice(1)}
                  </Text>
                </View>
              )}
            </View>
          </Card>

          {/* Quote Status (if requested) */}
          {project.quoteRequest && (
            <LinearGradient
              colors={project.quoteRequest.status === 'quoted' ? gradients.lime : gradients.blue}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.quoteCard}
            >
              <View style={styles.quoteHeader}>
                <Ionicons name="pricetag" size={24} color="#fff" />
                <Text style={styles.quoteTitle}>Workshop Quote</Text>
                <View style={styles.quoteBadge}>
                  <Text style={styles.quoteBadgeText}>{project.quoteRequest.status.toUpperCase()}</Text>
                </View>
              </View>
              
              <Text style={styles.quoteWorkshop}>Sent to: {project.quoteRequest.workshopName}</Text>
              
              {project.quoteRequest.status === 'quoted' && (
                <View style={styles.quoteDetails}>
                  <Text style={styles.quoteCost}>PKR {project.quoteRequest.estimatedCost?.toLocaleString()}</Text>
                  {project.quoteRequest.estimatedTime ? (
                    <Text style={styles.quoteTime}>Est. Time: {project.quoteRequest.estimatedTime}</Text>
                  ) : null}
                  {project.quoteRequest.workshopNotes ? (
                    <Text style={styles.quoteNotes}>Note: {project.quoteRequest.workshopNotes}</Text>
                  ) : null}
                </View>
              )}
            </LinearGradient>
          )}

          {/* Actions */}
          <View style={styles.actionsContainer}>
            <Button 
              title="Request Quote" 
              icon="send"
              onPress={() => navigation.navigate('QuoteRequest', { projectId })} 
              disabled={project.status === 'quoted'}
              fullWidth
            />
            {/* <Button 
              title="Share Design" 
              variant="outline"
              icon="share-social"
              onPress={() => {}} 
              fullWidth
              style={{ marginTop: 12 }}
            /> */}
          </View>

        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  headerBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitleContainer: { flex: 1, paddingHorizontal: 10 },
  headerTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  headerActions: { flexDirection: 'row', gap: 10, width: 60, justifyContent: 'flex-end' },
  iconBtn: { padding: 4 },
  
  scrollContent: { padding: 16, paddingBottom: 40, gap: 16 },
  
  imageViewer: { width: '100%', height: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  mainImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  statusBadge: { position: 'absolute', top: 12, right: 12 },
  
  toggleContainer: {
    position: 'absolute', bottom: 16, alignSelf: 'center',
    flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20, padding: 4,
  },
  toggleBtn: { paddingVertical: 6, paddingHorizontal: 16, borderRadius: 16 },
  toggleText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  
  detailsCard: { padding: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  promptText: { fontSize: 15, lineHeight: 22 },
  divider: { height: 1, marginVertical: 16 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  infoItem: { width: '45%' },
  infoLabel: { fontSize: 12, marginBottom: 4 },
  infoValue: { fontSize: 14, fontWeight: '600' },
  
  quoteCard: { padding: 20, borderRadius: 16 },
  quoteHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  quoteTitle: { color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 },
  quoteBadge: { backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  quoteBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  quoteWorkshop: { color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 12 },
  quoteDetails: { backgroundColor: 'rgba(0,0,0,0.1)', padding: 12, borderRadius: 12 },
  quoteCost: { color: '#fff', fontSize: 24, fontWeight: '800', marginBottom: 4 },
  quoteTime: { color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 4 },
  quoteNotes: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontStyle: 'italic' },
  
  actionsContainer: { marginTop: 8 },
});
