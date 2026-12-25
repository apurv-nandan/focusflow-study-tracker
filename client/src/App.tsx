import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import { LoadingState } from '@/components/StateFeedback';
import { AmbientSoundProvider } from '@/context/AmbientSoundContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { StudyDataProvider } from '@/context/StudyDataContext';
import { TimerProvider } from '@/context/TimerContext';

const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const TimerPage = lazy(() => import('@/pages/TimerPage'));
const SyllabusPage = lazy(() => import('@/pages/SyllabusPage'));
const PlannerPage = lazy(() => import('@/pages/PlannerPage'));
const HistoryPage = lazy(() => import('@/pages/HistoryPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const SoundsPage = lazy(() => import('@/pages/SoundsPage'));
const NotesPage = lazy(() => import('@/pages/NotesPage'));
const GoalsPage = lazy(() => import('@/pages/GoalsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <StudyDataProvider>
          <AmbientSoundProvider>
            <TimerProvider>
              <BrowserRouter>
                <Suspense fallback={<LoadingState />}>
                  <Routes>
                    <Route element={<Layout />}>
                      <Route path="/" element={<DashboardPage />} />
                      <Route path="/timer" element={<TimerPage />} />
                      <Route path="/syllabus" element={<SyllabusPage />} />
                      <Route path="/planner" element={<PlannerPage />} />
                      <Route path="/history" element={<HistoryPage />} />
                      <Route path="/analytics" element={<AnalyticsPage />} />
                      <Route path="/sounds" element={<SoundsPage />} />
                      <Route path="/notes" element={<NotesPage />} />
                      <Route path="/goals" element={<GoalsPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </TimerProvider>
          </AmbientSoundProvider>
        </StudyDataProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
};

export default App;
