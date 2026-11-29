'use client';

import { AirSnapshot } from '@/types/air';
import { TranslationBundle } from '@/lib/i18n/translations';

interface ObservationProvenanceProps {
  snapshot: AirSnapshot;
  t: TranslationBundle;
  relativeTime: string;
}

function getProvenanceMeta(snapshot: AirSnapshot, t: TranslationBundle) {
  const isDemo = Boolean(snapshot.isDemo);
  const isModelled = !isDemo && snapshot.dataType === 'modelled';

  if (isDemo) {
    return {
      badgeStyle: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-800',
      dotStyle: 'bg-amber-600',
      pulse: false,
      badgeLabel: 'SAMPLE DATA - NOT LIVE',
      provenanceText: snapshot.stationName,
    };
  }
  if (isModelled) {
    return {
      badgeStyle: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
      dotStyle: 'bg-amber-600',
      pulse: false,
      badgeLabel: 'Modelled',
      provenanceText: 'Modelled estimate (CAMS/ECMWF), not a ground station reading',
    };
  }
  const dist = snapshot.distanceKm !== undefined ? ` (${snapshot.distanceKm} km)` : '';
  return {
    badgeStyle: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    dotStyle: 'bg-emerald-600',
    pulse: true,
    badgeLabel: t.live,
    provenanceText: `Measured: ${snapshot.stationName}${dist}`,
  };
}

export function ObservationProvenance({ snapshot, t, relativeTime }: ObservationProvenanceProps) {
  const meta = getProvenanceMeta(snapshot, t);
  const formattedTime = new Date(snapshot.observedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 px-1"
      aria-label="Air quality data provenance and timestamp"
    >
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold ${meta.badgeStyle}`}>
          <span
            className={`w-2 h-2 rounded-full ${meta.pulse ? 'animate-pulse motion-reduce:animate-none' : ''} ${meta.dotStyle}`}
            aria-hidden="true"
          />
          {meta.badgeLabel}
        </span>
        <time dateTime={snapshot.observedAt}>{t.updated} {relativeTime} ({formattedTime})</time>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span>{t.source}: <strong className="text-slate-800 dark:text-slate-200">{snapshot.source}</strong></span>
        <span aria-hidden="true">•</span>
        <span><strong className="text-slate-800 dark:text-slate-200">{meta.provenanceText}</strong></span>
      </div>
    </div>
  );
}
