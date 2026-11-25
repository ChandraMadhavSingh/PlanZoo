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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [availableCustomers, setAvailableCustomers] = useState<UserProfile[]>([]);

  // Load available customers from MySQL
  const loadCustomers = async () => {
    try {
      const list = await api.getCustomers();
      setAvailableCustomers(list);
    } catch (e) {
      console.warn('Could not load customers list:', e);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const initAuth = async () => {
      try {
        // 1. Validate user session against database so deleted accounts cannot stay logged in
        if (typeof window !== 'undefined') {
          const storedUser = localStorage.getItem('planzoo_user') || localStorage.getItem('planzo_user');
          const storedToken = localStorage.getItem('planzoo_token') || localStorage.getItem('planzo_token');
          if (storedUser) {
            try {
              const parsed = JSON.parse(storedUser);
              if (parsed?.id) {
                // Verify against MySQL database
                const liveUser = await api.getUserProfile(parsed.id);
                if (liveUser && liveUser.id) {
                  // Mutual exclusion: Check if user is active on Vendor Portal with same contact
                  if (shouldCustomerLogoutDueToVendor(liveUser)) {
                    console.warn(`[PlanZoo Auth] User ${liveUser.name} is currently logged in to Vendor Portal with same contact. Logging out customer session.`);
                    clearCustomerSession();
                    if (isMounted) {
                      setUser(null);
                      setToken(null);
                    }
                  } else if (isMounted) {
                    setUser(liveUser);
                    setToken(storedToken || `session_${liveUser.id}`);
                    localStorage.setItem('planzoo_user', JSON.stringify(liveUser));
                  }
                } else {
                  // Account was removed or deleted from the database
                  console.warn(`[PlanZoo Auth] User account ${parsed.id} no longer exists in database. Clearing session.`);
                  localStorage.removeItem('planzoo_user');
                  localStorage.removeItem('planzoo_token');
                  if (isMounted) {
                    setUser(null);
                    setToken(null);
                  }
                }
              }
            } catch {
              localStorage.removeItem('planzoo_user');
              localStorage.removeItem('planzoo_token');
              if (isMounted) {
                setUser(null);
                setToken(null);
              }
            }
          }
        }
        // 2. Load available customers list in background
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
      localStorage.setItem('planzoo_user', JSON.stringify(res.user));
      localStorage.setItem('planzoo_token', res.token);
      // Automatically log out from Vendor Portal if same contact is active there
      handleCustomerLoggedIn(res.user);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    return res.user;
  };

  const loginAsCustomerId = async (customerId: string): Promise<UserProfile> => {
    const res = await api.login({ customerId, portal: 'customer' });
    setUser(res.user);
    setToken(res.token);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('planzoo_logged_out');
      localStorage.setItem('planzoo_user', JSON.stringify(res.user));
      localStorage.setItem('planzoo_token', res.token);
      // Automatically log out from Vendor Portal if same contact is active there
      handleCustomerLoggedIn(res.user);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    return res.user;
  };

  const register = async (payload: { name: string; email: string; password?: string; phone?: string; city?: string }): Promise<UserProfile> => {
    const res = await api.register({ ...payload, role: 'customer' });
    setUser(res.user);
    setToken(res.token);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('planzoo_logged_out');
      localStorage.setItem('planzoo_user', JSON.stringify(res.user));
      localStorage.setItem('planzoo_token', res.token);
      // Automatically log out from Vendor Portal if same contact is active there
      handleCustomerLoggedIn(res.user);
      window.dispatchEvent(new Event('planzoo_auth_changed'));
    }
    await loadCustomers(); // Refresh list with new customer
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
