'use client';

import { AirSnapshot } from '@/types/air';
import { TranslationBundle } from '@/lib/i18n/translations';

interface ObservationProvenanceProps {
  snapshot: AirSnapshot;
  t: TranslationBundle;
  relativeTime: string;
}

/**
 * Data provenance strip displaying source provider, station name,
 * live/modelled status, and relative observation timestamp.
 */
export function ObservationProvenance({
  snapshot,
  t,
  relativeTime,
}: ObservationProvenanceProps) {
  const isModelled = snapshot.source.toLowerCase().includes('model');
  const formattedTime = new Date(snapshot.observedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 px-1"
      aria-label="Air quality data provenance and timestamp"
    >
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-bold ${
            isModelled
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full animate-pulse motion-reduce:animate-none ${
              isModelled ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            aria-hidden="true"
          />
          {isModelled ? 'Modelled' : t.live}
        </span>
        <time dateTime={snapshot.observedAt}>
          {t.updated} {relativeTime} ({formattedTime})
        </time>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span>
          {t.source}:{' '}
          <strong className="text-slate-700 dark:text-slate-300">
            {snapshot.source}
          </strong>
        </span>
        <span aria-hidden="true">•</span>
        <span>
          {t.station}:{' '}
          <strong className="text-slate-700 dark:text-slate-300">
            {snapshot.stationName}
          </strong>
        </span>
      </div>
    </div>
  );
}
