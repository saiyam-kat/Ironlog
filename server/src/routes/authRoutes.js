import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

function parseValidHeightCm(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 80 || num > 260) {
    throw new Error('Height must be between 80 cm and 260 cm.');
  }
  return Math.round(num * 10) / 10;
}

function parseValidWeightKg(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 20 || num > 350) {
    throw new Error('Body weight must be between 20 kg and 350 kg.');
  }
  return Math.round(num * 10) / 10;
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, preferredUnit, heightCm, bodyWeightKg } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Please enter your name.' });
    }
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    let parsedHeight = null;
    let parsedWeight = null;
    try {
      parsedHeight = parseValidHeightCm(heightCm);
      parsedWeight = parseValidWeightKg(bodyWeightKg);
    } catch (validationErr) {
      return res.status(400).json({ message: validationErr.message });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const unit = preferredUnit === 'lbs' ? 'lbs' : 'kg';

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      preferredUnit: unit,
      heightCm: parsedHeight,
      bodyWeightKg: parsedWeight,
      weightHistory: parsedWeight ? [{ weightKg: parsedWeight, recordedAt: new Date() }] : []
    });

    const token = signToken(user._id);
    return res.status(201).json({
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Unable to create account right now.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    return res.json({
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Unable to sign in right now.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user.toSafeObject() });
});

async function updateProfileAndPreferences(req, res) {
  try {
    const { name, preferredUnit, heightCm, bodyWeightKg } = req.body || {};

    if (name && String(name).trim()) {
      req.user.name = String(name).trim();
    }
    if (preferredUnit === 'kg' || preferredUnit === 'lbs') {
      req.user.preferredUnit = preferredUnit;
    }

    if (heightCm !== undefined) {
      try {
        req.user.heightCm = parseValidHeightCm(heightCm);
      } catch (validationErr) {
        return res.status(400).json({ message: validationErr.message });
      }
    }

    if (bodyWeightKg !== undefined) {
      let nextWeight = null;
      try {
        nextWeight = parseValidWeightKg(bodyWeightKg);
      } catch (validationErr) {
        return res.status(400).json({ message: validationErr.message });
      }

      req.user.bodyWeightKg = nextWeight;

      if (nextWeight) {
        const history = Array.isArray(req.user.weightHistory) ? req.user.weightHistory : [];
        const lastEntry = history[history.length - 1];
        const tenMinsAgo = Date.now() - 10 * 60 * 1000;

        if (lastEntry && new Date(lastEntry.recordedAt).getTime() > tenMinsAgo) {
          lastEntry.weightKg = nextWeight;
          lastEntry.recordedAt = new Date();
        } else {
          history.push({ weightKg: nextWeight, recordedAt: new Date() });
        }
        req.user.weightHistory = history.slice(-60);
      }
    }

    await req.user.save();
    return res.json({ user: req.user.toSafeObject() });
  } catch (err) {
    console.error('Profile/preferences update error:', err);
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
}

router.patch('/preferences', requireAuth, updateProfileAndPreferences);
router.patch('/profile', requireAuth, updateProfileAndPreferences);

export default router;
