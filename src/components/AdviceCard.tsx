'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, HelpCircle } from 'lucide-react';

interface AdviceCardProps {
  action: string;
  why: string;
  impact: string;
  whenToDo?: string;
  whyLabel: string;
  impactLabel: string;
  timeLabel?: string;
  index: number;
  lang?: 'en' | 'hi';
}

function AdviceCardDetails({ panelId, action, why, impact, whyLabel, impactLabel }: {
  panelId: string; action: string; why: string; impact: string; whyLabel: string; impactLabel: string;
}) {
  return (
    <div id={panelId} role="region" aria-label={`Rationale for ${action}`} className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3 text-xs animate-in fade-in duration-200">
      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-1">
          <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          {whyLabel}
        </div>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-5">{why}</p>
      </div>
      <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50">
        <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300 mb-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          {impactLabel}
        </div>
        <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed pl-5">{impact}</p>
      </div>
    </div>
  );
}

export const AdviceCard: React.FC<AdviceCardProps> = ({
  action, why, impact, whenToDo, whyLabel, impactLabel, index, lang,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = `advice-panel-${index}`;

  return (
    <div
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition hover:border-slate-300 dark:hover:border-slate-700"
      lang={lang === 'hi' ? 'hi' : undefined}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-xs font-bold">
              {index + 1}
            </span>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">{action}</h4>
              {whenToDo && (
                <span className="inline-block mt-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md">
                  ⏱ {whenToDo}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex-shrink-0 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-expanded={isOpen}
            aria-controls={panelId}
            aria-label={`${isOpen ? 'Hide' : 'Show'} scientific rationale for ${action}`}
          >
            {isOpen ? <ChevronUp className="w-5 h-5" aria-hidden="true" /> : <ChevronDown className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
        {isOpen && <AdviceCardDetails panelId={panelId} action={action} why={why} impact={impact} whyLabel={whyLabel} impactLabel={impactLabel} />}
      </div>
    </div>
  );
};
