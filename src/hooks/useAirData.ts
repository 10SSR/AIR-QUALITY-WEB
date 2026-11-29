'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { AirSnapshot } from '@/types/air';
import { DemoCity } from '@/lib/aqi/demoData';
import { TranslationBundle } from '@/lib/i18n/translations';

function formatRelativeTime(observedAt: string, t: TranslationBundle): string {
  const diffMin = Math.round((Date.now() - new Date(observedAt).getTime()) / 60000);
  if (diffMin <= 1) return t.justNow;
  if (diffMin < 60) return `${diffMin} ${t.minsAgo}`;
  return `${Math.floor(diffMin / 60)} ${t.hoursAgo}`;
}

async function fetchAirFromApi(
  lat: number,
  lon: number,
  cityName: string,
  forceDemo: boolean,
  signal: AbortSignal
): Promise<AirSnapshot> {
  const res = await fetch(
    `/api/air?lat=${lat}&lon=${lon}&city=${encodeURIComponent(cityName)}&demo=${forceDemo}`,
    { signal }
  );
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || 'Failed to fetch air quality data');
  }
  return res.json();
}

export function useAirData(selectedCity: DemoCity, demoMode: boolean, t: TranslationBundle, onAirLoaded: (snapshot: AirSnapshot) => void) {
  const [airSnapshot, setAirSnapshot] = useState<AirSnapshot | null>(null);
  const [isLoadingAir, setIsLoadingAir] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [relativeTime, setRelativeTime] = useState<string>('just now');
  const onAirLoadedRef = useRef(onAirLoaded);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => { onAirLoadedRef.current = onAirLoaded; }, [onAirLoaded]);

  const fetchAir = useCallback(async (lat: number, lon: number, cityName: string, forceDemo: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++requestIdRef.current;
    setIsLoadingAir(true);
    setDataError(null);
    try {
      const data = await fetchAirFromApi(lat, lon, cityName, forceDemo, controller.signal);
      if (reqId !== requestIdRef.current) return;
      setAirSnapshot(data);
      onAirLoadedRef.current(data);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError' || reqId !== requestIdRef.current) return;
      setDataError(err instanceof Error ? err.message : 'Error fetching air quality data');
    } finally {
      if (reqId === requestIdRef.current) setIsLoadingAir(false);
    }
  }, []);

  useEffect(() => { fetchAir(selectedCity.lat, selectedCity.lon, selectedCity.name, demoMode); return () => abortRef.current?.abort(); }, [selectedCity, demoMode, fetchAir]);
  useEffect(() => {
    if (!airSnapshot) return;
    const update = () => setRelativeTime(formatRelativeTime(airSnapshot.observedAt, t));
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [airSnapshot, t]);

  return { airSnapshot, isLoadingAir, dataError, relativeTime, fetchAir };
}
