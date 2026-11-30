'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile } from './types';
import { api } from './api';
import {
  handleCustomerLoggedIn,
  clearCustomerSession,
  shouldCustomerLogoutDueToVendor,
  isSameContact,
} from './auth-sync';
import { safeSetLocalStorage } from './safe-browser';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  availableCustomers: UserProfile[];
  login: (identifier: string, password?: string) => Promise<UserProfile>;
  loginAsCustomerId: (customerId: string) => Promise<UserProfile>;
  register: (payload: { name: string; email: string; password?: string; phone?: string; city?: string }) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SAVED_ACCOUNTS_KEY = 'planzoo_saved_customer_accounts';

interface SavedCustomerAccount {
  user: UserProfile;
  token: string;
}

function readSavedAccounts(): SavedCustomerAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((a) => a?.user?.id && typeof a?.token === 'string' && a.token.includes('.'))
      : [];
  } catch {
    return [];
  }
}

function saveCustomerAccount(user: UserProfile, token: string): UserProfile[] {
  if (typeof window === 'undefined' || !user?.id || !token || !token.includes('.')) return [];
  const current = readSavedAccounts().filter((a) => a.user.id !== user.id);
  const next = [{ user, token }, ...current].slice(0, 6);
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {}
  return next.map((a) => a.user);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [availableCustomers, setAvailableCustomers] = useState<UserProfile[]>([]);

  // Load ONLY accounts signed in / created inside this browser session (never fetch global customer list)
  const loadCustomers = async () => {
    setAvailableCustomers(readSavedAccounts().map((a) => a.user));
  };

  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      try {
        if (typeof window !== 'undefined') {
          const storedUser = localStorage.getItem('planzoo_user') || localStorage.getItem('planzo_user');
          const storedToken = localStorage.getItem('planzoo_token') || localStorage.getItem('planzo_token');
          if (storedUser && storedToken && storedToken.includes('.')) {
            try {
              const parsed = JSON.parse(storedUser);
              if (parsed?.id) {
                const liveUser = await api.getUserProfile(parsed.id);
                if (liveUser && liveUser.id) {
                  if (shouldCustomerLogoutDueToVendor(liveUser)) {
                    clearCustomerSession();
                    if (isMounted) {
                      setUser(null);
                      setToken(null);
                    }
                  } else if (isMounted) {
                    setUser(liveUser);
                    setToken(storedToken);
                    localStorage.setItem('planzoo_user', JSON.stringify(liveUser));
                    saveCustomerAccount(liveUser, storedToken);
                  }
                } else {
                  clearCustomerSession();
                  if (isMounted) {
                    setUser(null);
                    setToken(null);
                  }
                }
              }
            } catch {
              clearCustomerSession();
              if (isMounted) {
                setUser(null);
                setToken(null);
              }
            }
          } else if (storedUser || storedToken) {
            clearCustomerSession();
          }
        }
        await loadCustomers();
      } catch (e) {
        console.warn('Error initializing auth:', e);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    initAuth();

    // Event listener for cross-component and cross-tab auth changes
    const handleAuthChange = () => {
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('planzoo_user');
        const storedToken = localStorage.getItem('planzoo_token');
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            if (shouldCustomerLogoutDueToVendor(parsed)) {
              clearCustomerSession();
              setUser(null);
              setToken(null);
              return;
            }
            setUser(parsed);
            setToken(storedToken);
          } catch {
            setUser(null);
            setToken(null);
          }
        } else {
          setUser(null);
          setToken(null);
        }
      }
    };

    // Cross-tab and portal switch listener
    const handlePortalSwitch = (e: any) => {
      const detail = e?.detail;
      if (detail?.portal === 'vendor') {
        const storedUser = localStorage.getItem('planzoo_user');
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            if (isSameContact(parsed, detail.user)) {
              clearCustomerSession();
              setUser(null);
              setToken(null);
            }
          } catch {}
        }
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      handleAuthChange();
      if (e.key === 'planzoo_portal_switch_event' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.portal === 'vendor') {
            const storedUser = localStorage.getItem('planzoo_user');
            if (storedUser) {
              const parsed = JSON.parse(storedUser);
              if (isSameContact(parsed, data)) {
                clearCustomerSession();
                setUser(null);
                setToken(null);
              }
            }
          }
        } catch {}
      }
    };

    window.addEventListener('planzoo_auth_changed', handleAuthChange);
    window.addEventListener('planzoo_portal_switch', handlePortalSwitch);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      isMounted = false;
      window.removeEventListener('planzoo_auth_changed', handleAuthChange);
      window.removeEventListener('planzoo_portal_switch', handlePortalSwitch);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  const login = async (identifier: string, password?: string): Promise<UserProfile> => {
    const isEmail = identifier.includes('@');
    const res = await api.login({
      identifier: identifier.trim(),
      email: isEmail ? identifier.trim() : undefined,
      phone: !isEmail ? identifier.trim() : undefined,
      password,
      portal: 'customer',
    });
    setUser(res.user);
    setToken(res.token);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('planzoo_logged_out');
      safeSetLocalStorage('planzoo_user', JSON.stringify(res.user));
      safeSetLocalStorage('planzoo_token', res.token);
      setAvailableCustomers(saveCustomerAccount(res.user, res.token));
      // Automatically log out from Vendor Portal if same contact is active there
      handleCustomerLoggedIn(res.user);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    return res.user;
  };

  const loginAsCustomerId = async (customerId: string): Promise<UserProfile> => {
    const saved = readSavedAccounts().find((a) => a.user.id === customerId);
    if (!saved?.token) {
      throw new Error('Please sign in with your password to switch to that account.');
    }
    const verifiedUser = await api.getUserProfile(customerId, saved.token);
    if (!verifiedUser || !verifiedUser.id) {
      throw new Error('Saved session expired. Please sign in with your password.');
    }
    setUser(verifiedUser);
    setToken(saved.token);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('planzoo_logged_out');
      safeSetLocalStorage('planzoo_user', JSON.stringify(verifiedUser));
      safeSetLocalStorage('planzoo_token', saved.token);
      setAvailableCustomers(saveCustomerAccount(verifiedUser, saved.token));
      handleCustomerLoggedIn(verifiedUser);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    return verifiedUser;
  };

  const register = async (payload: { name: string; email: string; password?: string; phone?: string; city?: string }): Promise<UserProfile> => {
    const res = await api.register({ ...payload, role: 'customer' });
    setUser(res.user);
    setToken(res.token);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('planzoo_logged_out');
      safeSetLocalStorage('planzoo_user', JSON.stringify(res.user));
      safeSetLocalStorage('planzoo_token', res.token);
      setAvailableCustomers(saveCustomerAccount(res.user, res.token));
      // Automatically log out from Vendor Portal if same contact is active there
      handleCustomerLoggedIn(res.user);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    return res.user;
  };

  const logout = () => {
    const currId = user?.id;
    setUser(null);
    setToken(null);
    if (typeof window !== 'undefined') {
      clearCustomerSession();
    }
    if (currId) {
      api.logoutUser(currId, 'customer');
    }
  };

  const refreshUser = async () => {
    if (user?.id) {
      try {
        const fresh = await api.getUserProfile(user.id);
        if (fresh) {
          setUser(fresh);
          localStorage.setItem('planzoo_user', JSON.stringify(fresh));
          window.dispatchEvent(new Event('planzoo_auth_changed'));
        }
      } catch (e) {
        console.warn('Could not refresh profile:', e);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoggedIn: !!user,
        isLoading,
        availableCustomers,
        login,
        loginAsCustomerId,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
