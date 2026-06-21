// ============================================================
// EasyCar Auth Context — v4.0 Dual-Role Platform
// ============================================================
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getMe as apiGetMe,
  updateProfile as apiUpdateProfile,
  updatePassword as apiUpdatePassword,
  selectRole as apiSelectRole,
  getToken,
  getUser,
  storeToken,
  storeUser,
  clearAuth,
} from '../services/api';
import { useTheme, UserProfile } from '../theme/ThemeContext';

// ─── Types ───────────────────────────────────────────────────────────────────

interface AuthUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  workshopId?: string | null;
  roleSelectedAt?: string | null;
  provider?: string;
  avatar?: string;
  car?: {
    make?: string;
    model?: string;
    year?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

interface SignInParams {
  email: string;
  password: string;
}

interface SignUpParams {
  name: string;
  email: string;
  phone: string;
  password: string;
  carMake?: string;
  carModel?: string;
  carYear?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  needsRoleSelection: boolean;
  needsWorkshopSetup: boolean;
  signIn: (params: SignInParams) => Promise<{ success: boolean; error?: string }>;
  signUp: (params: SignUpParams) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  selectUserRole: (role: string) => Promise<{ success: boolean; error?: string }>;
  updateUserProfile: (updates: { name?: string; phone?: string }) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setProfile } = useTheme();

  // Sync user data to ThemeContext profile
  const syncProfile = useCallback((userData: AuthUser | null) => {
    if (userData) {
      const memberYear = userData.createdAt
        ? new Date(userData.createdAt).getFullYear().toString()
        : new Date().getFullYear().toString();

      const profile: UserProfile = {
        name: userData.name || 'User',
        email: userData.email || '',
        memberSince: memberYear,
        vehicle: userData.car?.make && userData.car?.model
          ? `${userData.car.make} ${userData.car.model}`
          : 'No vehicle',
        vehicleYear: userData.car?.year || '',
      };
      setProfile(profile);
    } else {
      setProfile({
        name: 'Guest',
        email: '',
        memberSince: '',
        vehicle: 'No vehicle',
        vehicleYear: '',
      });
    }
  }, [setProfile]);

  // Check for existing auth on app start
  useEffect(() => {
    const checkAuth = async () => {
      console.log('[Auth] Checking stored authentication...');
      try {
        const storedToken = await getToken();
        const storedUser = await getUser();

        if (storedToken && storedUser) {
          console.log('[Auth] Found stored token, verifying with server...');
          const result = await apiGetMe();
          if (result.success && result.user) {
            console.log('[Auth] Token valid — auto-login as:', result.user.name, 'role:', result.user.role);
            setUser(result.user);
            setToken(storedToken);
            syncProfile(result.user);
            await storeUser(result.user);
          } else {
            console.log('[Auth] Stored token is invalid/expired — clearing');
            await clearAuth();
            setUser(null);
            setToken(null);
            syncProfile(null);
          }
        } else {
          console.log('[Auth] No stored auth found');
          syncProfile(null);
        }
      } catch (error: any) {
        console.error('[Auth] Auth check error:', error.message);
        const storedUser = await getUser();
        if (storedUser) {
          setUser(storedUser);
          const storedToken = await getToken();
          setToken(storedToken);
          syncProfile(storedUser);
        } else {
          syncProfile(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [syncProfile]);

  // Sign In
  const signIn = useCallback(async (params: SignInParams): Promise<{ success: boolean; error?: string }> => {
    console.log('[Auth] Sign in attempt for:', params.email);
    try {
      const result = await apiLogin(params);
      if (result.success && result.token && result.user) {
        console.log('[Auth] Sign in success:', result.user.name, 'role:', result.user.role);
        setUser(result.user);
        setToken(result.token);
        syncProfile(result.user);
        return { success: true };
      }
      return { success: false, error: result.error || 'Login failed' };
    } catch (error: any) {
      console.error('[Auth] Sign in error:', error.message);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  }, [syncProfile]);

  // Sign Up
  const signUp = useCallback(async (params: SignUpParams): Promise<{ success: boolean; error?: string }> => {
    console.log('[Auth] Sign up attempt for:', params.email);
    try {
      const result = await apiRegister(params);
      if (result.success && result.token && result.user) {
        console.log('[Auth] Sign up success:', result.user.name);
        setUser(result.user);
        setToken(result.token);
        syncProfile(result.user);
        return { success: true };
      }
      return { success: false, error: result.error || 'Registration failed' };
    } catch (error: any) {
      console.error('[Auth] Sign up error:', error.message);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  }, [syncProfile]);

  // Select Role
  const selectUserRole = useCallback(async (role: string): Promise<{ success: boolean; error?: string }> => {
    console.log('[Auth] Selecting role:', role);
    try {
      const result = await apiSelectRole(role);
      if (result.success && result.token && result.user) {
        console.log('[Auth] Role selected:', result.user.role);
        setUser(result.user);
        setToken(result.token);
        syncProfile(result.user);
        return { success: true };
      }
      return { success: false, error: result.error || 'Role selection failed' };
    } catch (error: any) {
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  }, [syncProfile]);

  // Sign Out
  const signOut = useCallback(async (): Promise<void> => {
    console.log('[Auth] Signing out...');
    await apiLogout();
    setUser(null);
    setToken(null);
    syncProfile(null);
    console.log('[Auth] Sign out complete — all state cleared');
  }, [syncProfile]);

  // Update Profile
  const updateUserProfile = useCallback(async (updates: { name?: string; phone?: string }): Promise<{ success: boolean; error?: string }> => {
    try {
      const result = await apiUpdateProfile(updates);
      if (result.success && result.data?.user) {
        const updatedUser = result.data.user;
        setUser(updatedUser);
        syncProfile(updatedUser);
        return { success: true };
      }
      return { success: false, error: result.error || 'Update failed' };
    } catch (error: any) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, [syncProfile]);

  // Change Password
  const changePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const result = await apiUpdatePassword(currentPassword, newPassword);
      return { success: result.success, error: result.success ? undefined : (result.error || 'Failed to change password') };
    } catch (error: any) {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  // Refresh User (re-fetch from server)
  const refreshUser = useCallback(async (): Promise<void> => {
    try {
      const result = await apiGetMe();
      if (result.success && result.user) {
        setUser(result.user);
        syncProfile(result.user);
        await storeUser(result.user);
      }
    } catch (error: any) {
      console.error('[Auth] Refresh user error:', error.message);
    }
  }, [syncProfile]);

  // Computed: needs role selection (new user, no roleSelectedAt)
  const needsRoleSelection = !!user && !!token && !user.roleSelectedAt;

  // Computed: workshop owner without workshop setup
  const needsWorkshopSetup = !!user && !!token && user.role === 'workshop' && !!user.roleSelectedAt && !user.workshopId;

  const value = useMemo<AuthContextType>(() => ({
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoading,
    needsRoleSelection,
    needsWorkshopSetup,
    signIn,
    signUp,
    signOut,
    selectUserRole,
    updateUserProfile,
    changePassword,
    refreshUser,
  }), [user, token, isLoading, needsRoleSelection, needsWorkshopSetup, signIn, signUp, signOut, selectUserRole, updateUserProfile, changePassword, refreshUser]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
