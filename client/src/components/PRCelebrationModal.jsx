import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, CheckCircle2, Flame, History, Scale, Trophy, X } from 'lucide-react';
import { formatDuration } from '../context/ActiveWorkoutContext';

const PR_TYPE_LABELS = {
  max_weight: 'Max Weight PR',
  est_1rm: 'Est. 1RM PR',
  max_set_volume: 'Set Volume PR'
};

export default function PRCelebrationModal({ result, unit, bodyWeightInUnit, onClose, onNavigate }) {
  if (!result) return null;

  const { workout, newPRs = [] } = result;
  const hasPRs = newPRs.length > 0;
  const bwMultiples =
    bodyWeightInUnit && bodyWeightInUnit > 0 && workout.totalVolume > 0
      ? Math.round((workout.totalVolume / bodyWeightInUnit) * 10) / 10
      : null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-slate-800 bg-[#0E1525] p-6 shadow-2xl"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl shadow-xl ${
                hasPRs
                  ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-amber-500/25'
                  : 'bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 shadow-lime-500/25'
              }`}
            >
              {hasPRs ? <Trophy className="h-8 w-8 stroke-[2.2]" /> : <CheckCircle2 className="h-8 w-8" />}
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold text-white">
              {hasPRs ? `Session Saved — ${newPRs.length} New PR${newPRs.length > 1 ? 's' : ''}!` : 'Gym Session Logged!'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">{workout.title}</p>

            {bwMultiples && (
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-semibold text-lime-300">
                <Scale className="h-3.5 w-3.5 text-lime-400" />
                You lifted {bwMultiples}× your own bodyweight today!
              </span>
            )}
          </div>

          {/* Summary KPIs */}
          <div className={`mt-5 grid gap-2.5 ${workout.estimatedCalories > 0 ? 'grid-cols-4' : 'grid-cols-3'}`}>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3 text-center">
              <p className="text-[10px] font-medium text-slate-400 uppercase">Volume</p>
              <p className="mt-1 font-display text-base font-bold tabular-nums text-white sm:text-lg">
                {Number(workout.totalVolume || 0).toLocaleString()}{' '}
                <span className="text-[11px] font-normal text-slate-400">{unit}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3 text-center">
              <p className="text-[10px] font-medium text-slate-400 uppercase">Sets</p>
              <p className="mt-1 font-display text-base font-bold tabular-nums text-white sm:text-lg">
                {workout.totalSets}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3 text-center">
              <p className="text-[10px] font-medium text-slate-400 uppercase">Duration</p>
              <p className="mt-1 font-display text-base font-bold tabular-nums text-white sm:text-lg">
                {formatDuration(workout.durationSeconds || 0)}
              </p>
            </div>
            {workout.estimatedCalories > 0 && (
              <div className="rounded-2xl border border-orange-500/25 bg-orange-500/10 p-3 text-center">
                <p className="text-[10px] font-medium text-orange-300 uppercase">Burned</p>
                <p className="mt-1 font-display text-base font-bold tabular-nums text-orange-200 sm:text-lg">
                  {workout.estimatedCalories}{' '}
                  <span className="text-[10px] font-normal">kcal</span>
                </p>
              </div>
            )}
          </div>

          {/* Broken PRs List */}
          {hasPRs && (
            <div className="mt-5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-300 uppercase">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Personal Records Unlocked
              </div>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {newPRs.map((pr, index) => {
                  const bwRatio =
                    bodyWeightInUnit && bodyWeightInUnit > 0
                      ? Math.round((pr.est1RM / bodyWeightInUnit) * 100) / 100
                      : null;

                  return (
                    <div
                      key={`${pr.exerciseName}-${pr.setNumber}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{pr.exerciseName}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {(pr.prTypes || []).map((t) => (
                            <span
                              key={t}
                              className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                            >
                              {PR_TYPE_LABELS[t] || t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <p className="text-sm font-bold text-amber-300">
                          {pr.weight} {unit} × {pr.reps}
                        </p>
                        <p className="text-[11px] text-amber-200/75">
                          1RM ~{pr.est1RM} {unit}
                          {bwRatio ? ` (${bwRatio}× BW)` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('/history');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-bold text-slate-200 transition hover:border-slate-600 hover:text-white"
            >
              <History className="h-4 w-4 text-slate-400" />
              View Logbook
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('/analytics');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-105"
            >
              <BarChart3 className="h-4 w-4" />
              See Progress Charts
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
