import { create } from 'zustand';
import { apiFetch } from '../lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'USER' | 'ADMIN';
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'NOT_SUBMITTED';
  referralCode: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => Promise<void>;
  updateUserKycStatus: (status: User['kycStatus']) => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
  isAuthenticated: false,
  isLoading: true,

  login: (token, user) => {
    localStorage.setItem('token', token);
    set({ token, user, isAuthenticated: true, isLoading: false });
  },

  logout: async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {
      console.warn('Failed to notify backend on logout:', e);
    }
    localStorage.removeItem('token');
    set({ token: null, user: null, isAuthenticated: false, isLoading: false });
  },

  updateUserKycStatus: (status) => {
    set((state) => ({
      user: state.user ? { ...state.user, kycStatus: status } : null,
    }));
  },

  checkAuth: async () => {
    set({ isLoading: true });
    const localToken = localStorage.getItem('token');
    if (!localToken) {
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      set({ user: data.user, token: localToken, isAuthenticated: true, isLoading: false });
    } catch (error) {
      console.error('Session verification failed', error);
      localStorage.removeItem('token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
