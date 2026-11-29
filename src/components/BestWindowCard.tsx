import React from 'react';
import { BestOutdoorWindow } from '@/types/air';
import { Sun } from 'lucide-react';

interface BestWindowCardProps {
  windowData: BestOutdoorWindow | null;
  title: string;
  subtitle: string;
  lang?: 'en' | 'hi';
}

function BestWindowHeader({ title, subtitle, windowData }: { title: string; subtitle: string; windowData: BestOutdoorWindow }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-sm">
          <Sun className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">{subtitle}</p>
        </div>
      </div>
      <div className="text-right">
        <span className="inline-block text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200">
          Avg AQI: {windowData.avgAqi} ({windowData.category})
        </span>
      </div>
    </div>
  );
}

export const BestWindowCard: React.FC<BestWindowCardProps> = ({ windowData, title, subtitle, lang }) => {
  if (!windowData) return null;

  return (
    <div
      className="rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50 dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 p-5 shadow-sm"
      lang={lang === 'hi' ? 'hi' : undefined}
    >
      <BestWindowHeader title={title} subtitle={subtitle} windowData={windowData} />
      <div className="mt-4 flex flex-col sm:flex-row items-baseline gap-2 sm:gap-4 p-3 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-950">
        <div className="text-lg font-black text-indigo-700 dark:text-indigo-300 tracking-tight">
          ⏰ {windowData.startTime} — {windowData.endTime}
        </div>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200">{windowData.recommendation}</p>
      </div>
    </div>
  );
};
