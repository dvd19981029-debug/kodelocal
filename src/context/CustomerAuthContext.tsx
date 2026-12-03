'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  documentType?: string;
  documentNum?: string;
  department?: string;
  municipality?: string;
  address?: string;
  nrc?: string;
  businessName?: string;
  activityCode?: string;
  activityDesc?: string;
  avatarUrl?: string;
  authProvider?: 'google' | 'credentials';
  sessionToken?: string;
  tierId?: string | null;
  tier?: any | null;
  customDiscountPct?: number | null;
  bottleTierId?: string | null;
  bottleTier?: any | null;
  bottleCustomDiscountPct?: number | null;
  suppliesTierId?: string | null;
  suppliesTier?: any | null;
  suppliesCustomDiscountPct?: number | null;
  specialEssencePrice?: number | null;
  specialHalfEssencePrice?: number | null;
  specialBottlePrice?: number | null;
  specialKitNormalPrice?: number | null;
  specialKitPlusPrice?: number | null;
  tradeName?: string | null;
  taxCategory?: string | null;
  preferredDoc?: string | null;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  department?: string;
  municipality?: string;
  address?: string;
  documentType?: string;
  documentNum?: string;
  nrc?: string;
  businessName?: string;
  activityCode?: string;
  activityDesc?: string;
  preferredDoc?: string;
  isCreditFiscal?: boolean;
}

interface CustomerAuthContextType {
  customer: CustomerUser | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  isDrawerOpen: boolean;
  drawerTab: 'orders' | 'profile';
  openDrawer: (tab?: 'orders' | 'profile') => void;
  closeDrawer: () => void;
  setDrawerTab: (tab: 'orders' | 'profile') => void;
  updateCustomerProfile: (data: Partial<CustomerUser>) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  loginWithCredentials: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerCustomer: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; resetToken?: string; message?: string; error?: string }>;
  confirmPasswordReset: (params: { email: string; code: string; newPassword: string; resetToken: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export function CustomerAuthProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'orders' | 'profile'>('orders');

  const refreshSessionFromServer = (targetUser?: CustomerUser | null) => {
    try {
      const saved = targetUser || (() => {
        const raw = localStorage.getItem('aromaniak_customer_session');
        return raw ? JSON.parse(raw) : null;
      })();
      if (saved?.id && (saved?.email || saved?.phone)) {
        fetch('/api/customer/auth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(saved.sessionToken ? { 'Authorization': `Bearer ${saved.sessionToken}` } : {}),
          },
          body: JSON.stringify({
            action: 'get_token',
            customerId: saved.id,
            email: saved.email || '',
            phone: saved.phone || '',
            sessionToken: saved.sessionToken || undefined,
          }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.success && d.customer) {
              saveCustomerSession({ ...d.customer, sessionToken: d.sessionToken || saved.sessionToken });
            } else if (d.success && d.sessionToken) {
              saveCustomerSession({ ...saved, sessionToken: d.sessionToken });
            }
          })
          .catch((e) => console.error('Error refrescando sesión de cliente:', e));
      }
    } catch (_) {}
  };

  const openDrawer = (tab: 'orders' | 'profile' = 'orders') => {
    setDrawerTab(tab);
    setIsDrawerOpen(true);
    refreshSessionFromServer();
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const saveCustomerSession = (user: CustomerUser | null) => {
    setCustomer(user);
    try {
      if (user) {
        localStorage.setItem('aromaniak_customer_session', JSON.stringify(user));
      } else {
        localStorage.removeItem('aromaniak_customer_session');
      }
    } catch (_) {}
  };

  useEffect(() => {
    // 1. Restaurar sesión de cliente desde localStorage
    try {
      const saved = localStorage.getItem('aromaniak_customer_session');
      if (saved) {
        const parsed = JSON.parse(saved);
        setCustomer(parsed);
        refreshSessionFromServer(parsed);
      }
    } catch (e) {
      console.error('Error restaurando sesión de cliente:', e);
    } finally {
      setIsLoading(false);
    }

    const handleFocus = () => refreshSessionFromServer();
    window.addEventListener('focus', handleFocus);

    const syncGoogleUser = async (u: any, accessToken?: string) => {
      const googleName = u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'Cliente';
      const googleAvatar = u.user_metadata?.avatar_url || u.user_metadata?.picture || '';

      try {
        const res = await fetch('/api/customer/auth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            action: 'google',
            name: googleName,
            email: u.email,
            avatarUrl: googleAvatar,
            googleId: u.id,
            accessToken,
          }),
        });
        const data = await res.json();
        if (data.success && data.customer) {
          saveCustomerSession(data.customer);
          closeAuthModal();
        }
      } catch (err) {
        console.error('Error sincronizando usuario de Google con BD:', err);
      }
    };

    // 1b. Completar inicio de sesión con Google directo (sin depender de Supabase)
    if (typeof window !== 'undefined') {
      const currentUrl = new URL(window.location.href);
      const directGoogleToken = currentUrl.searchParams.get('google_customer_token');
      const googleAuthError = currentUrl.searchParams.get('google_auth_error');

      if (directGoogleToken || googleAuthError) {
        currentUrl.searchParams.delete('google_customer_token');
        currentUrl.searchParams.delete('google_auth_error');
        window.history.replaceState({}, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
      }

      if (directGoogleToken) {
        fetch('/api/customer/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'google', directGoogleToken }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success && data.customer) {
              saveCustomerSession(data.customer);
              closeAuthModal();
            }
          })
          .catch((err) => {
            console.error('Error completando login con Google:', err);
          });
      }
    }

    // 2. Escuchar cambios de autenticación de Supabase (OAuth con Google)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        syncGoogleUser(session.user, session.access_token);
      }
    });

    // 3. Revisar si ya hay una sesión activa de Supabase en el navegador
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        syncGoogleUser(session.user, session.access_token);
      }
    });

    return () => {
      window.removeEventListener('focus', handleFocus);
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  // 1. Iniciar Sesión / Registro con Google (OAuth directo)
  const loginWithGoogle = async () => {
    try {
      if (typeof window !== 'undefined') {
        const returnTo = `${window.location.pathname}${window.location.search}`;
        window.location.href = `/api/auth/google?mode=customer&returnTo=${encodeURIComponent(returnTo)}`;
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error de conexión con Google' };
    }
  };

  // 2. Iniciar Sesión Tradicional
  const loginWithCredentials = async (email: string, pass: string) => {
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          email,
          password: pass,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        return { success: false, error: data.error || 'Credenciales inválidas' };
      }

      saveCustomerSession(data.customer);
      closeAuthModal();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error al iniciar sesión' };
    }
  };

  // 3. Registro Tradicional con Formulario
  const registerCustomer = async (formData: RegisterData) => {
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          ...formData,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        return { success: false, error: data.error || 'Error al crear la cuenta' };
      }

      saveCustomerSession(data.customer);
      closeAuthModal();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error al registrar cliente' };
    }
  };

  // 4. Actualizar Perfil / Datos de Facturación
  const updateCustomerProfile = async (data: Partial<CustomerUser>) => {
    if (!customer?.id) return { success: false, error: 'No hay sesión activa' };

    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(customer.sessionToken ? { 'Authorization': `Bearer ${customer.sessionToken}` } : {})
        },
        body: JSON.stringify({
          action: 'update_profile',
          customerId: customer.id,
          sessionToken: customer.sessionToken,
          ...data,
        }),
      });

      const resData = await res.json();
      if (!resData.success) {
        return { success: false, error: resData.error || 'Error al actualizar perfil' };
      }

      saveCustomerSession(resData.customer);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error de conexión' };
    }
  };

  // 4.1 Solicitar código de recuperación de contraseña por correo
  const requestPasswordReset = async (email: string) => {
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_password_reset',
          email,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        return { success: false, error: data.error || 'No se pudo enviar el código de recuperación' };
      }
      return {
        success: true,
        resetToken: data.resetToken,
        message: data.message,
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error al solicitar recuperación' };
    }
  };

  // 4.2 Confirmar código y establecer nueva contraseña (con inicio de sesión automático)
  const confirmPasswordReset = async (params: {
    email: string;
    code: string;
    newPassword: string;
    resetToken: string;
  }) => {
    try {
      const res = await fetch('/api/customer/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_password_reset',
          ...params,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        return { success: false, error: data.error || 'No se pudo actualizar la contraseña' };
      }
      saveCustomerSession(data.customer);
      closeAuthModal();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error al actualizar la contraseña' };
    }
  };

  // 5. Cerrar Sesión
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Error cerrando sesión en Supabase:', e);
    }
    saveCustomerSession(null);
    closeDrawer();
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        isLoggedIn: !!customer,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        isDrawerOpen,
        drawerTab,
        openDrawer,
        closeDrawer,
        setDrawerTab,
        updateCustomerProfile,
        loginWithGoogle,
        loginWithCredentials,
        registerCustomer,
        requestPasswordReset,
        confirmPasswordReset,
        logout,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error('useCustomerAuth must be used within a CustomerAuthProvider');
  }
  return context;
}
