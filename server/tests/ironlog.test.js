import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import {
  buildHistoricalRecords,
  calculateEstimated1RM,
  evaluateSessionWithPRs
} from '../src/utils/prCalculator.js';
import { dbState, isPlaceholderUri, redactSensitiveText } from '../src/config/db.js';
import User from '../src/models/User.js';
import WorkoutSession from '../src/models/WorkoutSession.js';
import { signToken } from '../src/middleware/auth.js';
import { createApp } from '../src/app.js';
import {
  calculateBodyMetrics,
  estimateWorkoutCalories,
  evaluateStrengthStandard
} from '../src/utils/bodyMetrics.js';

test('calculateEstimated1RM computes Epley 1RM accurately', () => {
  assert.equal(calculateEstimated1RM(100, 1), 100);
  assert.equal(calculateEstimated1RM(60, 10), 80); // 60 * (1 + 10/30) = 80
  assert.equal(calculateEstimated1RM(0, 10), 0);
  assert.equal(calculateEstimated1RM(80, 0), 0);
});

test('evaluateSessionWithPRs awards baseline PR on peak working set without spamming ramp-up or warmup sets', () => {
  const result = evaluateSessionWithPRs(
    [
      {
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        sets: [
          { setNumber: 1, weight: 90, reps: 5, isWarmup: true, completed: true }, // Warmup ignored
          { setNumber: 2, weight: 50, reps: 10, isWarmup: false, completed: true },
          { setNumber: 3, weight: 60, reps: 10, isWarmup: false, completed: true },
          { setNumber: 4, weight: 60, reps: 10, isWarmup: false, completed: true }, // Duplicate peak should not double-award
          { setNumber: 5, weight: 80, reps: 8, isWarmup: false, completed: false } // Uncompleted set ignored
        ]
      }
    ],
    []
  );

  // Volume = (50*10) + (60*10) + (60*10) = 1700
  assert.equal(result.totalSets, 3);
  assert.equal(result.totalVolume, 1700);
  assert.equal(result.prCount, 1);
  assert.equal(result.newPRs.length, 1);
  assert.equal(result.newPRs[0].weight, 60);
  assert.equal(result.newPRs[0].reps, 10);
  assert.deepEqual(result.newPRs[0].prTypes, ['max_weight', 'est_1rm', 'max_set_volume']);
});

test('evaluateSessionWithPRs detects progressive overload PRs against historical sessions (case-insensitive)', () => {
  const priorSessions = [
    {
      exercises: [
        {
          name: 'barbell bench press',
          muscleGroup: 'Chest',
          sets: [
            { setNumber: 1, weight: 60, reps: 10, isWarmup: false, completed: true } // Vol 600, 1RM 80
          ]
        }
      ]
    }
  ];

  const records = buildHistoricalRecords(priorSessions);
  assert.equal(records.get('barbell bench press').maxWeight, 60);
  assert.equal(records.get('barbell bench press').max1RM, 80);

  // Next session: Set 1 matches old record (no PR), Set 2 beats maxWeight & 1RM & volume!
  const evaluated = evaluateSessionWithPRs(
    [
      {
        name: 'Barbell Bench Press',
        muscleGroup: 'Chest',
        sets: [
          { setNumber: 1, weight: 60, reps: 10, isWarmup: false, completed: true },
          { setNumber: 2, weight: 65, reps: 10, isWarmup: false, completed: true }
        ]
      }
    ],
    priorSessions
  );

  assert.equal(evaluated.prCount, 1);
  assert.equal(evaluated.exercises[0].sets[0].isPR, false);
  assert.equal(evaluated.exercises[0].sets[1].isPR, true);
  assert.deepEqual(evaluated.exercises[0].sets[1].prTypes, [
    'max_weight',
    'est_1rm',
    'max_set_volume'
  ]);
});

test('Mongoose schemas validate User & WorkoutSession documents and JWT helper signs valid tokens', () => {
  const user = new User({
    name: 'Saiyam',
    email: 'SAIYAM@Example.com',
    passwordHash: 'hashed_pw_123',
    preferredUnit: 'kg',
    heightCm: 178,
    bodyWeightKg: 75,
    weightHistory: [{ weightKg: 75 }]
  });
  assert.equal(user.validateSync(), undefined);
  assert.equal(user.email, 'saiyam@example.com');
  const safe = user.toSafeObject();
  assert.equal(safe.passwordHash, undefined);
  assert.equal(safe.name, 'Saiyam');
  assert.equal(safe.heightCm, 178);
  assert.equal(safe.bodyWeightKg, 75);

  const session = new WorkoutSession({
    userId: new mongoose.Types.ObjectId(),
    title: 'Push Day',
    durationSeconds: 2700,
    totalVolume: 1850,
    totalSets: 3,
    prCount: 1,
    exercises: [
      {
        name: 'Incline Dumbbell Press',
        muscleGroup: 'Chest',
        sets: [{ setNumber: 1, weight: 25, reps: 10, isWarmup: false, completed: true, isPR: true, prTypes: ['max_weight'] }]
      }
    ]
  });
  assert.equal(session.validateSync(), undefined);

  process.env.JWT_SECRET = 'test_secret_key';
  const token = signToken(user._id);
  const decoded = jwt.verify(token, 'test_secret_key');
  assert.equal(decoded.sub, user._id.toString());
});

test('Express app /api/health and DB placeholder guard respond cleanly', async () => {
  assert.equal(
    isPlaceholderUri('mongodb+srv://<username>:<password>@<cluster>.mongodb.net/ironlog'),
    true
  );
  assert.equal(isPlaceholderUri('mongodb+srv://realuser:secret@cluster0.abc.mongodb.net/ironlog'), false);

  dbState.isPlaceholder = true;
  dbState.error = 'Configure MONGODB_URI in server/.env';

  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health?skipReconnect=1`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.database, 'unconfigured_placeholder');

    const authGuardRes = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.com', password: '123' })
    });
    assert.equal(authGuardRes.status, 503);
    const guardJson = await authGuardRes.json();
    assert.equal(guardJson.code, 'MONGODB_NOT_CONFIGURED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('bodyMetrics calculates BMI, nutrition targets, workout calories, and relative strength tiers accurately', () => {
  const metrics = calculateBodyMetrics({ heightCm: 180, bodyWeightKg: 75, sessionsThisWeek: 4 });
  assert.ok(metrics);
  assert.equal(metrics.bmi, 23.1);
  assert.equal(metrics.bmiCategory, 'Athletic / Healthy');
  assert.equal(metrics.proteinTargetGrams.min, 120);
  assert.equal(metrics.proteinTargetGrams.optimal, 150);
  assert.equal(metrics.proteinTargetGrams.max, 165);
  assert.ok(metrics.dailyCalories.leanBulk > metrics.dailyCalories.maintenance);
  assert.ok(metrics.dailyCalories.cut < metrics.dailyCalories.maintenance);

  const kcal = estimateWorkoutCalories({ durationSeconds: 2700, totalSets: 15, bodyWeightKg: 75 });
  assert.ok(kcal >= 200 && kcal <= 450);

  const benchRel = evaluateStrengthStandard('Barbell Bench Press', 90, 75); // 1.2x BW -> Intermediate
  assert.equal(benchRel.ratio, 1.2);
  assert.equal(benchRel.tier, 'Intermediate');
  assert.equal(benchRel.nextTier, 'Advanced');
});

test('production mode redacts sensitive text, internal health details, and enforces CORS_ORIGIN allowlist', async () => {
  const leaked = 'Failed connecting to mongodb+srv://admin:SuperSecret123@cluster0.example.mongodb.net/ironlog';
  const redacted = redactSensitiveText(leaked);
  assert.equal(redacted.includes('SuperSecret123'), false);
  assert.equal(redacted.includes('[REDACTED_MONGODB_URI]'), true);

  dbState.isPlaceholder = false;
  dbState.mode = 'remote_atlas';
  dbState.error = 'Internal cluster hostname error details';

  const app = createApp({
    nodeEnv: 'production',
    corsOrigin: 'https://ironlog.vercel.app'
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();

    // Allowed origin receives Access-Control-Allow-Origin
    const allowedRes = await fetch(`http://127.0.0.1:${port}/api/health?skipReconnect=1`, {
      headers: { Origin: 'https://ironlog.vercel.app' }
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'https://ironlog.vercel.app');

    const healthJson = await allowedRes.json();
    assert.equal(healthJson.host, undefined);
    assert.equal(healthJson.mode, undefined);
    assert.equal(healthJson.message.includes('Internal cluster'), false);

    // Disallowed origin does NOT receive Access-Control-Allow-Origin
    const blockedRes = await fetch(`http://127.0.0.1:${port}/api/health?skipReconnect=1`, {
      headers: { Origin: 'https://malicious.example.com' }
    });
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
