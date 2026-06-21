import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

// ─── Color Palettes ──────────────────────────────────────────────────────────

export const DarkColors = {
  // Backgrounds
  background: '#0f172a',
  backgroundSecondary: '#1e293b',
  backgroundGradientStart: '#111827',
  backgroundGradientMid: '#1f2937',
  backgroundGradientEnd: '#111827',
  card: 'rgba(30, 41, 59, 0.7)',
  cardBorder: 'rgba(71, 85, 105, 0.5)',

  // Text
  text: '#ffffff',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  textAccent: '#60a5fa',

  // Inputs
  inputBackground: 'rgba(15, 23, 42, 0.5)',
  inputBorder: 'rgba(59, 130, 246, 0.3)',

  // Status bar
  statusBarStyle: 'light' as const,

  // Tabs
  tabBarBackground: '#111827',
  tabBarBorder: 'rgba(55,65,81,0.5)',

  // Header
  headerBorder: 'rgba(55,65,81,0.5)',

  // Overlays
  overlay: 'rgba(0, 0, 0, 0.6)',

  // Surfaces
  surface: 'rgba(17,24,39,0.5)',
  surfaceBorder: 'rgba(55,65,81,0.3)',

  // Auth screen
  authGradientStart: '#172554',
  authGradientMid: '#1e3a5f',
  authGradientEnd: '#1e40af',
  authCard: 'rgba(30, 58, 95, 0.4)',
  authCardBorder: 'rgba(59, 130, 246, 0.3)',
  authSubtext: 'rgba(147, 197, 253, 0.8)',
  authDivider: 'rgba(59, 130, 246, 0.3)',
  authDividerText: 'rgba(147, 197, 253, 0.7)',

  // Chat
  chatInput: 'rgba(31,41,55,1)',
  userBubble: 'rgba(59,130,246,0.3)',
  userBubbleBorder: 'rgba(59,130,246,0.3)',
};

export const LightColors = {
  // Backgrounds
  background: '#f8fafc',
  backgroundSecondary: '#e2e8f0',
  backgroundGradientStart: '#f1f5f9',
  backgroundGradientMid: '#e2e8f0',
  backgroundGradientEnd: '#f1f5f9',
  card: 'rgba(255, 255, 255, 0.9)',
  cardBorder: 'rgba(203, 213, 225, 0.7)',

  // Text
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  textAccent: '#2563eb',

  // Inputs
  inputBackground: 'rgba(241, 245, 249, 0.8)',
  inputBorder: 'rgba(59, 130, 246, 0.3)',

  // Status bar
  statusBarStyle: 'dark' as const,

  // Tabs
  tabBarBackground: '#ffffff',
  tabBarBorder: 'rgba(203,213,225,0.6)',

  // Header
  headerBorder: 'rgba(203,213,225,0.6)',

  // Overlays
  overlay: 'rgba(0, 0, 0, 0.3)',

  // Surfaces
  surface: 'rgba(241,245,249,0.8)',
  surfaceBorder: 'rgba(203,213,225,0.5)',

  // Auth screen
  authGradientStart: '#dbeafe',
  authGradientMid: '#bfdbfe',
  authGradientEnd: '#93c5fd',
  authCard: 'rgba(255, 255, 255, 0.85)',
  authCardBorder: 'rgba(59, 130, 246, 0.2)',
  authSubtext: '#475569',
  authDivider: 'rgba(148, 163, 184, 0.4)',
  authDividerText: '#64748b',

  // Chat
  chatInput: '#f1f5f9',
  userBubble: 'rgba(59,130,246,0.15)',
  userBubbleBorder: 'rgba(59,130,246,0.25)',
};

// ─── Accent/Brand Colors (theme-independent) ────────────────────────────────

export const AccentColors = {
  primary: 'rgb(99, 84, 255)',
  primaryDark: 'rgb(79, 70, 229)',

  cyan: '#06b6d4',
  lime: '#84cc16',
  orange: '#f97316',
  pink: '#ec4899',
  red: '#ef4444',
  violet: '#8b5cf6',
  emerald: '#10b981',
  yellow: '#eab308',
  blue: '#3b82f6',

  success: '#22c55e',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

export const Gradients = {
  primary: [AccentColors.primary, AccentColors.primaryDark] as [string, string],
  cyan: ['#06b6d4', '#3b82f6'] as [string, string],
  lime: ['#84cc16', '#10b981'] as [string, string],
  violet: ['#8b5cf6', '#a855f7'] as [string, string],
  orange: ['#f97316', '#ec4899'] as [string, string],
  pink: ['#ec4899', '#f43f5e'] as [string, string],
  blue: ['#3b82f6', '#6366f1'] as [string, string],
};

// ─── User Profile ────────────────────────────────────────────────────────────

export interface UserProfile {
  name: string;
  email: string;
  memberSince: string;
  vehicle: string;
  vehicleYear: string;
}

// Default profile — empty/generic (populated by AuthContext after login)
const defaultProfile: UserProfile = {
  name: 'Guest',
  email: '',
  memberSince: '',
  vehicle: 'No vehicle',
  vehicleYear: '',
};

// ─── Theme Type ──────────────────────────────────────────────────────────────

export type ThemeColors = Omit<typeof DarkColors, 'statusBarStyle'> & { statusBarStyle: 'light' | 'dark' };

interface ThemeContextType {
  isDark: boolean;
  colors: ThemeColors;
  accent: typeof AccentColors;
  gradients: typeof Gradients;
  toggleTheme: () => void;
  profile: UserProfile;
  setProfile: (p: UserProfile) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// ─── Provider ────────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);

  const toggleTheme = useCallback(() => {
    setIsDark(prev => {
      const next = !prev;
      console.log('[Theme] Toggled to:', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextType>(() => ({
    isDark,
    colors: isDark ? DarkColors : LightColors,
    accent: AccentColors,
    gradients: Gradients,
    toggleTheme,
    profile,
    setProfile,
  }), [isDark, toggleTheme, profile]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
