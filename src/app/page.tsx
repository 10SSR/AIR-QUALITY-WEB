'use client';

import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';
import { translations, Language } from '@/lib/i18n/translations';
import { MAJOR_CITIES, DemoCity } from '@/lib/aqi/demoData';
import { getWHORatio } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { AQIGauge } from '@/components/AQIGauge';
import { BestWindowCard } from '@/components/BestWindowCard';
import { ForecastStrip } from '@/components/ForecastStrip';
import { ProfileModal } from '@/components/ProfileModal';
import { FollowUpBox } from '@/components/FollowUpBox';
import { Navbar } from '@/components/Navbar';
import { CitySearch } from '@/components/CitySearch';
import { ObservationProvenance } from '@/components/ObservationProvenance';
import { AdviceSection } from '@/components/AdviceSection';
import { AppFooter } from '@/components/AppFooter';

const DEFAULT_PROFILE: HouseholdProfile = {
  hasChildren: true,
  hasInfants: false,
  hasSeniors: true,
  hasPregnant: false,
  hasRespiratoryOrHeartCondition: false,
  isAthleteOrOutdoorWorker: false,
  isDailyCommuter: true,
  isStudent: false,
  commuteMode: 'metro',
  hasAirPurifier: true,
  purifierRoomSizeSqFt: 180,
  hasBalconyOrPlants: true,
  language: 'en',
};

/**
 * Main SaansSaathi Dashboard Page.
 */
export default function Home() {
  const [lang, setLang] = useState<Language>('en');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Selected Location
  const [selectedCity, setSelectedCity] = useState<DemoCity>(MAJOR_CITIES[0] as DemoCity);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; state?: string; country: string; lat: number; lon: number }>>([]);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Data States
  const [airSnapshot, setAirSnapshot] = useState<AirSnapshot | null>(null);
  const [adviceData, setAdviceData] = useState<AdviceResponse | null>(null);
  const [adviceSource, setAdviceSource] = useState<'gemini' | 'rule-based'>('gemini');
  const [isLoadingAir, setIsLoadingAir] = useState(true);
  const [isLoadingAdvice, setIsLoadingAdvice] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [relativeTime, setRelativeTime] = useState<string>('just now');

  const t = translations[lang];

  // Load saved profile & language preferences from localStorage
  useEffect(() => {
    try {
      const savedProf = localStorage.getItem('saans_saathi_profile');
      if (savedProf) {
        const parsed = JSON.parse(savedProf) as HouseholdProfile;
        setProfile(parsed);
        if (parsed.language) setLang(parsed.language);
      }
      const savedDemo = localStorage.getItem('saans_saathi_demo');
      if (savedDemo !== null) {
        setDemoMode(savedDemo === 'true');
      }
    } catch {
      // Ignore localStorage read errors in private browsing
    }
  }, []);

  // Fetch Advice
  const fetchAdvice = useCallback(
    async (snapshot: AirSnapshot, userProfile: HouseholdProfile, currentLang: Language) => {
      setIsLoadingAdvice(true);
      try {
        const res = await fetch('/api/advice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            airSnapshot: snapshot,
            profile: userProfile,
            language: currentLang,
          }),
        });

        if (!res.ok) throw new Error('Advice service unavailable');

        const result = await res.json();
        setAdviceData(result.advice);
        setAdviceSource(result.source);
      } catch (err) {
        console.warn('Advice generation failed, using client fallback:', err);
      } finally {
        setIsLoadingAdvice(false);
      }
    },
    []
  );

  const handleSaveProfile = (updated: HouseholdProfile) => {
    const withLang = { ...updated, language: lang };
    setProfile(withLang);
    try {
      localStorage.setItem('saans_saathi_profile', JSON.stringify(withLang));
    } catch {
      // Ignore
    }
    if (airSnapshot) {
      fetchAdvice(airSnapshot, withLang, lang);
    }
  };

  const handleToggleLanguage = () => {
    const nextLang: Language = lang === 'en' ? 'hi' : 'en';
    setLang(nextLang);
    const updated = { ...profile, language: nextLang };
    setProfile(updated);
    try {
      localStorage.setItem('saans_saathi_profile', JSON.stringify(updated));
    } catch {
      // Ignore
    }
    if (airSnapshot) {
      fetchAdvice(airSnapshot, updated, nextLang);
    }
  };

  // Fetch Air Data
  const fetchAir = useCallback(
    async (lat: number, lon: number, cityName: string, forceDemo = demoMode) => {
      setIsLoadingAir(true);
      setDataError(null);

      try {
        const res = await fetch(
          `/api/air?lat=${lat}&lon=${lon}&city=${encodeURIComponent(cityName)}&demo=${forceDemo}`
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to fetch air quality data');
        }

        const data: AirSnapshot = await res.json();
        setAirSnapshot(data);
        fetchAdvice(data, profile, lang);
      } catch (err) {
        console.error('Fetch air error:', err);
        setDataError(err instanceof Error ? err.message : 'Error fetching air quality data');
      } finally {
        setIsLoadingAir(false);
      }
    },
    [demoMode, profile, lang, fetchAdvice]
  );

  const handleToggleDemo = () => {
    const next = !demoMode;
    setDemoMode(next);
    try {
      localStorage.setItem('saans_saathi_demo', String(next));
    } catch {
      // Ignore
    }
  };

  // Initial fetch and city change
  useEffect(() => {
    fetchAir(selectedCity.lat, selectedCity.lon, selectedCity.name, demoMode);
  }, [selectedCity, demoMode, fetchAir]);

  // Relative time computation
  useEffect(() => {
    if (!airSnapshot) return;
    const updateTime = () => {
      const diffMin = Math.round((Date.now() - new Date(airSnapshot.observedAt).getTime()) / 60000);
      if (diffMin <= 1) setRelativeTime(t.justNow);
      else if (diffMin < 60) setRelativeTime(`${diffMin} ${t.minsAgo}`);
      else setRelativeTime(`${Math.floor(diffMin / 60)} ${t.hoursAgo}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, [airSnapshot, t]);

  // City Search Debounce
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setSearchResults(data.results || []);
      } catch {
        setSearchResults([]);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Geolocation
  const handleUseMyLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError(t.locationDenied);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const customLoc: DemoCity = {
          id: 'custom-loc',
          name: 'My Current Location',
          hindiName: 'मेरा वर्तमान स्थान',
          state: 'GPS Coordinates',
          lat: latitude,
          lon: longitude,
        };
        setSelectedCity(customLoc);
      },
      (err) => {
        console.warn('Geolocation denied:', err);
        setLocationError(t.locationDenied);
      },
      { timeout: 8000 }
    );
  };

  const handleShare = async () => {
    if (!airSnapshot) return;
    const text = `SaansSaathi Clean-Air Report for ${airSnapshot.location}: CPCB AQI ${airSnapshot.aqi} (${airSnapshot.category}). PM2.5 is ${airSnapshot.pm25} µg/m³. Take action on your daily routine!`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SaansSaathi Air Quality Action Plan',
          text,
          url: window.location.href,
        });
      } catch {
        // Ignored
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Air summary copied to clipboard!');
    }
  };

  const whoRatios = airSnapshot
    ? getWHORatio(airSnapshot.pm25, airSnapshot.pm10)
    : { pm25Formatted: '', pm10Formatted: '' };

  const bestWindow = airSnapshot ? findBestOutdoorWindow(airSnapshot.forecastHourly) : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:p-3 focus:bg-indigo-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none"
      >
        {t.skipLink}
      </a>

      {/* Demo Mode Persistent Banner */}
      {demoMode && (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-amber-600 text-amber-50 px-4 py-2 text-center text-xs sm:text-sm font-bold tracking-wide uppercase shadow-inner flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span>{t.demoBanner}</span>
        </div>
      )}

      {/* Navigation Header */}
      <Navbar
        t={t}
        demoMode={demoMode}
        onToggleLanguage={handleToggleLanguage}
        onOpenProfile={() => setIsProfileOpen(true)}
        onToggleDemo={handleToggleDemo}
      />

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* City Selection Bar & Quick Chips */}
        <CitySearch
          t={t}
          lang={lang}
          searchQuery={searchQuery}
          searchResults={searchResults}
          selectedCity={selectedCity}
          locationError={locationError}
          onSearchChange={setSearchQuery}
          onSelectResult={(city) => {
            setSelectedCity(city);
            setSearchQuery('');
            setSearchResults([]);
          }}
          onUseMyLocation={handleUseMyLocation}
        />

        {/* Observation Provenance Strip */}
        {airSnapshot && (
          <ObservationProvenance
            snapshot={airSnapshot}
            t={t}
            relativeTime={relativeTime}
          />
        )}

        {/* Loading State Skeleton */}
        {isLoadingAir && !airSnapshot && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 animate-pulse">
            <div className="w-16 h-16 mx-auto rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-6 w-48 mx-auto bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-72 mx-auto bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        )}

        {/* Error State */}
        {dataError && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-6 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
            <h3 className="text-base font-bold text-rose-900 dark:text-rose-200">
              Honest Data State: Verification Failed
            </h3>
            <p className="text-xs text-rose-700 dark:text-rose-300 max-w-md mx-auto">
              {dataError}
            </p>
            <button
              onClick={() => fetchAir(selectedCity.lat, selectedCity.lon, selectedCity.name, true)}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition"
            >
              Load Demo Snapshot
            </button>
          </div>
        )}

        {/* Main Dashboard Cards */}
        {airSnapshot && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Top Row: AQI Gauge */}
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

            {/* Best Window Card */}
            <BestWindowCard
              windowData={bestWindow}
              title={t.bestWindow}
              subtitle={t.bestWindowSub}
              lang={lang}
            />

            {/* 24-Hour Forecast Curve */}
            <ForecastStrip
              forecasts={airSnapshot.forecastHourly}
              title={t.hourlyForecast}
            />

            {/* GenAI Advice Section */}
            <AdviceSection
              adviceData={adviceData}
              adviceSource={adviceSource}
              isLoadingAdvice={isLoadingAdvice}
              lang={lang}
              t={t}
              onShare={handleShare}
            />

            {/* Grounded Follow-up Question Box */}
            <FollowUpBox
              airSnapshot={airSnapshot}
              profile={profile}
              lang={lang}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <AppFooter />

      {/* Profile Modal */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
        lang={lang}
      />
    </div>
  );
}
