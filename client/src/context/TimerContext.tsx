import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { soundEngine } from '@/services/soundEngine';
import { TimerMode } from '@/types';
import { formatClock, getRandomQuote, TIMER_MODE_LABELS, toLocalDateKey } from '@/utils/constants';
import { safeLocalStorageGet, safeLocalStorageSet } from '@/utils/storage';

type TimerStatus = 'idle' | 'running' | 'paused';

const TIMER_STORAGE_KEY = 'focusflow_timer_state_v1';
const DEFAULT_PAGE_TITLE = 'FocusFlow — Minimalist Focus & Study Tracker';

export interface PersistedTimerState {
  ownerUserId?: string | null;
  mode: TimerMode;
  status: TimerStatus;
  secondsLeft: number;
  startedAt: string | null;
  endTime: number | null;
  sessionTotalSeconds: number;
  completedPomodorosInCycle: number;
  selectedSubjectId: string;
  selectedSubjectName: string;
  selectedTopicName: string;
  sessionNotes: string;
}

const VALID_MODES = new Set<TimerMode>(['pomodoro', 'shortBreak', 'longBreak']);
const VALID_STATUSES = new Set<TimerStatus>(['idle', 'running', 'paused']);

const sanitizeTimerState = (raw: unknown): PersistedTimerState | null => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const mode = VALID_MODES.has(obj.mode as TimerMode) ? (obj.mode as TimerMode) : 'pomodoro';
  const status = VALID_STATUSES.has(obj.status as TimerStatus)
    ? (obj.status as TimerStatus)
    : 'idle';
  const secondsLeft =
    typeof obj.secondsLeft === 'number' && Number.isFinite(obj.secondsLeft) && obj.secondsLeft >= 0
      ? Math.floor(obj.secondsLeft)
      : 1500;
  const sessionTotalSeconds =
    typeof obj.sessionTotalSeconds === 'number' &&
    Number.isFinite(obj.sessionTotalSeconds) &&
    obj.sessionTotalSeconds > 0
      ? Math.floor(obj.sessionTotalSeconds)
      : 1500;

  // Support both endTime and legacy targetEndTimeMs if already stored
  const rawEndTime = obj.endTime ?? obj.targetEndTimeMs;
  const endTime = typeof rawEndTime === 'number' && Number.isFinite(rawEndTime) ? rawEndTime : null;

  const rawStartedAt = obj.startedAt ?? obj.sessionStartIso;
  const startedAt = typeof rawStartedAt === 'string' ? rawStartedAt : null;

  return {
    ownerUserId: typeof obj.ownerUserId === 'string' ? obj.ownerUserId : null,
    mode,
    status,
    secondsLeft,
    startedAt,
    endTime,
    sessionTotalSeconds,
    completedPomodorosInCycle:
      typeof obj.completedPomodorosInCycle === 'number' &&
      Number.isFinite(obj.completedPomodorosInCycle)
        ? Math.max(0, Math.floor(obj.completedPomodorosInCycle))
        : 0,
    selectedSubjectId: typeof obj.selectedSubjectId === 'string' ? obj.selectedSubjectId : '',
    selectedSubjectName:
      typeof obj.selectedSubjectName === 'string' ? obj.selectedSubjectName : 'General Study',
    selectedTopicName:
      typeof obj.selectedTopicName === 'string' ? obj.selectedTopicName : 'Deep Focus',
    sessionNotes: typeof obj.sessionNotes === 'string' ? obj.sessionNotes : '',
  };
};

interface TimerContextValue {
  mode: TimerMode;
  status: TimerStatus;
  secondsLeft: number;
  totalSeconds: number;
  completedPomodorosInCycle: number;
  selectedSubjectId: string;
  selectedSubjectName: string;
  selectedTopicName: string;
  sessionNotes: string;
  lastQuote: { text: string; author: string } | null;
  isFullscreen: boolean;
  setMode: (mode: TimerMode) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skip: () => void;
  toggleStartPause: () => void;
  setSelectedSubject: (subjectId: string, subjectName: string) => void;
  setSelectedTopicName: (topicName: string) => void;
  setSessionNotes: (notes: string) => void;
  setIsFullscreen: (value: boolean) => void;
  dismissQuote: () => void;
}

interface TimerActionsContextValue {
  startIfIdle: () => void;
  toggleStartPause: () => void;
  isFullscreen: boolean;
  setIsFullscreen: (value: boolean) => void;
}

const TimerContext = createContext<TimerContextValue | undefined>(undefined);
const TimerActionsContext = createContext<TimerActionsContextValue | undefined>(undefined);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthLoading } = useAuth();
  const { settings } = useSettings();
  const { addSession, subjects } = useStudyData();

  const getDurationMinutesForMode = useCallback(
    (targetMode: TimerMode): number => {
      if (targetMode === 'pomodoro') return settings.pomodoroDuration;
      if (targetMode === 'shortBreak') return settings.shortBreakDuration;
      return settings.longBreakDuration;
    },
    [settings.longBreakDuration, settings.pomodoroDuration, settings.shortBreakDuration]
  );

  const initialRestored = useMemo(
    () => safeLocalStorageGet(TIMER_STORAGE_KEY, sanitizeTimerState, null),
    []
  );

  const [mode, setModeState] = useState<TimerMode>(() => initialRestored?.mode ?? 'pomodoro');
  const [status, setStatus] = useState<TimerStatus>(() => initialRestored?.status ?? 'idle');
  const [sessionTotalSeconds, setSessionTotalSeconds] = useState<number>(
    () =>
      initialRestored?.sessionTotalSeconds ??
      getDurationMinutesForMode(initialRestored?.mode ?? 'pomodoro') * 60
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!initialRestored) return settings.pomodoroDuration * 60;
    if (initialRestored.status === 'running' && initialRestored.endTime) {
      return Math.max(0, Math.ceil((initialRestored.endTime - Date.now()) / 1000));
    }
    if (initialRestored.status === 'paused') {
      return initialRestored.secondsLeft;
    }
    return getDurationMinutesForMode(initialRestored.mode) * 60;
  });
  const [completedPomodorosInCycle, setCompletedPomodorosInCycle] = useState<number>(
    () => initialRestored?.completedPomodorosInCycle ?? 0
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => initialRestored?.selectedSubjectId ?? ''
  );
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>(
    () => initialRestored?.selectedSubjectName ?? 'General Study'
  );
  const [selectedTopicName, setSelectedTopicName] = useState<string>(
    () => initialRestored?.selectedTopicName ?? 'Deep Focus'
  );
  const [sessionNotes, setSessionNotes] = useState<string>(
    () => initialRestored?.sessionNotes ?? ''
  );
  const [lastQuote, setLastQuote] = useState<{ text: string; author: string } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const endTimeRef = useRef<number | null>(
    initialRestored?.status === 'running' ? initialRestored.endTime : null
  );
  const startedAtRef = useRef<string | null>(initialRestored?.startedAt ?? null);
  const secondsLeftRef = useRef<number>(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const completionLockRef = useRef<boolean>(false);
  const hasAutoSelectedSubjectRef = useRef<boolean>(Boolean(initialRestored?.selectedSubjectId));
  const timerOwnerRef = useRef<string | null>(initialRestored?.ownerUserId ?? null);
  const prevAuthUserIdRef = useRef<string | null | undefined>(undefined);

  // Clear timer state cleanly when logging out or switching accounts
  useEffect(() => {
    if (isAuthLoading) return;
    const currentId = user?.id ?? null;
    const switchedToDifferentUser =
      currentId !== null && timerOwnerRef.current !== null && timerOwnerRef.current !== currentId;
    const loggedOut =
      prevAuthUserIdRef.current !== undefined &&
      prevAuthUserIdRef.current !== null &&
      currentId === null;

    if (switchedToDifferentUser || loggedOut) {
      const freshTotal = settings.pomodoroDuration * 60;
      endTimeRef.current = null;
      startedAtRef.current = null;
      hasAutoSelectedSubjectRef.current = false;
      setModeState('pomodoro');
      setStatus('idle');
      setSessionTotalSeconds(freshTotal);
      setSecondsLeft(freshTotal);
      setCompletedPomodorosInCycle(0);
      setSelectedSubjectId('');
      setSelectedSubjectName('General Study');
      setSelectedTopicName('Deep Focus');
      setSessionNotes('');
      setLastQuote(null);
    }

    timerOwnerRef.current = currentId;
    prevAuthUserIdRef.current = currentId;
  }, [isAuthLoading, settings.pomodoroDuration, user?.id]);

  // Auto-select first subject once if no previous selection was stored
  useEffect(() => {
    if (!hasAutoSelectedSubjectRef.current && !selectedSubjectId && subjects.length > 0) {
      hasAutoSelectedSubjectRef.current = true;
      setSelectedSubjectId(subjects[0].id);
      setSelectedSubjectName(subjects[0].name);
      if (subjects[0].topics.length > 0) {
        setSelectedTopicName(subjects[0].topics[0].title);
      }
    }
  }, [selectedSubjectId, subjects]);

  // Sync idle duration when settings change
  useEffect(() => {
    if (status === 'idle') {
      const nextTotal = getDurationMinutesForMode(mode) * 60;
      setSessionTotalSeconds(nextTotal);
      setSecondsLeft(nextTotal);
    }
  }, [getDurationMinutesForMode, mode, status]);

  // Persist timer snapshot across page refreshes & tab closes
  useEffect(() => {
    safeLocalStorageSet(TIMER_STORAGE_KEY, {
      ownerUserId: user?.id ?? timerOwnerRef.current,
      mode,
      status,
      secondsLeft,
      startedAt: startedAtRef.current,
      endTime: endTimeRef.current,
      sessionTotalSeconds,
      completedPomodorosInCycle,
      selectedSubjectId,
      selectedSubjectName,
      selectedTopicName,
      sessionNotes,
    } satisfies PersistedTimerState);
  }, [
    completedPomodorosInCycle,
    mode,
    secondsLeft,
    selectedSubjectId,
    selectedSubjectName,
    selectedTopicName,
    sessionNotes,
    sessionTotalSeconds,
    status,
    user?.id,
  ]);

  // Keep browser tab title updated while running or paused
  useEffect(() => {
    if (status === 'idle') {
      document.title = DEFAULT_PAGE_TITLE;
    } else {
      document.title = `${formatClock(secondsLeft)} · ${TIMER_MODE_LABELS[mode]} — FocusFlow`;
    }
    return () => {
      document.title = DEFAULT_PAGE_TITLE;
    };
  }, [mode, secondsLeft, status]);

  const sendDesktopNotification = useCallback(
    (completedMode: TimerMode) => {
      if (!settings.notificationsEnabled || typeof Notification === 'undefined') return;
      if (Notification.permission === 'granted') {
        try {
          new Notification('FocusFlow Timer Complete', {
            body: `${TIMER_MODE_LABELS[completedMode]} finished! Great job staying consistent.`,
            icon: '/icons/focusflow-icon.svg',
          });
        } catch {
          // Notification constructor may throw in restricted contexts
        }
      }
    },
    [settings.notificationsEnabled]
  );

  const handleTimerComplete = useCallback(
    (skipped = false) => {
      if (completionLockRef.current) return;
      completionLockRef.current = true;

      try {
        const scheduledEndMs = endTimeRef.current;
        const endTime =
          !skipped && scheduledEndMs && scheduledEndMs <= Date.now()
            ? new Date(scheduledEndMs)
            : new Date();
        const durationMinutes = Math.max(1, Math.round(sessionTotalSeconds / 60));
        const startTime =
          startedAtRef.current ??
          new Date(endTime.getTime() - durationMinutes * 60_000).toISOString();

        if (!skipped) {
          if (settings.soundEnabled) {
            soundEngine.playCompletionChime();
          }
          sendDesktopNotification(mode);
          setLastQuote(getRandomQuote());

          void addSession({
            id: crypto.randomUUID(),
            date: toLocalDateKey(endTime),
            startTime,
            endTime: endTime.toISOString(),
            durationMinutes,
            mode,
            subjectId: selectedSubjectId || undefined,
            subjectName: selectedSubjectName || 'General Study',
            topicName: selectedTopicName || 'Focus Session',
            notes: sessionNotes.trim(),
            createdAt: endTime.toISOString(),
          }).catch((err) => console.error('[TimerContext] Failed to persist session', err));
        }

        startedAtRef.current = null;
        endTimeRef.current = null;

        let nextMode: TimerMode = 'pomodoro';
        let nextCycleCount = completedPomodorosInCycle;
        if (mode === 'pomodoro') {
          if (skipped) {
            nextMode = 'shortBreak';
          } else {
            nextCycleCount = completedPomodorosInCycle + 1;
            setCompletedPomodorosInCycle(nextCycleCount);
            nextMode =
              nextCycleCount > 0 && nextCycleCount % settings.longBreakInterval === 0
                ? 'longBreak'
                : 'shortBreak';
          }
        } else {
          nextMode = 'pomodoro';
        }

        const nextDurationSeconds = getDurationMinutesForMode(nextMode) * 60;
        setModeState(nextMode);
        setSessionTotalSeconds(nextDurationSeconds);
        setSecondsLeft(nextDurationSeconds);

        const shouldAutoStart =
          !skipped &&
          ((nextMode === 'pomodoro' && settings.autoStartPomodoros) ||
            (nextMode !== 'pomodoro' && settings.autoStartBreaks));

        if (shouldAutoStart) {
          startedAtRef.current = new Date().toISOString();
          endTimeRef.current = Date.now() + nextDurationSeconds * 1000;
          setStatus('running');
        } else {
          setStatus('idle');
        }
      } finally {
        completionLockRef.current = false;
      }
    },
    [
      addSession,
      completedPomodorosInCycle,
      getDurationMinutesForMode,
      mode,
      selectedSubjectId,
      selectedSubjectName,
      selectedTopicName,
      sendDesktopNotification,
      sessionNotes,
      sessionTotalSeconds,
      settings.autoStartBreaks,
      settings.autoStartPomodoros,
      settings.longBreakInterval,
      settings.soundEnabled,
    ]
  );

  // Wall-clock drift-free countdown + background tab / sleep sync (single interval)
  useEffect(() => {
    if (status !== 'running') return;

    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + secondsLeftRef.current * 1000;
    }

    const syncRemaining = () => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };

    syncRemaining();
    const intervalId = window.setInterval(syncRemaining, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncRemaining();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', syncRemaining);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', syncRemaining);
    };
  }, [status]);

  // Handle timer completion safely outside state updaters
  useEffect(() => {
    if (status === 'running' && secondsLeft <= 0) {
      void handleTimerComplete(false);
    }
  }, [handleTimerComplete, secondsLeft, status]);

  const setMode = useCallback(
    (nextMode: TimerMode) => {
      const nextSeconds = getDurationMinutesForMode(nextMode) * 60;
      endTimeRef.current = null;
      startedAtRef.current = null;
      setStatus('idle');
      setModeState(nextMode);
      setSessionTotalSeconds(nextSeconds);
      setSecondsLeft(nextSeconds);
    },
    [getDurationMinutesForMode]
  );

  const start = useCallback(() => {
    if (settings.notificationsEnabled && typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        void Notification.requestPermission();
      }
    }
    const baseSeconds = secondsLeft > 0 ? secondsLeft : getDurationMinutesForMode(mode) * 60;
    if (!startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
    endTimeRef.current = Date.now() + baseSeconds * 1000;
    setLastQuote(null);
    setStatus('running');
  }, [getDurationMinutesForMode, mode, secondsLeft, settings.notificationsEnabled]);

  const pause = useCallback(() => {
    if (endTimeRef.current) {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      endTimeRef.current = null;
    }
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    const remaining = Math.max(1, secondsLeft);
    endTimeRef.current = Date.now() + remaining * 1000;
    setStatus('running');
  }, [secondsLeft]);

  const reset = useCallback(() => {
    const fullSeconds = getDurationMinutesForMode(mode) * 60;
    endTimeRef.current = null;
    startedAtRef.current = null;
    setStatus('idle');
    setSessionTotalSeconds(fullSeconds);
    setSecondsLeft(fullSeconds);
  }, [getDurationMinutesForMode, mode]);

  const skip = useCallback(() => {
    void handleTimerComplete(true);
  }, [handleTimerComplete]);

  const toggleStartPause = useCallback(() => {
    if (status === 'running') {
      pause();
    } else if (status === 'paused') {
      resume();
    } else {
      start();
    }
  }, [pause, resume, start, status]);

  const startIfIdle = useCallback(() => {
    if (status === 'idle') {
      start();
    }
  }, [start, status]);

  const setSelectedSubject = useCallback((subjectId: string, subjectName: string) => {
    hasAutoSelectedSubjectRef.current = true;
    setSelectedSubjectId(subjectId);
    setSelectedSubjectName(subjectName);
  }, []);

  const dismissQuote = useCallback(() => setLastQuote(null), []);

  const actionsValue = useMemo<TimerActionsContextValue>(
    () => ({
      startIfIdle,
      toggleStartPause,
      isFullscreen,
      setIsFullscreen,
    }),
    [isFullscreen, startIfIdle, toggleStartPause]
  );

  const value = useMemo<TimerContextValue>(
    () => ({
      mode,
      status,
      secondsLeft,
      totalSeconds: sessionTotalSeconds,
      completedPomodorosInCycle,
      selectedSubjectId,
      selectedSubjectName,
      selectedTopicName,
      sessionNotes,
      lastQuote,
      isFullscreen,
      setMode,
      start,
      pause,
      resume,
      reset,
      skip,
      toggleStartPause,
      setSelectedSubject,
      setSelectedTopicName,
      setSessionNotes,
      setIsFullscreen,
      dismissQuote,
    }),
    [
      mode,
      status,
      secondsLeft,
      sessionTotalSeconds,
      completedPomodorosInCycle,
      selectedSubjectId,
      selectedSubjectName,
      selectedTopicName,
      sessionNotes,
      lastQuote,
      isFullscreen,
      setMode,
      start,
      pause,
      resume,
      reset,
      skip,
      toggleStartPause,
      setSelectedSubject,
      dismissQuote,
    ]
  );

  return (
    <TimerActionsContext.Provider value={actionsValue}>
      <TimerContext.Provider value={value}>{children}</TimerContext.Provider>
    </TimerActionsContext.Provider>
  );
};

export const useTimer = (): TimerContextValue => {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
};

export const useTimerActions = (): TimerActionsContextValue => {
  const ctx = useContext(TimerActionsContext);
  if (!ctx) throw new Error('useTimerActions must be used inside TimerProvider');
  return ctx;
};
