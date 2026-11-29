'use client';

import { MapPin, Compass } from 'lucide-react';
import { MAJOR_CITIES, DemoCity } from '@/lib/aqi/demoData';
import { TranslationBundle, Language } from '@/lib/i18n/translations';

interface SearchResultItem {
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
}

interface CitySearchProps {
  t: TranslationBundle;
  lang: Language;
  searchQuery: string;
  searchResults: SearchResultItem[];
  hasSearched?: boolean;
  selectedCity: DemoCity;
  locationError: string | null;
  onSearchChange: (query: string) => void;
  onSelectResult: (city: DemoCity) => void;
  onUseMyLocation: () => void;
}

function SearchDropdown({ searchResults, hasSearched, searchQuery, lang, onSelectResult }: Pick<CitySearchProps, 'searchResults' | 'hasSearched' | 'searchQuery' | 'lang' | 'onSelectResult'>) {
  if (searchResults.length > 0) {
    return (
      <div className="absolute left-0 right-0 top-12 z-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden animate-in fade-in">
        {searchResults.map((res, i) => (
          <button
            key={`${res.name}-${res.lat}-${res.lon}-${i}`}
            onClick={() => onSelectResult({ id: `res-${i}`, name: res.name, hindiName: res.name, state: res.state ?? res.country, lat: res.lat, lon: res.lon })}
            className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 border-b border-slate-100 dark:border-slate-700/50 flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="font-semibold text-slate-800 dark:text-slate-100">{res.name}</span>
            <span className="text-xs text-slate-600 dark:text-slate-300">{res.state ? `${res.state}, ` : ''}{res.country}</span>
          </button>
        ))}
      </div>
    );
  }
  if (hasSearched && searchQuery.trim().length >= 2) {
    return (
      <div role="status" className="absolute left-0 right-0 top-12 z-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-300">
        {lang === 'hi' ? 'कोई भारतीय शहर नहीं मिला। कृपया किसी अन्य भारतीय शहर का नाम आज़माएँ।' : 'No Indian city found. Try searching another city in India.'}
      </div>
    );
  }
  return null;
}

function HotspotChips({ selectedCity, lang, onSelectResult }: Pick<CitySearchProps, 'selectedCity' | 'lang' | 'onSelectResult'>) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mr-1">
        Hotspots:
      </span>
      {MAJOR_CITIES.map((c) => {
        const isSelected = selectedCity.id === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onSelectResult(c)}
            aria-pressed={isSelected}
            lang={lang === 'hi' ? 'hi' : undefined}
            className={`px-3 py-1.5 min-h-[36px] sm:min-h-[32px] rounded-lg text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
  );
}

export function CitySearch(props: CitySearchProps) {
  const { t, searchQuery, locationError, onSearchChange, onUseMyLocation } = props;
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <label htmlFor="city-search-input" className="sr-only">{t.searchPlaceholder}</label>
          <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <input
            id="city-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
          <SearchDropdown {...props} />
        </div>
        <button
          onClick={onUseMyLocation}
          className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label={t.useMyLocation}
        >
          <Compass className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>{t.useMyLocation}</span>
        </button>
      </div>
      {locationError && <p className="text-xs text-rose-700 dark:text-rose-400 font-medium" role="alert">{locationError}</p>}
      <HotspotChips selectedCity={props.selectedCity} lang={props.lang} onSelectResult={props.onSelectResult} />
    </div>
  );
}
