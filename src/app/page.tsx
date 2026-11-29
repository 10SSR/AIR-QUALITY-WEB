'use client';

import { useRef, useCallback, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';
import { translations, Language } from '@/lib/i18n/translations';
import { useProfile } from '@/hooks/useProfile';
import { useAdvice } from '@/hooks/useAdvice';
import { useAirData } from '@/hooks/useAirData';
import { useCitySearch } from '@/hooks/useCitySearch';
import { ProfileModal } from '@/components/ProfileModal';
import { Navbar } from '@/components/Navbar';
import { CitySearch } from '@/components/CitySearch';
import { ObservationProvenance } from '@/components/ObservationProvenance';
import { AppFooter } from '@/components/AppFooter';
import { DashboardStatus } from '@/components/DashboardStatus';
import { DashboardView } from '@/components/DashboardView';

async function shareCleanAirSummary(airSnapshot: AirSnapshot | null) {
  if (!airSnapshot) return;
  const pm25Part = airSnapshot.pm25 !== null ? `PM2.5 is ${airSnapshot.pm25} µg/m³. ` : '';
  const text = `SaansSaathi Clean-Air Report for ${airSnapshot.location}: CPCB AQI ${airSnapshot.aqi} (${airSnapshot.category}). ${pm25Part}Take action on your daily routine!`;
  if (navigator.share) {
    await navigator.share({ title: 'SaansSaathi Air Quality Action Plan', text, url: window.location.href }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text);
    alert('Air summary copied to clipboard!');
  }
}

export default function Home() {
  const airSnapshotRef = useRef<AirSnapshot | null>(null);
  const profileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { adviceData, adviceSource, isLoadingAdvice, fetchAdvice } = useAdvice();

  const onPrefChange = useCallback((updated: HouseholdProfile, currentLang: Language) => {
    if (airSnapshotRef.current) fetchAdvice(airSnapshotRef.current, updated, currentLang);
  }, [fetchAdvice]);

  const { lang, demoMode, profile, profileRef, langRef, isProfileOpen, setIsProfileOpen, handleSaveProfile, handleToggleLanguage, handleToggleDemo } = useProfile(onPrefChange);
  const t = translations[lang];
  const onAirLoaded = useCallback((snapshot: AirSnapshot) => fetchAdvice(snapshot, profileRef.current, langRef.current), [fetchAdvice, profileRef, langRef]);

  const citySearch = useCitySearch(t.locationDenied);
  const { airSnapshot, isLoadingAir, dataError, relativeTime, fetchAir } = useAirData(citySearch.selectedCity, demoMode, t, onAirLoaded);
  useEffect(() => { airSnapshotRef.current = airSnapshot; }, [airSnapshot]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <div inert={isProfileOpen ? true : undefined} className="flex-1 flex flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:p-3 focus:bg-indigo-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none">{t.skipLink}</a>
        {demoMode && <div role="alert" aria-live="assertive" className="bg-amber-700 text-white px-4 py-2 text-center text-xs sm:text-sm font-bold tracking-wide uppercase shadow-inner flex items-center justify-center gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" /><span>{t.demoBanner}</span></div>}
        <Navbar t={t} demoMode={demoMode} airSnapshot={airSnapshot} isLoadingAir={isLoadingAir} onToggleLanguage={handleToggleLanguage} onOpenProfile={() => setIsProfileOpen(true)} onToggleDemo={handleToggleDemo} profileButtonRef={profileTriggerRef} />
        <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          <CitySearch t={t} lang={lang} searchQuery={citySearch.searchQuery} searchResults={citySearch.searchResults} hasSearched={citySearch.hasSearched} selectedCity={citySearch.selectedCity} locationError={citySearch.locationError} onSearchChange={citySearch.setSearchQuery} onSelectResult={citySearch.handleSelectCity} onUseMyLocation={citySearch.handleUseMyLocation} />
          {airSnapshot && <ObservationProvenance snapshot={airSnapshot} t={t} relativeTime={relativeTime} />}
          <DashboardStatus isLoadingAir={isLoadingAir} airSnapshot={airSnapshot} dataError={dataError} onLoadDemo={() => fetchAir(citySearch.selectedCity.lat, citySearch.selectedCity.lon, citySearch.selectedCity.name, true)} />
          {airSnapshot && <DashboardView airSnapshot={airSnapshot} adviceData={adviceData} adviceSource={adviceSource} isLoadingAdvice={isLoadingAdvice} profile={profile} lang={lang} t={t} onShare={() => shareCleanAirSummary(airSnapshot)} />}
        </main>
        <AppFooter />
      </div>
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} profile={profile} onSave={handleSaveProfile} lang={lang} triggerRef={profileTriggerRef} />
    </div>
  );
}
