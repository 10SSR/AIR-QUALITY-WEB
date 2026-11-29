import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { calculateIndianAQI, getAQICategory, getWHORatio } from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { DEMO_SNAPSHOTS } from '@/lib/aqi/demoData';
import { GeminiService } from '@/lib/advice/geminiService';
import { generateRuleBasedAdvice } from '@/lib/advice/ruleEngine';
import { OpenAQProvider, parseOpenAQMeasurements, buildOpenAQSnapshot } from '@/lib/providers/openAQProvider';
import { OpenMeteoProvider, parseHourlyForecast, parseWeatherResponse } from '@/lib/providers/openMeteoProvider';
import { CPCBDataProvider, findMatchingCpcbStation, parseCpcbPollutant } from '@/lib/providers/cpcbProvider';
import { AirQualityService } from '@/lib/providers';
import { fetchWithRetry } from '@/lib/providers/fetchWithRetry';
import { useCitySearch } from '@/hooks/useCitySearch';
import { AirSnapshot } from '@/types/air';
import { HouseholdProfile } from '@/types/advice';

const baseSnap: AirSnapshot = {
  location: 'Delhi',
  lat: 28.61,
  lon: 77.2,
  pm25: null,
  pm10: null,
  aqi: 120,
  category: 'Moderate',
  dominantPollutant: 'PM2.5',
  dataType: 'measured',
  source: 'CPCB',
  stationName: 'Station A',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [],
};

const baseProfile: HouseholdProfile = {
  hasChildren: false,
  hasInfants: false,
  hasSeniors: false,
  hasPregnant: false,
  hasRespiratoryOrHeartCondition: false,
  isAthleteOrOutdoorWorker: false,
  isDailyCommuter: false,
  isStudent: false,
  commuteMode: 'metro',
  hasAirPurifier: true,
  purifierRoomSizeSqFt: 150,
  hasBalconyOrPlants: false,
  language: 'en',
};

describe('Domain Branches - AQI, Advice, Providers & Hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('covers AQI categories, WHO ratios, and demo snapshots', () => {
    expect(getAQICategory(30)).toBe('Good');
    expect(getAQICategory(80)).toBe('Satisfactory');
    expect(getAQICategory(150)).toBe('Moderate');
    expect(getAQICategory(250)).toBe('Poor');
    expect(getAQICategory(350)).toBe('Very Poor');
    expect(getAQICategory(450)).toBe('Severe');
    expect(calculateIndianAQI(30, 120).dominantPollutant).toBe('PM10');
    expect(getWHORatio(0, 0).pm25Ratio).toBe(0);
    expect(DEMO_SNAPSHOTS['mumbai']?.forecastHourly.length).toBe(24);
    expect(findBestOutdoorWindow([
      { time: '2026-11-28T10:00:00Z', pm25: 10, pm10: 20, aqi: 30, category: 'Good' },
      { time: '2026-11-28T11:00:00Z', pm25: 15, pm10: 25, aqi: 40, category: 'Good' },
    ])?.avgAqi).toBe(35);
  });

  it('covers GeminiService Hindi fallbacks and ruleEngine moderate/good branches', async () => {
    delete process.env.GEMINI_API_KEY;
    const gs = new GeminiService();
    const hiFollow = await gs.answerFollowUp('Q?', baseSnap, baseProfile, 'hi');
    expect(hiFollow.groundingFact).toContain('not reported');
    const enFollow = await gs.answerFollowUp('Q?', { ...baseSnap, pm25: 50 }, baseProfile, 'en');
    expect(enFollow.groundingFact).toContain('50 µg/m³');

    expect(generateRuleBasedAdvice({ ...baseSnap, aqi: 150 }, baseProfile, 'hi').riskLevel).toBe('Moderate');
    expect(generateRuleBasedAdvice({ ...baseSnap, aqi: 40 }, baseProfile, 'en').riskLevel).toBe('Low');
    expect(generateRuleBasedAdvice({ ...baseSnap, aqi: 350 }, baseProfile, 'hi').riskLevel).toBe('Severe');
  });

  it('covers OpenAQ, CPCB, OpenMeteo helpers, and AirQualityService chain', async () => {
    expect(parseOpenAQMeasurements([{ parameter: { name: 'co' }, value: 1 }, { parameter: { name: 'pm10' }, value: -1 }]).pm25).toBeNull();
    expect(buildOpenAQSnapshot({ id: 1 }, 28, 77, [])).toBeNull();
    expect(buildOpenAQSnapshot({ id: 1, distance: 1500 }, 28, 77, [{ parameter: { name: 'pm10' }, value: 80 }])?.distanceKm).toBe(1.5);

    expect(parseCpcbPollutant(undefined)).toBeNull();
    expect(parseCpcbPollutant('NaN')).toBeNull();
    expect(findMatchingCpcbStation([{ latitude: '28.6', longitude: '77.2' }], 28.6, 77.2)).toBeDefined();

    expect(parseHourlyForecast(undefined)).toEqual([]);
    expect(await parseWeatherResponse(null)).toBeUndefined();
    expect(await parseWeatherResponse(new Response(JSON.stringify({}), { status: 200 }))).toBeUndefined();

    process.env.OPENAQ_API_KEY = 'oaq-key';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ results: [] }), { status: 200 })));
    expect(await new OpenAQProvider().getAirQuality(28.6, 77.2)).toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce('non-error-string'));
    await expect(fetchWithRetry('https://api.openaq.org/v3/locations', { retries: 0 })).rejects.toThrow(/Failed to fetch/);

    process.env.DATA_GOV_IN_API_KEY = 'cpcb-key';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('cpcb network')));
    expect(await new CPCBDataProvider().getAirQuality(28.6, 77.2, 'Delhi')).toBeNull();

    const svc = new AirQualityService();
    vi.spyOn(svc as unknown as { queryProviderChain: () => Promise<AirSnapshot | null> }, 'queryProviderChain').mockResolvedValueOnce(null);
    await expect(svc.getAirSnapshot(12.34, 56.78, 'TestCity', false)).rejects.toThrow(/Unable to retrieve/);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ current: {} }), { status: 200 })));
    expect(await new OpenMeteoProvider().getAirQuality(28.6, 77.2)).toBeNull();
  });

  it('covers useCitySearch debounced search and geolocation branches', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ results: [{ name: 'Pune', country: 'India', lat: 18.5, lon: 73.8 }] }), { status: 200 })));

    const { result } = renderHook(() => useCitySearch('Denied'));
    act(() => result.current.setSearchQuery('Pu'));
    await act(async () => { vi.advanceTimersByTime(400); });
    expect(result.current.hasSearched).toBe(true);
    expect(result.current.searchResults).toHaveLength(1);

    act(() => result.current.handleSelectCity({ id: 'pune', name: 'Pune', hindiName: 'पुणे', state: 'MH', lat: 18.5, lon: 73.8 }));
    expect(result.current.selectedCity.name).toBe('Pune');

    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (ok: (p: GeolocationPosition) => void) =>
          ok({ coords: { latitude: 19.07, longitude: 72.87 } } as GeolocationPosition),
      },
      configurable: true,
    });
    act(() => result.current.handleUseMyLocation());
    expect(result.current.selectedCity.id).toBe('custom-loc');

    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
    act(() => result.current.handleUseMyLocation());
    expect(result.current.locationError).toBe('Denied');
  });

  it('covers AirQualityService cache hit, forecast enrichment, and OpenAQ error branches', async () => {
    const svc = new AirQualityService();
    process.env.DEMO_MODE = 'true';
    const demoSnap = await svc.getAirSnapshot(28.6, 77.2, 'Delhi');
    expect(demoSnap.isDemo).toBe(true);
    delete process.env.DEMO_MODE;

    // Mock OpenAQ returning measurement with empty forecast -> enriches from OpenMeteo
    const measuredSnap: AirSnapshot = { ...baseSnap, pm25: 110, aqi: 267, category: 'Poor', forecastHourly: [] };
    const enrichedForecast = [{ time: '2026-11-28T12:00:00Z', pm25: 90, pm10: 150, aqi: 200, category: 'Moderate' as const }];
    const chainSpy = vi.spyOn(svc as unknown as { queryProviderChain: () => Promise<AirSnapshot | null> }, 'queryProviderChain')
      .mockResolvedValueOnce(measuredSnap);
    vi.spyOn((svc as unknown as { openMeteoFallback: OpenMeteoProvider }).openMeteoFallback, 'getAirQuality')
      .mockResolvedValueOnce({ ...baseSnap, dataType: 'modelled', forecastHourly: enrichedForecast, weather: { temperatureC: 22, relativeHumidity: 50, windSpeedKmh: 8 } });

    const first = await svc.getAirSnapshot(11.11, 22.22, 'EnrichCity', false);
    expect(first.forecastHourly).toHaveLength(1);
    expect(first.weather?.temperatureC).toBe(22);

    // Second call hits 10m cache
    const second = await svc.getAirSnapshot(11.11, 22.22, 'EnrichCity', false);
    expect(second).toBe(first);
    expect(chainSpy).toHaveBeenCalledTimes(1);

    // searchCities error catch
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('geo fail')));
    expect(await svc.searchCities('Mumbai')).toEqual([]);

    // OpenAQ non-array latest results & network failure
    process.env.OPENAQ_API_KEY = 'oaq-key';
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [{ id: 9, name: 'St9' }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: null }), { status: 200 }))
    );
    expect(await new OpenAQProvider().getAirQuality(28.6, 77.2)).toBeNull();

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('oaq down')));
    expect(await new OpenAQProvider().getAirQuality(28.6, 77.2)).toBeNull();
  });

  it('covers AdviceSection loading/Hindi, Navbar loading/demo/modelled, and GeminiService Hindi catch', async () => {
    const React = await import('react');
    const { render } = await import('@testing-library/react');
    const { AdviceSection } = await import('@/components/AdviceSection');
    const { Navbar } = await import('@/components/Navbar');
    const { translations } = await import('@/lib/i18n/translations');

    const { rerender } = render(
      React.createElement(AdviceSection, { adviceData: null, adviceSource: 'rule-based', isLoadingAdvice: true, lang: 'hi', t: translations.hi, onShare: vi.fn() })
    );
    expect(document.body.textContent).toContain('जेमिनी');

    rerender(
      React.createElement(Navbar, { t: translations.en, demoMode: true, airSnapshot: null, isLoadingAir: true, onToggleLanguage: vi.fn(), onOpenProfile: vi.fn(), onToggleDemo: vi.fn() })
    );
    expect(document.body.textContent).toContain('Checking air quality');

    rerender(
      React.createElement(Navbar, { t: translations.en, demoMode: true, airSnapshot: { ...baseSnap, isDemo: true }, isLoadingAir: false, onToggleLanguage: vi.fn(), onOpenProfile: vi.fn(), onToggleDemo: vi.fn() })
    );
    expect(document.body.textContent).toContain('Sample Data (Demo)');

    rerender(
      React.createElement(Navbar, { t: translations.en, demoMode: false, airSnapshot: { ...baseSnap, dataType: 'modelled' }, isLoadingAir: false, onToggleLanguage: vi.fn(), onOpenProfile: vi.fn(), onToggleDemo: vi.fn() })
    );
    expect(document.body.textContent).toContain('Modelled Estimate');

    // GeminiService answerFollowUp Hindi catch fallback
    process.env.GEMINI_API_KEY = 'bad-key';
    const gs = new GeminiService();
    const res = await gs.answerFollowUp('Q?', baseSnap, baseProfile, 'hi');
    expect(res.answer).toContain('120');
  });
});
