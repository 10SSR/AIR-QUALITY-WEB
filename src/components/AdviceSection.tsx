'use client';

import { Sparkles, Printer, Share2, Clock, Shield, Leaf } from 'lucide-react';
import { AdviceResponse } from '@/types/advice';
import { TranslationBundle, Language } from '@/lib/i18n/translations';
import { AdviceCard } from '@/components/AdviceCard';

interface AdviceSectionProps {
  adviceData: AdviceResponse | null;
  adviceSource: 'gemini' | 'rule-based';
  isLoadingAdvice: boolean;
  lang: Language;
  t: TranslationBundle;
  onShare: () => void;
}

function AdviceHeader({ adviceData, adviceSource, t, onShare }: Pick<AdviceSectionProps, 'adviceData' | 'adviceSource' | 't' | 'onShare'>) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-purple-600 text-white shadow-sm flex items-center justify-center">
          <Sparkles className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {adviceData?.headline ?? 'Analyzing Household Smog Defense...'}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[11px] font-semibold text-purple-800 dark:text-purple-200 bg-purple-50 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-purple-200 dark:border-purple-800">
              {adviceSource === 'gemini' ? t.aiSourceBadge : t.ruleSourceBadge}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 print:hidden">
        <button onClick={() => window.print()} className="p-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" title={t.printPlan} aria-label={t.printPlan}>
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.printPlan}</span>
        </button>
        <button onClick={onShare} className="p-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" title={t.shareSummary} aria-label={t.shareSummary}>
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.shareSummary}</span>
        </button>
      </div>
    </div>
  );
}

function CleanAirScoreBanner({ score, t }: { score: number; t: TranslationBundle }) {
  return (
    <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-800 border border-emerald-200/60 dark:border-emerald-900/50 flex items-center justify-between gap-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">{t.cleanAirScore}</div>
        <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{t.cleanAirScoreSub}</div>
      </div>
      <div className="text-right flex-shrink-0">
        <span className="text-3xl font-black text-emerald-700 dark:text-emerald-400">{score}</span>
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300"> /100</span>
      </div>
    </div>
  );
}

function AdvicePillar({ title, icon, items, t, lang, prefix }: {
  title: string;
  icon: React.ReactNode;
  items: Array<{ action: string; why: string; impact: string; whenToDo?: string }>;
  t: TranslationBundle;
  lang: Language;
  prefix: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">{title}</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((item, idx) => (
          <AdviceCard
            key={`${prefix}-${idx}`}
            index={idx}
            action={item.action}
            why={item.why}
            impact={item.impact}
            whenToDo={item.whenToDo}
            whyLabel={t.whyThisWorks}
            impactLabel={t.expectedImpact}
            timeLabel={t.bestTime}
            lang={lang}
          />
        ))}
      </div>
    </div>
  );
}

function AdviceDetails({ adviceData, t, lang }: { adviceData: AdviceResponse; t: TranslationBundle; lang: Language }) {
  return (
    <div className="space-y-6">
      <AdvicePillar title={t.pillars.routine} icon={<Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />} items={adviceData.dailyRoutine} t={t} lang={lang} prefix="routine" />
      <AdvicePillar title={t.pillars.indoor} icon={<Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />} items={adviceData.indoorAir} t={t} lang={lang} prefix="indoor" />
      <AdvicePillar title={t.pillars.sustainable} icon={<Leaf className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />} items={adviceData.sustainableAlternatives} t={t} lang={lang} prefix="sustainable" />
      {adviceData.profileSpecificNotes?.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">{t.profileNotesTitle}</h4>
          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            {adviceData.profileSpecificNotes.map((note, idx) => (
              <div key={`note-${idx}`} className="flex items-start gap-2">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">• {note.memberType}:</span>
                <span>{note.advice}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {adviceData.whatToWatch && (
        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs">
          <div className="font-bold text-amber-900 dark:text-amber-200 mb-1">👁 {t.whatToWatchTitle}</div>
          <p className="text-amber-900 dark:text-amber-300 leading-relaxed">{adviceData.whatToWatch}</p>
        </div>
      )}
      <div className="text-[11px] text-slate-600 dark:text-slate-300 italic pt-2 border-t border-slate-100 dark:border-slate-800">
        <strong>{t.medicalDisclaimer}:</strong> {adviceData.healthDisclaimer}
      </div>
    </div>
  );
}

export function AdviceSection({ adviceData, adviceSource, isLoadingAdvice, lang, t, onShare }: AdviceSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-6" aria-label="Personalized GenAI Advice">
      <AdviceHeader adviceData={adviceData} adviceSource={adviceSource} t={t} onShare={onShare} />
      {adviceData?.cleanAirScore !== undefined && <CleanAirScoreBanner score={adviceData.cleanAirScore} t={t} />}
      {isLoadingAdvice ? (
        <div className="py-8 text-center space-y-3" role="status" aria-live="polite">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {lang === 'hi' ? 'जेमिनी द्वारा व्यक्तिगत स्वास्थ्य सलाह तैयार की जा रही है...' : 'Gemini is interpreting verified particulate load for your household...'}
          </p>
        </div>
      ) : adviceData ? (
        <AdviceDetails adviceData={adviceData} t={t} lang={lang} />
      ) : null}
    </section>
  );
}
