'use client';

import React, { useState } from 'react';
import { Send, AlertTriangle, Sparkles } from 'lucide-react';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, FollowUpResponse } from '@/types/advice';
import { translations, TranslationBundle } from '@/lib/i18n/translations';

interface FollowUpBoxProps {
  airSnapshot: AirSnapshot;
  profile: HouseholdProfile;
  lang: 'en' | 'hi';
}

function FollowUpResponseCard({ response, t }: { response: FollowUpResponse; t: TranslationBundle }) {
  return (
    <div className="mt-4 p-4 rounded-xl bg-indigo-50/70 dark:bg-slate-800/90 border border-indigo-100 dark:border-indigo-950 space-y-2.5 animate-in fade-in">
      <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">{response.answer}</p>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-indigo-100/80 dark:border-slate-700/80 text-[11px]">
        <span className="text-indigo-800 dark:text-indigo-300 font-medium">✓ {t.groundedFact}: {response.groundingFact}</span>
        <span className="text-slate-700 dark:text-slate-300">{response.cautionNotice}</span>
      </div>
    </div>
  );
}

function FollowUpForm({ question, loading, t, onChange, onSubmit }: {
  question: string; loading: boolean; t: TranslationBundle; onChange: (v: string) => void; onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label htmlFor="followup-question" className="sr-only">{t.askFollowUp}</label>
      <div className="relative">
        <input
          id="followup-question" type="text" value={question} onChange={(e) => onChange(e.target.value)}
          placeholder={t.askPlaceholder} maxLength={300}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 pr-28 text-sm text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        />
        <button
          type="submit" disabled={loading || !question.trim()}
          className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {loading ? <span>...</span> : <><Send className="w-3.5 h-3.5" aria-hidden="true" /><span>{t.askButton}</span></>}
        </button>
      </div>
    </form>
  );
}

export const FollowUpBox: React.FC<FollowUpBoxProps> = ({ airSnapshot, profile, lang }) => {
  const t = translations[lang];
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<FollowUpResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ask', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim(), airSnapshot, profile, language: lang }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to analyze question');
      setResponse(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.askFollowUp}</h3>
      </div>
      <FollowUpForm question={question} loading={loading} t={t} onChange={setQuestion} onSubmit={handleSubmit} />
      {error && (
        <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" /><span>{error}</span>
        </div>
      )}
      {response && <FollowUpResponseCard response={response} t={t} />}
    </div>
  );
};
