import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  FileText,
  Flame,
  Pause,
  Play,
  Plus,
  Save,
  StickyNote,
  Timer,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDuration, useActiveWorkout } from '../context/ActiveWorkoutContext';
import { MUSCLE_BADGE_STYLES, QUICK_TEMPLATES } from '../data/exerciseCatalog';
import ExercisePickerModal from '../components/ExercisePickerModal';
import PRCelebrationModal from '../components/PRCelebrationModal';
import { estimateClientWorkoutCalories } from '../lib/bodyMetrics';

export default function WorkoutLoggerPage() {
  const { user, unit, bodyWeightInUnit } = useAuth();
  const {
    session,
    elapsedSeconds,
    liveStats,
    restTimer,
    startRestTimer,
    stopRestTimer,
    startBlankWorkout,
    startTemplateWorkout,
    togglePause,
    updateMeta,
    addExercise,
    removeExercise,
    moveExercise,
    updateExerciseNotes,
    addSet,
    updateSet,
    stepSetWeight,
    toggleSetCompleted,
    removeSet,
    discardWorkout,
    saveWorkout,
    getPreviousForExercise
  } = useActiveWorkout();

  const navigate = useNavigate();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customStartTitle, setCustomStartTitle] = useState('');
  const [openNotesMap, setOpenNotesMap] = useState({});
  const [showSessionNotes, setShowSessionNotes] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [savedResult, setSavedResult] = useState(null);

  const toggleNotesVisibility = (exerciseId) => {
    setOpenNotesMap((prev) => ({ ...prev, [exerciseId]: !prev[exerciseId] }));
  };

  const handleFinishSession = async () => {
    setSaveError('');
    setSaving(true);
    try {
      const res = await saveWorkout();
      setSavedResult(res);
    } catch (err) {
      setSaveError(err.message || 'Could not save workout session.');
    } finally {
      setSaving(false);
    }
  };

  // Empty Launchpad State when no active session is running
  if (!session) {
    return (
      <div className="space-y-8">
        <PRCelebrationModal
          result={savedResult}
          unit={unit}
          bodyWeightInUnit={bodyWeightInUnit}
          onClose={() => setSavedResult(null)}
          onNavigate={(path) => navigate(path)}
        />

        <div className="rounded-3xl border border-slate-800/90 bg-gradient-to-br from-[#101829] via-[#0C121F] to-[#0B1520] p-6 shadow-xl sm:p-8">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-semibold text-lime-300">
              <Flame className="h-3.5 w-3.5 text-lime-400" />
              Ready to Train
            </span>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Start Recording a Gym Session
            </h1>
            <p className="text-sm leading-relaxed text-slate-400">
              Launch an open session and add exercises as you go, or pick a workout split below to pre-load
              your movements with your previous weights and reps.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                startBlankWorkout(customStartTitle.trim() || undefined);
                setCustomStartTitle('');
              }}
              className="flex flex-col gap-3 pt-2 sm:flex-row"
            >
              <input
                type="text"
                value={customStartTitle}
                onChange={(e) => setCustomStartTitle(e.target.value)}
                placeholder="Optional session title (e.g., Chest & Back Hypertrophy)..."
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Blank Session
              </button>
            </form>
          </div>
        </div>

        {/* Quick Split Starters */}
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Quick Split Templates</h2>
            <p className="text-xs text-slate-400">
              One tap pre-fills exercises and automatically pulls your last recorded weights from MongoDB
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {QUICK_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-5 transition hover:brightness-110 ${tpl.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-black/40 px-2.5 py-1 text-xs font-bold text-white">
                      {tpl.tag}
                    </span>
                    <span className="text-xs text-slate-300">{tpl.exercises.length} exercises</span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">{tpl.title}</h3>
                  <ul className="mt-3 space-y-1 text-xs text-slate-300/90">
                    {tpl.exercises.map((ex) => (
                      <li key={ex.name} className="flex items-center justify-between">
                        <span className="truncate">• {ex.name}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400">
                          {ex.defaultSets} sets
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => startTemplateWorkout(tpl)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-lime-400 hover:text-slate-950"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Launch {tpl.tag} Session
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const weightStep = unit === 'lbs' ? 5 : 2.5;
  const liveCalories = estimateClientWorkoutCalories({
    durationSeconds: elapsedSeconds,
    completedSets: liveStats.completedSets,
    bodyWeightKg: user?.bodyWeightKg
  });
  const liveBwMultiples =
    bodyWeightInUnit && bodyWeightInUnit > 0 && liveStats.totalVolume > 0
      ? Math.round((liveStats.totalVolume / bodyWeightInUnit) * 10) / 10
      : null;

  return (
    <div className="space-y-6">
      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onAddExercise={addExercise}
      />

      {/* Sticky Live Session Command Header */}
      <div className="sticky top-14 z-20 rounded-2xl border border-slate-800/90 bg-[#0D1422]/92 p-4 shadow-xl backdrop-blur-xl lg:top-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-lime-400/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-lime-300 uppercase">
                <span className="h-1.5 w-1.5 animate-ping rounded-full bg-lime-400" />
                {session.editingWorkoutId ? 'Editing Saved Session' : 'Live Session'}
              </span>
              <button
                type="button"
                onClick={() => setShowSessionNotes((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-400 hover:text-slate-200"
              >
                <FileText className="h-3 w-3" />
                {session.sessionNotes ? 'Edit Session Note' : '+ Session Note'}
              </button>
            </div>

            <input
              type="text"
              value={session.title}
              onChange={(e) => updateMeta({ title: e.target.value })}
              placeholder="Name your workout (e.g., Push Day - Chest & Triceps)"
              className="w-full bg-transparent font-display text-xl font-bold text-white placeholder-slate-500 focus:outline-none sm:text-2xl"
            />
          </div>

          {/* Live Counters + Timer + Save */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Elapsed Stopwatch */}
            <button
              type="button"
              onClick={togglePause}
              title={session.isPaused ? 'Resume timer' : 'Pause timer'}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-xs font-bold tabular-nums transition ${
                session.isPaused
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-lime-300 hover:border-lime-400/40'
              }`}
            >
              {session.isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <Clock className="h-3.5 w-3.5 opacity-70" />
              <span>{formatDuration(elapsedSeconds)}</span>
            </button>

            {/* Live Volume, Calories & Sets Pill */}
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-xs">
              <div>
                <span className="text-slate-400">Vol: </span>
                <strong className="font-mono font-bold tabular-nums text-white">
                  {liveStats.totalVolume.toLocaleString()} {unit}
                </strong>
                {liveBwMultiples && (
                  <span className="ml-1 font-mono text-[11px] text-lime-300">
                    ({liveBwMultiples}×BW)
                  </span>
                )}
              </div>
              <span className="text-slate-700">|</span>
              <div>
                <span className="text-slate-400">Sets: </span>
                <strong className="font-mono font-bold tabular-nums text-white">
                  {liveStats.completedSets}/{liveStats.totalSets}
                </strong>
              </div>
              {liveCalories > 0 && (
                <>
                  <span className="text-slate-700">|</span>
                  <div className="inline-flex items-center gap-1 text-orange-300">
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                    <strong className="font-mono font-bold tabular-nums">~{liveCalories}</strong>
                    <span className="text-[11px] text-orange-300/80">kcal</span>
                  </div>
                </>
              )}
            </div>

            {/* Finish & Save CTA */}
            <button
              type="button"
              disabled={saving}
              onClick={handleFinishSession}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:brightness-105 disabled:opacity-60 sm:text-sm"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : session.editingWorkoutId ? 'Update Session' : 'Finish Workout'}</span>
            </button>
          </div>
        </div>

        {/* Between-Set Rest Timer Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Timer className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400">Rest Timer:</span>
            {restTimer.active ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/15 px-2.5 py-0.5 font-mono font-bold text-cyan-200">
                <span>{formatDuration(restTimer.remaining)}</span>
                <button
                  type="button"
                  onClick={() => startRestTimer(restTimer.remaining + 15)}
                  className="text-[11px] text-cyan-300 hover:text-white"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={stopRestTimer}
                  className="text-cyan-300 hover:text-rose-300"
                  title="Stop rest timer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                {[60, 90, 120, 180].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => startRestTimer(sec)}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
                  >
                    {sec < 120 ? `${sec}s` : `${sec / 60}m`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Discard Guard */}
          {!confirmDiscard ? (
            <button
              type="button"
              onClick={() => setConfirmDiscard(true)}
              className="text-xs font-medium text-slate-500 transition hover:text-rose-400"
            >
              Discard Session
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">Discard unsaved sets?</span>
              <button
                type="button"
                onClick={() => {
                  discardWorkout();
                  setConfirmDiscard(false);
                }}
                className="rounded-md bg-rose-500 px-2.5 py-0.5 text-xs font-bold text-white hover:bg-rose-400"
              >
                Yes, Discard
              </button>
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Collapsible Session Notes */}
        {(showSessionNotes || session.sessionNotes) && (
          <div className="mt-3">
            <textarea
              rows={2}
              value={session.sessionNotes}
              onChange={(e) => updateMeta({ sessionNotes: e.target.value })}
              placeholder="Write general workout notes (e.g., sleep quality, pre-workout, energy level, gym cues)..."
              className="w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
            />
          </div>
        )}

        {saveError && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200">
            {saveError}
          </div>
        )}
      </div>

      {/* Exercise Cards Stack */}
      {session.exercises.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/30 px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-400/10 text-lime-400">
            <Dumbbell className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-xl font-bold text-white">
            Add Your First Exercise
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-400 sm:text-sm">
            Pick from 50+ gym exercises or type any custom movement to start logging your sets, weights, and
            reps.
          </p>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:bg-lime-300"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Exercise
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <AnimatePresence initial={false}>
            {session.exercises.map((exercise, exIndex) => {
              const prevInfo = getPreviousForExercise(exercise.name);
              const badgeStyle =
                MUSCLE_BADGE_STYLES[exercise.muscleGroup] || MUSCLE_BADGE_STYLES.Other;
              const notesOpen = Boolean(openNotesMap[exercise.id] || exercise.notes);

              return (
                <motion.div
                  key={exercise.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0D1320]/90 shadow-lg"
                >
                  {/* Exercise Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/40 px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 font-mono text-xs font-bold text-lime-400">
                        {exIndex + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-white sm:text-lg">
                            {exercise.name}
                          </h3>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                          >
                            {exercise.muscleGroup}
                          </span>
                        </div>
                        {prevInfo?.bestWeight > 0 && (
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-amber-300/90">
                            <Trophy className="h-3 w-3 text-amber-400" />
                            <span>
                              All-Time Best: {prevInfo.bestWeight} {unit} × {prevInfo.bestWeightReps} (Est.
                              1RM {prevInfo.best1RM} {unit}
                              {bodyWeightInUnit > 0
                                ? ` • ${Math.round((prevInfo.best1RM / bodyWeightInUnit) * 100) / 100}× BW`
                                : ''}
                              )
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Exercise Card Controls */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleNotesVisibility(exercise.id)}
                        title="Add exercise note"
                        className={`rounded-lg p-1.5 text-xs transition ${
                          notesOpen
                            ? 'bg-lime-400/15 text-lime-300'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <StickyNote className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={exIndex === 0}
                        onClick={() => moveExercise(exercise.id, -1)}
                        title="Move up"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={exIndex === session.exercises.length - 1}
                        onClick={() => moveExercise(exercise.id, 1)}
                        title="Move down"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExercise(exercise.id)}
                        title="Remove exercise"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Per-Exercise Quick Note */}
                  {notesOpen && (
                    <div className="border-b border-slate-800/70 bg-slate-950/30 px-4 py-2.5 sm:px-5">
                      <input
                        type="text"
                        value={exercise.notes}
                        onChange={(e) => updateExerciseNotes(exercise.id, e.target.value)}
                        placeholder="Exercise note (e.g., bench angle 30°, pause 1s at bottom, grip width)..."
                        className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Sets Table */}
                  <div className="p-3 sm:p-5">
                    <div className="mb-2 grid grid-cols-12 items-center gap-2 px-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      <div className="col-span-2 sm:col-span-1">Set</div>
                      <div className="col-span-3 sm:col-span-3">Previous</div>
                      <div className="col-span-3 sm:col-span-4 text-center">Weight ({unit})</div>
                      <div className="col-span-2 sm:col-span-2 text-center">Reps</div>
                      <div className="col-span-2 sm:col-span-2 text-right">Done</div>
                    </div>

                    <div className="space-y-2">
                      {exercise.sets.map((set, setIdx) => {
                        const prevSet = prevInfo?.lastSets?.[setIdx];

                        return (
                          <div
                            key={set.id}
                            className={`grid grid-cols-12 items-center gap-2 rounded-xl border px-2 py-2 transition ${
                              set.completed
                                ? 'border-emerald-500/35 bg-emerald-500/10'
                                : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700'
                            }`}
                          >
                            {/* Set Number / Warmup Toggle */}
                            <div className="col-span-2 sm:col-span-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSet(exercise.id, set.id, { isWarmup: !set.isWarmup })
                                }
                                title="Click to toggle Warmup (W) vs Working set"
                                className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                                  set.isWarmup
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : set.completed
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                                }`}
                              >
                                {set.isWarmup ? 'W' : setIdx + 1}
                              </button>
                            </div>

                            {/* Previous Session Reference */}
                            <div className="col-span-3 sm:col-span-3">
                              {prevSet ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSet(exercise.id, set.id, {
                                      weight: prevSet.weight,
                                      reps: prevSet.reps
                                    })
                                  }
                                  title="Tap to copy previous weight & reps"
                                  className="truncate rounded-md px-1.5 py-1 text-left font-mono text-xs text-slate-400 transition hover:bg-slate-800 hover:text-lime-300"
                                >
                                  {prevSet.weight} {unit} × {prevSet.reps}
                                </button>
                              ) : (
                                <span className="px-1.5 text-xs text-slate-600">—</span>
                              )}
                            </div>

                            {/* Weight Input + Steppers */}
                            <div className="col-span-3 sm:col-span-4 flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => stepSetWeight(exercise.id, set.id, -weightStep)}
                                className="hidden h-8 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 font-mono text-xs text-slate-400 hover:border-slate-700 hover:text-white sm:flex"
                              >
                                −
                              </button>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                min="0"
                                value={set.weight}
                                onChange={(e) =>
                                  updateSet(exercise.id, set.id, { weight: e.target.value })
                                }
                                placeholder="0"
                                className="h-8 w-full max-w-[92px] rounded-lg border border-slate-800 bg-slate-900 px-2 text-center font-mono text-sm font-bold tabular-nums text-white placeholder-slate-600 focus:border-lime-400 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => stepSetWeight(exercise.id, set.id, weightStep)}
                                className="hidden h-8 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 font-mono text-xs text-slate-400 hover:border-slate-700 hover:text-white sm:flex"
                              >
                                +
                              </button>
                            </div>

                            {/* Reps Input */}
                            <div className="col-span-2 sm:col-span-2 flex justify-center">
                              <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={set.reps}
                                onChange={(e) =>
                                  updateSet(exercise.id, set.id, { reps: e.target.value })
                                }
                                placeholder="0"
                                className="h-8 w-full max-w-[72px] rounded-lg border border-slate-800 bg-slate-900 px-2 text-center font-mono text-sm font-bold tabular-nums text-white placeholder-slate-600 focus:border-lime-400 focus:outline-none"
                              />
                            </div>

                            {/* Done Check + Remove Set */}
                            <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => toggleSetCompleted(exercise.id, set.id)}
                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                                  set.completed
                                    ? 'bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                                    : 'border border-slate-700 bg-slate-900 text-slate-400 hover:border-lime-400/50 hover:text-lime-300'
                                }`}
                                title={set.completed ? 'Completed' : 'Mark set done'}
                              >
                                <Check className="h-4 w-4 stroke-[2.6]" />
                              </button>

                              {exercise.sets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeSet(exercise.id, set.id)}
                                  className="rounded-lg p-1.5 text-slate-600 transition hover:text-rose-400"
                                  title="Delete set"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Set Row */}
                    <div className="mt-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => addSet(exercise.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-lime-400/40 hover:text-lime-300"
                      >
                        <Plus className="h-3.5 w-3.5 text-lime-400" />
                        Add Set
                      </button>

                      <span className="text-[11px] text-slate-500">
                        Tip: Tap set # to mark Warmup (<strong className="text-amber-300">W</strong>)
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Bottom Add Exercise Button */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-800 bg-slate-900/40 py-4 text-sm font-bold text-lime-300 transition hover:border-lime-400/50 hover:bg-lime-400/10"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Another Exercise
          </button>
        </div>
      )}
    </div>
  );
}
