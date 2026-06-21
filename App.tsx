import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';
import { OBDProvider } from './src/context/OBDContext';
import { AppNavigator } from './src/navigation/AppNavigator';

import { useAuth } from './src/context/AuthContext';
import { usePushNotifications } from './src/hooks/usePushNotifications';

function AppContent() {
  const { colors } = useTheme();
  const { user } = useAuth();
  
  // Register for push notifications if authenticated
  usePushNotifications(!!user);

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <StatusBar style={colors.statusBarStyle} backgroundColor="transparent" translucent />
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AppNavigator />
      </View>
    </SafeAreaProvider>
  );
}

function Root() {
  return (
    <AuthProvider>
      <OBDProvider>
        <AppContent />
      </OBDProvider>
    </AuthProvider>
  );
}

import { loadSavedBackendUrl } from './src/services/config';

export default function App() {
  const [isReady, setIsReady] = React.useState(false);

  React.useEffect(() => {
    loadSavedBackendUrl().then(() => setIsReady(true));
  }, []);

  if (!isReady) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
