import React from 'react';
import { AQICategory } from '@/types/air';
import { AQI_THEME_MAP } from '@/lib/aqi/theme';
import { ShieldAlert, AlertTriangle, AlertCircle, ThumbsUp, Smile, Skull } from 'lucide-react';

interface AQIGaugeProps {
  aqi: number;
  category: AQICategory;
  dominantPollutant: string;
  pm25: number;
  pm10: number;
  whoPm25Ratio: string;
  whoPm10Ratio: string;
  categoryLabel: string;
}

export const AQIGauge: React.FC<AQIGaugeProps> = ({
  aqi,
  category,
  dominantPollutant,
  pm25,
  pm10,
  whoPm25Ratio,
  whoPm10Ratio,
  categoryLabel,
}) => {
  const theme = AQI_THEME_MAP[category] || AQI_THEME_MAP.Moderate;

  // Normalized gauge percentage (0 to 500 max cap)
  const percent = Math.min(100, Math.max(0, (aqi / 500) * 100));
  const strokeDashoffset = 251.2 - (251.2 * (percent * 0.75)) / 100;

  const renderIcon = () => {
    const props = { className: 'w-7 h-7 inline-block mr-2', 'aria-hidden': true };
    switch (category) {
      case 'Good':
        return <Smile {...props} />;
      case 'Satisfactory':
        return <ThumbsUp {...props} />;
      case 'Moderate':
        return <AlertCircle {...props} />;
      case 'Poor':
        return <AlertTriangle {...props} />;
      case 'Very Poor':
        return <ShieldAlert {...props} />;
      case 'Severe':
        return <Skull {...props} />;
      default:
        return <AlertCircle {...props} />;
    }
  };

  return (
    <div
      className={`rounded-2xl border ${theme.badgeBorder} ${theme.bg} p-6 shadow-sm transition-all`}
      role="region"
      aria-label={`Air Quality Index: ${aqi}, Category: ${categoryLabel}`}
    >
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Left: Gauge Visual */}
        <div className="relative flex flex-col items-center justify-center">
          <svg
            className="w-48 h-48 transform -rotate-135"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            {/* Background Track */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="currentColor"
              strokeWidth="9"
              strokeDasharray="188.5"
              strokeDashoffset="0"
              className="text-slate-200 dark:text-slate-800"
            />
            {/* Value Arc */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke={theme.hex}
              strokeWidth="9"
              strokeDasharray="251.2"
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out motion-reduce:transition-none"
            />
          </svg>

          {/* Centered Numbers */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xs font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              CPCB NAQI
            </span>
            <span
              className="text-5xl font-black tracking-tight"
              style={{ color: theme.hex }}
              data-testid="aqi-display-value"
            >
              {aqi}
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Primary: {dominantPollutant}
            </span>
          </div>
        </div>

        {/* Right: Category badge & PM metrics */}
        <div className="flex-1 text-center md:text-left space-y-4">
          <div>
            <div className="inline-flex items-center px-4 py-1.5 rounded-full text-base font-bold shadow-sm border mb-2">
              <span className={`inline-flex items-center ${theme.text}`}>
                {renderIcon()}
                {categoryLabel}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
              {theme.descriptionEn}
            </p>
          </div>

          {/* PM2.5 & PM10 Breakdown with WHO Ratios */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 p-3 border border-slate-200/80 dark:border-slate-800 backdrop-blur-sm">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                PM2.5 Concentration
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {pm25}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1">
                {whoPm25Ratio}
              </div>
            </div>

            <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 p-3 border border-slate-200/80 dark:border-slate-800 backdrop-blur-sm">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                PM10 Concentration
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {pm10}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1">
                {whoPm10Ratio}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
