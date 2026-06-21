export const Colors = {
  primary: 'rgb(99, 84, 255)',
  primaryDark: 'rgb(79, 70, 229)',
  primaryGradient: ['rgb(99, 84, 255)', 'rgb(79, 70, 229)'] as const,

  background: '#0f172a',
  backgroundSecondary: '#1e293b',
  card: 'rgba(30, 41, 59, 0.7)',
  cardBorder: 'rgba(71, 85, 105, 0.5)',

  text: '#ffffff',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  textAccent: '#60a5fa',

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

  inputBackground: 'rgba(15, 23, 42, 0.5)',
  inputBorder: 'rgba(59, 130, 246, 0.3)',

  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const Gradients = {
  primary: [Colors.primary, Colors.primaryDark] as [string, string],
  cyan: ['#06b6d4', '#3b82f6'] as [string, string],
  lime: ['#84cc16', '#10b981'] as [string, string],
  violet: ['#8b5cf6', '#a855f7'] as [string, string],
  orange: ['#f97316', '#ec4899'] as [string, string],
  pink: ['#ec4899', '#f43f5e'] as [string, string],
  blue: ['#3b82f6', '#6366f1'] as [string, string],
  background: ['#0f172a', '#1e293b', '#0f172a'] as [string, string, string],
};
