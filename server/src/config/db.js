import mongoose from 'mongoose';
import { ensureLocalMongoRunning, parseLocalMongoPort } from './embeddedMongo.js';

export const dbState = {
  connected: false,
  isPlaceholder: false,
  mode: null,
  error: null
};

export function isPlaceholderUri(uri) {
  if (!uri || typeof uri !== 'string' || !uri.trim()) return true;
  return uri.includes('<username>') || uri.includes('<password>') || uri.includes('<cluster>');
}

export async function connectDB(customUri) {
  const uri = customUri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ironlog';

  if (isPlaceholderUri(uri)) {
    dbState.connected = false;
    dbState.isPlaceholder = true;
    dbState.error =
      'MongoDB URI contains placeholder values. Update MONGODB_URI in server/.env.';
    console.warn('\n⚠️  [MongoDB] MONGODB_URI in server/.env still contains placeholder values.\n');
    return false;
  }

  try {
    dbState.isPlaceholder = false;

    // If pointing to localhost / 127.0.0.1, automatically start persistent local mongod if not running
    const localPort = parseLocalMongoPort(uri);
    if (localPort) {
      await ensureLocalMongoRunning(uri);
      dbState.mode = 'local_persistent';
    } else {
      dbState.mode = 'remote_atlas';
    }

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000
    });
    dbState.connected = true;
    dbState.error = null;
    console.log(`✅ [MongoDB] Connected successfully (${uri})`);
    return true;
  } catch (err) {
    dbState.connected = false;
    dbState.error = err.message;
    console.error('❌ [MongoDB] Connection error:', err.message);
    return false;
  }
}

export function requireDbConnection(req, res, next) {
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  const status = dbState.isPlaceholder ? 503 : 500;
  return res.status(status).json({
    code: dbState.isPlaceholder ? 'MONGODB_NOT_CONFIGURED' : 'MONGODB_DISCONNECTED',
    message:
      dbState.error ||
      'Database is currently unavailable. Check MONGODB_URI in server/.env.'
  });
}
