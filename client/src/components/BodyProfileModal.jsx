import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Beef, Droplets, Flame, Ruler, Save, Scale, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  cmToFeetInches,
  computeClientBodyMetrics,
  feetInchesToCm,
  kgToUnit,
  unitToKg
} from '../lib/bodyMetrics';

export default function BodyProfileModal({ open, onClose, onSaved }) {
  const { user, unit, updateBodyProfile } = useAuth();

  const [heightMode, setHeightMode] = useState('cm'); // 'cm' | 'ft'
  const [heightCmInput, setHeightCmInput] = useState('');
  const [feetInput, setFeetInput] = useState('');
  const [inchesInput, setInchesInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (user?.heightCm) {
      setHeightCmInput(String(user.heightCm));
      const { feet, inches } = cmToFeetInches(user.heightCm);
      setFeetInput(String(feet));
      setInchesInput(String(inches));
    } else {
      setHeightCmInput('');
      setFeetInput('');
      setInchesInput('');
    }

    if (user?.bodyWeightKg) {
      setWeightInput(String(kgToUnit(user.bodyWeightKg, unit)));
    } else {
      setWeightInput('');
    }
  }, [open, user?.heightCm, user?.bodyWeightKg, unit]);

  const effectiveHeightCm = useMemo(() => {
    if (heightMode === 'cm') return Number(heightCmInput) || 0;
    return feetInchesToCm(feetInput, inchesInput);
  }, [heightMode, heightCmInput, feetInput, inchesInput]);

  const effectiveWeightKg = useMemo(() => {
    return unitToKg(weightInput, unit);
  }, [weightInput, unit]);

  const preview = useMemo(() => {
    return computeClientBodyMetrics({
      heightCm: effectiveHeightCm,
      bodyWeightKg: effectiveWeightKg,
      sessionsThisWeek: 4
    });
  }, [effectiveHeightCm, effectiveWeightKg]);

  const switchHeightMode = (nextMode) => {
    if (nextMode === heightMode) return;
    if (nextMode === 'ft' && effectiveHeightCm > 0) {
      const { feet, inches } = cmToFeetInches(effectiveHeightCm);
      setFeetInput(String(feet));
      setInchesInput(String(inches));
    } else if (nextMode === 'cm' && effectiveHeightCm > 0) {
      setHeightCmInput(String(effectiveHeightCm));
    }
    setHeightMode(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (effectiveHeightCm < 80 || effectiveHeightCm > 260) {
      setError('Please enter a valid height (between 80 cm and 260 cm).');
      return;
    }
    if (effectiveWeightKg < 20 || effectiveWeightKg > 350) {
      setError('Please enter a valid body weight.');
      return;
    }

    setSaving(true);
    try {
      await updateBodyProfile({
        heightCm: effectiveHeightCm,
        bodyWeightKg: effectiveWeightKg
      });
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save body metrics.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-slate-800 bg-[#0D1320] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800/90 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-400/15 text-lime-400">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    Athlete Height & Weight Profile
                  </h3>
                  <p className="text-xs text-slate-400">
                    Powers your relative strength (×BW), workout calorie burn & protein targets
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* Height Input with CM / FT-IN Switch */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Ruler className="h-3.5 w-3.5 text-lime-400" />
                    Height
                  </label>
                  <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => switchHeightMode('cm')}
                      className={`rounded-md px-2 py-0.5 transition ${
                        heightMode === 'cm' ? 'bg-lime-400 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      CM
                    </button>
                    <button
                      type="button"
                      onClick={() => switchHeightMode('ft')}
                      className={`rounded-md px-2 py-0.5 transition ${
                        heightMode === 'ft' ? 'bg-lime-400 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      FT / IN
                    </button>
                  </div>
                </div>

                {heightMode === 'cm' ? (
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="80"
                      max="260"
                      required
                      value={heightCmInput}
                      onChange={(e) => setHeightCmInput(e.target.value)}
                      placeholder="178"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-12 pl-4 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-mono text-xs text-slate-500">
                      cm
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <input
                        type="number"
                        min="3"
                        max="8"
                        required
                        value={feetInput}
                        onChange={(e) => setFeetInput(e.target.value)}
                        placeholder="5"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-10 pl-4 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-mono text-xs text-slate-500">
                        ft
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="11"
                        value={inchesInput}
                        onChange={(e) => setInchesInput(e.target.value)}
                        placeholder="10"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-10 pl-4 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 font-mono text-xs text-slate-500">
                        in
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Body Weight Input */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Scale className="h-3.5 w-3.5 text-emerald-400" />
                  Current Body Weight ({unit.toUpperCase()})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="700"
                    required
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder={unit === 'lbs' ? '165' : '75'}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-14 pl-4 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 font-mono text-xs uppercase text-slate-500">
                    {unit}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Every update is logged to your body weight history so you can track bulk/cut progress.
                </p>
              </div>

              {/* Live Personalized Preview */}
              {preview && (
                <div className="rounded-2xl border border-lime-400/20 bg-lime-400/5 p-4">
                  <p className="text-[11px] font-bold tracking-wider text-lime-300 uppercase">
                    Live Calculated Athlete Targets
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                      <p className="text-[10px] text-slate-400">BMI</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white">{preview.bmi}</p>
                      <p className="truncate text-[10px] text-emerald-300">{preview.bmiCategory}</p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                      <p className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Beef className="h-3 w-3 text-rose-400" /> Protein / Day
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white">
                        {preview.proteinTargetGrams.min}–{preview.proteinTargetGrams.max}g
                      </p>
                      <p className="text-[10px] text-slate-400">Muscle growth</p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
                      <p className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Flame className="h-3 w-3 text-amber-400" /> Maint. Kcal
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white">
                        {preview.dailyCalories.maintenance}
                      </p>
                      <p className="inline-flex items-center gap-0.5 text-[10px] text-cyan-300">
                        <Droplets className="h-2.5 w-2.5" /> {preview.waterTargetLiters}L water
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:brightness-105 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Body Stats'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
