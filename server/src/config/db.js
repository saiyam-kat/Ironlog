import mongoose from 'mongoose';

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

export function parseLocalMongoPort(uri) {
  if (!uri || typeof uri !== 'string') return null;
  const match = uri.match(/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::(\d+))?(?:\/|$)/i);
  if (!match) return null;
  return match[1] ? Number(match[1]) : 27017;
}

export function redactSensitiveText(text) {
  if (!text) return '';
  return String(text).replace(/mongodb(?:\+srv)?:\/\/[^\s"']+/gi, '[REDACTED_MONGODB_URI]');
}

export async function connectDB(customUri) {
  const uri = customUri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ironlog';

  if (isPlaceholderUri(uri)) {
    dbState.connected = false;
    dbState.isPlaceholder = true;
    dbState.error =
      'MongoDB URI contains placeholder values. Configure MONGODB_URI in environment variables.';
    console.warn('\n⚠️  [MongoDB] MONGODB_URI still contains placeholder values.\n');
    return false;
  }

  try {
    dbState.isPlaceholder = false;

    // Dynamically load local embedded Mongo helper ONLY for localhost development
    const localPort = parseLocalMongoPort(uri);
    if (localPort) {
      const { ensureLocalMongoRunning } = await import('./embeddedMongo.js');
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
    // Never log the connection URI to prevent credential leakage in cloud logs
    console.log(`✅ [MongoDB] Connected successfully (mode: ${dbState.mode})`);
    return true;
  } catch (err) {
    const safeMsg = redactSensitiveText(err.message);
    dbState.connected = false;
    dbState.error = safeMsg;
    console.error('❌ [MongoDB] Connection error:', safeMsg);
    return false;
  }
}

export function requireDbConnection(req, res, next) {
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  const isProd = process.env.NODE_ENV === 'production';
  const status = dbState.isPlaceholder ? 503 : 500;
  return res.status(status).json({
    code: dbState.isPlaceholder ? 'MONGODB_NOT_CONFIGURED' : 'MONGODB_DISCONNECTED',
    message: isProd
      ? 'Database service is temporarily unavailable. Please try again shortly.'
      : dbState.error || 'Database is currently unavailable. Check MONGODB_URI in server/.env.'
  });
}
