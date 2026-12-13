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
    <div className="flex min-h-screen flex-col bg-[#111113] text-zinc-100">
      <DatabaseStatusBanner />
      <BodyProfileModal open={bodyModalOpen} onClose={() => setBodyModalOpen(false)} />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-68 shrink-0 flex-col border-r border-zinc-800/90 bg-[#151518] lg:flex">
          <div className="flex items-center gap-3 px-6 py-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DC2626] text-white">
              <Dumbbell className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                IRON<span className="text-[#DC2626]">LOG</span>
              </span>
              <p className="text-[11px] font-medium tracking-wider text-zinc-500 uppercase">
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
                  ? 'border border-[#DC2626]/50 bg-[#DC2626]/15 text-white hover:bg-[#DC2626]/25'
                  : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
              }`}
            >
              <span className="flex items-center gap-2">
                {session ? (
                  <>
                    <span className="inline-flex h-2 w-2 rounded-full bg-[#DC2626]" />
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
                <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-xs tabular-nums text-red-300">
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
                      ? 'bg-zinc-800/90 text-white'
                      : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-indicator"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#DC2626]"
                      />
                    )}
                    <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-[#DC2626]' : 'text-zinc-500'}`} />
                    <span>{label}</span>
                    {to === '/workout' && session && (
                      <span className="ml-auto rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold text-white">
                        LIVE
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Bottom Preferences & User Card */}
          <div className="space-y-2.5 border-t border-zinc-800/90 p-4">
            <button
              type="button"
              onClick={() => setBodyModalOpen(true)}
              className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                hasBodyProfile
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-[#DC2626]/60'
                  : 'border-[#DC2626]/50 bg-[#DC2626]/10 text-white hover:bg-[#DC2626]/20'
              }`}
            >
              <span className="flex items-center gap-2 text-zinc-400">
                <Ruler className="h-3.5 w-3.5 text-[#DC2626]" />
                Body Stats
              </span>
              <span className="font-mono text-[11px] font-bold text-zinc-200">
                {hasBodyProfile
                  ? `${user.heightCm}cm • ${bodyWeightInUnit}${unit}`
                  : '+ Add Height/Wt'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleUnit}
              className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700"
            >
              <span className="flex items-center gap-2 text-zinc-400">
                <Scale className="h-3.5 w-3.5 text-[#DC2626]" />
                Weight Unit
              </span>
              <span className="flex items-center rounded-lg bg-zinc-950 p-0.5 font-mono text-[11px] font-bold">
                <span
                  className={`rounded-md px-2 py-0.5 transition ${
                    unit === 'kg' ? 'bg-[#DC2626] text-white' : 'text-zinc-500'
                  }`}
                >
                  KG
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 transition ${
                    unit === 'lbs' ? 'bg-[#DC2626] text-white' : 'text-zinc-500'
                  }`}
                >
                  LBS
                </span>
              </span>
            </button>

            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="truncate text-xs text-zinc-400">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Log out"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-0">
          {/* Mobile Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-[#141417]/95 px-4 py-3 backdrop-blur-md lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DC2626] text-white">
                <Dumbbell className="h-4 w-4 stroke-[2.5]" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                IRON<span className="text-[#DC2626]">LOG</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBodyModalOpen(true)}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-200"
              >
                {hasBodyProfile ? `${bodyWeightInUnit}${unit}` : '+Stats'}
              </button>
              <button
                type="button"
                onClick={toggleUnit}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs font-bold uppercase text-zinc-200"
              >
                {unit}
              </button>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-100"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Floating Resume Banner when an active session is running and user is browsing other tabs */}
          {session && !isOnWorkoutPage && (
            <div className="border-b border-[#DC2626]/40 bg-[#DC2626]/10 px-4 py-2.5">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Activity className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white sm:text-sm">
                      {session.title}
                    </p>
                    <p className="text-[11px] text-zinc-300">
                      {liveStats.exerciseCount} exercises • {liveStats.completedSets}/{liveStats.totalSets}{' '}
                      sets • {liveStats.totalVolume.toLocaleString()} {unit}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/workout')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#B91C1C]"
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
      <nav className="fixed right-0 bottom-0 left-0 z-40 border-t border-zinc-800 bg-[#141417]/95 px-2 py-1.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-medium transition ${
                  isActive ? 'text-[#DC2626]' : 'text-zinc-500 hover:text-zinc-300'
                }`
              }
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {to === '/workout' && session && (
                  <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-[#DC2626]" />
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
