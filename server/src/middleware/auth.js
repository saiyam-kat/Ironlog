import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function signToken(userId) {
  const secret = process.env.JWT_SECRET || 'ironlog_fallback_dev_secret';
  return jwt.sign({ sub: userId.toString() }, secret, { expiresIn: '14d' });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Missing authentication token.' });
    }

    const secret = process.env.JWT_SECRET || 'ironlog_fallback_dev_secret';
    const payload = jwt.verify(token, secret);

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session. Please sign in again.' });
  }
}
