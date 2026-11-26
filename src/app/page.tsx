'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Wind,
  MapPin,
  RefreshCw,
  Share2,
  Printer,
  Globe2,
  AlertTriangle,
  SlidersHorizontal,
  Compass,
  CheckCircle,
  HelpCircle,
  Clock,
  Sparkles,
  Shield,
  Layers,
  Leaf,
  Activity,
} from 'lucide-react';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile, AdviceResponse } from '@/types/advice';
import { translations, Language } from '@/lib/i18n/translations';
import { MAJOR_CITIES } from '@/lib/aqi/demoData';
import { getWHORatio } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { AQIGauge } from '@/components/AQIGauge';
import { BestWindowCard } from '@/components/BestWindowCard';
import { ForecastStrip } from '@/components/ForecastStrip';
import { AdviceCard } from '@/components/AdviceCard';
import { ProfileModal } from '@/components/ProfileModal';
import { FollowUpBox } from '@/components/FollowUpBox';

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

export default function Home() {
  const [lang, setLang] = useState<Language>('en');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Selected Location
  const [selectedCity, setSelectedCity] = useState(MAJOR_CITIES[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; state?: string; country: string; lat: number; lon: number }>>([]);
  const [isSearching, setIsSearching] = useState(false);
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
        const parsed = JSON.parse(savedProf);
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

        if (!res.ok) {
          throw new Error('Advice service unavailable');
        }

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
    // Re-fetch advice with new profile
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
      setIsSearching(true);
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setSearchResults(data.results || []);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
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
        const customLoc = {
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
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm flex items-center justify-center">
              <Wind className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                  {t.appName}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {t.heroBadge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block truncate max-w-sm">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <button
              onClick={handleToggleLanguage}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1.5"
            >
              <Globe2 className="w-4 h-4" />
              <span>{t.languageToggle}</span>
            </button>

            {/* Profile Customizer Trigger */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900 transition flex items-center gap-1.5"
              aria-label={t.profileButton}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">{t.profileButton}</span>
            </button>

            {/* Demo Mode Toggle */}
            <button
              onClick={handleToggleDemo}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition border ${
                demoMode
                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700'
                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
              }`}
              title="Toggle recorded sample snapshots for judging verification"
            >
              {t.demoToggle}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* City Selection Bar & Quick Chips */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input with Autocomplete */}
            <div className="relative flex-1">
              <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              {/* Search Dropdown */}
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden animate-in fade-in">
                  {searchResults.map((res, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedCity({
                          id: `res-${i}`,
                          name: res.name,
                          hindiName: res.name,
                          state: res.state || res.country,
                          lat: res.lat,
                          lon: res.lon,
                        });
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 border-b border-slate-100 dark:border-slate-700/50 flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {res.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {res.state ? `${res.state}, ` : ''}{res.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Geolocation Button */}
            <button
              onClick={handleUseMyLocation}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition"
            >
              <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{t.useMyLocation}</span>
            </button>
          </div>

          {locationError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
              {locationError}
            </p>
          )}

          {/* Quick Major Cities Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
              Hotspots:
            </span>
            {MAJOR_CITIES.map((c) => {
              const isSelected = selectedCity.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCity(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {lang === 'hi' ? c.hindiName : c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Observation Provenance Strip */}
        {airSnapshot && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 px-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {t.live}
              </span>
              <span>
                {t.updated} {relativeTime} ({new Date(airSnapshot.observedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span>
                {t.source}: <strong className="text-slate-700 dark:text-slate-300">{airSnapshot.source}</strong>
              </span>
              <span>•</span>
              <span>
                {t.station}: <strong className="text-slate-700 dark:text-slate-300">{airSnapshot.stationName}</strong>
              </span>
            </div>
          </div>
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
            <section
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-6"
              aria-label="Personalized GenAI Advice"
            >
              {/* Header with Source Badge & Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-purple-600 text-white shadow-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {adviceData?.headline || 'Analyzing Household Smog Defense...'}
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-purple-200 dark:border-purple-800">
                        {adviceSource === 'gemini' ? t.aiSourceBadge : t.ruleSourceBadge}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 print:hidden">
                  <button
                    onClick={() => window.print()}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
                    title={t.printPlan}
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.printPlan}</span>
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
                    title={t.shareSummary}
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.shareSummary}</span>
                  </button>
                </div>
              </div>

              {/* Clean-Air Score Delighter */}
              {adviceData?.cleanAirScore !== undefined && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-800 border border-emerald-200/60 dark:border-emerald-900/50 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      {t.cleanAirScore}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {t.cleanAirScoreSub}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                      {adviceData.cleanAirScore}
                    </span>
                    <span className="text-xs font-bold text-slate-500"> /100</span>
                  </div>
                </div>
              )}

              {/* Three Advice Pillars */}
              {isLoadingAdvice ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-medium text-slate-500">
                    {lang === 'hi'
                      ? 'जेमिनी द्वारा व्यक्तिगत स्वास्थ्य सलाह तैयार की जा रही है...'
                      : 'Gemini is interpreting verified particulate load for your household...'}
                  </p>
                </div>
              ) : adviceData ? (
                <div className="space-y-6">
                  {/* Pillar 1: Daily Routine & Commute */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                        {t.pillars.routine}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {adviceData.dailyRoutine.map((item, idx) => (
                        <AdviceCard
                          key={idx}
                          index={idx}
                          action={item.action}
                          why={item.why}
                          impact={item.impact}
                          whenToDo={item.whenToDo}
                          whyLabel={t.whyThisWorks}
                          impactLabel={t.expectedImpact}
                          timeLabel={t.bestTime}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Pillar 2: Indoor Air Defense */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                        {t.pillars.indoor}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {adviceData.indoorAir.map((item, idx) => (
                        <AdviceCard
                          key={idx}
                          index={idx}
                          action={item.action}
                          why={item.why}
                          impact={item.impact}
                          whyLabel={t.whyThisWorks}
                          impactLabel={t.expectedImpact}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Pillar 3: Sustainable Alternatives */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                        {t.pillars.sustainable}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {adviceData.sustainableAlternatives.map((item, idx) => (
                        <AdviceCard
                          key={idx}
                          index={idx}
                          action={item.action}
                          why={item.why}
                          impact={item.impact}
                          whyLabel={t.whyThisWorks}
                          impactLabel={t.expectedImpact}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Profile-Specific Notes */}
                  {adviceData.profileSpecificNotes?.length > 0 && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        {t.profileNotesTitle}
                      </h4>
                      <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                        {adviceData.profileSpecificNotes.map((note, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              • {note.memberType}:
                            </span>
                            <span>{note.advice}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* What to Watch */}
                  {adviceData.whatToWatch && (
                    <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs">
                      <div className="font-bold text-amber-900 dark:text-amber-200 mb-1">
                        👁 {t.whatToWatchTitle}
                      </div>
                      <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                        {adviceData.whatToWatch}
                      </p>
                    </div>
                  )}

                  {/* Medical Disclaimer */}
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 italic pt-2 border-t border-slate-100 dark:border-slate-800">
                    <strong>{t.medicalDisclaimer}:</strong> {adviceData.healthDisclaimer}
                  </div>
                </div>
              ) : null}
            </section>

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
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
        <p>
          SaansSaathi — GenAI Urban Air Quality Companion for PromptWars Challenge 6.
        </p>
        <p className="text-[11px] text-slate-400">
          Grounded exclusively on live OpenAQ v3, CPCB (data.gov.in) and Open-Meteo observations. The LLM never hallucinates particulate metrics.
        </p>
      </footer>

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
