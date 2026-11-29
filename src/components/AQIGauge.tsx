import React from 'react';
import { AQICategory } from '@/types/air';
import { AQI_THEME_MAP, CategoryTheme } from '@/lib/aqi/theme';
import { ShieldAlert, AlertTriangle, AlertCircle, ThumbsUp, Smile, Skull } from 'lucide-react';

interface AQIGaugeProps {
  aqi: number;
  category: AQICategory;
  dominantPollutant: string;
  pm25: number | null;
  pm10: number | null;
  whoPm25Ratio: string;
  whoPm10Ratio: string;
  categoryLabel: string;
}

const CATEGORY_ICONS: Record<AQICategory, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  Good: Smile,
  Satisfactory: ThumbsUp,
  Moderate: AlertCircle,
  Poor: AlertTriangle,
  'Very Poor': ShieldAlert,
  Severe: Skull,
};

function GaugeArc({ aqi, dominantPollutant, theme }: { aqi: number; dominantPollutant: string; theme: CategoryTheme }) {
  const percent = Math.min(100, Math.max(0, (aqi / 500) * 100));
  const strokeDashoffset = 251.2 - (251.2 * (percent * 0.75)) / 100;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="w-48 h-48 transform -rotate-135" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="40" fill="transparent" stroke="currentColor" strokeWidth="9" strokeDasharray="188.5" strokeDashoffset="0" className="text-slate-200 dark:text-slate-800" />
        <circle cx="50" cy="50" r="40" fill="transparent" stroke={theme.hex} strokeWidth="9" strokeDasharray="251.2" strokeDashoffset={strokeDashoffset} strokeLinecap="round" className="transition-all duration-1000 ease-out motion-reduce:transition-none" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xs font-semibold tracking-wider uppercase text-slate-600 dark:text-slate-300">CPCB NAQI</span>
        <span className={`text-5xl font-black tracking-tight ${theme.text}`} data-testid="aqi-display-value">{aqi}</span>
        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Primary: {dominantPollutant}</span>
      </div>
    </div>
  );
}

function PollutantMetricCard({ label, value, whoRatio }: { label: string; value: number | null; whoRatio: string }) {
  return (
    <div className="rounded-xl bg-white/85 dark:bg-slate-900/85 p-3 border border-slate-200/80 dark:border-slate-800 backdrop-blur-sm">
      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</div>
      <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
        {value !== null ? (
          <>{value} <span className="text-xs font-normal text-slate-600 dark:text-slate-300">µg/m³</span></>
        ) : (
          <span className="text-base font-semibold text-slate-600 dark:text-slate-300">Not reported</span>
        )}
      </div>
      <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 mt-1">
        {value !== null ? whoRatio : 'Not reported'}
      </div>
    </div>
  );
}

export const AQIGauge: React.FC<AQIGaugeProps> = ({
  aqi, category, dominantPollutant, pm25, pm10, whoPm25Ratio, whoPm10Ratio, categoryLabel,
}) => {
  const theme = AQI_THEME_MAP[category] || AQI_THEME_MAP.Moderate;
  const Icon = CATEGORY_ICONS[category] ?? AlertCircle;

  return (
    <div
      className={`rounded-2xl border ${theme.badgeBorder} ${theme.bg} p-6 shadow-sm transition-all`}
      role="region"
      aria-label={`Air Quality Index: ${aqi}, Category: ${categoryLabel}`}
    >
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <GaugeArc aqi={aqi} dominantPollutant={dominantPollutant} theme={theme} />
        <div className="flex-1 text-center md:text-left space-y-4">
          <div>
            <div className="inline-flex items-center px-4 py-1.5 rounded-full text-base font-bold shadow-sm border mb-2 bg-white/70 dark:bg-slate-900/70">
              <span className={`inline-flex items-center ${theme.text}`}>
                <Icon className="w-7 h-7 inline-block mr-2" aria-hidden={true} />
                {categoryLabel}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 max-w-md">{theme.descriptionEn}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <PollutantMetricCard label="PM2.5 Concentration" value={pm25} whoRatio={whoPm25Ratio} />
            <PollutantMetricCard label="PM10 Concentration" value={pm10} whoRatio={whoPm10Ratio} />
          </div>
        </div>
      </div>
    </div>
  );
};
