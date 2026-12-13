import { Router } from 'express';
import WorkoutSession from '../models/WorkoutSession.js';
import { requireAuth } from '../middleware/auth.js';
import {
  calculateEstimated1RM,
  isQualifyingWorkingSet,
  normalizeExerciseKey
} from '../utils/prCalculator.js';
import {
  calculateBodyMetrics,
  estimateWorkoutCalories,
  evaluateStrengthStandard,
  toWeightInUnit
} from '../utils/bodyMetrics.js';

const router = Router();
router.use(requireAuth);

function getStartOfISOWeek(dateInput) {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatShortDate(dateInput) {
  const d = new Date(dateInput);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

router.get('/overview', async (req, res) => {
  try {
    // Load chronological sessions oldest -> newest for accurate progression charts
    const sessions = await WorkoutSession.find({ userId: req.user._id })
      .sort({ date: 1, createdAt: 1 })
      .lean();

    const now = new Date();
    const currentWeekStart = getStartOfISOWeek(now);

    let totalVolume = 0;
    let totalSets = 0;
    let totalPRs = 0;
    let totalCaloriesBurned = 0;
    let sessionsThisWeek = 0;
    let volumeThisWeek = 0;
    let caloriesThisWeek = 0;

    const weekSet = new Set();
    const weeklyBuckets = new Map();
    const muscleMap = new Map();
    const exerciseMap = new Map(); // normalizedKey -> { name, muscleGroup, sessionsCount, points: [], pr: {...} }
    const recentPRFeed = [];

    // Seed last 8 weeks buckets so weekly chart always has clean continuous axes
    for (let i = 7; i >= 0; i -= 1) {
      const ws = new Date(currentWeekStart);
      ws.setDate(ws.getDate() - i * 7);
      const key = ws.toISOString().slice(0, 10);
      weeklyBuckets.set(key, {
        weekKey: key,
        weekLabel: formatShortDate(ws),
        volume: 0,
        sessions: 0,
        sets: 0
      });
    }

    for (const session of sessions) {
      const sDate = new Date(session.date);
      const ws = getStartOfISOWeek(sDate);
      const weekKey = ws.toISOString().slice(0, 10);
      weekSet.add(weekKey);

      const sVol = Number(session.totalVolume) || 0;
      const sSets = Number(session.totalSets) || 0;
      const sPRs = Number(session.prCount) || 0;
      const sCal =
        Number(session.estimatedCalories) > 0
          ? Number(session.estimatedCalories)
          : estimateWorkoutCalories({
              durationSeconds: session.durationSeconds,
              totalSets: sSets,
              bodyWeightKg: session.bodyWeightSnapshotKg || req.user.bodyWeightKg
            });

      totalVolume += sVol;
      totalSets += sSets;
      totalPRs += sPRs;
      totalCaloriesBurned += sCal;

      if (ws.getTime() === currentWeekStart.getTime()) {
        sessionsThisWeek += 1;
        volumeThisWeek += sVol;
        caloriesThisWeek += sCal;
      }

      if (weeklyBuckets.has(weekKey)) {
        const bucket = weeklyBuckets.get(weekKey);
        bucket.volume = Math.round((bucket.volume + sVol) * 10) / 10;
        bucket.sessions += 1;
        bucket.sets += sSets;
      }

      // Per-session exercise aggregation (in case same exercise appears twice in one session)
      const sessionExerciseSnap = new Map();

      for (const ex of session.exercises || []) {
        const key = normalizeExerciseKey(ex.name);
        if (!key) continue;

        const mGroup = ex.muscleGroup || 'Other';
        if (!muscleMap.has(mGroup)) {
          muscleMap.set(mGroup, { muscleGroup: mGroup, sets: 0, volume: 0 });
        }
        const mEntry = muscleMap.get(mGroup);

        if (!exerciseMap.has(key)) {
          exerciseMap.set(key, {
            key,
            name: ex.name,
            muscleGroup: mGroup,
            sessionsCount: 0,
            maxWeight: 0,
            maxWeightReps: 0,
            best1RM: 0,
            maxSetVolume: 0,
            achievedAt: session.date,
            points: []
          });
        }
        const exRecord = exerciseMap.get(key);

        for (const set of ex.sets || []) {
          if (set.isPR) {
            recentPRFeed.push({
              sessionId: session._id.toString(),
              sessionTitle: session.title,
              date: session.date,
              exerciseName: ex.name,
              muscleGroup: mGroup,
              setNumber: set.setNumber,
              weight: set.weight,
              reps: set.reps,
              est1RM: calculateEstimated1RM(set.weight, set.reps),
              prTypes: set.prTypes || []
            });
          }

          if (!isQualifyingWorkingSet(set)) continue;

          const w = Number(set.weight) || 0;
          const r = Number(set.reps) || 0;
          const vol = Math.round(w * r * 10) / 10;
          const est = calculateEstimated1RM(w, r);

          mEntry.sets += 1;
          mEntry.volume = Math.round((mEntry.volume + vol) * 10) / 10;

          if (!sessionExerciseSnap.has(key)) {
            sessionExerciseSnap.set(key, {
              date: session.date,
              label: formatShortDate(session.date),
              sessionTitle: session.title,
              maxWeight: 0,
              best1RM: 0,
              totalVolume: 0,
              workingSets: 0,
              bestSetLabel: ''
            });
          }
          const snap = sessionExerciseSnap.get(key);
          snap.workingSets += 1;
          snap.totalVolume = Math.round((snap.totalVolume + vol) * 10) / 10;
          if (w > snap.maxWeight) {
            snap.maxWeight = w;
            snap.bestSetLabel = `${w} × ${r}`;
          }
          if (est > snap.best1RM) {
            snap.best1RM = est;
          }

          if (w > exRecord.maxWeight) {
            exRecord.maxWeight = w;
            exRecord.maxWeightReps = r;
            exRecord.achievedAt = session.date;
          }
          if (est > exRecord.best1RM) {
            exRecord.best1RM = est;
          }
          if (vol > exRecord.maxSetVolume) {
            exRecord.maxSetVolume = vol;
          }
        }
      }

      for (const [key, snap] of sessionExerciseSnap.entries()) {
        const exRecord = exerciseMap.get(key);
        exRecord.sessionsCount += 1;
        exRecord.points.push(snap);
      }
    }

    // Calculate consecutive active weeks streak (current week or starting from last week if current week hasn't logged yet)
    let activeStreakWeeks = 0;
    const cursorWeek = new Date(currentWeekStart);
    if (!weekSet.has(cursorWeek.toISOString().slice(0, 10))) {
      cursorWeek.setDate(cursorWeek.getDate() - 7);
    }
    while (weekSet.has(cursorWeek.toISOString().slice(0, 10))) {
      activeStreakWeeks += 1;
      cursorWeek.setDate(cursorWeek.getDate() - 7);
    }

    const sessionVolumeSeries = sessions.slice(-20).map((s) => ({
      id: s._id.toString(),
      date: s.date,
      label: formatShortDate(s.date),
      title: s.title,
      volume: Math.round((Number(s.totalVolume) || 0) * 10) / 10,
      sets: Number(s.totalSets) || 0,
      durationMinutes: Math.max(1, Math.round((Number(s.durationSeconds) || 0) / 60)),
      prCount: Number(s.prCount) || 0
    }));

    const totalMuscleSets = Array.from(muscleMap.values()).reduce((acc, m) => acc + m.sets, 0) || 1;
    const muscleGroupDistribution = Array.from(muscleMap.values())
      .filter((m) => m.sets > 0)
      .map((m) => ({
        ...m,
        percentage: Math.round((m.sets / totalMuscleSets) * 100)
      }))
      .sort((a, b) => b.sets - a.sets);

    const exercisesList = Array.from(exerciseMap.values())
      .filter((e) => e.sessionsCount > 0)
      .sort((a, b) => b.sessionsCount - a.sessionsCount || b.best1RM - a.best1RM);

    const exerciseProgression = {};
    for (const ex of exercisesList) {
      exerciseProgression[ex.key] = ex.points;
    }

    const userUnit = req.user.preferredUnit || 'kg';
    const userBodyWeightInUnit = toWeightInUnit(req.user.bodyWeightKg, userUnit);

    const personalRecords = exercisesList
      .filter((e) => e.maxWeight > 0)
      .map((e) => ({
        key: e.key,
        exerciseName: e.name,
        muscleGroup: e.muscleGroup,
        sessionsCount: e.sessionsCount,
        maxWeight: e.maxWeight,
        maxWeightReps: e.maxWeightReps,
        best1RM: e.best1RM,
        maxSetVolume: e.maxSetVolume,
        achievedAt: e.achievedAt,
        relativeStrength: evaluateStrengthStandard(e.name, e.best1RM, userBodyWeightInUnit)
      }))
      .sort((a, b) => b.best1RM - a.best1RM);

    const bodyProfile = calculateBodyMetrics({
      heightCm: req.user.heightCm,
      bodyWeightKg: req.user.bodyWeightKg,
      sessionsThisWeek
    });

    return res.json({
      kpis: {
        totalSessions: sessions.length,
        sessionsThisWeek,
        volumeThisWeek: Math.round(volumeThisWeek * 10) / 10,
        activeStreakWeeks,
        totalVolume: Math.round(totalVolume * 10) / 10,
        totalSets,
        totalPRs,
        totalCaloriesBurned: Math.round(totalCaloriesBurned),
        caloriesThisWeek: Math.round(caloriesThisWeek)
      },
      bodyProfile,
      weightHistory: (req.user.weightHistory || []).slice(-30).map((entry) => ({
        weightKg: entry.weightKg,
        weightInUnit: toWeightInUnit(entry.weightKg, userUnit),
        label: formatShortDate(entry.recordedAt),
        recordedAt: entry.recordedAt
      })),
      weeklyVolumeSeries: Array.from(weeklyBuckets.values()),
      sessionVolumeSeries,
      muscleGroupDistribution,
      exerciseCatalogStats: exercisesList.map((e) => ({
        key: e.key,
        name: e.name,
        muscleGroup: e.muscleGroup,
        sessionsCount: e.sessionsCount,
        maxWeight: e.maxWeight,
        best1RM: e.best1RM
      })),
      exerciseProgression,
      personalRecords,
      recentPRFeed: recentPRFeed.slice(-15).reverse()
    });
  } catch (err) {
    console.error('Analytics overview error:', err);
    return res.status(500).json({ message: 'Failed to load analytics overview.' });
  }
});

export default router;
