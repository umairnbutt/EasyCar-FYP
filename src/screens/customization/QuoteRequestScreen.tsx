import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { getWorkshops, requestCustomizationQuote } from '../../services/api';

export function QuoteRequestScreen({ navigation, route }: any) {
  const { projectId } = route.params;
  const { colors, accent } = useTheme();
  
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchWorkshops();
  }, []);

  const fetchWorkshops = async () => {
    try {
      const res = await getWorkshops(); // From existing API
      if (res.success && res.data?.workshops) {
        setWorkshops(res.data.workshops);
      } else if (res.success && Array.isArray(res.data)) {
        setWorkshops(res.data);
      } else {
        setWorkshops([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedWorkshop) return Alert.alert('Selection Required', 'Please select a workshop to send the quote to.');
    
    setIsSubmitting(true);
    try {
      const res = await requestCustomizationQuote(projectId, selectedWorkshop, notes);
      if (res.success) {
        Alert.alert('Quote Requested', 'The workshop has been notified and will respond shortly.', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert('Request Failed', res.error || 'Could not send quote request');
      }
    } catch (err) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Request Quote</Text>
          <View style={styles.headerBtn} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Select a Workshop</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>Choose a specialized workshop to quote your customization design.</Text>
          
          {isLoading ? (
            <ActivityIndicator size="large" color={accent.primary} style={{ marginVertical: 20 }} />
          ) : (
            <View style={styles.workshopList}>
              {workshops.map(ws => (
                <TouchableOpacity
                  key={ws._id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedWorkshop(ws._id)}
                >
                  <Card style={[styles.wsCard, selectedWorkshop === ws._id ? { borderColor: accent.primary, borderWidth: 2 } : {}] as any}>
                    <View style={styles.wsHeader}>
                      <View style={styles.wsInfo}>
                        <Text style={[styles.wsName, { color: colors.text }]}>{ws.name}</Text>
                        <View style={styles.wsLocation}>
                          <Ionicons name="location" size={12} color={colors.textSecondary} />
                          <Text style={[styles.wsAddress, { color: colors.textSecondary }]} numberOfLines={1}>{ws.location.address}</Text>
                        </View>
                      </View>
                      {selectedWorkshop === ws._id && (
                        <Ionicons name="checkmark-circle" size={24} color={accent.primary} />
                      )}
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>Additional Notes</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.headerBorder }]}
            placeholder="Add any specific details, budget constraints, or questions for the workshop..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={notes}
            onChangeText={setNotes}
          />
          
        </ScrollView>
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.headerBorder }]}>
          <Button 
            title="Send Quote Request" 
            icon="send"
            onPress={handleSubmit} 
            loading={isSubmitting}
            fullWidth
          />
        </View>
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
  
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  sectionDesc: { fontSize: 14, marginBottom: 16 },
  
  workshopList: { gap: 12 },
  wsCard: { padding: 16, borderWidth: 2, borderColor: 'transparent' },
  wsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wsInfo: { flex: 1 },
  wsName: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  wsLocation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wsAddress: { fontSize: 13 },
  
  textArea: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, minHeight: 120 },
  
  footer: { padding: 16, borderTopWidth: 1 },
});
