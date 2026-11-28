import React from 'react';
import { HourlyForecast } from '@/types/air';
import { AQI_THEME_MAP } from '@/lib/aqi/theme';

interface ForecastStripProps {
  forecasts: HourlyForecast[];
  title: string;
}

export const ForecastStrip: React.FC<ForecastStripProps> = ({ forecasts, title }) => {
  if (!forecasts || forecasts.length === 0) return null;

  const displayList = forecasts.slice(0, 24);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
        {title}
      </h3>

      <div
        className="flex gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
        tabIndex={0}
        role="region"
        aria-label="24-hour hourly air quality forecast scrollable list"
      >
        {displayList.map((item, idx) => {
          const theme = AQI_THEME_MAP[item.category] || AQI_THEME_MAP.Moderate;
          const timeLabel = new Date(item.time).toLocaleTimeString([], {
            hour: 'numeric',
            hour12: true,
          });

          return (
            <div
              key={idx}
              className={`flex-shrink-0 w-20 rounded-xl border p-2 text-center transition-transform hover:scale-105 motion-reduce:hover:scale-100 motion-reduce:transform-none ${theme.bg} ${theme.badgeBorder}`}
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {timeLabel}
              </div>
              <div
                className="text-base font-black my-1"
                style={{ color: theme.hex }}
              >
                {item.aqi}
              </div>
              <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                {item.category}
              </div>
              <div className="text-[9px] text-slate-400 dark:text-slate-500 mt-1">
                {item.pm25} µg
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
