import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import { LoadingState } from '@/components/StateFeedback';
import { AmbientSoundProvider } from '@/context/AmbientSoundContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { SettingsProvider } from '@/context/SettingsContext';
import { StudyDataProvider } from '@/context/StudyDataContext';
import { TimerProvider } from '@/context/TimerContext';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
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
const AdminPage = lazy(() => import('@/pages/AdminPage'));

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthLoading } = useAuth();
  if (isAuthLoading) return <LoadingState label="Verifying your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthLoading } = useAuth();
  if (isAuthLoading) return <LoadingState label="Checking permissions..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <AuthProvider>
          <StudyDataProvider>
            <AmbientSoundProvider>
              <TimerProvider>
                <BrowserRouter>
                  <Suspense fallback={<LoadingState />}>
                    <Routes>
                      <Route path="/login" element={<LoginPage />} />
                      <Route
                        element={
                          <ProtectedRoute>
                            <Layout />
                          </ProtectedRoute>
                        }
                      >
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
                        <Route
                          path="/admin"
                          element={
                            <AdminRoute>
                              <AdminPage />
                            </AdminRoute>
                          }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </TimerProvider>
            </AmbientSoundProvider>
          </StudyDataProvider>
        </AuthProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
};

export default App;
