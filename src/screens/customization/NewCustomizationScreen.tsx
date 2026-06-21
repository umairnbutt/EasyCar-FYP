import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../theme/ThemeContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { createCustomizationProject, generateCustomization } from '../../services/api';

const STEPS = ['Upload', 'Method', 'Describe', 'Generate', 'Review'];

export function NewCustomizationScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  
  // State
  const [currentStep, setCurrentStep] = useState(0);
  const [projectId, setProjectId] = useState<string | null>(null);
  
  // Form Data
  const [vehicleImage, setVehicleImage] = useState<any>(null);
  const [vehicleInfo, setVehicleInfo] = useState({ make: '', model: '', year: '' });
  const [modificationType, setModificationType] = useState('text'); // text, part_replacement, multi_modification
  const [prompt, setPrompt] = useState('');
  const [modifications, setModifications] = useState<{ id: string; description: string }[]>([]);
  const [newMod, setNewMod] = useState('');
  
  // Generation Data
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // ─── Step 1: Upload ────────────────────────────────────────────────────────
  
  const pickImage = async (useCamera = false) => {
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    };
    
    const result = useCamera 
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
      
    if (!result.canceled && result.assets[0]) {
      setVehicleImage(result.assets[0]);
    }
  };

  const handleCreateProject = async () => {
    if (!vehicleImage) return Alert.alert('Error', 'Please upload a vehicle image');
    
    setIsGenerating(true);
    try {
      const formData = new FormData();
      formData.append('title', `${vehicleInfo.make || 'My'} ${vehicleInfo.model || 'Car'} Customization`);
      if (vehicleInfo.make) formData.append('make', vehicleInfo.make);
      if (vehicleInfo.model) formData.append('model', vehicleInfo.model);
      if (vehicleInfo.year) formData.append('year', vehicleInfo.year);
      formData.append('modificationType', modificationType);
      
      const localUri = vehicleImage.uri;
      const filename = localUri.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      
      formData.append('vehicleImage', { uri: localUri, name: filename, type } as any);
      
      const res = await createCustomizationProject(formData);
      if (res.success) {
        setProjectId(res.data.project._id);
        setCurrentStep(1);
      } else {
        Alert.alert('Upload Failed', res.error || 'Failed to create project');
      }
    } catch (err) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  // ─── Step 4: Generate ──────────────────────────────────────────────────────

  const handleAddMod = () => {
    if (!newMod.trim()) return;
    setModifications([...modifications, { id: Date.now().toString(), description: newMod.trim() }]);
    setNewMod('');
  };

  const removeMod = (id: string) => {
    setModifications(modifications.filter(m => m.id !== id));
  };

  const handleGenerate = async () => {
    if (!projectId) return;
    
    if (modificationType === 'multi_modification') {
      if (modifications.length === 0) return Alert.alert('Error', 'Please add at least one modification');
    } else {
      if (!prompt.trim()) return Alert.alert('Error', 'Please describe the modifications');
    }
    
    setIsGenerating(true);
    setCurrentStep(3); // Show loading screen
    
    try {
      const payload: any = {};
      if (modificationType === 'multi_modification') {
        payload.modifications = modifications.map(m => ({ 
          category: 'exterior', 
          type: 'custom', 
          description: m.description 
        }));
      } else {
        payload.prompt = prompt;
      }
      
      const res = await generateCustomization(projectId, payload);
      if (res.success) {
        const genImages = res.data.project.generatedImages;
        if (genImages && genImages.length > 0) {
          setGeneratedImage(genImages[genImages.length - 1].url);
          setCurrentStep(4); // Review
        } else {
          throw new Error('No image returned');
        }
      } else {
        Alert.alert('Generation Failed', res.error || 'Failed to generate image');
        setCurrentStep(2); // Go back to prompt
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to generate customization');
      setCurrentStep(2);
    } finally {
      setIsGenerating(false);
    }
  };

  // ─── Render Helpers ────────────────────────────────────────────────────────

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      {STEPS.map((step, index) => (
        <View key={step} style={styles.progressStep}>
          <View style={[
            styles.progressDot, 
            { backgroundColor: index <= currentStep ? accent.primary : 'rgba(255,255,255,0.05)' },
            index === currentStep && styles.progressDotActive
          ]} />
          <Text style={[
            styles.progressText, 
            { color: index <= currentStep ? colors.text : colors.textSecondary }
          ]}>{step}</Text>
        </View>
      ))}
      <View style={[styles.progressLine, { backgroundColor: 'rgba(255,255,255,0.05)' }]} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient
        colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]}
        style={styles.container}
      >
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>New Project</Text>
          <View style={styles.headerBtn} />
        </View>

        {renderProgressBar()}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          
          {/* STEP 1: UPLOAD */}
          {currentStep === 0 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Upload Vehicle</Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>Upload a clear photo of the car you want to customize.</Text>
              
              <TouchableOpacity 
                style={[styles.uploadBox, { backgroundColor: colors.surface, borderColor: vehicleImage ? accent.primary : colors.headerBorder }]}
                onPress={() => pickImage(false)}
              >
                {vehicleImage ? (
                  <Image source={{ uri: vehicleImage.uri }} style={styles.uploadedImage} />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <Ionicons name="cloud-upload-outline" size={48} color={accent.primary} />
                    <Text style={[styles.uploadText, { color: colors.text }]}>Tap to browse gallery</Text>
                  </View>
                )}
              </TouchableOpacity>
              
              <Button title="Take Photo" variant="outline" icon="camera-outline" onPress={() => pickImage(true)} />
              
              <View style={[styles.divider, { backgroundColor: colors.headerBorder }]} />
              
              <Text style={[styles.inputLabel, { color: colors.text }]}>Vehicle Details (Optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.headerBorder }]}
                placeholder="Make (e.g. Honda)" placeholderTextColor={colors.textSecondary}
                value={vehicleInfo.make} onChangeText={t => setVehicleInfo({...vehicleInfo, make: t})}
              />
              <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.headerBorder }]}
                placeholder="Model (e.g. Civic)" placeholderTextColor={colors.textSecondary}
                value={vehicleInfo.model} onChangeText={t => setVehicleInfo({...vehicleInfo, model: t})}
              />
              
              <Button 
                title="Continue" 
                onPress={handleCreateProject} 
                loading={isGenerating} 
                disabled={!vehicleImage}
                style={{ marginTop: 20 }}
              />
            </View>
          )}

          {/* STEP 2: METHOD */}
          {currentStep === 1 && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Customization Method</Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>How would you like to customize?</Text>
              
              <TouchableOpacity 
                style={[styles.methodCard, modificationType === 'text' && { borderColor: accent.primary, backgroundColor: 'rgba(99, 84, 255, 0.1)' }]}
                onPress={() => setModificationType('text')}
              >
                <Ionicons name="color-wand" size={32} color={modificationType === 'text' ? accent.primary : colors.textSecondary} />
                <View style={styles.methodInfo}>
                  <Text style={[styles.methodTitle, { color: colors.text }]}>Describe it to AI</Text>
                  <Text style={[styles.methodDesc, { color: colors.textSecondary }]}>Simply type what you want changed (e.g., "Matte black paint")</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.methodCard, modificationType === 'multi_modification' && { borderColor: accent.pink, backgroundColor: 'rgba(236, 72, 153, 0.1)' }]}
                onPress={() => setModificationType('multi_modification')}
              >
                <Ionicons name="list" size={32} color={modificationType === 'multi_modification' ? accent.pink : colors.textSecondary} />
                <View style={styles.methodInfo}>
                  <Text style={[styles.methodTitle, { color: colors.text }]}>Multi-Modification</Text>
                  <Text style={[styles.methodDesc, { color: colors.textSecondary }]}>Apply multiple changes at once from a detailed list.</Text>
                </View>
              </TouchableOpacity>
              
              <Button title="Continue" onPress={() => setCurrentStep(2)} style={{ marginTop: 20 }} />
            </View>
          )}

          {/* STEP 3: DESCRIBE */}
          {currentStep === 2 && (
            <View style={styles.stepContainer}>
              {modificationType === 'multi_modification' ? (
                <>
                  <Text style={[styles.stepTitle, { color: colors.text }]}>List Modifications</Text>
                  <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>Add each specific change you want to make.</Text>
                  
                  {modifications.map(mod => (
                    <View key={mod.id} style={styles.modItem}>
                      <Text style={[styles.modText, { color: colors.text }]}>{mod.description}</Text>
                      <TouchableOpacity onPress={() => removeMod(mod.id)} style={styles.removeBtn}>
                        <Ionicons name="trash-outline" size={20} color={accent.red || '#ef4444'} />
                      </TouchableOpacity>
                    </View>
                  ))}
                  
                  <View style={styles.addModRow}>
                    <TextInput
                      style={[styles.addModInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.headerBorder }]}
                      placeholder="E.g., Matte black wrap..."
                      placeholderTextColor={colors.textSecondary}
                      value={newMod}
                      onChangeText={setNewMod}
                      onSubmitEditing={handleAddMod}
                    />
                    <TouchableOpacity onPress={handleAddMod} style={[styles.addModBtn, { backgroundColor: accent.primary }]}>
                      <Ionicons name="add" size={24} color="#fff" />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={[styles.hintBox, { marginTop: 16 }]}>
                    <Ionicons name="bulb-outline" size={20} color={accent.lime} />
                    <Text style={[styles.hintText, { color: colors.textSecondary }]}>Add multiple items one by one. The AI will combine them into one stunning design.</Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.stepTitle, { color: colors.text }]}>Design Prompt</Text>
                  <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>Describe how you want your car to look.</Text>
                  
                  <TextInput
                    style={[styles.textArea, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.headerBorder }]}
                    placeholder="E.g., Matte black wrap with 19-inch gold alloy rims and dark tinted windows..."
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                    value={prompt}
                    onChangeText={setPrompt}
                  />
                  
                  <View style={styles.hintBox}>
                    <Ionicons name="bulb-outline" size={20} color={accent.lime} />
                    <Text style={[styles.hintText, { color: colors.textSecondary }]}>Be specific for better results. Mention colors, finishes (matte/gloss), and part styles.</Text>
                  </View>
                </>
              )}
              
              <Button title="Generate Magic" onPress={handleGenerate} icon="sparkles" style={{ marginTop: 20 }} />
            </View>
          )}

          {/* STEP 4: GENERATING (LOADING) */}
          {currentStep === 3 && (
            <View style={styles.loadingContainer}>
              <View style={styles.pulseBox}>
                <Ionicons name="car-sport" size={64} color={accent.primary} />
                <ActivityIndicator size="large" color={accent.pink} style={styles.spinnerAbs} />
              </View>
              <Text style={[styles.loadingTitle, { color: colors.text }]}>AI is redesigning your car...</Text>
              <Text style={[styles.loadingDesc, { color: colors.textSecondary }]}>This usually takes 15-30 seconds.</Text>
            </View>
          )}

          {/* STEP 5: REVIEW */}
          {currentStep === 4 && generatedImage && (
            <View style={styles.stepContainer}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Your Design is Ready!</Text>
              
              <Card style={styles.resultCard}>
                <Text style={[styles.resultLabel, { color: colors.text }]}>After (AI Generated)</Text>
                <Image source={{ uri: generatedImage }} style={styles.resultImage} />
                <Text style={[styles.resultLabel, { color: colors.text, marginTop: 16 }]}>Before (Original)</Text>
                <Image source={{ uri: vehicleImage.uri }} style={styles.resultImage} />
              </Card>
              
              <View style={styles.actionGrid}>
                <Button 
                  title="Save & View" 
                  onPress={() => navigation.navigate('ProjectDetail', { projectId })} 
                  style={{ flex: 1 }} 
                />
                <Button 
                  title="Try Again" 
                  variant="outline"
                  onPress={() => setCurrentStep(2)} 
                  style={{ flex: 1 }} 
                />
              </View>
              
              <Button 
                title="Request Workshop Quote" 
                variant="outline"
                icon="pricetag"
                onPress={() => navigation.navigate('QuoteRequest', { projectId })} 
                style={{ marginTop: 12 }}
              />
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
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
  },
  headerBtn: { width: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  
  progressContainer: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, position: 'relative' },
  progressStep: { alignItems: 'center', zIndex: 2 },
  progressDot: { width: 12, height: 12, borderRadius: 6, marginBottom: 4 },
  progressDotActive: { transform: [{ scale: 1.5 }] },
  progressText: { fontSize: 10, fontWeight: '600' },
  progressLine: { position: 'absolute', top: 25, left: 30, right: 30, height: 2, zIndex: 1 },
  
  scrollContent: { padding: 16, paddingBottom: 40 },
  stepContainer: { gap: 16 },
  stepTitle: { fontSize: 24, fontWeight: '800' },
  stepDesc: { fontSize: 14, marginBottom: 8 },
  
  uploadBox: { height: 240, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', overflow: 'hidden' },
  uploadedImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  uploadPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  uploadText: { fontSize: 16, fontWeight: '600' },
  
  divider: { height: 1, marginVertical: 10 },
  inputLabel: { fontSize: 14, fontWeight: '600', marginBottom: -8 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16 },
  
  methodCard: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.05)', gap: 16 },
  methodInfo: { flex: 1 },
  methodTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  methodDesc: { fontSize: 13, lineHeight: 18 },
  
  textArea: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, minHeight: 140 },
  hintBox: { flexDirection: 'row', padding: 16, backgroundColor: 'rgba(132, 204, 22, 0.1)', borderRadius: 12, gap: 12, alignItems: 'flex-start' },
  hintText: { fontSize: 13, flex: 1, lineHeight: 18 },
  
  modItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 10, marginBottom: 8 },
  modText: { fontSize: 14, flex: 1 },
  removeBtn: { padding: 4 },
  addModRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  addModInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 16, height: 48, fontSize: 14 },
  addModBtn: { width: 48, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  
  loadingContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80, gap: 16 },
  pulseBox: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  spinnerAbs: { position: 'absolute', width: '100%', height: '100%' },
  loadingTitle: { fontSize: 20, fontWeight: '700', marginTop: 20 },
  loadingDesc: { fontSize: 14 },
  
  resultCard: { padding: 16 },
  resultLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  resultImage: { width: '100%', height: 200, borderRadius: 12, resizeMode: 'cover' },
  actionGrid: { flexDirection: 'row', gap: 12, marginTop: 12 },
});
