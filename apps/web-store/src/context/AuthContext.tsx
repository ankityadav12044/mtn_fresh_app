import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, Order } from '../types';
import { loginUser, signupUser, updateUserProfile, loadUserProfile } from '../api/api';
import { showAppToast } from '../components/AppToast';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; message: string }>;
  signup: (fullName: string, email: string, mobile: string, password: string) => Promise<{ success: boolean; message: string }>;
  updateProfile: (fullName: string, email: string, mobile: string, password?: string, address?: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'signup';
  setAuthModalMode: (mode: 'login' | 'signup') => void;
  isProfileModalOpen: boolean;
  setIsProfileModalOpen: (open: boolean) => void;
  isOrdersModalOpen: boolean;
  setIsOrdersModalOpen: (open: boolean) => void;
  trackingOrder: Order | null;
  setTrackingOrder: (order: Order | null) => void;
  openLoginModal: () => void;
  openSignupModal: () => void;
  openProfileModal: () => void;
  openOrdersModal: () => void;
  openTrackingModal: (order: Order) => void;
  closeTrackingModal: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('dbifresh_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  const openOrdersModal = () => {
    if (!user) {
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
      return;
    }
    setIsOrdersModalOpen(true);
  };

  const openTrackingModal = (order: Order) => {
    setTrackingOrder(order);
  };

  const closeTrackingModal = () => {
    setTrackingOrder(null);
  };

  // Sync with localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('dbifresh_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('dbifresh_user');
      }
    } catch (e) {
      console.warn('Could not save user to localStorage', e);
    }
  }, [user]);

  // Refresh user data from server on mount if logged in
  useEffect(() => {
    if (user?.user_id || user?.mobile) {
      loadUserProfile(user.user_id || user.mobile).then((fresh) => {
        if (fresh) {
          setUser((prev) => ({ ...prev, ...fresh }));
        }
      });
    }
  }, []);

  const login = async (identifier: string, password: string) => {
    const res = await loginUser(identifier, password);
    if (res.success && res.user) {
      setUser(res.user);
      setIsAuthModalOpen(false);
      return { success: true, message: 'Logged in successfully' };
    }
    return { success: false, message: res.message || 'Login failed' };
  };

  const signup = async (fullName: string, email: string, mobile: string, password: string) => {
    const res = await signupUser(fullName, email, mobile, password);
    if (res.success && res.user) {
      setUser(res.user);
      setIsAuthModalOpen(false);
      return { success: true, message: 'Account created successfully' };
    }
    return { success: false, message: res.message || 'Signup failed' };
  };

  const updateProfile = async (
    fullName: string,
    email: string,
    mobile: string,
    password?: string,
    address?: string
  ) => {
    if (!user) return { success: false, message: 'Not logged in' };
    const res = await updateUserProfile(user.user_id || user.mobile, fullName, email, mobile, password);
    if (res.success) {
      const updatedUser: User = {
        ...user,
        ...(res.user || {}),
        full_name: fullName,
        email: email,
        mobile: mobile,
        address: address || user.address,
      };
      if (address) {
        try {
          localStorage.setItem('user_delivery_address', address);
        } catch {}
      }
      setUser(updatedUser);
      return { success: true, message: 'Profile updated successfully' };
    }
    return { success: false, message: res.message || 'Could not update profile' };
  };

  const logout = () => {
    const userName = user?.full_name ? ` ${user.full_name}` : '';
    setUser(null);
    setIsProfileModalOpen(false);
    setIsOrdersModalOpen(false);
    setTrackingOrder(null);
    try {
      localStorage.removeItem('dbifresh_user');
      localStorage.removeItem('user_live_coords');
      localStorage.removeItem('user_delivery_address');
      localStorage.removeItem('dbifresh_cart');
    } catch {}
    window.dispatchEvent(new CustomEvent('dbi_clear_cart'));
    window.dispatchEvent(new CustomEvent('dbi_address_updated'));

    // Trigger Order-Style Toast Notification
    showAppToast({
      type: 'success',
      icon: 'logout',
      title: 'Logged Out Successfully',
      message: `See you soon${userName}! You have been signed out. Your cart is preserved.`,
      duration: 4500,
    });
  };

  const openLoginModal = () => {
    setAuthModalMode('login');
    setIsAuthModalOpen(true);
  };

  const openSignupModal = () => {
    setAuthModalMode('signup');
    setIsAuthModalOpen(true);
  };

  const openProfileModal = () => {
    setIsProfileModalOpen(true);
  };

  const refreshUser = async () => {
    if (!user) return;
    const fresh = await loadUserProfile(user.user_id || user.mobile);
    if (fresh) {
      setUser((prev) => ({ ...prev, ...fresh }));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && (user.user_id || user.mobile)),
        login,
        signup,
        updateProfile,
        logout,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        isProfileModalOpen,
        setIsProfileModalOpen,
        isOrdersModalOpen,
        setIsOrdersModalOpen,
        trackingOrder,
        setTrackingOrder,
        openLoginModal,
        openSignupModal,
        openProfileModal,
        openOrdersModal,
        openTrackingModal,
        closeTrackingModal,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
