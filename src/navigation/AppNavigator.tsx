/**
 * AppNavigator v4.0 — Dual-Role Navigation
 *
 * Routing logic:
 * 1. Not authenticated → AuthStack (Login/Signup)
 * 2. Authenticated + no roleSelectedAt → RoleSelectionScreen
 * 3. Authenticated + role=workshop + no workshopId → WorkshopSetupScreen
 * 4. Authenticated + role=user → CustomerStack (existing, UNTOUCHED)
 * 5. Authenticated + role=workshop + workshopId → WorkshopStack (new)
 */
import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { connectSocket, disconnectSocket } from '../services/socket';

// Auth Screens
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { RoleSelectionScreen } from '../screens/RoleSelectionScreen';

// Customer Screens (existing — UNTOUCHED)
import { DashboardScreen } from '../screens/DashboardScreen';
import { AIChatScreen } from '../screens/AIChatScreen';
import { ServiceBookingScreen } from '../screens/ServiceBookingScreen';
import { FavouritesScreen } from '../screens/FavouritesScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { OBDDiagnosticScreen } from '../screens/OBDDiagnosticScreen';
import { ARRepairGuideScreen } from '../screens/ARRepairGuideScreen';
import { CarCustomizationScreen } from '../screens/CarCustomizationScreen';
import { ServiceHistoryScreen } from '../screens/ServiceHistoryScreen';
import { HelpSupportScreen } from '../screens/HelpSupportScreen';
import { VideoTutorialsScreen } from '../screens/VideoTutorialsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';

// AI Customization Studio
import { CustomizationStudioScreen } from '../screens/customization/CustomizationStudioScreen';
import { NewCustomizationScreen } from '../screens/customization/NewCustomizationScreen';
import { ProjectDetailScreen } from '../screens/customization/ProjectDetailScreen';
import { MyDesignsScreen } from '../screens/customization/MyDesignsScreen';
import { ModificationLibraryScreen } from '../screens/customization/ModificationLibraryScreen';
import { QuoteRequestScreen } from '../screens/customization/QuoteRequestScreen';

// Workshop Screens (new)
import { WorkshopSetupScreen } from '../screens/workshop/WorkshopSetupScreen';
import { WorkshopDashboardScreen } from '../screens/workshop/WorkshopDashboardScreen';
import { WorkshopBookingsScreen } from '../screens/workshop/WorkshopBookingsScreen';
import { WorkshopServicesScreen } from '../screens/workshop/WorkshopServicesScreen';
import { WorkshopScheduleScreen } from '../screens/workshop/WorkshopScheduleScreen';
import { WorkshopProfileScreen } from '../screens/workshop/WorkshopProfileScreen';
import { WorkshopAnalyticsScreen } from '../screens/workshop/WorkshopAnalyticsScreen';
import { WorkshopNotificationsScreen } from '../screens/workshop/WorkshopNotificationsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

// ═══════════════════════════════════════════════════════════════════════════
// LOADING SCREEN
// ═══════════════════════════════════════════════════════════════════════════

function LoadingScreen() {
  const { colors, accent, gradients } = useTheme();
  return (
    <LinearGradient
      colors={[colors.authGradientStart, colors.authGradientMid, colors.authGradientEnd]}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}
    >
      <LinearGradient colors={gradients.primary} style={{ width: 72, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="car-sport" size={40} color="#fff" />
      </LinearGradient>
      <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>EasyCar</Text>
      <ActivityIndicator size="large" color={accent.primary} />
      <Text style={{ color: colors.authSubtext, fontSize: 13 }}>Loading your experience...</Text>
    </LinearGradient>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOMER DRAWER (existing, preserved exactly)
// ═══════════════════════════════════════════════════════════════════════════

function CustomerDrawerContent(props: any) {
  const { colors, accent, gradients, profile } = useTheme();

  const drawerItems = [
    { label: 'Dashboard', icon: 'home-outline', route: 'HomeTabs', params: { screen: 'Home' } },
    { label: 'AI Assistant', icon: 'chatbubble-ellipses-outline', route: 'HomeTabs', params: { screen: 'AIChat' } },
    { label: 'Book Service', icon: 'calendar-outline', route: 'HomeTabs', params: { screen: 'Book' } },
    { label: 'Favourites', icon: 'heart-outline', route: 'HomeTabs', params: { screen: 'Favourites' } },
    { divider: true },
    { label: 'OBD-II Diagnostic', icon: 'scan-outline', route: 'OBDDiagnostic' },
    { label: 'AR Repair Guides', icon: 'document-text-outline', route: 'ARRepairGuide' },
    { label: '3D Customizer', icon: 'color-wand-outline', route: 'NewCustomization' },
    { label: 'Video Tutorials', icon: 'videocam-outline', route: 'VideoTutorials' },
    { divider: true },
    { label: 'Service History', icon: 'time-outline', route: 'ServiceHistory' },
    { label: 'Notifications', icon: 'notifications-outline', route: 'Notifications' },
    { label: 'Help & Support', icon: 'help-circle-outline', route: 'HelpSupport' },
    { label: 'Settings', icon: 'settings-outline', route: 'HomeTabs', params: { screen: 'Settings' } },
  ];

  return (
    <DrawerContentScrollView {...props} style={{ backgroundColor: colors.background }}>
      <View style={[drawerStyles.profileSection, { borderBottomColor: colors.headerBorder }]}>
        <LinearGradient colors={gradients.primary} style={drawerStyles.avatar}>
          <Ionicons name="person" size={28} color="#fff" />
        </LinearGradient>
        <View style={drawerStyles.profileInfo}>
          <Text style={[drawerStyles.profileName, { color: colors.text }]}>{profile.name}</Text>
          <Text style={[drawerStyles.profileEmail, { color: colors.textAccent }]}>{profile.email}</Text>
          <Text style={[drawerStyles.profileSince, { color: colors.textSecondary }]}>
            {profile.vehicle} {profile.vehicleYear}
          </Text>
        </View>
      </View>

      {drawerItems.map((item, index) => {
        if ('divider' in item && item.divider) {
          return <View key={`divider-${index}`} style={[drawerStyles.divider, { backgroundColor: colors.headerBorder }]} />;
        }
        return (
          <TouchableOpacity
            key={item.label}
            style={drawerStyles.drawerItem}
            activeOpacity={0.7}
            onPress={() => {
              if (item.params) {
                props.navigation.navigate(item.route!, item.params);
              } else {
                props.navigation.navigate(item.route!);
              }
              props.navigation.closeDrawer();
            }}
          >
            <Ionicons name={item.icon as any} size={20} color={colors.textAccent} />
            <Text style={[drawerStyles.drawerLabel, { color: colors.text }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}

      <View style={[drawerStyles.appInfo, { borderTopColor: colors.headerBorder }]}>
        <Text style={[drawerStyles.appName, { color: colors.textMuted }]}>EasyCar v4.0.0</Text>
        <Text style={[drawerStyles.appTag, { color: colors.textMuted }]}>AI Platform</Text>
      </View>
    </DrawerContentScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CUSTOMER TABS (existing, preserved exactly)
// ═══════════════════════════════════════════════════════════════════════════

function CustomerTabs() {
  const { colors, accent } = useTheme();
  const { user } = useAuth();
  const userName = user?.name || 'User';
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: 65 + Math.max(insets.bottom, 10),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 10),
        },
        tabBarActiveTintColor: accent.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' as const, marginTop: 4 },
        tabBarIcon: ({ focused, color }) => {
          let iconName: any = 'home';
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'AIChat') iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          else if (route.name === 'Book') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'Favourites') iconName = focused ? 'heart' : 'heart-outline';
          else if (route.name === 'Settings') iconName = focused ? 'settings' : 'settings-outline';
          if (focused) {
            return (
              <View style={tabStyles.activeIcon}>
                <Ionicons name={iconName} size={22} color={accent.primary} />
              </View>
            );
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} initialParams={{ userName }} />
      <Tab.Screen name="AIChat" component={AIChatScreen} options={{ title: 'AI Chat' }} />
      <Tab.Screen name="Book" component={ServiceBookingScreen} />
      <Tab.Screen name="Favourites" component={FavouritesScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

function CustomerDrawer() {
  const { colors } = useTheme();
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomerDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { backgroundColor: colors.background, width: 280 },
        overlayColor: colors.overlay,
      }}
    >
      <Drawer.Screen name="HomeTabs" component={CustomerTabs} />
    </Drawer.Navigator>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// WORKSHOP DRAWER (new)
// ═══════════════════════════════════════════════════════════════════════════

function WorkshopDrawerContent(props: any) {
  const { colors, accent, gradients, profile } = useTheme();
  const { signOut } = useAuth();

  const drawerItems = [
    { label: 'Dashboard', icon: 'grid-outline', route: 'WorkshopTabs', params: { screen: 'WDashboard' } },
    { label: 'Bookings', icon: 'calendar-outline', route: 'WorkshopTabs', params: { screen: 'WBookings' } },
    { label: 'Services', icon: 'construct-outline', route: 'WorkshopTabs', params: { screen: 'WServices' } },
    { label: 'Analytics', icon: 'bar-chart-outline', route: 'WorkshopTabs', params: { screen: 'WAnalytics' } },
    { divider: true },
    { label: 'Schedule', icon: 'time-outline', route: 'WorkshopSchedule' },
    { label: 'Notifications', icon: 'notifications-outline', route: 'WorkshopNotifications' },
    { label: 'Workshop Profile', icon: 'business-outline', route: 'WorkshopTabs', params: { screen: 'WProfile' } },
  ];

  return (
    <DrawerContentScrollView {...props} style={{ backgroundColor: colors.background }}>
      <View style={[drawerStyles.profileSection, { borderBottomColor: colors.headerBorder }]}>
        <LinearGradient colors={gradients.orange} style={drawerStyles.avatar}>
          <Ionicons name="construct" size={28} color="#fff" />
        </LinearGradient>
        <View style={drawerStyles.profileInfo}>
          <Text style={[drawerStyles.profileName, { color: colors.text }]}>{profile.name}</Text>
          <Text style={[drawerStyles.profileEmail, { color: colors.textAccent }]}>{profile.email}</Text>
          <View style={[drawerStyles.roleBadge, { backgroundColor: `${accent.orange}20` }]}>
            <Text style={{ color: accent.orange, fontSize: 11, fontWeight: '600' }}>Workshop Owner</Text>
          </View>
        </View>
      </View>

      {drawerItems.map((item, index) => {
        if ('divider' in item && item.divider) {
          return <View key={`divider-${index}`} style={[drawerStyles.divider, { backgroundColor: colors.headerBorder }]} />;
        }
        return (
          <TouchableOpacity
            key={item.label}
            style={drawerStyles.drawerItem}
            activeOpacity={0.7}
            onPress={() => {
              if (item.params) {
                props.navigation.navigate(item.route!, item.params);
              } else {
                props.navigation.navigate(item.route!);
              }
              props.navigation.closeDrawer();
            }}
          >
            <Ionicons name={item.icon as any} size={20} color={colors.textAccent} />
            <Text style={[drawerStyles.drawerLabel, { color: colors.text }]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}

      {/* Sign Out */}
      <TouchableOpacity style={[drawerStyles.drawerItem, { marginTop: 16 }]} onPress={signOut}>
        <Ionicons name="log-out-outline" size={20} color={accent.red} />
        <Text style={[drawerStyles.drawerLabel, { color: accent.red }]}>Sign Out</Text>
      </TouchableOpacity>

      <View style={[drawerStyles.appInfo, { borderTopColor: colors.headerBorder }]}>
        <Text style={[drawerStyles.appName, { color: colors.textMuted }]}>EasyCar v4.0.0</Text>
        <Text style={[drawerStyles.appTag, { color: colors.textMuted }]}>Workshop Manager</Text>
      </View>
    </DrawerContentScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// WORKSHOP TABS (new)
// ═══════════════════════════════════════════════════════════════════════════

function WorkshopTabs() {
  const { colors, accent } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: 65 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom,
        },
        tabBarActiveTintColor: accent.orange,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '500' as const },
        tabBarIcon: ({ focused, color }) => {
          let iconName: any = 'grid';
          if (route.name === 'WDashboard') iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'WBookings') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'WServices') iconName = focused ? 'construct' : 'construct-outline';
          else if (route.name === 'WAnalytics') iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          else if (route.name === 'WProfile') iconName = focused ? 'business' : 'business-outline';
          if (focused) {
            return (
              <View style={[tabStyles.activeIcon, { backgroundColor: 'rgba(255,152,0,0.15)' }]}>
                <Ionicons name={iconName} size={22} color={accent.orange} />
              </View>
            );
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="WDashboard" component={WorkshopDashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="WBookings" component={WorkshopBookingsScreen} options={{ title: 'Bookings' }} />
      <Tab.Screen name="WServices" component={WorkshopServicesScreen} options={{ title: 'Services' }} />
      <Tab.Screen name="WAnalytics" component={WorkshopAnalyticsScreen} options={{ title: 'Analytics' }} />
      <Tab.Screen name="WProfile" component={WorkshopProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function WorkshopDrawer() {
  const { colors } = useTheme();
  return (
    <Drawer.Navigator
      drawerContent={(props) => <WorkshopDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { backgroundColor: colors.background, width: 280 },
        overlayColor: colors.overlay,
      }}
    >
      <Drawer.Screen name="WorkshopTabs" component={WorkshopTabs} />
    </Drawer.Navigator>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT NAVIGATOR — Role-based routing
// ═══════════════════════════════════════════════════════════════════════════

export function AppNavigator() {
  const { colors } = useTheme();
  const { isAuthenticated, isLoading, user, needsRoleSelection, needsWorkshopSetup } = useAuth();

  // Connect/disconnect socket based on auth state
  useEffect(() => {
    if (isAuthenticated) {
      connectSocket();
    } else {
      disconnectSocket();
    }
    return () => { disconnectSocket(); };
  }, [isAuthenticated]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  const navTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {!isAuthenticated ? (
          /* ── AUTH SCREENS ── */
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : needsRoleSelection ? (
          /* ── ROLE SELECTION (new user, no role chosen yet) ── */
          <>
            <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
          </>
        ) : needsWorkshopSetup ? (
          /* ── WORKSHOP SETUP (workshop owner, no workshop created yet) ── */
          <>
            <Stack.Screen name="WorkshopSetup" component={WorkshopSetupScreen} />
          </>
        ) : user?.role === 'workshop' ? (
          /* ── WORKSHOP OWNER DASHBOARD ── */
          <>
            <Stack.Screen name="WorkshopMain" component={WorkshopDrawer} />
            <Stack.Screen name="WorkshopSchedule" component={WorkshopScheduleScreen} />
            <Stack.Screen name="WorkshopNotifications" component={WorkshopNotificationsScreen} />
          </>
        ) : (
          /* ── CUSTOMER DASHBOARD (existing, 100% untouched) ── */
          <>
            <Stack.Screen name="Main" component={CustomerDrawer} />
            <Stack.Screen name="ARRepairGuide" component={ARRepairGuideScreen} />
            <Stack.Screen name="ServiceBooking" component={ServiceBookingScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
      
            {/* AI Customization Studio */}
            <Stack.Screen name="CustomizationStudio" component={CustomizationStudioScreen} />
            <Stack.Screen name="NewCustomization" component={NewCustomizationScreen} />
            <Stack.Screen name="ProjectDetail" component={ProjectDetailScreen} />
            <Stack.Screen name="MyDesigns" component={MyDesignsScreen} />
            <Stack.Screen name="ModificationLibrary" component={ModificationLibraryScreen} />
            <Stack.Screen name="QuoteRequest" component={QuoteRequestScreen} />
            
            <Stack.Screen name="OBDDiagnostic" component={OBDDiagnosticScreen} />
            <Stack.Screen name="CarCustomization" component={CarCustomizationScreen} />
            <Stack.Screen name="ServiceHistory" component={ServiceHistoryScreen} />
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
            <Stack.Screen name="VideoTutorials" component={VideoTutorialsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════

const tabStyles = StyleSheet.create({
  activeIcon: {
    backgroundColor: 'rgba(99,84,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});

const drawerStyles = StyleSheet.create({
  profileSection: {
    paddingHorizontal: 16, paddingVertical: 20,
    borderBottomWidth: 1, marginBottom: 8,
    gap: 12, flexDirection: 'row', alignItems: 'center',
  },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  profileInfo: { flex: 1, gap: 2 },
  profileName: { fontSize: 16, fontWeight: '600' },
  profileEmail: { fontSize: 12 },
  profileSince: { fontSize: 11, marginTop: 2 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start', marginTop: 4 },
  divider: { height: 1, marginVertical: 8, marginHorizontal: 16 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingHorizontal: 18 },
  drawerLabel: { fontSize: 14, fontWeight: '500' },
  appInfo: { alignItems: 'center', paddingVertical: 20, marginTop: 16, borderTopWidth: 1, gap: 2 },
  appName: { fontSize: 12 },
  appTag: { fontSize: 10 },
});
