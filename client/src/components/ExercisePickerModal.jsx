import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Dumbbell, Plus, Search, Sparkles, X } from 'lucide-react';
import { EXERCISE_CATALOG, MUSCLE_BADGE_STYLES, MUSCLE_GROUPS } from '../data/exerciseCatalog';

export default function ExercisePickerModal({ open, onClose, onAddExercise }) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('All');
  const [customMuscle, setCustomMuscle] = useState('Chest');
  const [justAdded, setJustAdded] = useState({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISE_CATALOG.filter((item) => {
      const matchesGroup = selectedMuscle === 'All' || item.muscleGroup === selectedMuscle;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.muscleGroup.toLowerCase().includes(q) ||
        (item.equipment && item.equipment.toLowerCase().includes(q));
      return matchesGroup && matchesQuery;
    });
  }, [query, selectedMuscle]);

  const exactMatchExists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return EXERCISE_CATALOG.some((item) => item.name.toLowerCase() === q);
  }, [query]);

  const handlePick = (exercise) => {
    onAddExercise({ name: exercise.name, muscleGroup: exercise.muscleGroup });
    setJustAdded((prev) => ({ ...prev, [exercise.name]: true }));
    setTimeout(() => {
      setJustAdded((prev) => ({ ...prev, [exercise.name]: false }));
    }, 1100);
  };

  const handleCreateCustom = (e) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    const group = selectedMuscle !== 'All' ? selectedMuscle : customMuscle;
    onAddExercise({ name: clean, muscleGroup: group });
    setQuery('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-zinc-800 bg-zinc-900 shadow-2xl sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/15 text-[#DC2626]">
                  <Dumbbell className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-white">Add Exercise to Session</h3>
                  <p className="text-xs text-zinc-400">
                    Tap one or multiple exercises, or type any custom movement
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search & Muscle Filters */}
            <div className="space-y-3 border-b border-zinc-800 bg-zinc-950/60 px-5 py-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Bench Press, Squat, Lat Pulldown, or type a custom exercise..."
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
                    onClick={() => {
                      setSelectedMuscle(group);
                      if (group !== 'All') setCustomMuscle(group);
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      selectedMuscle === group
                        ? 'bg-[#DC2626] text-white'
                        : 'border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Exercise Quick Add Box */}
            {query.trim() && !exactMatchExists && (
              <form
                onSubmit={handleCreateCustom}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DC2626]/35 bg-[#DC2626]/10 px-5 py-3"
              >
                <div className="flex items-center gap-2 text-xs text-zinc-200">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  <span>
                    Create custom:{' '}
                    <strong className="font-semibold text-white">&ldquo;{query.trim()}&rdquo;</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedMuscle === 'All' && (
                    <select
                      value={customMuscle}
                      onChange={(e) => setCustomMuscle(e.target.value)}
                      className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-200 focus:border-[#DC2626] focus:outline-none"
                    >
                      {MUSCLE_GROUPS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#B91C1C]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Custom
                  </button>
                </div>
              </form>
            )}

            {/* Exercise List */}
            <div className="flex-1 space-y-1.5 overflow-y-auto p-4">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-zinc-400">
                  No catalog exercise matches &ldquo;{query}&rdquo;. Use the{' '}
                  <span className="font-semibold text-zinc-200">Add Custom</span> bar above to add it!
                </div>
              ) : (
                filtered.map((item) => {
                  const added = Boolean(justAdded[item.name]);
                  const badgeClass =
                    MUSCLE_BADGE_STYLES[item.muscleGroup] || MUSCLE_BADGE_STYLES.Other;

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => handlePick(item)}
                      className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-left transition hover:border-[#DC2626]/50 hover:bg-zinc-800/70"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{item.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                          >
                            {item.muscleGroup}
                          </span>
                          {item.equipment && (
                            <span className="text-[11px] text-zinc-500">{item.equipment}</span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          added
                            ? 'bg-[#DC2626] text-white'
                            : 'border border-zinc-700 bg-zinc-800 text-zinc-200 hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white'
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end border-t border-zinc-800 bg-zinc-950/70 px-5 py-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#DC2626] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#B91C1C]"
              >
                Done Selecting
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
