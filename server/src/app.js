import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB, dbState, requireDbConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import workoutRoutes from './routes/workoutRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

export function buildCorsOptions(rawOrigins = process.env.CORS_ORIGIN) {
  const configured = String(rawOrigins || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configured.length === 0 || configured.includes('*')) {
    return {
      origin: true,
      credentials: true
    };
  }

  return {
    origin(requestOrigin, callback) {
      // Allow server-to-server, curl, and Render health probes with no Origin header
      if (!requestOrigin) {
        return callback(null, true);
      }
      const cleanOrigin = requestOrigin.trim().replace(/\/+$/, '');
      if (configured.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  };
}

export function createApp(options = {}) {
  const app = express();
  const isProd = (options.nodeEnv || process.env.NODE_ENV) === 'production';

  app.disable('x-powered-by');
  app.use(cors(buildCorsOptions(options.corsOrigin ?? process.env.CORS_ORIGIN)));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (req, res) => {
    if (
      mongoose.connection.readyState === 0 &&
      !dbState.isPlaceholder &&
      req.query.skipReconnect !== '1'
    ) {
      await connectDB();
    }

    const isConnected = mongoose.connection.readyState === 1;

    if (isProd) {
      return res.json({
        status: 'ok',
        database: isConnected ? 'connected' : 'disconnected',
        message: isConnected ? 'IronLog API & MongoDB connected' : 'Database unavailable'
      });
    }

    return res.json({
      status: 'ok',
      database: isConnected
        ? 'connected'
        : dbState.isPlaceholder
          ? 'unconfigured_placeholder'
          : 'disconnected',
      mode: dbState.mode,
      message: isConnected
        ? 'IronLog API & MongoDB connected'
        : dbState.error || 'MongoDB is not connected'
    });
  });

  app.use('/api/auth', requireDbConnection, authRoutes);
  app.use('/api/workouts', requireDbConnection, workoutRoutes);
  app.use('/api/analytics', requireDbConnection, analyticsRoutes);

  app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
  });

  return app;
}

export default createApp;
