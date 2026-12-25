import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { apiService } from '@/services/api';
import { UserSettings } from '@/types';
import { DEFAULT_SETTINGS, hexToRgbTuple } from '@/utils/constants';
import { safeLocalStorageGet, safeLocalStorageSet, sanitizeSettings } from '@/utils/storage';

const SETTINGS_STORAGE_KEY = 'focusflow_settings_v1';

interface SettingsContextValue {
  settings: UserSettings;
  resolvedTheme: 'light' | 'dark';
  updateSettings: (updates: Partial<UserSettings>) => void;
  resetSettings: (options?: { skipSync?: boolean }) => void;
  replaceSettings: (next: UserSettings, options?: { skipSync?: boolean }) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

const loadStoredSettings = (): UserSettings =>
  safeLocalStorageGet(SETTINGS_STORAGE_KEY, sanitizeSettings, DEFAULT_SETTINGS);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings>(loadStoredSettings);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const hasMountedRef = useRef(false);
  const skipNextSyncRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.style.setProperty('--color-accent', hexToRgbTuple(settings.accentColor));
  }, [resolvedTheme, settings.accentColor]);

  useEffect(() => {
    safeLocalStorageSet(SETTINGS_STORAGE_KEY, settings);
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    void apiService.syncSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => sanitizeSettings({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback((options?: { skipSync?: boolean }) => {
    if (options?.skipSync) skipNextSyncRef.current = true;
    setSettings({ ...DEFAULT_SETTINGS });
  }, []);

  const replaceSettings = useCallback((next: UserSettings, options?: { skipSync?: boolean }) => {
    if (options?.skipSync) skipNextSyncRef.current = true;
    setSettings(sanitizeSettings(next));
  }, []);

  const value = useMemo(
    () => ({ settings, resolvedTheme, updateSettings, resetSettings, replaceSettings }),
    [settings, resolvedTheme, updateSettings, resetSettings, replaceSettings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = (): SettingsContextValue => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
};
