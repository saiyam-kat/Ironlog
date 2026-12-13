import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Beef,
  Calendar,
  Droplets,
  Dumbbell,
  Edit3,
  Flame,
  Play,
  RotateCcw,
  Ruler,
  Scale,
  Sparkles,
  TrendingUp,
  Trophy
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDuration, useActiveWorkout } from '../context/ActiveWorkoutContext';
import { MUSCLE_BADGE_STYLES, QUICK_TEMPLATES } from '../data/exerciseCatalog';
import { computeClientBodyMetrics, formatHeightDisplay, kgToUnit } from '../lib/bodyMetrics';

export default function DashboardPage() {
  const { user, unit, bodyWeightInUnit, hasBodyProfile, setBodyModalOpen } = useAuth();
  const {
    session,
    elapsedSeconds,
    startBlankWorkout,
    startTemplateWorkout,
    startRepeatWorkout
  } = useActiveWorkout();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [recentWorkouts, setRecentWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [overviewRes, workoutsRes] = await Promise.all([
          api.analytics.overview(),
          api.workouts.list({ limit: 5 })
        ]);
        if (mounted) {
          setAnalytics(overviewRes);
          setRecentWorkouts(workoutsRes.workouts || []);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user?.heightCm, user?.bodyWeightKg, unit]);

  const kpis = analytics?.kpis || {
    totalSessions: 0,
    sessionsThisWeek: 0,
    volumeThisWeek: 0,
    activeStreakWeeks: 0,
    totalVolume: 0,
    totalPRs: 0,
    totalCaloriesBurned: 0,
    caloriesThisWeek: 0
  };

  const bodyMetrics =
    analytics?.bodyProfile ||
    computeClientBodyMetrics({
      heightCm: user?.heightCm,
      bodyWeightKg: user?.bodyWeightKg,
      sessionsThisWeek: kpis.sessionsThisWeek
    });

  const firstName = (user?.name || 'Athlete').split(' ')[0];
  const lastWorkout = recentWorkouts[0] || null;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-gradient-to-br from-[#121B2E] via-[#0D1322] to-[#0A161E] p-6 shadow-xl sm:p-8"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-lime-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/25 bg-lime-400/10 px-3 py-1 text-xs font-semibold text-lime-300">
              <Sparkles className="h-3.5 w-3.5 text-lime-400" />
              {kpis.activeStreakWeeks > 0
                ? `${kpis.activeStreakWeeks}-Week Training Streak Active`
                : 'Ready to crush today’s session'}
            </div>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Welcome back, <span className="text-lime-400">{firstName}</span>
            </h1>
            <p className="max-w-xl text-sm text-slate-400">
              Record every exercise, set, and rep as you train. Your personal records and volume charts update
              automatically in MongoDB.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {session ? (
              <button
                type="button"
                onClick={() => navigate('/workout')}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/25 transition hover:brightness-105"
              >
                <Activity className="h-4 w-4 animate-pulse" />
                <span>Resume Workout ({formatDuration(elapsedSeconds)})</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    startBlankWorkout();
                    navigate('/workout');
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-lime-400 to-emerald-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/25 transition hover:brightness-105"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start New Session</span>
                </button>

                {lastWorkout && (
                  <button
                    type="button"
                    onClick={() => {
                      startRepeatWorkout(lastWorkout);
                      navigate('/workout');
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3.5 text-xs font-bold text-slate-200 transition hover:border-lime-400/50 hover:text-lime-300"
                  >
                    <RotateCcw className="h-4 w-4 text-lime-400" />
                    <span>Repeat Last</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Workouts This Week',
            value: kpis.sessionsThisWeek,
            sub: `${kpis.totalSessions} total logged`,
            icon: Dumbbell,
            accent: 'text-lime-400 bg-lime-400/10 border-lime-400/20'
          },
          {
            label: 'Weekly Volume',
            value: `${kpis.volumeThisWeek.toLocaleString()} ${unit}`,
            sub: `${kpis.totalVolume.toLocaleString()} ${unit} lifetime`,
            icon: TrendingUp,
            accent: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
          },
          {
            label: 'Active Streak',
            value: `${kpis.activeStreakWeeks} ${kpis.activeStreakWeeks === 1 ? 'Week' : 'Weeks'}`,
            sub:
              kpis.caloriesThisWeek > 0
                ? `~${kpis.caloriesThisWeek.toLocaleString()} kcal burned this wk`
                : 'Consistent training',
            icon: Flame,
            accent: 'text-orange-400 bg-orange-400/10 border-orange-400/20'
          },
          {
            label: 'PR Badges Earned',
            value: kpis.totalPRs,
            sub: 'Strength milestones',
            icon: Trophy,
            accent: 'text-amber-400 bg-amber-400/10 border-amber-400/20'
          }
        ].map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-800/90 bg-[#0D1320]/85 p-4 shadow-md sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${accent}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 font-display text-2xl font-bold tabular-nums text-white sm:text-3xl">
              {loading ? '—' : value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Athlete Height, Weight & Daily Fueling Card */}
      {!hasBodyProfile ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-lime-400/35 bg-gradient-to-r from-lime-400/10 via-emerald-500/10 to-cyan-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime-400/20 text-lime-300">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Add Your Height & Body Weight
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                Unlock your BMI, personalized daily protein & calorie targets, workout calorie burn, and
                relative strength (×BW) tiers on every exercise!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBodyModalOpen(true)}
            className="shrink-0 rounded-xl bg-lime-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:bg-lime-300"
          >
            Enter Height & Weight
          </button>
        </div>
      ) : (
        bodyMetrics && (
          <div className="rounded-2xl border border-slate-800/90 bg-[#0D1320]/90 p-5 shadow-md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-lime-400/25 bg-lime-400/10 text-lime-400">
                  <Activity className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Athlete Body & Daily Fueling Targets
                  </h2>
                  <p className="text-xs text-slate-400">
                    Calculated from your height ({formatHeightDisplay(user.heightCm)}), weight (
                    {bodyWeightInUnit} {unit}) & {kpis.sessionsThisWeek} workouts/week
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBodyModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-lime-400/50 hover:text-lime-300"
              >
                <Edit3 className="h-3.5 w-3.5 text-lime-400" />
                Update Height / Weight
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Body Composition (BMI)</span>
                  <Ruler className="h-3.5 w-3.5 text-lime-400" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {bodyMetrics.bmi}{' '}
                  <span className="text-xs font-semibold text-emerald-300">
                    • {bodyMetrics.bmiCategory}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Ideal range: {kgToUnit(bodyMetrics.healthyWeightMinKg, unit)}–
                  {kgToUnit(bodyMetrics.healthyWeightMaxKg, unit)} {unit}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Daily Protein Goal</span>
                  <Beef className="h-3.5 w-3.5 text-rose-400" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {bodyMetrics.proteinTargetGrams.min}–{bodyMetrics.proteinTargetGrams.max} g
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Optimal target: <strong className="text-slate-300">{bodyMetrics.proteinTargetGrams.optimal}g/day</strong> (2.0g/kg)
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Daily Calorie Targets</span>
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {bodyMetrics.dailyCalories.maintenance.toLocaleString()} kcal
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Bulk: <strong className="text-emerald-300">{bodyMetrics.dailyCalories.leanBulk}</strong> • Cut:{' '}
                  <strong className="text-amber-300">{bodyMetrics.dailyCalories.cut}</strong>
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Hydration & Gym Burn</span>
                  <Droplets className="h-3.5 w-3.5 text-cyan-400" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {bodyMetrics.waterTargetLiters} L <span className="text-xs font-normal text-slate-400">/ day</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Total gym burn:{' '}
                  <strong className="text-orange-300">
                    {kpis.totalCaloriesBurned.toLocaleString()} kcal
                  </strong>
                </p>
              </div>
            </div>
          </div>
        )
      )}

      {/* Quick Start Split Row */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">One-Tap Split Starters</h2>
          <Link
            to="/workout"
            className="inline-flex items-center gap-1 text-xs font-semibold text-lime-400 hover:text-lime-300"
          >
            Open Logger <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={async () => {
                await startTemplateWorkout(tpl);
                navigate('/workout');
              }}
              className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-4 text-left transition hover:-translate-y-0.5 hover:brightness-110 ${tpl.accent}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-black/40 px-2 py-0.5 text-[11px] font-bold text-white">
                    {tpl.tag}
                  </span>
                  <Play className="h-3.5 w-3.5 text-white/70 transition group-hover:text-lime-300" />
                </div>
                <p className="mt-2.5 font-display text-sm font-bold text-white">{tpl.title}</p>
              </div>
              <p className="mt-3 text-[11px] text-slate-300/80">
                {tpl.exercises.length} exercises • auto-loads last weights
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Volume Sparkline + Recent PRs Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Weekly Volume Mini Chart */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#0D1320]/85 p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Weekly Volume Trend</h2>
              <p className="text-xs text-slate-400">Total weight × reps lifted over the past 8 weeks</p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-lime-400 hover:text-lime-300"
            >
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-56 w-full">
            {analytics?.weeklyVolumeSeries?.some((w) => w.volume > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.weeklyVolumeSeries}>
                  <defs>
                    <linearGradient id="dashVolGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a3e635" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#a3e635" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="weekLabel"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                    formatter={(val) => [`${Number(val).toLocaleString()} ${unit}`, 'Volume']}
                  />
                  <Area
                    type="monotone"
                    dataKey="volume"
                    stroke="#a3e635"
                    strokeWidth={2.5}
                    fill="url(#dashVolGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center">
                <TrendingUp className="h-7 w-7 text-slate-600" />
                <p className="mt-2 text-xs font-medium text-slate-400">
                  Log your first workout session to unlock your weekly volume curve
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Personal Records Feed */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#0D1320]/85 p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4.5 w-4.5 text-amber-400" />
              <h2 className="font-display text-lg font-bold text-white">Recent PR Trophy Feed</h2>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-semibold text-amber-300 hover:text-amber-200"
            >
              PR Board
            </Link>
          </div>

          {analytics?.recentPRFeed?.length > 0 ? (
            <div className="space-y-2.5">
              {analytics.recentPRFeed.slice(0, 5).map((pr, idx) => (
                <div
                  key={`${pr.sessionId}-${pr.exerciseName}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{pr.exerciseName}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(pr.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}{' '}
                      • {pr.sessionTitle}
                    </p>
                  </div>
                  <div className="ml-3 shrink-0 text-right font-mono">
                    <p className="text-xs font-bold text-amber-300">
                      {pr.weight} {unit} × {pr.reps}
                    </p>
                    <p className="text-[10px] text-amber-200/70">1RM ~{pr.est1RM}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 px-4 text-center">
              <Trophy className="h-7 w-7 text-slate-600" />
              <p className="mt-2 text-xs text-slate-400">
                Every time you beat a previous lift or set a new benchmark, gold PR badges appear here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Gym Sessions */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Recent Gym Sessions</h2>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-xs font-semibold text-lime-400 hover:text-lime-300"
          >
            View All Sessions <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentWorkouts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-8 text-center">
            <p className="text-sm font-medium text-slate-300">No gym sessions recorded yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Hit &ldquo;Start New Session&rdquo; above to record your first workout!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentWorkouts.slice(0, 3).map((w) => (
              <div
                key={w._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0D1320]/85 p-5 transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-lime-400" />
                      {new Date(w.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                    {w.prCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        <Trophy className="h-3 w-3" />
                        {w.prCount} PR{w.prCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold text-white">{w.title}</h3>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(w.exercises || []).slice(0, 4).map((ex, i) => (
                      <span
                        key={`${ex.name}-${i}`}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          MUSCLE_BADGE_STYLES[ex.muscleGroup] || MUSCLE_BADGE_STYLES.Other
                        }`}
                      >
                        {ex.name} ({ex.sets?.length || 0})
                      </span>
                    ))}
                    {(w.exercises || []).length > 4 && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                        +{w.exercises.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                  <span>
                    <strong className="font-mono text-white">
                      {Number(w.totalVolume || 0).toLocaleString()} {unit}
                    </strong>{' '}
                    • {w.totalSets} sets
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      startRepeatWorkout(w);
                      navigate('/workout');
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-lime-400 hover:text-lime-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Repeat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
