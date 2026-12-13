import { Router } from 'express';
import WorkoutSession from '../models/WorkoutSession.js';
import { requireAuth } from '../middleware/auth.js';
import {
  calculateEstimated1RM,
  evaluateSessionWithPRs,
  isQualifyingWorkingSet,
  normalizeExerciseKey
} from '../utils/prCalculator.js';
import { estimateWorkoutCalories } from '../utils/bodyMetrics.js';

const router = Router();

router.use(requireAuth);

// List workouts with optional search query & muscle group filter
router.get('/', async (req, res) => {
  try {
    const { q, muscleGroup, limit } = req.query;
    const filter = { userId: req.user._id };

    if (muscleGroup && muscleGroup !== 'All') {
      filter['exercises.muscleGroup'] = muscleGroup;
    }

    if (q && String(q).trim()) {
      const escaped = String(q)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ title: regex }, { sessionNotes: regex }, { 'exercises.name': regex }];
    }

    const maxDocs = Math.min(200, Math.max(1, Number(limit) || 100));
    const workouts = await WorkoutSession.find(filter).sort({ date: -1, createdAt: -1 }).limit(maxDocs).lean();

    return res.json({ workouts });
  } catch (err) {
    console.error('Get workouts error:', err);
    return res.status(500).json({ message: 'Failed to load workout sessions.' });
  }
});

// Lookup most recent performance & all-time bests for exercises
async function handleLastPerformance(userId, rawNames = []) {
  const keysWanted = new Set(
    (rawNames || [])
      .map((n) => normalizeExerciseKey(n))
      .filter(Boolean)
  );

  const sessions = await WorkoutSession.find({ userId })
    .sort({ date: -1, createdAt: -1 })
    .limit(120)
    .lean();

  const history = {};

  for (const session of sessions) {
    for (const ex of session.exercises || []) {
      const key = normalizeExerciseKey(ex.name);
      if (!key) continue;
      if (keysWanted.size > 0 && !keysWanted.has(key)) continue;

      if (!history[key]) {
        history[key] = {
          exerciseName: ex.name,
          muscleGroup: ex.muscleGroup,
          lastDate: session.date,
          lastSessionTitle: session.title,
          lastSets: (ex.sets || [])
            .filter((s) => !s.isWarmup && s.completed !== false)
            .map((s, idx) => ({
              setNumber: idx + 1,
              weight: s.weight,
              reps: s.reps
            })),
          bestWeight: 0,
          bestWeightReps: 0,
          best1RM: 0
        };
      }

      for (const s of ex.sets || []) {
        if (!isQualifyingWorkingSet(s) || s.weight <= 0) continue;
        const est = calculateEstimated1RM(s.weight, s.reps);
        if (s.weight > history[key].bestWeight) {
          history[key].bestWeight = s.weight;
          history[key].bestWeightReps = s.reps;
        }
        if (est > history[key].best1RM) {
          history[key].best1RM = est;
        }
      }
    }
  }

  return history;
}

router.get('/last-performance', async (req, res) => {
  try {
    const raw = req.query.exercises ? String(req.query.exercises).split(',') : [];
    const history = await handleLastPerformance(req.user._id, raw);
    return res.json({ history });
  } catch (err) {
    console.error('Last performance GET error:', err);
    return res.status(500).json({ message: 'Failed to load previous exercise data.' });
  }
});

router.post('/last-performance', async (req, res) => {
  try {
    const exercises = Array.isArray(req.body?.exercises) ? req.body.exercises : [];
    const history = await handleLastPerformance(req.user._id, exercises);
    return res.json({ history });
  } catch (err) {
    console.error('Last performance POST error:', err);
    return res.status(500).json({ message: 'Failed to load previous exercise data.' });
  }
});

// Single workout detail
router.get('/:id', async (req, res) => {
  try {
    const workout = await WorkoutSession.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).lean();

    if (!workout) {
      return res.status(404).json({ message: 'Workout session not found.' });
    }

    return res.json({ workout });
  } catch (err) {
    return res.status(404).json({ message: 'Workout session not found.' });
  }
});

// Create a new workout session
router.post('/', async (req, res) => {
  try {
    const { title, date, durationSeconds, sessionNotes, exercises } = req.body || {};

    const cleanTitle = String(title || '').trim() || 'Gym Session';
    if (!Array.isArray(exercises) || exercises.length === 0) {
      return res.status(400).json({ message: 'Add at least one exercise before saving your workout.' });
    }

    const priorSessions = await WorkoutSession.find({ userId: req.user._id }).lean();
    const evaluated = evaluateSessionWithPRs(exercises, priorSessions);

    if (evaluated.exercises.length === 0) {
      return res.status(400).json({ message: 'Add at least one valid exercise to save your workout.' });
    }

    const cleanDuration = Math.max(0, Number(durationSeconds) || 0);
    const estCalories = estimateWorkoutCalories({
      durationSeconds: cleanDuration,
      totalSets: evaluated.totalSets,
      bodyWeightKg: req.user.bodyWeightKg
    });

    const workout = await WorkoutSession.create({
      userId: req.user._id,
      title: cleanTitle,
      date: date ? new Date(date) : new Date(),
      durationSeconds: cleanDuration,
      sessionNotes: String(sessionNotes || '').trim(),
      totalVolume: evaluated.totalVolume,
      totalSets: evaluated.totalSets,
      prCount: evaluated.prCount,
      estimatedCalories: estCalories,
      bodyWeightSnapshotKg: req.user.bodyWeightKg || null,
      exercises: evaluated.exercises
    });

    return res.status(201).json({
      workout,
      newPRs: evaluated.newPRs
    });
  } catch (err) {
    console.error('Create workout error:', err);
    return res.status(500).json({ message: 'Failed to save workout session.' });
  }
});

// Update an existing workout session
router.put('/:id', async (req, res) => {
  try {
    const existing = await WorkoutSession.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!existing) {
      return res.status(404).json({ message: 'Workout session not found.' });
    }

    const { title, date, durationSeconds, sessionNotes, exercises } = req.body || {};
    if (!Array.isArray(exercises) || exercises.length === 0) {
      return res.status(400).json({ message: 'A workout must contain at least one exercise.' });
    }

    const sessionDate = date ? new Date(date) : existing.date;
    const priorSessions = await WorkoutSession.find({
      userId: req.user._id,
      _id: { $ne: existing._id },
      date: { $lte: sessionDate }
    }).lean();

    const evaluated = evaluateSessionWithPRs(exercises, priorSessions);

    existing.title = String(title || existing.title).trim() || 'Gym Session';
    existing.date = sessionDate;
    if (durationSeconds !== undefined) {
      existing.durationSeconds = Math.max(0, Number(durationSeconds) || 0);
    }
    if (sessionNotes !== undefined) {
      existing.sessionNotes = String(sessionNotes).trim();
    }
    existing.totalVolume = evaluated.totalVolume;
    existing.totalSets = evaluated.totalSets;
    existing.prCount = evaluated.prCount;
    existing.estimatedCalories = estimateWorkoutCalories({
      durationSeconds: existing.durationSeconds,
      totalSets: evaluated.totalSets,
      bodyWeightKg: existing.bodyWeightSnapshotKg || req.user.bodyWeightKg
    });
    if (!existing.bodyWeightSnapshotKg && req.user.bodyWeightKg) {
      existing.bodyWeightSnapshotKg = req.user.bodyWeightKg;
    }
    existing.exercises = evaluated.exercises;

    await existing.save();

    return res.json({
      workout: existing,
      newPRs: evaluated.newPRs
    });
  } catch (err) {
    console.error('Update workout error:', err);
    return res.status(500).json({ message: 'Failed to update workout session.' });
  }
});

// Delete a workout session
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await WorkoutSession.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Workout session not found.' });
    }

    return res.json({ message: 'Workout session deleted.', id: req.params.id });
  } catch (err) {
    console.error('Delete workout error:', err);
    return res.status(500).json({ message: 'Failed to delete workout session.' });
  }
});

export default router;
