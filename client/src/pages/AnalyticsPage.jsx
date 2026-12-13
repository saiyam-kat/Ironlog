import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { Award, BarChart3, Edit3, Flame, Layers, Scale, TrendingUp, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { MUSCLE_BADGE_STYLES } from '../data/exerciseCatalog';
import { formatHeightDisplay, TIER_BADGE_STYLES } from '../lib/bodyMetrics';

export default function AnalyticsPage() {
  const { user, unit, bodyWeightInUnit, hasBodyProfile, setBodyModalOpen } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [volumeView, setVolumeView] = useState('sessions'); // 'sessions' | 'weekly'
  const [selectedExerciseKey, setSelectedExerciseKey] = useState('');

  useEffect(() => {
    let mounted = true;
    api.analytics
      .overview()
      .then((res) => {
        if (!mounted) return;
        setData(res);
        if (res.exerciseCatalogStats?.length > 0) {
          setSelectedExerciseKey((prev) => prev || res.exerciseCatalogStats[0].key);
        }
      })
      .catch((err) => console.error('Analytics fetch error:', err))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.heightCm, user?.bodyWeightKg, unit]);

  const selectedExerciseMeta = useMemo(() => {
    if (!data?.exerciseCatalogStats) return null;
    return data.exerciseCatalogStats.find((e) => e.key === selectedExerciseKey) || null;
  }, [data, selectedExerciseKey]);

  const progressionSeries = useMemo(() => {
    if (!data?.exerciseProgression || !selectedExerciseKey) return [];
    return data.exerciseProgression[selectedExerciseKey] || [];
  }, [data, selectedExerciseKey]);

  const kpis = data?.kpis || {
    totalSessions: 0,
    totalVolume: 0,
    totalSets: 0,
    totalPRs: 0,
    activeStreakWeeks: 0
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-zinc-800/70" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-zinc-900/70" />
          <div className="h-80 animate-pulse rounded-2xl bg-zinc-900/70" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Progress Analytics & Personal Records
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track total tonnage, exercise-specific 1RM progression, muscle balance, and all-time PRs
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs">
          <div>
            <span className="text-zinc-400">Lifetime Volume: </span>
            <strong className="font-mono font-bold text-white">
              {kpis.totalVolume.toLocaleString()} {unit}
            </strong>
          </div>
          <span className="text-zinc-700">•</span>
          <div>
            <span className="text-zinc-400">Working Sets: </span>
            <strong className="font-mono font-bold text-white">{kpis.totalSets}</strong>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Volume Chart */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#DC2626]" />
              <div>
                <h2 className="font-display text-lg font-bold text-white">Training Volume</h2>
                <p className="text-xs text-zinc-400">Total weight × reps across workouts</p>
              </div>
            </div>

            <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setVolumeView('sessions')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  volumeView === 'sessions'
                    ? 'bg-[#DC2626] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                By Session
              </button>
              <button
                type="button"
                onClick={() => setVolumeView('weekly')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  volumeView === 'weekly'
                    ? 'bg-[#DC2626] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                By Week
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            {(volumeView === 'sessions'
              ? data?.sessionVolumeSeries?.length > 0
              : data?.weeklyVolumeSeries?.some((w) => w.volume > 0)) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    volumeView === 'sessions'
                      ? data.sessionVolumeSeries
                      : data.weeklyVolumeSeries
                  }
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis
                    dataKey={volumeView === 'sessions' ? 'label' : 'weekLabel'}
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#3f3f46',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#f4f4f5'
                    }}
                    formatter={(val) => [`${Number(val).toLocaleString()} ${unit}`, 'Volume']}
                  />
                  <Bar dataKey="volume" fill="#DC2626" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
                <BarChart3 className="h-8 w-8 text-zinc-600" />
                <p className="mt-2 text-xs text-zinc-400">
                  Complete workouts to visualize session & weekly volume bars
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Exercise Strength Progression Chart */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#DC2626]" />
              <div>
                <h2 className="font-display text-lg font-bold text-white">Strength Progression</h2>
                <p className="text-xs text-zinc-400">Top Set Weight & Estimated 1RM over time</p>
              </div>
            </div>

            {data?.exerciseCatalogStats?.length > 0 && (
              <select
                value={selectedExerciseKey}
                onChange={(e) => setSelectedExerciseKey(e.target.value)}
                className="max-w-[220px] rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white focus:border-[#DC2626] focus:outline-none"
              >
                {data.exerciseCatalogStats.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.name} ({item.sessionsCount})
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedExerciseMeta && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs">
              <span className="text-zinc-400">
                Best Weight:{' '}
                <strong className="font-mono text-white">
                  {selectedExerciseMeta.maxWeight} {unit}
                </strong>
              </span>
              <span className="text-zinc-700">•</span>
              <span className="text-zinc-400">
                Best Est. 1RM:{' '}
                <strong className="font-mono text-red-400">
                  {selectedExerciseMeta.best1RM} {unit}
                </strong>
              </span>
              <span className="text-zinc-700">•</span>
              <span className="text-zinc-400">
                Logged in <strong className="text-white">{selectedExerciseMeta.sessionsCount}</strong>{' '}
                {selectedExerciseMeta.sessionsCount === 1 ? 'session' : 'sessions'}
              </span>
            </div>
          )}

          <div className="h-64 w-full">
            {progressionSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressionSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#3f3f46',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#f4f4f5'
                    }}
                    formatter={(val, name) => [
                      `${val} ${unit}`,
                      name === 'best1RM' ? 'Est. 1RM' : 'Top Weight'
                    ]}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', color: '#d4d4d8' }}
                    formatter={(val) => (val === 'best1RM' ? 'Estimated 1RM' : 'Top Set Weight')}
                  />
                  <Line
                    type="monotone"
                    dataKey="best1RM"
                    stroke="#DC2626"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#DC2626' }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWeight"
                    stroke="#a1a1aa"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#a1a1aa' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
                <TrendingUp className="h-8 w-8 text-zinc-600" />
                <p className="mt-2 text-xs text-zinc-400">
                  Log weighted sets for an exercise to plot its strength progression curve
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Muscle Group Split + All-Time PR Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Muscle Split */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Muscle Group Split</h2>
              <p className="text-xs text-zinc-400">Distribution of completed working sets</p>
            </div>
          </div>

          {data?.muscleGroupDistribution?.length > 0 ? (
            <div className="space-y-3.5">
              {data.muscleGroupDistribution.map((m) => (
                <div key={m.muscleGroup} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{m.muscleGroup}</span>
                    <span className="font-mono text-zinc-400">
                      {m.sets} sets ({m.percentage}%) • {m.volume.toLocaleString()} {unit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-[#DC2626] transition-all duration-500"
                      style={{ width: `${Math.max(4, m.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
              <Flame className="h-7 w-7 text-zinc-600" />
              <p className="mt-2 text-xs text-zinc-400">No muscle group set data recorded yet</p>
            </div>
          )}
        </div>

        {/* Personal Records Hall of Fame */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#DC2626]" />
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Personal Records & Relative Strength (×BW)
                </h2>
                <p className="text-xs text-zinc-400">
                  {hasBodyProfile
                    ? `Benchmarked against your ${bodyWeightInUnit} ${unit} body weight (${formatHeightDisplay(user.heightCm)})`
                    : 'Add your height & weight to unlock Relative Strength (×BW) tiers'}
                </p>
              </div>
            </div>
            {!hasBodyProfile ? (
              <button
                type="button"
                onClick={() => setBodyModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-3 py-1 text-xs font-bold text-white hover:bg-[#B91C1C]"
              >
                <Scale className="h-3.5 w-3.5" />
                Set Height & Weight
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/40 bg-[#DC2626]/15 px-2.5 py-1 text-xs font-bold text-red-300">
                <Award className="h-3.5 w-3.5 text-[#DC2626]" />
                {data?.personalRecords?.length || 0} Exercises
              </span>
            )}
          </div>

          {data?.personalRecords?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] tracking-wider text-zinc-400 uppercase">
                    <th className="pb-2.5 font-semibold">Exercise</th>
                    <th className="pb-2.5 font-semibold">Heaviest Set</th>
                    <th className="pb-2.5 font-semibold">Est. 1RM</th>
                    <th className="pb-2.5 text-right font-semibold">Relative Strength</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {data.personalRecords.map((pr) => {
                    const rel = pr.relativeStrength;
                    const tierBadge = rel
                      ? TIER_BADGE_STYLES[rel.tier] || TIER_BADGE_STYLES.Beginner
                      : '';

                    return (
                      <tr
                        key={pr.key}
                        onClick={() => setSelectedExerciseKey(pr.key)}
                        className="cursor-pointer transition hover:bg-zinc-800/40"
                      >
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-white">{pr.exerciseName}</p>
                          <span
                            className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              MUSCLE_BADGE_STYLES[pr.muscleGroup] || MUSCLE_BADGE_STYLES.Other
                            }`}
                          >
                            {pr.muscleGroup}
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-zinc-200">
                          {pr.maxWeight} {unit} × {pr.maxWeightReps}
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-red-400">
                          {pr.best1RM} {unit}
                        </td>
                        <td className="py-3 text-right">
                          {rel ? (
                            <div className="inline-flex flex-col items-end gap-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold text-white">
                                  {rel.ratio}× BW
                                </span>
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${tierBadge}`}
                                >
                                  {rel.tier}
                                </span>
                              </div>
                              {rel.nextTier && (
                                <span className="text-[10px] text-zinc-500">
                                  Next: {rel.nextTier} ({rel.nextTargetRatio}× BW)
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-500">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
              <Trophy className="h-7 w-7 text-zinc-600" />
              <p className="mt-2 text-xs text-zinc-400">
                Complete weighted sets to populate your Personal Records board
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Body Weight Check-In & Trend Card */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#DC2626]" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Body Weight Log & Trend</h2>
              <p className="text-xs text-zinc-400">
                Track body mass changes across bulk or cut phases alongside your gym lifts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBodyModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Log / Update Weight
          </button>
        </div>

        {data?.weightHistory?.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.weightHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#3f3f46',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f4f4f5'
                  }}
                  formatter={(val) => [`${val} ${unit}`, 'Body Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="weightInUnit"
                  stroke="#DC2626"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#DC2626' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 text-center">
            <Scale className="h-7 w-7 text-zinc-600" />
            <p className="mt-2 text-xs text-zinc-400">
              Enter your height and body weight to start tracking your body weight curve
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
