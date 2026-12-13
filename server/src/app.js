import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB, dbState, requireDbConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import workoutRoutes from './routes/workoutRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (req, res) => {
    if (mongoose.connection.readyState === 0 && !dbState.isPlaceholder && req.query.skipReconnect !== '1') {
      await connectDB();
    }
    const isConnected = mongoose.connection.readyState === 1;
    return res.json({
      status: 'ok',
      database: isConnected
        ? 'connected'
        : dbState.isPlaceholder
          ? 'unconfigured_placeholder'
          : 'disconnected',
      mode: dbState.mode,
      host: isConnected ? mongoose.connection.host : null,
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
