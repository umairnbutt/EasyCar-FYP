// ============================================================
// EasyCar API Configuration — v4.0 Dual-Role
// ============================================================
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Auto-detect host IP — fallback to common local IP
const LOCAL_IP = '172.20.10.3';
const PORT = 5000;

const HOST = Platform.OS === 'web' ? 'localhost' : LOCAL_IP;

// Default URLs
export let BASE_URL = `http://${HOST}:${PORT}/api`;
export let SOCKET_URL = `http://${HOST}:${PORT}`;

// Dynamically override URL for development (called at startup)
export const updateBackendUrl = async (newIp: string) => {
  const host = newIp || HOST;
  BASE_URL = `http://${host}:${PORT}/api`;
  SOCKET_URL = `http://${host}:${PORT}`;
  await AsyncStorage.setItem('backend_ip', host);
};

export const loadSavedBackendUrl = async () => {
  try {
    const savedIp = await AsyncStorage.getItem('backend_ip');
    if (savedIp) {
      BASE_URL = `http://${savedIp}:${PORT}/api`;
      SOCKET_URL = `http://${savedIp}:${PORT}`;
    }
  } catch (e) {}
};

export const ENDPOINTS = {
  health: '/health',
  login: '/auth/login',
  register: '/auth/register',
  selectRole: '/auth/select-role',
  me: '/auth/me',
  changePassword: '/auth/change-password',
  updateProfile: '/auth/profile',
  googleAuth: '/auth/google',
  facebookAuth: '/auth/facebook',
  vehicles: '/vehicles',
  vehiclesMy: '/vehicles/my',
  diagnostics: '/diagnostics',
  diagnosticsLatest: '/diagnostics/latest',
  diagnosticsScan: '/diagnostics/scan',
  diagnosticsSubmit: '/diagnostics',
  bookings: '/bookings',
  workshops: '/workshops',
  workshopSetup: '/workshops/setup',
  workshopMyProfile: '/workshops/my/profile',
  workshopMyServices: '/workshops/my/services',
  workshopMySchedule: '/workshops/my/schedule',
  workshopMyBookings: '/workshops/my/bookings',
  workshopMyAnalytics: '/workshops/my/analytics',
  workshopMyImages: '/workshops/my/images',
  workshopMyLogo: '/workshops/my/logo',
  workshopSlots: '/workshops/slots',
  notifications: '/notifications',
  notificationsReadAll: '/notifications/read-all',
  aiChat: '/ai/chat',
  aiHistory: '/ai/history',
  aiAnalysis: '/ai/analysis',
  analyticsDtcFrequency: '/analytics/dtc-frequency',
  analyticsRiskDistribution: '/analytics/risk-distribution',
  analyticsAvgHealth: '/analytics/avg-health',
  analyticsFailureFrequency: '/analytics/failure-frequency',
  analyticsMaintenanceTrends: '/analytics/maintenance-trends',
  analyticsWorkshopDemand: '/analytics/workshop-demand',
  customizationProjects: '/customization',
  customizationGenerate: '/customization/{id}/generate',
  customizationRecommendations: '/customization/{id}/recommendations',
  customizationStandaloneRecommendations: '/customization/recommendations',
  customizationQuote: '/customization/{id}/quote',
  customizationQuoteRespond: '/customization/{id}/quote/respond',
  customizationFavorite: '/customization/{id}/favorite',
  customizationShare: '/customization/{id}/share',
  customizationShared: '/customization/shared',
  customizationLibrary: '/customization/library/categories',
  customizationLibraryCategory: '/customization/library',
  customizationUploadImage: '/customization/{id}/upload-image',
};

export default { BASE_URL, SOCKET_URL, ENDPOINTS, LOCAL_IP, PORT };
