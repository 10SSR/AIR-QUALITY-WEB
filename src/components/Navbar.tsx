'use client';

import { Wind, Globe2, SlidersHorizontal } from 'lucide-react';
import { TranslationBundle } from '@/lib/i18n/translations';
import { AirSnapshot } from '@/types/air';

interface NavbarProps {
  t: TranslationBundle;
  demoMode: boolean;
  airSnapshot?: AirSnapshot | null;
  isLoadingAir?: boolean;
  onToggleLanguage: () => void;
  onOpenProfile: () => void;
  onToggleDemo: () => void;
  profileButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

function getHeroBadge(
  t: TranslationBundle,
  airSnapshot?: AirSnapshot | null,
  isLoadingAir?: boolean
): { label: string; className: string } {
  if (!airSnapshot || isLoadingAir) {
    return { label: 'Checking air quality...', className: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300' };
  }
  if (airSnapshot.isDemo) {
    return { label: 'Sample Data (Demo)', className: 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200' };
  }
  if (airSnapshot.dataType === 'modelled') {
    return { label: 'Modelled Estimate (CAMS/ECMWF)', className: 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200' };
  }
  return { label: t.heroBadge, className: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200' };
}

function NavbarBrand({ t, badge }: { t: TranslationBundle; badge: { label: string; className: string } }) {
  return (
    <div className="flex items-center gap-3">
      <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm flex items-center justify-center">
        <Wind className="w-6 h-6" aria-hidden="true" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-xl font-black tracking-tight bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
            {t.appName}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${badge.className}`}>
            {badge.label}
          </span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 hidden sm:block truncate max-w-sm">{t.tagline}</p>
      </div>
    </div>
  );
}

function NavbarActions({ t, demoMode, onToggleLanguage, onOpenProfile, onToggleDemo, profileButtonRef }: Pick<NavbarProps, 't' | 'demoMode' | 'onToggleLanguage' | 'onOpenProfile' | 'onToggleDemo' | 'profileButtonRef'>) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={onToggleLanguage} className="px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label={t.languageToggle}>
        <Globe2 className="w-4 h-4" aria-hidden="true" /><span>{t.languageToggle}</span>
      </button>
      <button ref={profileButtonRef} onClick={onOpenProfile} className="p-2 sm:px-3 sm:py-2 min-h-[40px] rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900 transition flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" aria-label={t.profileButton}>
        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" /><span className="hidden sm:inline">{t.profileButton}</span>
      </button>
      <button
        onClick={onToggleDemo}
        className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-bold transition border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          demoMode ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700' : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
        }`}
        title="Toggle recorded sample snapshots for offline evaluation" aria-pressed={demoMode}
      >
        {t.demoToggle}
      </button>
    </div>
  );
}

export function Navbar(props: NavbarProps) {
  const badge = getHeroBadge(props.t, props.airSnapshot, props.isLoadingAir);
  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <NavbarBrand t={props.t} badge={badge} />
        <NavbarActions t={props.t} demoMode={props.demoMode} onToggleLanguage={props.onToggleLanguage} onOpenProfile={props.onOpenProfile} onToggleDemo={props.onToggleDemo} profileButtonRef={props.profileButtonRef} />
      </div>
    </header>
  );
}
