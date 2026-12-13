/**
 * Personal Record (PR) & Session Volume Calculator
 * Uses Epley's formula for Estimated 1RM: weight * (1 + reps / 30) for reps > 1
 */

export function normalizeExerciseKey(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function calculateEstimated1RM(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return Math.round(w * 10) / 10;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

export function isQualifyingWorkingSet(set) {
  if (!set) return false;
  if (set.isWarmup) return false;
  if (set.completed === false) return false;
  const reps = Number(set.reps) || 0;
  return reps > 0;
}

/**
 * Builds historical best records map from prior WorkoutSession documents.
 * @param {Array} priorSessions - Prior workout sessions sorted oldest-first or any order
 * @returns {Map<string, { maxWeight: number, max1RM: number, maxSetVolume: number, hasHistory: boolean }>}
 */
export function buildHistoricalRecords(priorSessions = []) {
  const records = new Map();

  for (const session of priorSessions) {
    for (const exercise of session.exercises || []) {
      const key = normalizeExerciseKey(exercise.name);
      if (!key) continue;

      let entry = records.get(key);
      if (!entry) {
        entry = { maxWeight: 0, max1RM: 0, maxSetVolume: 0, hasHistory: false };
      }

      for (const set of exercise.sets || []) {
        if (!isQualifyingWorkingSet(set)) continue;
        const weight = Number(set.weight) || 0;
        const reps = Number(set.reps) || 0;
        if (weight <= 0) continue;

        entry.hasHistory = true;
        const est1RM = calculateEstimated1RM(weight, reps);
        const volume = Math.round(weight * reps * 10) / 10;

        if (weight > entry.maxWeight) entry.maxWeight = weight;
        if (est1RM > entry.max1RM) entry.max1RM = est1RM;
        if (volume > entry.maxSetVolume) entry.maxSetVolume = volume;
      }

      if (entry.hasHistory) {
        records.set(key, entry);
      }
    }
  }

  return records;
}

/**
 * Evaluates a workout session's exercises against prior history, annotating sets with PR flags
 * and computing session-level totals (totalVolume, totalSets, prCount, newPRs).
 */
export function evaluateSessionWithPRs(rawExercises = [], priorSessions = []) {
  const historicalRecords = buildHistoricalRecords(priorSessions);

  let totalVolume = 0;
  let totalSets = 0;
  let prCount = 0;
  const newPRs = [];

  // Pre-normalize exercises and sets
  const normalizedExercises = (rawExercises || [])
    .filter((ex) => ex && String(ex.name || '').trim())
    .map((ex) => ({
      name: String(ex.name).trim(),
      muscleGroup: ex.muscleGroup || 'Other',
      notes: String(ex.notes || '').trim(),
      sets: (ex.sets || []).map((s, idx) => ({
        setNumber: Number(s.setNumber) || idx + 1,
        weight: Math.max(0, Number(s.weight) || 0),
        reps: Math.max(0, Math.round(Number(s.reps) || 0)),
        isWarmup: Boolean(s.isWarmup),
        completed: s.completed !== undefined ? Boolean(s.completed) : true,
        isPR: false,
        prTypes: []
      }))
    }));

  // Group sets by exercise key in order so multi-block occurrences of same exercise stay consistent
  const setsByExerciseKey = new Map();
  for (const exercise of normalizedExercises) {
    const key = normalizeExerciseKey(exercise.name);
    if (!setsByExerciseKey.has(key)) {
      setsByExerciseKey.set(key, []);
    }
    for (const set of exercise.sets) {
      setsByExerciseKey.get(key).push({ exercise, set });
    }
  }

  for (const [key, items] of setsByExerciseKey.entries()) {
    const existing = historicalRecords.get(key);

    if (existing && existing.hasHistory) {
      // Compare each working set progressively against prior records
      let runningWeight = existing.maxWeight;
      let running1RM = existing.max1RM;
      let runningVolume = existing.maxSetVolume;

      for (const { exercise, set } of items) {
        if (!isQualifyingWorkingSet(set)) continue;
        totalSets += 1;

        const weight = set.weight;
        const reps = set.reps;
        const setVol = Math.round(weight * reps * 10) / 10;
        totalVolume += setVol;

        if (weight <= 0) continue;

        const est1RM = calculateEstimated1RM(weight, reps);
        const prTypes = [];

        if (weight > runningWeight) {
          prTypes.push('max_weight');
          runningWeight = weight;
        }
        if (est1RM > running1RM) {
          prTypes.push('est_1rm');
          running1RM = est1RM;
        }
        if (setVol > runningVolume) {
          prTypes.push('max_set_volume');
          runningVolume = setVol;
        }

        if (prTypes.length > 0) {
          set.isPR = true;
          set.prTypes = prTypes;
          prCount += 1;
          newPRs.push({
            exerciseName: exercise.name,
            muscleGroup: exercise.muscleGroup,
            setNumber: set.setNumber,
            weight,
            reps,
            est1RM,
            prTypes
          });
        }
      }
    } else {
      // Brand-new exercise: accumulate totals and award baseline PR to peak working set(s) without spamming ramp sets
      let peakWeight = 0;
      let peak1RM = 0;
      let peakVolume = 0;

      for (const { set } of items) {
        if (!isQualifyingWorkingSet(set)) continue;
        totalSets += 1;

        const weight = set.weight;
        const reps = set.reps;
        const setVol = Math.round(weight * reps * 10) / 10;
        totalVolume += setVol;

        if (weight <= 0) continue;
        const est1RM = calculateEstimated1RM(weight, reps);

        if (weight > peakWeight) peakWeight = weight;
        if (est1RM > peak1RM) peak1RM = est1RM;
        if (setVol > peakVolume) peakVolume = setVol;
      }

      if (peakWeight > 0) {
        let claimedWeight = false;
        let claimed1RM = false;
        let claimedVol = false;

        for (const { exercise, set } of items) {
          if (!isQualifyingWorkingSet(set) || set.weight <= 0) continue;
          const est1RM = calculateEstimated1RM(set.weight, set.reps);
          const setVol = Math.round(set.weight * set.reps * 10) / 10;
          const prTypes = [];

          if (!claimedWeight && set.weight === peakWeight) {
            prTypes.push('max_weight');
            claimedWeight = true;
          }
          if (!claimed1RM && est1RM === peak1RM) {
            prTypes.push('est_1rm');
            claimed1RM = true;
          }
          if (!claimedVol && setVol === peakVolume) {
            prTypes.push('max_set_volume');
            claimedVol = true;
          }

          if (prTypes.length > 0) {
            set.isPR = true;
            set.prTypes = prTypes;
            prCount += 1;
            newPRs.push({
              exerciseName: exercise.name,
              muscleGroup: exercise.muscleGroup,
              setNumber: set.setNumber,
              weight: set.weight,
              reps: set.reps,
              est1RM,
              prTypes
            });
          }
        }
      }
    }
  }

  return {
    exercises: normalizedExercises,
    totalVolume: Math.round(totalVolume * 10) / 10,
    totalSets,
    prCount,
    newPRs
  };
}
