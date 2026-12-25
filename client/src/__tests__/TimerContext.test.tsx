import { act, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { StudyDataProvider } from '@/context/StudyDataContext';
import { TimerProvider, useTimer } from '@/context/TimerContext';

vi.mock('@/services/soundEngine', () => ({
  soundEngine: {
    playCompletionChime: vi.fn(),
    setVolume: vi.fn(),
    stop: vi.fn(),
    play: vi.fn(),
  },
}));

vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}));

const TimerHarness: React.FC = () => {
  const { mode, status, secondsLeft, start, pause, resume, reset, skip } = useTimer();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="status">{status}</span>
      <span data-testid="seconds">{secondsLeft}</span>
      <button onClick={start}>Start</button>
      <button onClick={pause}>Pause</button>
      <button onClick={resume}>Resume</button>
      <button onClick={reset}>Reset</button>
      <button onClick={skip}>Skip</button>
    </div>
  );
};

const renderTimer = () =>
  render(
    <SettingsProvider>
      <AuthProvider>
        <StudyDataProvider>
          <TimerProvider>
            <TimerHarness />
          </TimerProvider>
        </StudyDataProvider>
      </AuthProvider>
    </SettingsProvider>
  );

describe('TimerContext', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts, pauses, resumes, and resets accurately using wall-clock timestamps', async () => {
    renderTimer();

    expect(screen.getByTestId('mode').textContent).toBe('pomodoro');
    expect(screen.getByTestId('status').textContent).toBe('idle');
    expect(screen.getByTestId('seconds').textContent).toBe('1500');

    act(() => {
      screen.getByText('Start').click();
    });
    expect(screen.getByTestId('status').textContent).toBe('running');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(Number(screen.getByTestId('seconds').textContent)).toBe(1495);

    act(() => {
      screen.getByText('Pause').click();
    });
    expect(screen.getByTestId('status').textContent).toBe('paused');

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(Number(screen.getByTestId('seconds').textContent)).toBe(1495);

    act(() => {
      screen.getByText('Resume').click();
    });
    expect(screen.getByTestId('status').textContent).toBe('running');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(Number(screen.getByTestId('seconds').textContent)).toBe(1492);

    act(() => {
      screen.getByText('Reset').click();
    });
    expect(screen.getByTestId('status').textContent).toBe('idle');
    expect(screen.getByTestId('seconds').textContent).toBe('1500');
  });

  it('completes a pomodoro and switches to shortBreak', async () => {
    localStorage.setItem(
      'focusflow_settings_v1',
      JSON.stringify({ pomodoroDuration: 1, shortBreakDuration: 5 })
    );
    renderTimer();

    expect(screen.getByTestId('seconds').textContent).toBe('60');

    act(() => {
      screen.getByText('Start').click();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_500);
      await vi.advanceTimersByTimeAsync(100);
    });

    expect(screen.getByTestId('mode').textContent).toBe('shortBreak');
    expect(screen.getByTestId('status').textContent).toBe('idle');
    expect(screen.getByTestId('seconds').textContent).toBe('300');
  });

  it('restores running timer state from localStorage after page refresh', () => {
    const futureEnd = Date.now() + 900_000; // 15 minutes remaining
    localStorage.setItem(
      'focusflow_timer_state_v1',
      JSON.stringify({
        mode: 'pomodoro',
        status: 'running',
        secondsLeft: 900,
        startedAt: new Date(Date.now() - 600_000).toISOString(),
        endTime: futureEnd,
        sessionTotalSeconds: 1500,
        completedPomodorosInCycle: 1,
        selectedSubjectId: 'sub-dsa',
        selectedSubjectName: 'DSA',
        selectedTopicName: 'Graphs',
        sessionNotes: 'Persisted across reload',
      })
    );

    renderTimer();

    expect(screen.getByTestId('status').textContent).toBe('running');
    expect(Number(screen.getByTestId('seconds').textContent)).toBe(900);
  });

  it('switches to shortBreak (not a second longBreak) when skipping after 4 pomodoros', () => {
    localStorage.setItem(
      'focusflow_timer_state_v1',
      JSON.stringify({
        mode: 'pomodoro',
        status: 'idle',
        secondsLeft: 1500,
        startedAt: null,
        endTime: null,
        sessionTotalSeconds: 1500,
        completedPomodorosInCycle: 4,
        selectedSubjectId: '',
        selectedSubjectName: 'General Study',
        selectedTopicName: 'Deep Focus',
        sessionNotes: '',
      })
    );

    renderTimer();

    act(() => {
      screen.getByText('Skip').click();
    });

    expect(screen.getByTestId('mode').textContent).toBe('shortBreak');
  });
});
