import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Ellipse, Path, G } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function CarCustomizationScreen({ navigation }: any) {
  const { colors, accent, gradients } = useTheme();
  const [activeTab, setActiveTab] = useState<'color' | 'wheels' | 'interior'>('color');
  const [selectedColor, setSelectedColor] = useState('#1e40af');
  const [selectedWheels, setSelectedWheels] = useState('Sport');
  const [selectedInterior, setSelectedInterior] = useState('Black Leather');

  const carColors = [
    { name: 'Blue', hex: '#1e40af' }, { name: 'Red', hex: '#dc2626' }, { name: 'Black', hex: '#1f2937' },
    { name: 'White', hex: '#e5e7eb' }, { name: 'Silver', hex: '#9ca3af' }, { name: 'Green', hex: '#166534' },
    { name: 'Orange', hex: '#ea580c' }, { name: 'Purple', hex: '#7c3aed' },
  ];
  const wheels = ['Standard', 'Sport', 'Premium', 'Rally'];
  const interiors = ['Black Leather', 'Brown Leather', 'Gray Fabric', 'Cream Suede'];

  const CarSVG = () => (
    <Svg width={SCREEN_WIDTH - 80} height={160} viewBox="0 0 400 180">
      <G>
        <Path d="M 60 120 Q 60 80 100 60 L 160 40 Q 200 30 240 40 L 300 60 Q 340 80 340 120 Z" fill={selectedColor} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <Path d="M 130 58 Q 150 45 200 42 L 200 85 L 130 85 Z" fill="rgba(147,197,253,0.3)" stroke="rgba(147,197,253,0.5)" strokeWidth="0.5" />
        <Path d="M 200 42 Q 250 45 270 58 L 270 85 L 200 85 Z" fill="rgba(147,197,253,0.3)" stroke="rgba(147,197,253,0.5)" strokeWidth="0.5" />
        <Path d="M 80 100 L 320 100" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
        <Rect x="50" y="120" width="300" height="15" rx="5" fill="rgba(0,0,0,0.3)" />
        <Ellipse cx="120" cy="135" rx="25" ry="25" fill="#374151" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
        <Ellipse cx="120" cy="135" rx="15" ry="15" fill="#1f2937" />
        <Ellipse cx="120" cy="135" rx="4" ry="4" fill={colors.textAccent} />
        <Ellipse cx="280" cy="135" rx="25" ry="25" fill="#374151" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
        <Ellipse cx="280" cy="135" rx="15" ry="15" fill="#1f2937" />
        <Ellipse cx="280" cy="135" rx="4" ry="4" fill={colors.textAccent} />
        <Ellipse cx="78" cy="105" rx="10" ry="7" fill="rgba(253,224,71,0.6)" />
        <Ellipse cx="322" cy="105" rx="10" ry="7" fill="rgba(239,68,68,0.6)" />
      </G>
    </Svg>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color={colors.textSecondary} /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={[styles.headerTitle, { color: colors.text }]}>Car Customization</Text><Text style={[styles.headerSub, { color: colors.textSecondary }]}>Design your dream ride</Text></View>
          <Button title="Reset" onPress={() => { setSelectedColor('#1e40af'); setSelectedWheels('Sport'); setSelectedInterior('Black Leather'); Alert.alert('Reset', 'Defaults restored'); }} variant="outline" size="sm" />
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Card>
            <LinearGradient colors={['rgba(59,130,246,0.08)', 'rgba(139,92,246,0.08)']} style={styles.previewArea}>
              <Badge text="3D Preview" variant="blue" />
              <CarSVG />
              <View style={styles.rotateHint}><Ionicons name="sync" size={14} color={colors.textSecondary} /><Text style={[styles.hintText, { color: colors.textSecondary }]}>Swipe to rotate</Text></View>
            </LinearGradient>
          </Card>

          <View style={styles.tabRow}>
            {(['color', 'wheels', 'interior'] as const).map(tab => (
              <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={{ flex: 1 }}>
                {activeTab === tab ? (
                  <LinearGradient colors={gradients.primary} style={styles.tabBtn}><Text style={styles.tabActive}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</Text></LinearGradient>
                ) : (
                  <View style={[styles.tabBtn, styles.tabInactive, { borderColor: colors.cardBorder }]}><Text style={[styles.tabText, { color: colors.textSecondary }]}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</Text></View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'color' && (
            <Card>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>Exterior Color</Text>
                <View style={styles.colorGrid}>
                  {carColors.map(color => (
                    <TouchableOpacity key={color.name} onPress={() => setSelectedColor(color.hex)} style={[styles.colorBtn, selectedColor === color.hex && styles.colorBtnSelected]}>
                      <View style={[styles.colorSwatch, { backgroundColor: color.hex }]} />
                      <Text style={[styles.colorName, { color: colors.textSecondary }]}>{color.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </Card>
          )}

          {activeTab === 'wheels' && (
            <Card>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>Wheel Type</Text>
                {wheels.map(w => (
                  <TouchableOpacity key={w} onPress={() => setSelectedWheels(w)} style={[styles.wheelOption, selectedWheels === w && styles.wheelSelected]}>
                    <View style={styles.wheelIcon}><Ionicons name="ellipse" size={28} color={selectedWheels === w ? colors.textAccent : colors.textMuted} /></View>
                    <View style={{ flex: 1 }}><Text style={[styles.wheelName, { color: colors.text }]}>{w}</Text><Text style={[styles.wheelDesc, { color: colors.textSecondary }]}>{w === 'Standard' ? '16" Steel Rims' : w === 'Sport' ? '18" Alloy Rims' : w === 'Premium' ? '19" Chrome Rims' : '17" Off-road Rims'}</Text></View>
                    {selectedWheels === w && <Ionicons name="checkmark-circle" size={22} color={colors.textAccent} />}
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {activeTab === 'interior' && (
            <Card>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>Interior Material</Text>
                {interiors.map(int => (
                  <TouchableOpacity key={int} onPress={() => setSelectedInterior(int)} style={[styles.wheelOption, selectedInterior === int && styles.wheelSelected]}>
                    <View style={[styles.intSwatch, { backgroundColor: int.includes('Black') ? '#1f2937' : int.includes('Brown') ? '#78350f' : int.includes('Gray') ? '#6b7280' : '#d4c5a9' }]} />
                    <Text style={[styles.wheelName, { flex: 1, color: colors.text }]}>{int}</Text>
                    {selectedInterior === int && <Ionicons name="checkmark-circle" size={22} color={colors.textAccent} />}
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          <Card>
            <View style={styles.summaryContent}>
              <Text style={[styles.optionTitle, { color: colors.text }]}>Configuration Summary</Text>
              <View style={styles.summaryRow}><Text style={[styles.sumLabel, { color: colors.textSecondary }]}>Color</Text><Text style={[styles.sumValue, { color: colors.text }]}>{carColors.find(c => c.hex === selectedColor)?.name}</Text></View>
              <View style={styles.summaryRow}><Text style={[styles.sumLabel, { color: colors.textSecondary }]}>Wheels</Text><Text style={[styles.sumValue, { color: colors.text }]}>{selectedWheels}</Text></View>
              <View style={styles.summaryRow}><Text style={[styles.sumLabel, { color: colors.textSecondary }]}>Interior</Text><Text style={[styles.sumValue, { color: colors.text }]}>{selectedInterior}</Text></View>
              <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: colors.cardBorder }]}><Text style={[styles.totalLabel, { color: colors.text }]}>Est. Customization Cost</Text><Text style={[styles.totalValue, { color: colors.text }]}>Rs 45,000</Text></View>
              <Button title="Save Configuration" onPress={() => Alert.alert('Saved', 'Your customization has been saved!')} fullWidth icon={<Ionicons name="save" size={16} color="#fff" />} />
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
  previewArea: { padding: 20, alignItems: 'center', gap: 14, borderRadius: 16 },
  rotateHint: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hintText: { fontSize: 12 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: { paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabInactive: { borderWidth: 1 },
  tabActive: { color: '#fff', fontSize: 14, fontWeight: '600' },
  tabText: { fontSize: 14 },
  optionContent: { padding: 16, gap: 14 },
  optionTitle: { fontSize: 16, fontWeight: '600' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorBtn: { alignItems: 'center', gap: 6, padding: 8, borderRadius: 10, borderWidth: 1, borderColor: 'transparent', width: '22%' },
  colorBtnSelected: { borderColor: '#60a5fa', backgroundColor: 'rgba(59,130,246,0.1)' },
  colorSwatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  colorName: { fontSize: 11 },
  wheelOption: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  wheelSelected: { borderColor: 'rgba(59,130,246,0.3)', backgroundColor: 'rgba(59,130,246,0.08)' },
  wheelIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(31,41,55,0.8)', alignItems: 'center', justifyContent: 'center' },
  wheelName: { fontSize: 14, fontWeight: '500' },
  wheelDesc: { fontSize: 12 },
  intSwatch: { width: 38, height: 38, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  summaryContent: { padding: 16, gap: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  sumLabel: { fontSize: 14 },
  sumValue: { fontSize: 14, fontWeight: '500' },
  totalRow: { borderTopWidth: 1, paddingTop: 12, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: '600' },
  totalValue: { fontSize: 20, fontWeight: '700' },
});
