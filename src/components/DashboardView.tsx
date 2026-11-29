'use client';

import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';
import { TranslationBundle, Language } from '@/lib/i18n/translations';
import { getWHORatio } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { AQIGauge } from '@/components/AQIGauge';
import { BestWindowCard } from '@/components/BestWindowCard';
import { ForecastStrip } from '@/components/ForecastStrip';
import { AdviceSection } from '@/components/AdviceSection';
import { FollowUpBox } from '@/components/FollowUpBox';

interface DashboardViewProps {
  airSnapshot: AirSnapshot;
  adviceData: AdviceResponse | null;
  adviceSource: 'gemini' | 'rule-based';
  isLoadingAdvice: boolean;
  profile: HouseholdProfile;
  lang: Language;
  t: TranslationBundle;
  onShare: () => void;
}

export function DashboardView({
  airSnapshot,
  adviceData,
  adviceSource,
  isLoadingAdvice,
  profile,
  lang,
  t,
  onShare,
}: DashboardViewProps) {
  const whoRatios = getWHORatio(airSnapshot.pm25 ?? 0, airSnapshot.pm10 ?? 0);
  const bestWindow = findBestOutdoorWindow(airSnapshot.forecastHourly);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <AQIGauge
        aqi={airSnapshot.aqi}
        category={airSnapshot.category}
        dominantPollutant={airSnapshot.dominantPollutant}
        pm25={airSnapshot.pm25}
        pm10={airSnapshot.pm10}
        whoPm25Ratio={whoRatios.pm25Formatted}
        whoPm10Ratio={whoRatios.pm10Formatted}
        categoryLabel={t.aqiCategories[airSnapshot.category]}
      />
      <BestWindowCard windowData={bestWindow} title={t.bestWindow} subtitle={t.bestWindowSub} lang={lang} />
      <ForecastStrip forecasts={airSnapshot.forecastHourly} title={t.hourlyForecast} />
      <AdviceSection
        adviceData={adviceData}
        adviceSource={adviceSource}
        isLoadingAdvice={isLoadingAdvice}
        lang={lang}
        t={t}
        onShare={onShare}
      />
      <FollowUpBox airSnapshot={airSnapshot} profile={profile} lang={lang} />
    </div>
  );
}
