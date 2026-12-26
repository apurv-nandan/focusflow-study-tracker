import React, { useEffect, useRef, useState } from 'react';
import { FiDownload, FiMonitor, FiMoon, FiSun, FiTrash2, FiUpload } from 'react-icons/fi';
import { NumberInput } from '@/components/NumberInput';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { AmbientSoundId, ThemeMode } from '@/types';
import { ACCENT_COLORS, AMBIENT_SOUNDS, BLUE_LOCK_STRIKERS } from '@/utils/constants';
import { sanitizeExportPayload } from '@/utils/storage';

const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetSettings, replaceSettings } = useSettings();
  const { exportAllData, importAllData, clearAllData } = useStudyData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const statusTimerRef = useRef<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const showStatus = (msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current !== null) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMessage(null), 3200);
  };

  const handleExport = async () => {
    const payload = await exportAllData(settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `focusflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showStatus('Backup exported successfully.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw: unknown = JSON.parse(text);
      const validated = sanitizeExportPayload(raw);
      if (!validated) {
        showStatus('Invalid FocusFlow backup schema.');
        return;
      }
      const restoredSettings = await importAllData(validated);
      replaceSettings(restoredSettings);
      showStatus('Study data & settings imported!');
    } catch {
      showStatus('Invalid JSON backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleClearAll = async () => {
    await clearAllData();
    resetSettings();
    setConfirmClear(false);
    showStatus('All study data and settings cleared.');
  };

  const themeOptions: Array<{ id: ThemeMode; label: string; icon: React.ReactNode }> = [
    { id: 'light', label: 'Light', icon: <FiSun className="h-4 w-4" /> },
    { id: 'dark', label: 'Dark', icon: <FiMoon className="h-4 w-4" /> },
    { id: 'system', label: 'System', icon: <FiMonitor className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="bl-badge mb-1.5">Blue Lock // Egoist Config</span>
          <h1 className="font-display text-2xl font-bold tracking-wide text-slate-900 uppercase dark:text-white">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Preferences are persisted in localStorage; study data is saved in IndexedDB.
          </p>
        </div>
        {statusMessage && (
          <span className="rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent">
            {statusMessage}
          </span>
        )}
      </div>

      {/* Appearance */}
      <section className="apple-card space-y-5 p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-500">Theme Mode</label>
          <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-800/60">
            {themeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSettings({ theme: opt.id })}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition ${
                  settings.theme === opt.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {opt.icon}
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-500">
            Striker Aura &amp; Accent Color
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {ACCENT_COLORS.map((c) => {
              const striker = BLUE_LOCK_STRIKERS.find(
                (s) => s.accentHex.toLowerCase() === c.hex.toLowerCase()
              );
              const isSelected = settings.accentColor.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => updateSettings({ accentColor: c.hex })}
                  title={c.name}
                  aria-label={`Select ${c.name} accent color`}
                  className={`flex items-center gap-1.5 rounded-full border p-1 transition ${
                    isSelected
                      ? 'border-slate-900 bg-slate-100 ring-2 ring-accent/40 dark:border-white dark:bg-slate-800'
                      : 'border-slate-200 hover:scale-105 dark:border-slate-700'
                  }`}
                >
                  {striker && (
                    <img
                      src={striker.image}
                      alt={striker.shortName}
                      className="h-6 w-6 rounded-full bg-[#07112B] object-cover object-top"
                    />
                  )}
                  <span className="h-6 w-6 rounded-full" style={{ backgroundColor: c.hex }} />
                </button>
              );
            })}
            <input
              type="color"
              value={settings.accentColor}
              onChange={(e) => updateSettings({ accentColor: e.target.value })}
              aria-label="Custom accent color"
              className="h-8 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
            />
          </div>
        </div>
      </section>

      {/* Timer & Automation */}
      <section className="apple-card space-y-5 p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Pomodoro & Automation
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Pomodoro (min)
            </label>
            <NumberInput
              min={1}
              max={180}
              ariaLabel="Pomodoro duration in minutes"
              value={settings.pomodoroDuration}
              onChangeValue={(v) => updateSettings({ pomodoroDuration: v })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Short Break (min)
            </label>
            <NumberInput
              min={1}
              max={60}
              ariaLabel="Short break duration in minutes"
              value={settings.shortBreakDuration}
              onChangeValue={(v) => updateSettings({ shortBreakDuration: v })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Long Break (min)
            </label>
            <NumberInput
              min={1}
              max={90}
              ariaLabel="Long break duration in minutes"
              value={settings.longBreakDuration}
              onChangeValue={(v) => updateSettings({ longBreakDuration: v })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Long Break Interval
            </label>
            <NumberInput
              min={2}
              max={12}
              ariaLabel="Long break interval"
              value={settings.longBreakInterval}
              onChangeValue={(v) => updateSettings({ longBreakInterval: v })}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm dark:border-slate-800">
            <span>Desktop Notifications</span>
            <input
              type="checkbox"
              checked={settings.notificationsEnabled}
              onChange={(e) => {
                updateSettings({ notificationsEnabled: e.target.checked });
                if (e.target.checked && typeof Notification !== 'undefined') {
                  void Notification.requestPermission();
                }
              }}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm dark:border-slate-800">
            <span>Completion Chime Sound</span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm dark:border-slate-800">
            <span>Auto-start Breaks</span>
            <input
              type="checkbox"
              checked={settings.autoStartBreaks}
              onChange={(e) => updateSettings({ autoStartBreaks: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200/80 p-3.5 text-sm dark:border-slate-800">
            <span>Auto-start Pomodoros</span>
            <input
              type="checkbox"
              checked={settings.autoStartPomodoros}
              onChange={(e) => updateSettings({ autoStartPomodoros: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Default Ambient Sound
            </label>
            <select
              value={settings.selectedSound}
              onChange={(e) => updateSettings({ selectedSound: e.target.value as AmbientSoundId })}
              className="apple-input"
            >
              {AMBIENT_SOUNDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.emoji} {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Ambient Volume ({Math.round(settings.soundVolume * 100)}%)
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.soundVolume}
              onChange={(e) => updateSettings({ soundVolume: Number(e.target.value) })}
              className="mt-2.5 w-full accent-accent"
            />
          </div>
        </div>
      </section>

      {/* Data Management */}
      <section className="apple-card space-y-4 p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Backup & Data Management
        </h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => void handleExport()} className="apple-btn-secondary">
            <FiDownload className="h-4 w-4" />
            Export Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="apple-btn-secondary"
          >
            <FiUpload className="h-4 w-4" />
            Import Data
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400"
            >
              <FiTrash2 className="h-4 w-4" />
              Clear All Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleClearAll()}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700"
              >
                Confirm Clear Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="apple-btn-secondary"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default SettingsPage;
