'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { HouseholdProfile } from '@/types/advice';
import { Language } from '@/lib/i18n/translations';

export const DEFAULT_PROFILE: HouseholdProfile = {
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

function loadSavedPreferences(): { profile?: HouseholdProfile; demo?: boolean } {
  try {
    const savedProf = localStorage.getItem('saans_saathi_profile');
    const savedDemo = localStorage.getItem('saans_saathi_demo');
    return {
      profile: savedProf ? (JSON.parse(savedProf) as HouseholdProfile) : undefined,
      demo: savedDemo !== null ? savedDemo === 'true' : undefined,
    };
  } catch {
    return {};
  }
}

function saveToStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function useProfile(onPreferenceChange?: (profile: HouseholdProfile, lang: Language) => void) {
  const [lang, setLang] = useState<Language>('en');
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef(profile);
  const langRef = useRef(lang);

  useEffect(() => { profileRef.current = profile; langRef.current = lang; }, [profile, lang]);
  useEffect(() => {
    const saved = loadSavedPreferences();
    if (saved.profile) {
      setProfile(saved.profile); profileRef.current = saved.profile;
      if (saved.profile.language) { setLang(saved.profile.language); langRef.current = saved.profile.language; }
    }
    if (saved.demo !== undefined) setDemoMode(saved.demo);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const handleSaveProfile = useCallback((updated: HouseholdProfile) => {
    const withLang = { ...updated, language: langRef.current };
    setProfile(withLang); profileRef.current = withLang;
    saveToStorage('saans_saathi_profile', JSON.stringify(withLang));
    onPreferenceChange?.(withLang, langRef.current);
  }, [onPreferenceChange]);

  const handleToggleLanguage = useCallback(() => {
    const nextLang: Language = langRef.current === 'en' ? 'hi' : 'en';
    const updated = { ...profileRef.current, language: nextLang };
    setLang(nextLang); setProfile(updated); langRef.current = nextLang; profileRef.current = updated;
    saveToStorage('saans_saathi_profile', JSON.stringify(updated));
    onPreferenceChange?.(updated, nextLang);
  }, [onPreferenceChange]);

  const handleToggleDemo = useCallback(() => {
    setDemoMode((prev) => { const next = !prev; saveToStorage('saans_saathi_demo', String(next)); return next; });
  }, []);

  return { lang, demoMode, profile, profileRef, langRef, isProfileOpen, setIsProfileOpen, handleSaveProfile, handleToggleLanguage, handleToggleDemo };
}
