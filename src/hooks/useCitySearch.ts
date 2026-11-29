'use client';

import { useState, useEffect, useCallback } from 'react';
import { MAJOR_CITIES, DemoCity } from '@/lib/aqi/demoData';

export interface CitySearchResult {
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
}

async function fetchCityResults(query: string, signal: AbortSignal): Promise<CitySearchResult[]> {
  const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`, { signal });
  const data = await res.json();
  return data.results || [];
}

function createGpsCity(lat: number, lon: number): DemoCity {
  return {
    id: 'custom-loc',
    name: 'My Current Location',
    hindiName: 'मेरा वर्तमान स्थान',
    state: 'GPS Coordinates',
    lat,
    lon,
  };
}

export function useCitySearch(locationDeniedMessage: string) {
  const [selectedCity, setSelectedCity] = useState<DemoCity>(MAJOR_CITIES[0] as DemoCity);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CitySearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (searchQuery.trim().length < 2) { setSearchResults([]); setHasSearched(false); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSearchResults(await fetchCityResults(searchQuery, controller.signal));
        setHasSearched(true);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setSearchResults([]);
        setHasSearched(true);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [searchQuery]);

  const handleSelectCity = useCallback((city: DemoCity) => {
    setSelectedCity(city); setSearchQuery(''); setSearchResults([]); setHasSearched(false);
  }, []);

  const handleUseMyLocation = useCallback(() => {
    setLocationError(null);
    if (!navigator.geolocation) { setLocationError(locationDeniedMessage); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => setSelectedCity(createGpsCity(pos.coords.latitude, pos.coords.longitude)),
      () => setLocationError(locationDeniedMessage),
      { timeout: 8000 }
    );
  }, [locationDeniedMessage]);

  return { selectedCity, searchQuery, searchResults, hasSearched, locationError, setSearchQuery, handleSelectCity, handleUseMyLocation };
}
