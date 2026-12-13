import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MongoBinary } from 'mongodb-memory-server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '../../');
const DATA_DIR = path.join(SERVER_ROOT, '.mongodb-data');
const BIN_DIR = path.join(SERVER_ROOT, '.mongodb-bin');

export function isPortReachable(port, host = '127.0.0.1', timeoutMs = 600) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (ok) => {
      if (!settled) {
        settled = true;
        socket.destroy();
        resolve(ok);
      }
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

export function parseLocalMongoPort(uri) {
  if (!uri || typeof uri !== 'string') return null;
  const match = uri.match(/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::(\d+))?(?:\/|$)/i);
  if (!match) return null;
  return match[1] ? Number(match[1]) : 27017;
}

export async function ensureLocalMongoRunning(uri) {
  const port = parseLocalMongoPort(uri);
  if (!port) return false;

  // Check if local mongod is already listening on this port
  if (await isPortReachable(port)) {
    return true;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BIN_DIR, { recursive: true });

  console.log('⚙️  [MongoDB] Ensuring local MongoDB server binary is ready...');
  const mongodExe = await MongoBinary.getPath({
    downloadDir: BIN_DIR
  });

  // Remove stale lock file if an unclean shutdown occurred and port is confirmed closed
  const lockFile = path.join(DATA_DIR, 'mongod.lock');
  if (fs.existsSync(lockFile)) {
    try {
      const stat = fs.statSync(lockFile);
      if (stat.size === 0) {
        fs.unlinkSync(lockFile);
      }
    } catch {
      // ignore if locked
    }
  }

  console.log(`🚀 [MongoDB] Starting persistent local MongoDB server on 127.0.0.1:${port} (data: server/.mongodb-data)...`);

  const child = spawn(
    mongodExe,
    ['--dbpath', DATA_DIR, '--port', String(port), '--bind_ip', '127.0.0.1'],
    {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    }
  );
  child.unref();

  // Wait up to 20s for mongod to start accepting connections
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (await isPortReachable(port)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  throw new Error(`Timed out waiting for local MongoDB server to listen on 127.0.0.1:${port}`);
}
