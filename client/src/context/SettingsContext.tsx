import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiService } from '@/services/api';
import { UserSettings } from '@/types';
import { DEFAULT_SETTINGS, hexToRgbTuple } from '@/utils/constants';

const SETTINGS_STORAGE_KEY = 'focusflow_settings_v1';

interface SettingsContextValue {
  settings: UserSettings;
  resolvedTheme: 'light' | 'dark';
  updateSettings: (updates: Partial<UserSettings>) => void;
  resetSettings: () => void;
  replaceSettings: (next: UserSettings) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

const loadStoredSettings = (): UserSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettings>(loadStoredSettings);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  );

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
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    void apiService.syncSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const replaceSettings = useCallback((next: UserSettings) => {
    setSettings({ ...DEFAULT_SETTINGS, ...next });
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
