import { AirDataProvider, GeocodingResult } from './types';
import { AirSnapshot } from '@/types/air';
import { OpenMeteoProvider } from './openMeteoProvider';
import { OpenAQProvider } from './openAQProvider';
import { CPCBDataProvider } from './cpcbProvider';
import { DEMO_SNAPSHOTS } from '@/lib/aqi/demoData';
import { airCache } from './cache';
import { fetchWithRetry } from './fetchWithRetry';

export function resolveDemoSnapshot(lat: number, lon: number, locationName?: string): AirSnapshot {
  const cityKey = (locationName || '').toLowerCase().trim();
  const matched = Object.entries(DEMO_SNAPSHOTS).find(([k]) => cityKey.includes(k));
  if (matched) {
    return { ...matched[1], fetchedAt: new Date().toISOString(), isDemo: true };
  }
  const defaultSnapshot = DEMO_SNAPSHOTS['delhi'];
  if (!defaultSnapshot) throw new Error('Default demo snapshot is missing');
  return {
    ...defaultSnapshot,
    location: locationName || defaultSnapshot.location,
    lat,
    lon,
    fetchedAt: new Date().toISOString(),
    isDemo: true,
  };
}

function isValidReading(result: AirSnapshot | null): result is AirSnapshot {
  return Boolean(
    result && ((result.pm25 !== null && result.pm25 > 0) || (result.pm10 !== null && result.pm10 > 0))
  );
}

/**
 * Resilient Air Quality Service orchestrator
 * Provider Chain: OpenAQ v3 -> CPCB (data.gov.in) -> Open-Meteo Fallback
 */
export class AirQualityService {
  private providers: AirDataProvider[];
  private openMeteoFallback: OpenMeteoProvider;

  constructor() {
    this.openMeteoFallback = new OpenMeteoProvider();
    this.providers = [new OpenAQProvider(), new CPCBDataProvider(), this.openMeteoFallback];
  }

  async searchCities(query: string): Promise<GeocodingResult[]> {
    if (!query || query.trim().length < 2) return [];
    const cacheKey = `geo:${query.trim().toLowerCase()}`;
    const cached = airCache.get<GeocodingResult[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=10&language=en&format=json`;
      const data = await (await fetchWithRetry(url, { timeoutMs: 4000, retries: 1 })).json();
      if (!data?.results || !Array.isArray(data.results)) return [];

      const results: GeocodingResult[] = data.results
        .filter((r: { country_code?: string }) => r.country_code === 'IN')
        .map((r: { name: string; admin1?: string; country: string; latitude: number; longitude: number }) => ({
          name: r.name,
          state: r.admin1,
          country: r.country,
          lat: r.latitude,
          lon: r.longitude,
        }));

      airCache.set(cacheKey, results, 60 * 60 * 1000);
      return results;
    } catch (err) {
      console.warn('[AirQualityService] Geocoding failed:', err);
      return [];
    }
  }

  private async queryProviderChain(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    for (const provider of this.providers) {
      try {
        const result = await provider.getAirQuality(lat, lon, locationName);
        if (isValidReading(result)) return result;
      } catch (err) {
        console.warn(`[AirQualityService] Provider ${provider.name} failed:`, err);
      }
    }
    return null;
  }

  private async enrichWithForecast(snapshot: AirSnapshot, lat: number, lon: number, locationName?: string) {
    if (snapshot.forecastHourly && snapshot.forecastHourly.length > 0) return;
    try {
      const meteoData = await this.openMeteoFallback.getAirQuality(lat, lon, locationName);
      if (!meteoData) return;
      snapshot.forecastHourly = meteoData.forecastHourly;
      if (!snapshot.weather && meteoData.weather) snapshot.weather = meteoData.weather;
    } catch {
      // Forecast enrichment is best-effort
    }
  }

  async getAirSnapshot(lat: number, lon: number, locationName?: string, forceDemo = false): Promise<AirSnapshot> {
    if (forceDemo || process.env.DEMO_MODE === 'true') {
      return resolveDemoSnapshot(lat, lon, locationName);
    }

    const cacheKey = `aqi:${lat.toFixed(2)}:${lon.toFixed(2)}`;
    const cached = airCache.get<AirSnapshot>(cacheKey);
    if (cached) return cached;

    const snapshot = await this.queryProviderChain(lat, lon, locationName);
    if (!snapshot) {
      throw new Error(
        `Unable to retrieve live air quality data for ${locationName || `${lat}, ${lon}`}. All data providers are currently unreachable.`
      );
    }

    await this.enrichWithForecast(snapshot, lat, lon, locationName);
    airCache.set(cacheKey, snapshot);
    return snapshot;
  }
}

export const airQualityService = new AirQualityService();
