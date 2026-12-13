import React, { useState } from 'react';
import { AlertTriangle, Cloud, Database, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DatabaseStatusBanner() {
  const { dbHealth, refreshHealth } = useAuth();
  const [checking, setChecking] = useState(false);
  const isProd = import.meta.env.PROD;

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
    <div className="border-b border-zinc-800 bg-zinc-900 px-4 py-3 text-zinc-200">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          {isProd ? (
            <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
          ) : isPlaceholder ? (
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
          )}
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-zinc-100">
              {isProd
                ? 'Waking Up IronLog Cloud API...'
                : isPlaceholder
                  ? 'MongoDB Connection String Needed'
                  : 'Cannot Reach MongoDB Backend'}
            </p>
            <p className="text-zinc-400">
              {isProd ? (
                'The cloud API server may take ~20–30 seconds to wake up from idle. Click Recheck Status in a moment.'
              ) : isPlaceholder ? (
                <>
                  Configure <code className="font-mono text-zinc-200">MONGODB_URI</code> in{' '}
                  <code className="rounded bg-zinc-950 px-1.5 py-0.5 font-mono text-zinc-200">
                    server/.env
                  </code>{' '}
                  — the backend server auto-reloads on save.
                </>
              ) : (
                dbHealth.message || 'Check that the backend server is running on port 5000.'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={checking}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 sm:self-center"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          Recheck Status
        </button>
      </div>
    </div>
  );
}
