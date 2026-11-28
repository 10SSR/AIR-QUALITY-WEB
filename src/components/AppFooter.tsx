'use client';

/**
 * Accessible footer acknowledging data sources and anti-hallucination guarantees.
 */
export function AppFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
      <p>
        SaansSaathi — GenAI Urban Air Quality Companion for PromptWars Challenge 6.
      </p>
      <p className="text-[11px] text-slate-400">
        Grounded exclusively on live OpenAQ v3, CPCB (data.gov.in) and Open-Meteo observations. The LLM never hallucinates particulate metrics.
      </p>
    </footer>
  );
}
