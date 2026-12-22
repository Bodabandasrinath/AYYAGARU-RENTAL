import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function FirebaseSetupBanner() {
  const { isFirebaseConfigured } = useAuth();
  if (isFirebaseConfigured) return null;

  return (
    <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-900 sm:text-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>Firebase Setup Required for Live Auth & Bookings:</strong> Copy{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">
            .env.example
          </code>{' '}
          to{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">.env</code>{' '}
          and add your Firebase project credentials. See{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px]">
            README.md
          </code>{' '}
          for full setup steps.
        </span>
      </div>
    </div>
  );
}
