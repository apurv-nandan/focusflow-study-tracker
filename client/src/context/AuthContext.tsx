import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiService } from '@/services/api';
import { dbService } from '@/services/db';
import { AuthConfig, AuthUser } from '@/types';

interface AuthActionResult {
  ok: boolean;
  errorMessage?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  authConfig: AuthConfig;
  isAuthLoading: boolean;
  login: (identifier: string, password: string) => Promise<AuthActionResult>;
  register: (payload: {
    name: string;
    loginId: string;
    email?: string;
    password: string;
  }) => Promise<AuthActionResult>;
  loginWithGoogle: (credential: string) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEFAULT_AUTH_CONFIG: AuthConfig = {
  googleEnabled: Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? null,
  adminLoginId: 'admin',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authConfig, setAuthConfig] = useState<AuthConfig>(DEFAULT_AUTH_CONFIG);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        const [configRes, meRes] = await Promise.all([
          apiService.getAuthConfig(),
          apiService.getMe(),
        ]);
        if (!active) return;

        if (configRes.ok && configRes.data) {
          setAuthConfig({
            googleEnabled:
              configRes.data.googleEnabled || Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
            googleClientId:
              configRes.data.googleClientId ?? import.meta.env.VITE_GOOGLE_CLIENT_ID ?? null,
            adminLoginId: configRes.data.adminLoginId || 'admin',
          });
        }
        if (meRes.ok && meRes.data) {
          setUser(meRes.data);
        } else {
          setUser(null);
        }
      } finally {
        if (active) setIsAuthLoading(false);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthActionResult> => {
      const res = await apiService.login(identifier, password);
      if (res.ok && res.data) {
        setUser(res.data);
        return { ok: true };
      }
      return { ok: false, errorMessage: res.errorMessage ?? 'Login failed' };
    },
    []
  );

  const register = useCallback(
    async (payload: {
      name: string;
      loginId: string;
      email?: string;
      password: string;
    }): Promise<AuthActionResult> => {
      const res = await apiService.register(payload);
      if (res.ok && res.data) {
        setUser(res.data);
        return { ok: true };
      }
      return { ok: false, errorMessage: res.errorMessage ?? 'Registration failed' };
    },
    []
  );

  const loginWithGoogle = useCallback(async (credential: string): Promise<AuthActionResult> => {
    const res = await apiService.loginWithGoogle(credential);
    if (res.ok && res.data) {
      setUser(res.data);
      return { ok: true };
    }
    return { ok: false, errorMessage: res.errorMessage ?? 'Google authentication failed' };
  }, []);

  const logout = useCallback(async () => {
    await apiService.logout();
    try {
      localStorage.removeItem('focusflow_timer_state_v1');
      localStorage.removeItem('focusflow_settings_v1');
      await dbService.clearAll();
    } catch {
      // Ignore storage cleanup errors
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      authConfig,
      isAuthLoading,
      login,
      register,
      loginWithGoogle,
      logout,
    }),
    [user, authConfig, isAuthLoading, login, register, loginWithGoogle, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
