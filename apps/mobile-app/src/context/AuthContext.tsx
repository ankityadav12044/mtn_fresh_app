import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateProfileApi } from '@/services/api';

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  avatar?: string;
  walletBalance?: string;
  referralCode?: string;
}

interface AuthContextType {
  isLoggedIn: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  login: (data: {
    id?: string;
    name?: string;
    phone: string;
    email?: string;
    walletBalance?: string;
    referralCode?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<UserProfile>) => Promise<void>;
  syncLocalWalletBalance: (balance: number) => void;
}

const AUTH_STORAGE_KEY = '@mtn_fresh_user_auth_v1';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load saved session on app startup
  useEffect(() => {
    const loadSavedAuth = async () => {
      try {
        const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.phone) {
            setUser(parsed);
            setIsLoggedIn(true);
          }
        }
      } catch (err) {
        console.warn('Failed to load auth session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadSavedAuth();
  }, []);

  const login = async (data: {
    id?: string;
    name?: string;
    phone: string;
    email?: string;
    walletBalance?: string;
    referralCode?: string;
  }) => {
    const newUser: UserProfile = {
      id: data.id || `usr_${Date.now()}`,
      name: data.name?.trim() || 'Fresh Customer',
      phone: data.phone.trim(),
      email: data.email?.trim() || 'customer@fresh.mtechnova.in',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      walletBalance: data.walletBalance,
      referralCode: data.referralCode,
    };

    setUser(newUser);
    setIsLoggedIn(true);

    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    } catch (err) {
      console.warn('Failed to save auth session:', err);
    }
  };

  const logout = async () => {
    const oldUserId = user?.id || user?.phone || '';
    const cleanId = oldUserId.replace(/[^0-9a-zA-Z_]/g, '');
    setUser(null);
    setIsLoggedIn(false);
    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      await AsyncStorage.removeItem('@mtn_fresh_addresses_v1');
      await AsyncStorage.removeItem('@mtn_fresh_orders_v1');
      await AsyncStorage.removeItem('@mtn_fresh_cart_guest');
      if (cleanId) {
        await AsyncStorage.removeItem(`@mtn_fresh_cart_${cleanId}`);
      }
    } catch (err) {
      console.warn('Failed to clear auth session:', err);
    }
  };

  const updateUser = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const oldUserId = user.phone || user.id;
    const updated = { ...user, ...data };
    setUser(updated);
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to update auth session:', err);
    }

    // Persist changes to MySQL `user` table in database
    try {
      await updateProfileApi({
        userId: oldUserId,
        fullName: updated.name || '',
        email: updated.email || '',
        mobileNumber: updated.phone || oldUserId,
      });
    } catch (err) {
      console.warn('Backend updateProfile error:', err);
    }
  };

  const syncLocalWalletBalance = useCallback((balance: number) => {
    const normalized = (Math.round(Math.max(0, Number(balance) || 0) * 100) / 100).toFixed(2);
    setUser((prev) => {
      if (!prev) return prev;
      if (String(prev.walletBalance || '') === normalized) return prev;
      const updated = { ...prev, walletBalance: normalized };
      AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isLoggedIn,
        isLoading,
        user,
        login,
        logout,
        updateUser,
        syncLocalWalletBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
