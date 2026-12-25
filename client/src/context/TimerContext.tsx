import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSettings } from '@/context/SettingsContext';
import { useStudyData } from '@/context/StudyDataContext';
import { soundEngine } from '@/services/soundEngine';
import { TimerMode } from '@/types';
import { getRandomQuote, TIMER_MODE_LABELS, toLocalDateKey } from '@/utils/constants';

type TimerStatus = 'idle' | 'running' | 'paused';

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

const TimerContext = createContext<TimerContextValue | undefined>(undefined);

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();
  const { addSession, subjects } = useStudyData();

  const [mode, setModeState] = useState<TimerMode>('pomodoro');
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(settings.pomodoroDuration * 60);
  const [completedPomodorosInCycle, setCompletedPomodorosInCycle] = useState(0);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedSubjectName, setSelectedSubjectName] = useState<string>('General Study');
  const [selectedTopicName, setSelectedTopicName] = useState<string>('Deep Focus');
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [lastQuote, setLastQuote] = useState<{ text: string; author: string } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const sessionStartRef = useRef<string | null>(null);

  const getDurationMinutesForMode = useCallback(
    (targetMode: TimerMode): number => {
      if (targetMode === 'pomodoro') return settings.pomodoroDuration;
      if (targetMode === 'shortBreak') return settings.shortBreakDuration;
      return settings.longBreakDuration;
    },
    [settings.longBreakDuration, settings.pomodoroDuration, settings.shortBreakDuration]
  );

  const totalSeconds = getDurationMinutesForMode(mode) * 60;

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0].id);
      setSelectedSubjectName(subjects[0].name);
      if (subjects[0].topics.length > 0) {
        setSelectedTopicName(subjects[0].topics[0].title);
      }
    }
  }, [selectedSubjectId, subjects]);

  useEffect(() => {
    if (status === 'idle') {
      setSecondsLeft(getDurationMinutesForMode(mode) * 60);
    }
  }, [getDurationMinutesForMode, mode, status]);

  const sendDesktopNotification = useCallback(
    (completedMode: TimerMode) => {
      if (!settings.notificationsEnabled || typeof Notification === 'undefined') return;
      if (Notification.permission === 'granted') {
        new Notification('FocusFlow Timer Complete', {
          body: `${TIMER_MODE_LABELS[completedMode]} finished! Great job staying consistent.`,
          icon: '/icons/focusflow-icon.svg',
        });
      }
    },
    [settings.notificationsEnabled]
  );

  const handleTimerComplete = useCallback(
    async (skipped = false) => {
      const endTime = new Date();
      const startTime =
        sessionStartRef.current ??
        new Date(endTime.getTime() - getDurationMinutesForMode(mode) * 60_000).toISOString();
      const durationMinutes = getDurationMinutesForMode(mode);

      if (!skipped) {
        if (settings.soundEnabled) {
          soundEngine.playCompletionChime();
        }
        sendDesktopNotification(mode);
        setLastQuote(getRandomQuote());

        await addSession({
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
        });
      }

      sessionStartRef.current = null;

      let nextMode: TimerMode = 'pomodoro';
      let nextCycleCount = completedPomodorosInCycle;
      if (mode === 'pomodoro') {
        nextCycleCount = skipped ? completedPomodorosInCycle : completedPomodorosInCycle + 1;
        setCompletedPomodorosInCycle(nextCycleCount);
        nextMode =
          nextCycleCount > 0 && nextCycleCount % settings.longBreakInterval === 0
            ? 'longBreak'
            : 'shortBreak';
      } else {
        nextMode = 'pomodoro';
      }

      setModeState(nextMode);
      const nextDurationSeconds = getDurationMinutesForMode(nextMode) * 60;
      setSecondsLeft(nextDurationSeconds);

      const shouldAutoStart =
        !skipped &&
        ((nextMode === 'pomodoro' && settings.autoStartPomodoros) ||
          (nextMode !== 'pomodoro' && settings.autoStartBreaks));

      if (shouldAutoStart) {
        sessionStartRef.current = new Date().toISOString();
        setStatus('running');
      } else {
        setStatus('idle');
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
      settings.autoStartBreaks,
      settings.autoStartPomodoros,
      settings.longBreakInterval,
      settings.soundEnabled,
    ]
  );

  useEffect(() => {
    if (status !== 'running') return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleTimerComplete(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [handleTimerComplete, status]);

  const setMode = useCallback(
    (nextMode: TimerMode) => {
      setStatus('idle');
      sessionStartRef.current = null;
      setModeState(nextMode);
      setSecondsLeft(getDurationMinutesForMode(nextMode) * 60);
    },
    [getDurationMinutesForMode]
  );

  const start = useCallback(() => {
    if (settings.notificationsEnabled && typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        void Notification.requestPermission();
      }
    }
    if (!sessionStartRef.current) {
      sessionStartRef.current = new Date().toISOString();
    }
    setLastQuote(null);
    setStatus('running');
  }, [settings.notificationsEnabled]);

  const pause = useCallback(() => setStatus('paused'), []);
  const resume = useCallback(() => setStatus('running'), []);

  const reset = useCallback(() => {
    setStatus('idle');
    sessionStartRef.current = null;
    setSecondsLeft(getDurationMinutesForMode(mode) * 60);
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

  const setSelectedSubject = useCallback((subjectId: string, subjectName: string) => {
    setSelectedSubjectId(subjectId);
    setSelectedSubjectName(subjectName);
  }, []);

  const dismissQuote = useCallback(() => setLastQuote(null), []);

  const value = useMemo(
    () => ({
      mode,
      status,
      secondsLeft,
      totalSeconds,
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
      totalSeconds,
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

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
};

export const useTimer = (): TimerContextValue => {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider');
  return ctx;
};
