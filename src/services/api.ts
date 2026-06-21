// ============================================================
// EasyCar API Service Layer — v4.0 Dual-Role
// ============================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, ENDPOINTS } from './config';
export { ENDPOINTS };

const TOKEN_KEY = 'easycar_auth_token';
const USER_KEY = 'easycar_user_data';

const storeToken = async (token: string): Promise<void> => {
  try { await AsyncStorage.setItem(TOKEN_KEY, token); } catch (e) { console.error('[Auth] Store token failed:', e); }
};
const getToken = async (): Promise<string | null> => {
  try { return await AsyncStorage.getItem(TOKEN_KEY); } catch { return null; }
};
const storeUser = async (user: any): Promise<void> => {
  try { await AsyncStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) { console.error('[Auth] Store user failed:', e); }
};
const getUser = async (): Promise<any | null> => {
  try { const d = await AsyncStorage.getItem(USER_KEY); return d ? JSON.parse(d) : null; } catch { return null; }
};
const clearAuth = async (): Promise<void> => {
  try { await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]); } catch (e) { console.error('[Auth] Clear failed:', e); }
};
const getAuthHeaders = async (): Promise<Record<string, string>> => {
  const token = await getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

export const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${BASE_URL}${endpoint}`;
  try {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(url, {
      ...options,
      headers: { ...authHeaders, ...(options.headers || {}) },
    });
    const data = await response.json();
    if (response.status === 401) { await clearAuth(); }
    return data;
  } catch (error: any) {
    console.error(`[API] Error ${endpoint}:`, error.message);
    throw error;
  }
};

// ======================== Diagnostics ========================
export const submitDiagnostics = async (data: any) => {
  try {
    const res = await apiRequest(ENDPOINTS.diagnosticsSubmit, {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return { success: true, data: res };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
};
export const checkHealth = async () => {
  try { const data = await apiRequest(ENDPOINTS.health); return { success: true, data }; }
  catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Auth ========================
export const login = async (credentials: { email: string; password: string }) => {
  try {
    const data = await apiRequest(ENDPOINTS.login, { method: 'POST', body: JSON.stringify(credentials) });
    if (data.success && data.data) {
      await storeToken(data.data.token);
      await storeUser(data.data.user);
      return { success: true, token: data.data.token, user: data.data.user };
    }
    return { success: false, error: data.message || 'Login failed' };
  } catch (e: any) { return { success: false, error: 'Network error. Please check your connection.' }; }
};

export const register = async (userData: { name: string; email: string; phone: string; password: string; carMake?: string; carModel?: string; carYear?: string }) => {
  try {
    const data = await apiRequest(ENDPOINTS.register, { method: 'POST', body: JSON.stringify(userData) });
    if (data.success && data.data) {
      await storeToken(data.data.token);
      await storeUser(data.data.user);
      return { success: true, token: data.data.token, user: data.data.user };
    }
    return { success: false, error: data.message || 'Registration failed' };
  } catch (e: any) { return { success: false, error: 'Network error.' }; }
};

export const selectRole = async (role: string) => {
  try {
    const data = await apiRequest(ENDPOINTS.selectRole, { method: 'POST', body: JSON.stringify({ role }) });
    if (data.success && data.data) {
      await storeToken(data.data.token);
      await storeUser(data.data.user);
      return { success: true, token: data.data.token, user: data.data.user };
    }
    return { success: false, error: data.message || 'Role selection failed' };
  } catch (e: any) { return { success: false, error: 'Network error.' }; }
};

export const googleSignIn = async (tokenData: { idToken?: string; accessToken?: string }) => {
  try {
    const data = await apiRequest(ENDPOINTS.googleAuth, { method: 'POST', body: JSON.stringify(tokenData) });
    if (data.success && data.data) {
      await storeToken(data.data.token);
      await storeUser(data.data.user);
      return { success: true, token: data.data.token, user: data.data.user };
    }
    return { success: false, error: data.message || 'Google sign-in failed' };
  } catch (e: any) { return { success: false, error: 'Network error.' }; }
};

export const facebookSignIn = async (accessToken: string) => {
  try {
    const data = await apiRequest(ENDPOINTS.facebookAuth, { method: 'POST', body: JSON.stringify({ accessToken }) });
    if (data.success && data.data) {
      await storeToken(data.data.token);
      await storeUser(data.data.user);
      return { success: true, token: data.data.token, user: data.data.user };
    }
    return { success: false, error: data.message || 'Facebook sign-in failed' };
  } catch (e: any) { return { success: false, error: 'Network error.' }; }
};

export const logout = async () => { await clearAuth(); return { success: true }; };

export const getMe = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.me);
    if (data.success && data.data) return { success: true, user: data.data.user };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Vehicles ========================
export const getVehicleData = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.vehiclesMy);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message || 'Failed to load vehicle data' };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const addVehicle = async (vehicleData: { make: string; model: string; year: string; mileage?: number }) => {
  try {
    const data = await apiRequest(ENDPOINTS.vehicles, { method: 'POST', body: JSON.stringify(vehicleData) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const deleteVehicle = async (vehicleId: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.vehicles}/${vehicleId}`, { method: 'DELETE' });
    return { success: data.success, message: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Diagnostics ========================
export const getDiagnostics = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.diagnosticsLatest);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const submitDiagnostic = async (diagnosticData: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.diagnosticsSubmit, { method: 'POST', body: JSON.stringify(diagnosticData) });
    if (data.success) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getVehicleDiagnosticHistory = async (vehicleId: string) => {
  try {
    const data = await apiRequest(`/diagnostics/vehicle/${vehicleId}/history`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Service History / Bookings ========================
export const getServiceHistory = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.bookings);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const bookService = async (bookingData: { workshopId: string; serviceType: string; serviceId?: string; scheduledDate: string; scheduledSlot?: string; timeSlot?: string; vehicleId?: string; notes?: string }) => {
  try {
    const data = await apiRequest(ENDPOINTS.bookings, { method: 'POST', body: JSON.stringify(bookingData) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Notifications ========================
export const getNotifications = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.notifications);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const markAllNotificationsRead = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.notificationsReadAll, { method: 'PATCH' });
    return { success: data.success, message: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Workshops (Customer browsing) ========================
export const getWorkshops = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.workshops);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getWorkshopById = async (id: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.workshops}/${id}`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getWorkshopSlots = async (workshopId: string, date: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.workshopSlots}/${workshopId}?date=${date}`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================= FAVORITES =======================
export const getFavorites = async () => {
  try {
    const data = await apiRequest(`${BASE_URL}/favorites`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const quickRebook = async (favoriteId: string) => {
  try {
    const data = await apiRequest(`${BASE_URL}/favorites/quick-rebook`, {
      method: 'POST',
      body: JSON.stringify({ favoriteId })
    });
    return data;
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Workshop Owner APIs ========================
export const setupWorkshop = async (workshopData: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopSetup, { method: 'POST', body: JSON.stringify(workshopData) });
    if (data.success && data.data) {
      if (data.data.token) await storeToken(data.data.token);
      if (data.data.user) await storeUser(data.data.user);
      return { success: true, data: data.data };
    }
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getMyWorkshop = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopMyProfile);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateMyWorkshop = async (updates: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopMyProfile, { method: 'PUT', body: JSON.stringify(updates) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const addWorkshopService = async (serviceData: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopMyServices, { method: 'POST', body: JSON.stringify(serviceData) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateWorkshopService = async (serviceId: string, serviceData: any) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.workshopMyServices}/${serviceId}`, { method: 'PUT', body: JSON.stringify(serviceData) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const deleteWorkshopService = async (serviceId: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.workshopMyServices}/${serviceId}`, { method: 'DELETE' });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateWorkshopSchedule = async (scheduleData: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopMySchedule, { method: 'PUT', body: JSON.stringify(scheduleData) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getWorkshopBookings = async (status?: string) => {
  try {
    const endpoint = status ? `${ENDPOINTS.workshopMyBookings}?status=${status}` : ENDPOINTS.workshopMyBookings;
    const data = await apiRequest(endpoint);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateWorkshopBookingStatus = async (bookingId: string, status: string, workshopNotes?: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.workshopMyBookings}/${bookingId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, workshopNotes }),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getWorkshopAnalytics = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.workshopMyAnalytics);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== AI Chat ========================
export const sendAIMessage = async (message: string, sessionId?: string) => {
  try {
    const data = await apiRequest(ENDPOINTS.aiChat, { method: 'POST', body: JSON.stringify({ message, sessionId }) });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getAIChatHistory = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.aiHistory);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getAIAnalysis = async (vehicleId: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.aiAnalysis}/${vehicleId}`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== Analytics ========================
export const getAnalytics = async (type: string) => {
  try {
    const endpointMap: Record<string, string> = {
      'dtc-frequency': ENDPOINTS.analyticsDtcFrequency,
      'risk-distribution': ENDPOINTS.analyticsRiskDistribution,
      'avg-health': ENDPOINTS.analyticsAvgHealth,
      'failure-frequency': ENDPOINTS.analyticsFailureFrequency,
      'maintenance-trends': ENDPOINTS.analyticsMaintenanceTrends,
      'workshop-demand': ENDPOINTS.analyticsWorkshopDemand,
    };
    const endpoint = endpointMap[type] || ENDPOINTS.analyticsAvgHealth;
    const data = await apiRequest(endpoint);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== User Preferences ========================
export const updatePassword = async (currentPassword: string, newPassword: string) => {
  try {
    const data = await apiRequest(ENDPOINTS.changePassword, { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
    return { success: data.success, message: data.message, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateProfile = async (updates: { name?: string; phone?: string }) => {
  try {
    const data = await apiRequest(ENDPOINTS.updateProfile, { method: 'PUT', body: JSON.stringify(updates) });
    if (data.success && data.data) {
      await storeUser(data.data.user);
      return { success: true, data: data.data };
    }
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

// ======================== AI Customization Studio ========================
export const createCustomizationProject = async (formData: FormData) => {
  try {
    const authHeaders = await getAuthHeaders();
    // Remove content-type to allow browser/fetch to set boundary for multipart/form-data
    delete authHeaders['Content-Type'];
    const response = await fetch(`${BASE_URL}${ENDPOINTS.customizationProjects}`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });
    const data = await response.json();
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationProjects = async (params: string = '') => {
  try {
    const data = await apiRequest(`${ENDPOINTS.customizationProjects}${params}`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationProject = async (id: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.customizationProjects}/${id}`);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const updateCustomizationProject = async (id: string, updates: any) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.customizationProjects}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const deleteCustomizationProject = async (id: string) => {
  try {
    const data = await apiRequest(`${ENDPOINTS.customizationProjects}/${id}`, { method: 'DELETE' });
    if (data.success) return { success: true };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const uploadCustomizationImage = async (id: string, formData: FormData, type: string = 'original') => {
  try {
    const authHeaders = await getAuthHeaders();
    delete authHeaders['Content-Type'];
    const endpoint = ENDPOINTS.customizationUploadImage.replace('{id}', id);
    const response = await fetch(`${BASE_URL}${endpoint}?type=${type}`, {
      method: 'POST',
      headers: authHeaders,
      body: formData,
    });
    const data = await response.json();
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const generateCustomization = async (id: string, payload: { prompt?: string, modifications?: any[], provider?: string }) => {
  try {
    const endpoint = ENDPOINTS.customizationGenerate.replace('{id}', id);
    const data = await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationRecommendations = async (id: string) => {
  try {
    const endpoint = ENDPOINTS.customizationRecommendations.replace('{id}', id);
    const data = await apiRequest(endpoint, { method: 'POST' });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getStandaloneRecommendations = async (vehicleInfo: any) => {
  try {
    const data = await apiRequest(ENDPOINTS.customizationStandaloneRecommendations, {
      method: 'POST',
      body: JSON.stringify(vehicleInfo),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const requestCustomizationQuote = async (id: string, workshopId: string, customerNotes?: string) => {
  try {
    const endpoint = ENDPOINTS.customizationQuote.replace('{id}', id);
    const data = await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify({ workshopId, customerNotes }),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const respondToCustomizationQuote = async (id: string, responsePayload: { status: string, estimatedCost?: number, estimatedTime?: string, workshopNotes?: string }) => {
  try {
    const endpoint = ENDPOINTS.customizationQuoteRespond.replace('{id}', id);
    const data = await apiRequest(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(responsePayload),
    });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const toggleCustomizationFavorite = async (id: string) => {
  try {
    const endpoint = ENDPOINTS.customizationFavorite.replace('{id}', id);
    const data = await apiRequest(endpoint, { method: 'PATCH' });
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationStats = async () => {
  try {
    const data = await apiRequest('/customization/stats');
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationLibraryCategories = async () => {
  try {
    const data = await apiRequest(ENDPOINTS.customizationLibrary);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export const getCustomizationLibraryItems = async (category: string) => {
  try {
    const endpoint = `${ENDPOINTS.customizationLibraryCategory}/${category}`;
    const data = await apiRequest(endpoint);
    if (data.success && data.data) return { success: true, data: data.data };
    return { success: false, error: data.message };
  } catch (e: any) { return { success: false, error: e.message }; }
};

export { getToken, getUser, clearAuth, storeToken, storeUser };
