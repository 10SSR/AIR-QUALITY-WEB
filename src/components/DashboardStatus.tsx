'use client';

import { AlertTriangle } from 'lucide-react';
import { AirSnapshot } from '@/types/air';

interface DashboardStatusProps {
  isLoadingAir: boolean;
  airSnapshot: AirSnapshot | null;
  dataError: string | null;
  onLoadDemo: () => void;
}

export function DashboardStatus({
  isLoadingAir,
  airSnapshot,
  dataError,
  onLoadDemo,
}: DashboardStatusProps) {
  if (isLoadingAir && !airSnapshot) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 animate-pulse">
        <div className="w-16 h-16 mx-auto rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-48 mx-auto bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-4 w-72 mx-auto bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
        <h3 className="text-base font-bold text-rose-900 dark:text-rose-200">
          Honest Data State: Verification Failed
        </h3>
        <p className="text-xs text-rose-700 dark:text-rose-300 max-w-md mx-auto">
          {dataError}
        </p>
        <button
          onClick={onLoadDemo}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition"
        >
          Load Demo Snapshot
        </button>
      </div>
    );
  }

  return null;
}
