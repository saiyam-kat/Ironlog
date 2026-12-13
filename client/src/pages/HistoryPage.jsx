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
          <p className="mt-1 text-sm text-zinc-400">
            Search, inspect, edit, or repeat any of your recorded gym sessions
          </p>
        </div>
        <div className="text-xs font-medium text-zinc-400">
          Showing <strong className="text-white">{workouts.length}</strong> recorded{' '}
          {workouts.length === 1 ? 'session' : 'sessions'}
        </div>
      </div>

      {/* Search & Muscle Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions by workout name, note, or exercise (e.g., Bench Press, Squat)..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-9 pl-10 text-sm text-white placeholder-zinc-500 focus:border-[#DC2626] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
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
                  ? 'bg-[#DC2626] text-white'
                  : 'border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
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
              className="h-32 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/60"
            />
          ))}
        </div>
      ) : workouts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-16 text-center">
          <Dumbbell className="h-10 w-10 text-zinc-600" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">No Matching Sessions Found</h3>
          <p className="mt-1 text-xs text-zinc-400">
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
                className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
              >
                {/* Summary Row */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div
                    onClick={() => toggleExpand(w._id)}
                    className="min-w-0 flex-1 cursor-pointer space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
                        <Calendar className="h-3.5 w-3.5 text-[#DC2626]" />
                        {new Date(w.date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                      {w.durationSeconds > 0 && (
                        <span className="inline-flex items-center gap-1 text-zinc-400">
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
                          <span className="inline-flex items-center gap-1 text-zinc-300">
                            • <Flame className="h-3 w-3 text-zinc-400" /> ~{kcal} kcal
                          </span>
                        ) : null;
                      })()}
                      {w.prCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Trophy className="h-3 w-3" />
                          {w.prCount} PR{w.prCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-bold text-white">{w.title}</h3>

                    {w.sessionNotes && (
                      <p className="text-xs italic text-zinc-400">&ldquo;{w.sessionNotes}&rdquo;</p>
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
                        <span className="text-xs font-normal text-zinc-400">{unit}</span>
                      </p>
                      <p className="text-xs text-zinc-400">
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
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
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
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      {confirmDeleteId === w._id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(w._id)}
                            className="rounded-lg bg-red-900 px-2 py-1 text-xs font-bold text-white hover:bg-red-800"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-zinc-700 px-2 py-1 text-xs text-zinc-300"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(w._id)}
                          title="Delete session"
                          className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 transition hover:border-red-900 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(w._id)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-300 hover:text-white"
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
                      className="border-t border-zinc-800 bg-zinc-950/60 px-5 py-4"
                    >
                      <div className="grid gap-4 md:grid-cols-2">
                        {(w.exercises || []).map((ex, exIdx) => (
                          <div
                            key={`${ex.name}-${exIdx}`}
                            className="rounded-xl border border-zinc-800 bg-zinc-900 p-3.5"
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
                              <p className="mt-1 text-xs text-zinc-400">Note: {ex.notes}</p>
                            )}

                            <div className="mt-2.5 space-y-1.5">
                              {(ex.sets || []).map((s, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="flex items-center justify-between rounded-lg bg-zinc-950 px-2.5 py-1.5 font-mono text-xs"
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                                        s.isWarmup
                                          ? 'border border-zinc-600 bg-zinc-800 text-zinc-300'
                                          : 'bg-zinc-800 text-zinc-200'
                                      }`}
                                    >
                                      {s.isWarmup ? 'W' : s.setNumber || sIdx + 1}
                                    </span>
                                    <span className="text-zinc-200">
                                      {s.weight} {unit} × {s.reps} reps
                                    </span>
                                  </span>

                                  {s.isPR && (
                                    <span className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-1.5 py-0.5 font-sans text-[10px] font-bold text-white">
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
