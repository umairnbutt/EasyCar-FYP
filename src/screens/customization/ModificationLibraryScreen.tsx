import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { Card } from '../../components/Card';
import { getCustomizationLibraryCategories, getCustomizationLibraryItems } from '../../services/api';

export function ModificationLibraryScreen({ navigation }: any) {
  const { colors, accent } = useTheme();
  
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [libraryData, setLibraryData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeCategory) {
      fetchLibraryItems(activeCategory);
    }
  }, [activeCategory]);

  const fetchCategories = async () => {
    try {
      const res = await getCustomizationLibraryCategories();
      if (res.success) {
        setCategories(res.data.categories);
        if (res.data.categories.length > 0) {
          setActiveCategory(res.data.categories[0].key);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLibraryItems = async (categoryKey: string) => {
    setIsLoading(true);
    try {
      const res = await getCustomizationLibraryItems(categoryKey);
      if (res.success) {
        setLibraryData(res.data.library[categoryKey]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Modification Library</Text>
          <View style={styles.headerBtn} />
        </View>

        {/* Categories Tab Bar */}
        <View style={[styles.tabsContainer, { borderBottomColor: colors.headerBorder }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.key}
                style={[styles.tab, activeCategory === cat.key && [styles.activeTab, { borderBottomColor: accent.primary }]]}
                onPress={() => setActiveCategory(cat.key)}
              >
                <Ionicons name={cat.icon as any} size={18} color={activeCategory === cat.key ? accent.primary : colors.textSecondary} />
                <Text style={[styles.tabText, { color: activeCategory === cat.key ? accent.primary : colors.textSecondary }]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {isLoading ? (
            <ActivityIndicator size="large" color={accent.primary} style={{ marginTop: 40 }} />
          ) : libraryData ? (
            <View style={styles.list}>
              {libraryData.items.map((item: any, i: number) => (
                <Card key={i} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={[styles.itemIcon, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                      <Ionicons name={item.icon as any} size={24} color={accent.primary} />
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={[styles.itemName, { color: colors.text }]}>{item.name}</Text>
                      <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>{item.description}</Text>
                    </View>
                  </View>
                  <View style={[styles.divider, { backgroundColor: colors.headerBorder }]} />
                  <View style={styles.itemFooter}>
                    <View>
                      <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>Est. Cost Range</Text>
                      <Text style={[styles.footerValue, { color: accent.lime }]}>
                        PKR {item.estimatedCostRange[0].toLocaleString()} - {item.estimatedCostRange[1].toLocaleString()}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          ) : null}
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
  
  tabsContainer: { borderBottomWidth: 1 },
  tabsScroll: { paddingHorizontal: 16 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: {},
  tabText: { fontSize: 15, fontWeight: '600' },
  
  content: { padding: 16, paddingBottom: 40 },
  list: { gap: 16 },
  itemCard: { padding: 16 },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  itemIcon: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  itemDesc: { fontSize: 13, lineHeight: 18 },
  divider: { height: 1, marginVertical: 12 },
  itemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLabel: { fontSize: 11, marginBottom: 2 },
  footerValue: { fontSize: 14, fontWeight: '700' },
});
