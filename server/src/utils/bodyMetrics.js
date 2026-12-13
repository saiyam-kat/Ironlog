/**
 * Athlete Body Metrics, Calorie Expenditure, Nutrition & Relative Strength Calculations
 */

export const LBS_PER_KG = 2.20462262;

export function toWeightInUnit(weightKg, unit = 'kg') {
  if (!weightKg || weightKg <= 0) return 0;
  if (unit === 'lbs') {
    return Math.round(weightKg * LBS_PER_KG * 10) / 10;
  }
  return Math.round(weightKg * 10) / 10;
}

export function calculateBodyMetrics({ heightCm, bodyWeightKg, sessionsThisWeek = 3 }) {
  const h = Number(heightCm) || 0;
  const w = Number(bodyWeightKg) || 0;

  if (h <= 0 || w <= 0) {
    return null;
  }

  const heightM = h / 100;
  const bmi = Math.round((w / (heightM * heightM)) * 10) / 10;

  let bmiCategory = 'Athletic / Healthy';
  if (bmi < 18.5) bmiCategory = 'Lean / Underweight';
  else if (bmi < 25) bmiCategory = 'Athletic / Healthy';
  else if (bmi < 30) bmiCategory = 'Muscular / Overweight';
  else bmiCategory = 'High Mass / Heavyweight';

  const healthyWeightMinKg = Math.round(18.5 * heightM * heightM * 10) / 10;
  const healthyWeightMaxKg = Math.round(24.9 * heightM * heightM * 10) / 10;

  // Mifflin-St Jeor baseline (age-neutral athletic adult midpoint) + dynamic gym frequency multiplier
  const bmr = Math.round(10 * w + 6.25 * h - 125);
  let activityMultiplier = 1.45;
  if (sessionsThisWeek >= 5) activityMultiplier = 1.72;
  else if (sessionsThisWeek >= 3) activityMultiplier = 1.55;
  else if (sessionsThisWeek >= 1) activityMultiplier = 1.42;
  else activityMultiplier = 1.3;

  const maintenanceCalories = Math.round((bmr * activityMultiplier) / 10) * 10;

  return {
    heightCm: Math.round(h * 10) / 10,
    bodyWeightKg: Math.round(w * 10) / 10,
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
      maintenance: maintenanceCalories,
      leanBulk: maintenanceCalories + 250,
      cut: Math.max(1400, maintenanceCalories - 400)
    },
    waterTargetLiters: Math.round((w * 0.035 + 0.6) * 10) / 10
  };
}

/**
 * Estimates workout calorie burn using METs * bodyWeightKg * durationHours,
 * blending active stopwatch duration with minimum effective time per working set.
 */
export function estimateWorkoutCalories({
  durationSeconds = 0,
  totalSets = 0,
  bodyWeightKg = 0
}) {
  const bw = Number(bodyWeightKg) || 0;
  const sets = Number(totalSets) || 0;
  if (bw <= 0 || (durationSeconds <= 0 && sets <= 0)) return 0;

  // Each working set + rest takes ~2.2 mins on average if timer wasn't left running
  const effectiveMinutes = Math.max(Number(durationSeconds) / 60, sets * 2.2);
  const cappedMinutes = Math.min(240, effectiveMinutes);
  const hours = cappedMinutes / 60;

  // Intensity MET: 4.5 base resistance training up to 6.0 for high set density
  const setsPerMinute = cappedMinutes > 0 ? sets / cappedMinutes : 0.35;
  const met = Math.min(6.2, Math.max(4.5, 4.5 + setsPerMinute * 2.4));

  return Math.max(15, Math.round(met * bw * hours));
}

/**
 * Evaluates relative strength ratio (Est. 1RM / BodyWeight) and Strength Tier
 */
export function evaluateStrengthStandard(exerciseName, est1RM, bodyWeightInSameUnit) {
  const bw = Number(bodyWeightInSameUnit) || 0;
  const orm = Number(est1RM) || 0;
  if (bw <= 0 || orm <= 0) return null;

  const ratio = Math.round((orm / bw) * 100) / 100;
  const name = String(exerciseName || '').toLowerCase();

  // Thresholds: [Novice, Intermediate, Advanced, Elite] as multiples of bodyweight
  let thresholds = [0.5, 0.8, 1.1, 1.45];
  if (name.includes('deadlift') && !name.includes('romanian')) {
    thresholds = [1.0, 1.5, 2.0, 2.5];
  } else if (name.includes('squat') && !name.includes('split')) {
    thresholds = [0.85, 1.25, 1.7, 2.15];
  } else if (name.includes('romanian') || name.includes('leg press') || name.includes('hip thrust')) {
    thresholds = [0.9, 1.35, 1.8, 2.25];
  } else if (name.includes('bench press') && !name.includes('dumbbell') && !name.includes('incline')) {
    thresholds = [0.65, 1.0, 1.3, 1.65];
  } else if (name.includes('incline') || name.includes('row') || name.includes('pulldown')) {
    thresholds = [0.55, 0.85, 1.15, 1.45];
  } else if (name.includes('overhead') || name.includes('ohp') || name.includes('shoulder press')) {
    thresholds = [0.45, 0.7, 0.95, 1.2];
  } else if (name.includes('curl') || name.includes('tricep') || name.includes('lateral') || name.includes(' skull')) {
    thresholds = [0.25, 0.42, 0.6, 0.8];
  }

  const tiers = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
  let tierIndex = 0;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (ratio >= thresholds[i]) {
      tierIndex = i + 1;
    }
  }

  const tier = tiers[tierIndex];
  const nextTier = tierIndex < tiers.length - 1 ? tiers[tierIndex + 1] : null;
  const nextRatio = tierIndex < thresholds.length ? thresholds[tierIndex] : null;
  const prevRatio = tierIndex === 0 ? 0 : thresholds[tierIndex - 1];

  const progressToNext =
    nextRatio && nextRatio > prevRatio
      ? Math.min(100, Math.max(5, Math.round(((ratio - prevRatio) / (nextRatio - prevRatio)) * 100)))
      : 100;

  return {
    ratio,
    tier,
    nextTier,
    nextTargetRatio: nextRatio,
    progressToNext
  };
}
