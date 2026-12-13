export const LBS_PER_KG = 2.20462262;

export function kgToUnit(weightKg, unit = 'kg') {
  const w = Number(weightKg) || 0;
  if (w <= 0) return 0;
  return unit === 'lbs' ? Math.round(w * LBS_PER_KG * 10) / 10 : Math.round(w * 10) / 10;
}

export function unitToKg(value, unit = 'kg') {
  const v = Number(value) || 0;
  if (v <= 0) return 0;
  return unit === 'lbs' ? Math.round((v / LBS_PER_KG) * 10) / 10 : Math.round(v * 10) / 10;
}

export function cmToFeetInches(cm) {
  const val = Number(cm) || 0;
  if (val <= 0) return { feet: '', inches: '' };
  const totalInches = val / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = Math.round(totalInches - feet * 12);
  if (inches === 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export function feetInchesToCm(feet, inches = 0) {
  const f = Number(feet) || 0;
  const i = Number(inches) || 0;
  if (f <= 0 && i <= 0) return 0;
  return Math.round((f * 12 + i) * 2.54 * 10) / 10;
}

export function formatHeightDisplay(heightCm) {
  const h = Number(heightCm) || 0;
  if (h <= 0) return 'Not set';
  const { feet, inches } = cmToFeetInches(h);
  return `${h} cm (${feet}'${inches}")`;
}

export function computeClientBodyMetrics({ heightCm, bodyWeightKg, sessionsThisWeek = 3 }) {
  const h = Number(heightCm) || 0;
  const w = Number(bodyWeightKg) || 0;
  if (h < 80 || w < 20) return null;

  const heightM = h / 100;
  const bmi = Math.round((w / (heightM * heightM)) * 10) / 10;

  let bmiCategory = 'Athletic / Healthy';
  if (bmi < 18.5) bmiCategory = 'Lean / Underweight';
  else if (bmi < 25) bmiCategory = 'Athletic / Healthy';
  else if (bmi < 30) bmiCategory = 'Muscular / Overweight';
  else bmiCategory = 'High Mass / Heavyweight';

  const healthyWeightMinKg = Math.round(18.5 * heightM * heightM * 10) / 10;
  const healthyWeightMaxKg = Math.round(24.9 * heightM * heightM * 10) / 10;

  const bmr = Math.round(10 * w + 6.25 * h - 125);
  let mult = 1.45;
  if (sessionsThisWeek >= 5) mult = 1.72;
  else if (sessionsThisWeek >= 3) mult = 1.55;
  else if (sessionsThisWeek >= 1) mult = 1.42;
  else mult = 1.3;

  const maintenance = Math.round((bmr * mult) / 10) * 10;

  return {
    heightCm: h,
    bodyWeightKg: w,
    bmi,
    bmiCategory,
    healthyWeightMinKg,
    healthyWeightMaxKg,
    proteinTargetGrams: {
      min: Math.round(w * 1.6),
      optimal: Math.round(w * 2.0),
      max: Math.round(w * 2.2)
    },
    dailyCalories: {
      maintenance,
      leanBulk: maintenance + 250,
      cut: Math.max(1400, maintenance - 400)
    },
    waterTargetLiters: Math.round((w * 0.035 + 0.6) * 10) / 10
  };
}

export function estimateClientWorkoutCalories({
  durationSeconds = 0,
  completedSets = 0,
  bodyWeightKg = 0
}) {
  const bw = Number(bodyWeightKg) || 0;
  const sets = Number(completedSets) || 0;
  if (bw <= 0 || (durationSeconds <= 0 && sets <= 0)) return 0;

  const effectiveMinutes = Math.max(Number(durationSeconds) / 60, sets * 2.2);
  const cappedMinutes = Math.min(240, effectiveMinutes);
  const hours = cappedMinutes / 60;
  const setsPerMin = cappedMinutes > 0 ? sets / cappedMinutes : 0.35;
  const met = Math.min(6.2, Math.max(4.5, 4.5 + setsPerMin * 2.4));

  return Math.max(12, Math.round(met * bw * hours));
}

export const TIER_BADGE_STYLES = {
  Beginner: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  Novice: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Intermediate: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Advanced: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Elite: 'bg-amber-400/20 text-amber-300 border-amber-400/40'
};
