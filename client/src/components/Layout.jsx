import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Clock,
  Dumbbell,
  History,
  LayoutDashboard,
  LogOut,
  Play,
  Ruler,
  Scale
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDuration, useActiveWorkout } from '../context/ActiveWorkoutContext';
import DatabaseStatusBanner from './DatabaseStatusBanner';
import BodyProfileModal from './BodyProfileModal';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/workout', label: 'Session Logger', icon: Dumbbell },
  { to: '/history', label: 'Logbook', icon: History },
  { to: '/analytics', label: 'Analytics & PRs', icon: BarChart3 }
];

export default function Layout() {
  const {
    user,
    unit,
    bodyWeightInUnit,
    hasBodyProfile,
    bodyModalOpen,
    setBodyModalOpen,
    toggleUnit,
    logout
  } = useAuth();
  const { session, elapsedSeconds, liveStats, startBlankWorkout } = useActiveWorkout();
  const navigate = useNavigate();
  const location = useLocation();

  const isOnWorkoutPage = location.pathname === '/workout';

  const handleQuickWorkoutAction = () => {
    if (!session) {
      startBlankWorkout();
    }
    navigate('/workout');
  };

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-slate-100">
      <DatabaseStatusBanner />
      <BodyProfileModal open={bodyModalOpen} onClose={() => setBodyModalOpen(false)} />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-68 shrink-0 flex-col border-r border-slate-800/80 bg-[#0C121E]/85 backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-3 px-6 py-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 shadow-lg shadow-lime-500/20">
              <Dumbbell className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                IRON<span className="text-lime-400">LOG</span>
              </span>
              <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                Gym Session OS
              </p>
            </div>
          </div>

          <div className="px-4 pb-4">
            <button
              type="button"
              onClick={handleQuickWorkoutAction}
              className={`group relative flex w-full items-center justify-between overflow-hidden rounded-xl px-4 py-3 text-sm font-bold transition ${
                session
                  ? 'border border-lime-400/40 bg-lime-400/15 text-lime-300 hover:bg-lime-400/25'
                  : 'bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow-lg shadow-lime-500/20 hover:brightness-105'
              }`}
            >
              <span className="flex items-center gap-2">
                {session ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lime-400" />
                    </span>
                    Resume Workout
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Start Gym Session
                  </>
                )}
              </span>
              {session && (
                <span className="rounded-md bg-slate-950/60 px-2 py-0.5 font-mono text-xs tabular-nums text-lime-300">
                  {formatDuration(elapsedSeconds)}
                </span>
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-1.5 px-3">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-slate-800/80 text-white shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-indicator"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-lime-400"
                      />
                    )}
                    <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-lime-400' : 'text-slate-400'}`} />
                    <span>{label}</span>
                    {to === '/workout' && session && (
                      <span className="ml-auto rounded-full bg-lime-400/20 px-2 py-0.5 text-[11px] font-semibold text-lime-300">
                        LIVE
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Bottom Preferences & User Card */}
          <div className="space-y-2.5 border-t border-slate-800/80 p-4">
            <button
              type="button"
              onClick={() => setBodyModalOpen(true)}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                hasBodyProfile
                  ? 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-lime-400/40'
                  : 'border-lime-400/40 bg-lime-400/10 text-lime-200 hover:bg-lime-400/20'
              }`}
            >
              <span className="flex items-center gap-2">
                <Ruler className="h-3.5 w-3.5 text-lime-400" />
                Body Stats
              </span>
              <span className="font-mono text-[11px] font-bold text-lime-300">
                {hasBodyProfile
                  ? `${user.heightCm}cm • ${bodyWeightInUnit}${unit}`
                  : '+ Add Height/Wt'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleUnit}
              className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700"
            >
              <span className="flex items-center gap-2 text-slate-400">
                <Scale className="h-3.5 w-3.5 text-lime-400" />
                Weight Unit
              </span>
              <span className="flex items-center rounded-lg bg-slate-950 p-0.5 font-mono text-[11px] font-bold">
                <span
                  className={`rounded-md px-2 py-0.5 transition ${
                    unit === 'kg' ? 'bg-lime-400 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  KG
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 transition ${
                    unit === 'lbs' ? 'bg-lime-400 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  LBS
                </span>
              </span>
            </button>

            <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="truncate text-xs text-slate-400">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Log out"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-0">
          {/* Mobile Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#090D16]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950">
                <Dumbbell className="h-4 w-4 stroke-[2.5]" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                IRON<span className="text-lime-400">LOG</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBodyModalOpen(true)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200"
              >
                {hasBodyProfile ? `${bodyWeightInUnit}${unit}` : '+Stats'}
              </button>
              <button
                type="button"
                onClick={toggleUnit}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold uppercase text-lime-300"
              >
                {unit}
              </button>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-rose-300"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Floating Resume Banner when an active session is running and user is browsing other tabs */}
          {session && !isOnWorkoutPage && (
            <div className="border-b border-lime-500/30 bg-lime-500/10 px-4 py-2.5 backdrop-blur-md">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Activity className="h-4 w-4 shrink-0 animate-pulse text-lime-400" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-lime-200 sm:text-sm">
                      {session.title}
                    </p>
                    <p className="text-[11px] text-lime-300/80">
                      {liveStats.exerciseCount} exercises • {liveStats.completedSets}/{liveStats.totalSets}{' '}
                      sets • {liveStats.totalVolume.toLocaleString()} {unit}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/workout')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-lime-300"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span className="font-mono tabular-nums">{formatDuration(elapsedSeconds)}</span>
                  <span>Resume</span>
                </button>
              </div>
            </div>
          )}

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-800/90 bg-[#0B101B]/95 px-2 py-1.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-medium transition ${
                  isActive ? 'text-lime-400' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {to === '/workout' && session && (
                  <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-lime-400" />
                )}
              </div>
              <span className="mt-0.5 truncate">{label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
