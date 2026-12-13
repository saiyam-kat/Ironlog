import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ActiveWorkoutProvider } from './context/ActiveWorkoutContext';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import WorkoutLoggerPage from './pages/WorkoutLoggerPage';
import HistoryPage from './pages/HistoryPage';
import AnalyticsPage from './pages/AnalyticsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#111113] text-zinc-200">
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-zinc-100 text-zinc-950">
          <Dumbbell className="h-6 w-6 stroke-[2.5]" />
        </div>
        <p className="font-display text-sm font-semibold tracking-wide text-zinc-400">
          Loading IronLog...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<AuthPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="/workout" element={<WorkoutLoggerPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ActiveWorkoutProvider>
          <AppRoutes />
        </ActiveWorkoutProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
