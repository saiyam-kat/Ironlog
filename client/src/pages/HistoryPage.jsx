import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  Flame,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDuration, useActiveWorkout } from '../context/ActiveWorkoutContext';
import { MUSCLE_BADGE_STYLES, MUSCLE_GROUPS } from '../data/exerciseCatalog';
import { estimateClientWorkoutCalories } from '../lib/bodyMetrics';

export default function HistoryPage() {
  const { user, unit, bodyWeightInUnit } = useAuth();
  const { startRepeatWorkout, startEditWorkout } = useActiveWorkout();
  const navigate = useNavigate();

  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [muscleGroup, setMuscleGroup] = useState('All');
  const [expandedIds, setExpandedIds] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchWorkouts = useCallback(async () => {
    setLoading(true);
    try {
      const { workouts: list } = await api.workouts.list({ q: query.trim(), muscleGroup });
      setWorkouts(list || []);
      if (list?.length > 0) {
        setExpandedIds((prev) =>
          Object.keys(prev).length === 0 ? { [list[0]._id]: true } : prev
        );
      }
    } catch (err) {
      console.error('Failed to fetch workout logbook:', err);
    } finally {
      setLoading(false);
    }
  }, [query, muscleGroup]);

  useEffect(() => {
    const timer = setTimeout(fetchWorkouts, 180);
    return () => clearTimeout(timer);
  }, [fetchWorkouts]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDelete = async (id) => {
    try {
      await api.workouts.remove(id);
      setWorkouts((prev) => prev.filter((w) => w._id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Workout Logbook</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search, inspect, edit, or repeat any of your recorded gym sessions
          </p>
        </div>
        <div className="text-xs font-medium text-slate-400">
          Showing <strong className="text-white">{workouts.length}</strong> recorded{' '}
          {workouts.length === 1 ? 'session' : 'sessions'}
        </div>
      </div>

      {/* Search & Muscle Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-800/90 bg-[#0D1320]/85 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions by workout name, note, or exercise (e.g., Bench Press, Squat)..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pr-9 pl-10 text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['All', ...MUSCLE_GROUPS].map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setMuscleGroup(group)}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                muscleGroup === group
                  ? 'bg-lime-400 text-slate-950'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {group}
            </button>
          ))}
        </div>
      </div>

      {/* Workout List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-800/70 bg-slate-900/40"
            />
          ))}
        </div>
      ) : workouts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/30 px-6 py-16 text-center">
          <Dumbbell className="h-10 w-10 text-slate-600" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">No Matching Sessions Found</h3>
          <p className="mt-1 text-xs text-slate-400">
            {query || muscleGroup !== 'All'
              ? 'Try clearing your search or muscle group filter.'
              : 'Record your first gym session to build your training logbook!'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {workouts.map((w) => {
            const expanded = Boolean(expandedIds[w._id]);

            return (
              <motion.div
                key={w._id}
                layout
                className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0D1320]/90 shadow-md"
              >
                {/* Summary Row */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div
                    onClick={() => toggleExpand(w._id)}
                    className="min-w-0 flex-1 cursor-pointer space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                        <Calendar className="h-3.5 w-3.5 text-lime-400" />
                        {new Date(w.date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                      {w.durationSeconds > 0 && (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          • <Clock className="h-3 w-3" /> {formatDuration(w.durationSeconds)}
                        </span>
                      )}
                      {(() => {
                        const kcal =
                          w.estimatedCalories > 0
                            ? w.estimatedCalories
                            : estimateClientWorkoutCalories({
                                durationSeconds: w.durationSeconds,
                                completedSets: w.totalSets,
                                bodyWeightKg: w.bodyWeightSnapshotKg || user?.bodyWeightKg
                              });
                        return kcal > 0 ? (
                          <span className="inline-flex items-center gap-1 text-orange-300">
                            • <Flame className="h-3 w-3 text-orange-400" /> ~{kcal} kcal
                          </span>
                        ) : null;
                      })()}
                      {w.prCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                          <Trophy className="h-3 w-3" />
                          {w.prCount} PR{w.prCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-bold text-white">{w.title}</h3>

                    {w.sessionNotes && (
                      <p className="text-xs italic text-slate-400">&ldquo;{w.sessionNotes}&rdquo;</p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(w.exercises || []).map((ex, idx) => (
                        <span
                          key={`${ex.name}-${idx}`}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            MUSCLE_BADGE_STYLES[ex.muscleGroup] || MUSCLE_BADGE_STYLES.Other
                          }`}
                        >
                          {ex.name} × {ex.sets?.length || 0}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Right Metrics + Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-lg font-bold tabular-nums text-white">
                        {Number(w.totalVolume || 0).toLocaleString()}{' '}
                        <span className="text-xs font-normal text-slate-400">{unit}</span>
                      </p>
                      <p className="text-xs text-slate-400">
                        {w.totalSets} working {w.totalSets === 1 ? 'set' : 'sets'} •{' '}
                        {w.exercises?.length || 0} exercises
                        {bodyWeightInUnit > 0 && w.totalVolume > 0
                          ? ` • ${Math.round((w.totalVolume / bodyWeightInUnit) * 10) / 10}× BW`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          startRepeatWorkout(w);
                          navigate('/workout');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-lime-300 transition hover:border-lime-400/50 hover:bg-lime-400/10"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Repeat
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          startEditWorkout(w);
                          navigate('/workout');
                        }}
                        title="Edit session"
                        className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 transition hover:border-slate-700 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      {confirmDeleteId === w._id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(w._id)}
                            className="rounded-lg bg-rose-500 px-2 py-1 text-xs font-bold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(w._id)}
                          title="Delete session"
                          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(w._id)}
                        className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
                      >
                        {expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Exercise & Set Breakdown */}
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-slate-800/80 bg-slate-950/50 px-5 py-4"
                    >
                      <div className="grid gap-4 md:grid-cols-2">
                        {(w.exercises || []).map((ex, exIdx) => (
                          <div
                            key={`${ex.name}-${exIdx}`}
                            className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5"
                          >
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-bold text-white">{ex.name}</h4>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                  MUSCLE_BADGE_STYLES[ex.muscleGroup] || MUSCLE_BADGE_STYLES.Other
                                }`}
                              >
                                {ex.muscleGroup}
                              </span>
                            </div>

                            {ex.notes && (
                              <p className="mt-1 text-xs text-slate-400">Note: {ex.notes}</p>
                            )}

                            <div className="mt-2.5 space-y-1.5">
                              {(ex.sets || []).map((s, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="flex items-center justify-between rounded-lg bg-slate-950/70 px-2.5 py-1.5 font-mono text-xs"
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                                        s.isWarmup
                                          ? 'bg-amber-500/20 text-amber-300'
                                          : 'bg-slate-800 text-slate-300'
                                      }`}
                                    >
                                      {s.isWarmup ? 'W' : s.setNumber || sIdx + 1}
                                    </span>
                                    <span className="text-slate-200">
                                      {s.weight} {unit} × {s.reps} reps
                                    </span>
                                  </span>

                                  {s.isPR && (
                                    <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-1.5 py-0.5 font-sans text-[10px] font-bold text-amber-300">
                                      <Trophy className="h-2.5 w-2.5" />
                                      PR
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
