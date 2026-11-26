'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, HelpCircle, Sparkles } from 'lucide-react';

interface AdviceCardProps {
  action: string;
  why: string;
  impact: string;
  whenToDo?: string;
  whyLabel: string;
  impactLabel: string;
  timeLabel?: string;
  index: number;
}

export const AdviceCard: React.FC<AdviceCardProps> = ({
  action,
  why,
  impact,
  whenToDo,
  whyLabel,
  impactLabel,
  timeLabel,
  index,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition hover:border-slate-300 dark:hover:border-slate-700">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center text-xs font-bold">
              {index + 1}
            </span>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                {action}
              </h4>
              {whenToDo && (
                <span className="inline-block mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md">
                  ⏱ {whenToDo}
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex-shrink-0 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            aria-expanded={isOpen}
            aria-label={`${isOpen ? 'Hide' : 'Show'} scientific rationale for ${action}`}
          >
            {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>

        {isOpen && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3 text-xs animate-in fade-in duration-200">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-1">
                <HelpCircle className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
                {whyLabel}
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-5">
                {why}
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                {impactLabel}
              </div>
              <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed pl-5">
                {impact}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
