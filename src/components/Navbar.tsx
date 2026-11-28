'use client';

import { Wind, Globe2, SlidersHorizontal } from 'lucide-react';
import { TranslationBundle } from '@/lib/i18n/translations';

interface NavbarProps {
  t: TranslationBundle;
  demoMode: boolean;
  onToggleLanguage: () => void;
  onOpenProfile: () => void;
  onToggleDemo: () => void;
}

/**
 * Top sticky navigation bar with branding, language toggle,
 * household profile customizer, and offline demo mode toggle.
 */
export function Navbar({
  t,
  demoMode,
  onToggleLanguage,
  onOpenProfile,
  onToggleDemo,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm flex items-center justify-center">
            <Wind className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                {t.appName}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                {t.heroBadge}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate max-w-sm">
              {t.tagline}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <button
            onClick={onToggleLanguage}
            className="px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={t.languageToggle}
          >
            <Globe2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.languageToggle}</span>
          </button>

          {/* Profile Customizer Trigger */}
          <button
            onClick={onOpenProfile}
            className="p-2 sm:px-3 sm:py-2 min-h-[40px] rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900 transition flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={t.profileButton}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.profileButton}</span>
          </button>

          {/* Demo Mode Toggle */}
          <button
            onClick={onToggleDemo}
            className={`px-3 py-2 min-h-[40px] rounded-xl text-xs font-bold transition border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              demoMode
                ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700'
                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
            }`}
            title="Toggle recorded sample snapshots for offline evaluation"
            aria-pressed={demoMode}
          >
            {t.demoToggle}
          </button>
        </div>
      </div>
    </header>
  );
}
