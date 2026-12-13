import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  LineChart,
  Lock,
  Mail,
  Ruler,
  Scale,
  Trophy,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DatabaseStatusBanner from '../components/DatabaseStatusBanner';
import { feetInchesToCm, unitToKg } from '../lib/bodyMetrics';

const HIGHLIGHTS = [
  {
    icon: Dumbbell,
    title: 'Zero-Friction Set & Rep Logging',
    desc: 'Record exercises, weights, reps, and notes live on the gym floor with previous-session hints.'
  },
  {
    icon: Trophy,
    title: 'Relative Strength (×BW) & PR Badges',
    desc: 'Uses your height & body weight to calculate bodyweight multipliers, strength tiers, and calories burned.'
  },
  {
    icon: LineChart,
    title: 'Personalized Volume, Protein & Calorie Targets',
    desc: 'Get tailored daily protein/calorie targets alongside weekly tonnage and strength curves in MongoDB.'
  }
];

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredUnit, setPreferredUnit] = useState('kg');

  // Height & Body Weight inputs during Registration
  const [heightMode, setHeightMode] = useState('cm'); // 'cm' | 'ft'
  const [heightCm, setHeightCm] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [bodyWeight, setBodyWeight] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        const computedHeightCm =
          heightMode === 'cm' ? Number(heightCm) : feetInchesToCm(heightFeet, heightInches);
        const computedWeightKg = unitToKg(bodyWeight, preferredUnit);

        if (!computedHeightCm || computedHeightCm < 80 || computedHeightCm > 260) {
          throw new Error('Please enter a valid height (80–260 cm).');
        }
        if (!computedWeightKg || computedWeightKg < 20 || computedWeightKg > 350) {
          throw new Error('Please enter a valid body weight.');
        }

        await register({
          name,
          email,
          password,
          preferredUnit,
          heightCm: computedHeightCm,
          bodyWeightKg: computedWeightKg
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <DatabaseStatusBanner />

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Hero Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-8 lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-3.5 py-1.5 text-xs font-semibold text-lime-300">
            <Flame className="h-3.5 w-3.5 text-lime-400" />
            Personalized Strength & Body Analytics
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-lime-400 to-emerald-500 text-slate-950 shadow-xl shadow-lime-500/20">
                <Dumbbell className="h-6 w-6 stroke-[2.5]" />
              </div>
              <span className="font-display text-3xl font-bold tracking-tight text-white">
                IRON<span className="text-lime-400">LOG</span>
              </span>
            </div>

            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
              Record every set.{' '}
              <span className="bg-gradient-to-r from-lime-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                Crush every PR.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-400">
              Your dedicated gym session notebook & athlete tracker. Log exercises, sets, and reps live while
              getting real-time bodyweight strength ratios, calorie burn, and macro targets tailored to your
              height and weight.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-1">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/50 p-4 backdrop-blur-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lime-400/25 bg-lime-400/10 text-lime-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="lg:col-span-5"
        >
          <div className="rounded-3xl border border-slate-800/90 bg-[#0D1320]/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8">
            {/* Mode Switch Tabs */}
            <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold text-white">
                {mode === 'login' ? 'Welcome back, Athlete' : 'Build Your Athlete Profile'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {mode === 'login'
                  ? 'Sign in to access your workout sessions, sets, and PR history.'
                  : 'Enter your details, height, and weight to personalize your gym metrics.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence initial={false}>
                {mode === 'register' && (
                  <motion.div
                    key="name-field"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        required={mode === 'register'}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Saiyam"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition focus:border-lime-400 focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="athlete@example.com"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition focus:border-lime-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 py-2.5 pr-10 pl-10 text-sm text-white placeholder-slate-500 transition focus:border-lime-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="space-y-4 rounded-2xl border border-slate-800/80 bg-slate-950/40 p-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Preferred Weight Unit
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['kg', 'lbs'].map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setPreferredUnit(u)}
                          className={`flex items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold uppercase transition ${
                            preferredUnit === u
                              ? 'border-lime-400 bg-lime-400/15 text-lime-300'
                              : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {preferredUnit === u && <CheckCircle2 className="h-3.5 w-3.5 text-lime-400" />}
                          {u === 'kg' ? 'Kilograms (KG)' : 'Pounds (LBS)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Height & Weight Fields */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="flex items-center gap-1 text-xs font-medium text-slate-300">
                          <Ruler className="h-3.5 w-3.5 text-lime-400" />
                          Height
                        </label>
                        <button
                          type="button"
                          onClick={() => setHeightMode((m) => (m === 'cm' ? 'ft' : 'cm'))}
                          className="text-[10px] font-bold text-lime-400 hover:underline"
                        >
                          Use {heightMode === 'cm' ? 'ft/in' : 'cm'}
                        </button>
                      </div>

                      {heightMode === 'cm' ? (
                        <div className="relative">
                          <input
                            type="number"
                            step="0.1"
                            min="80"
                            max="260"
                            required={mode === 'register'}
                            value={heightCm}
                            onChange={(e) => setHeightCm(e.target.value)}
                            placeholder="178"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pr-9 pl-3 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                          />
                          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-slate-500">
                            cm
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="number"
                            min="3"
                            max="8"
                            required={mode === 'register'}
                            value={heightFeet}
                            onChange={(e) => setHeightFeet(e.target.value)}
                            placeholder="5 ft"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                          />
                          <input
                            type="number"
                            min="0"
                            max="11"
                            value={heightInches}
                            onChange={(e) => setHeightInches(e.target.value)}
                            placeholder="10 in"
                            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-2 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-300">
                        <Scale className="h-3.5 w-3.5 text-emerald-400" />
                        Body Weight
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.1"
                          min="20"
                          max="700"
                          required={mode === 'register'}
                          value={bodyWeight}
                          onChange={(e) => setBodyWeight(e.target.value)}
                          placeholder={preferredUnit === 'lbs' ? '165' : '75'}
                          className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pr-10 pl-3 font-mono text-sm text-white placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                        />
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs uppercase text-slate-500">
                          {preferredUnit}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-lime-500/20 transition hover:brightness-105 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? mode === 'login'
                      ? 'Signing In...'
                      : 'Creating Account...'
                    : mode === 'login'
                      ? 'Sign In to IronLog'
                      : 'Create Account & Start Logging'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
