import React, { useState } from 'react';
import { AlertTriangle, Database, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DatabaseStatusBanner() {
  const { dbHealth, refreshHealth } = useAuth();
  const [checking, setChecking] = useState(false);

  if (dbHealth.database === 'connected' || dbHealth.database === 'checking') {
    return null;
  }

  const isPlaceholder = dbHealth.database === 'unconfigured_placeholder';

  const handleRetry = async () => {
    setChecking(true);
    await refreshHealth();
    setChecking(false);
  };

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 backdrop-blur-md px-4 py-3 text-amber-200">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          {isPlaceholder ? (
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          )}
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-amber-100">
              {isPlaceholder
                ? 'MongoDB Atlas Connection String Needed'
                : 'Cannot Reach MongoDB Backend'}
            </p>
            <p className="text-amber-200/80">
              {isPlaceholder ? (
                <>
                  Paste your MongoDB Atlas URI into{' '}
                  <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">
                    server/.env
                  </code>{' '}
                  (<code className="font-mono text-amber-300">MONGODB_URI=...</code>) — the backend server
                  auto-reloads on save.
                </>
              ) : (
                dbHealth.message || 'Check that the backend server is running on port 5000 and Atlas IP access is enabled.'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={checking}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25 disabled:opacity-60 sm:self-center"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          Recheck Status
        </button>
      </div>
    </div>
  );
}
