import { AirDataProvider, GeocodingResult } from './types';
import { OpenAQProvider } from './openAQProvider';
import { CPCBDataProvider } from './cpcbProvider';
import { OpenMeteoProvider } from './openMeteoProvider';
import { airCache } from './cache';
import { DEMO_SNAPSHOTS } from '@/lib/aqi/demoData';
import { AirSnapshot } from '@/types/air';
import { fetchWithRetry } from './fetchWithRetry';

export class AirQualityService {
  private providers: AirDataProvider[];
  private openMeteoFallback: OpenMeteoProvider;

  constructor() {
    this.openMeteoFallback = new OpenMeteoProvider();
    // Chain priority: 1. OpenAQ v3 -> 2. CPCB data.gov.in -> 3. Open-Meteo
    this.providers = [
      new OpenAQProvider(),
      new CPCBDataProvider(),
      this.openMeteoFallback,
    ];
  }

  /**
   * Geocoding using Open-Meteo Geocoding API
   */
  async searchCities(query: string): Promise<GeocodingResult[]> {
    if (!query || query.trim().length < 2) return [];

    const cacheKey = `geo:${query.trim().toLowerCase()}`;
    const cached = airCache.get<GeocodingResult[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query.trim()
      )}&count=6&language=en&format=json`;

      const res = await fetchWithRetry(url, { timeoutMs: 4000, retries: 1 });
      const data = await res.json();

      if (!data?.results || !Array.isArray(data.results)) {
        return [];
      }

      const results: GeocodingResult[] = data.results.map((r: { name: string; admin1?: string; country: string; latitude: number; longitude: number }) => ({
        name: r.name,
        state: r.admin1,
        country: r.country,
        lat: r.latitude,
        lon: r.longitude,
      }));

      airCache.set(cacheKey, results, 60 * 60 * 1000); // 1 hour TTL for geocoding
      return results;
    } catch (err) {
      console.warn('[AirQualityService] Geocoding failed:', err);
      return [];
    }
  }

  /**
   * Fetch live AirSnapshot with resilient fallback chain & in-memory cache
   */
  async getAirSnapshot(
    lat: number,
    lon: number,
    locationName?: string,
    forceDemo = false
  ): Promise<AirSnapshot> {
    // Check Demo Mode
    const isDemo = forceDemo || process.env.DEMO_MODE === 'true';
    if (isDemo) {
      const cityKey = (locationName || '').toLowerCase().trim();
      const matched = Object.entries(DEMO_SNAPSHOTS).find(([k]) => cityKey.includes(k));
      if (matched) {
        return {
          ...matched[1],
          fetchedAt: new Date().toISOString(),
          isDemo: true,
        };
      }
      const defaultSnapshot = DEMO_SNAPSHOTS['delhi'];
      if (!defaultSnapshot) {
        throw new Error('Default demo snapshot is missing');
      }
      return {
        ...defaultSnapshot,
        location: locationName || defaultSnapshot.location,
        lat,
        lon,
        fetchedAt: new Date().toISOString(),
        isDemo: true,
      };
    }

    // Cache Check
    const cacheKey = `aqi:${lat.toFixed(2)}:${lon.toFixed(2)}`;
    const cached = airCache.get<AirSnapshot>(cacheKey);
    if (cached) {
      return cached;
    }

    let snapshot: AirSnapshot | null = null;
    let successfulProviderName = '';

    // Step through providers in order
    for (const provider of this.providers) {
      try {
        const result = await provider.getAirQuality(lat, lon, locationName);
        if (result && (result.pm25 > 0 || result.pm10 > 0)) {
          snapshot = result;
          successfulProviderName = provider.name;
          if (process.env.NODE_ENV === 'development') {
            console.info(`[AirQualityService] Successfully retrieved data from ${successfulProviderName}`);
          }
          break;
        }
      } catch (err) {
        console.warn(`[AirQualityService] Provider ${provider.name} failed:`, err);
      }
    }

    // If OpenAQ or CPCB succeeded but didn't have forecast, enrich with Open-Meteo forecast
    if (snapshot && (!snapshot.forecastHourly || snapshot.forecastHourly.length === 0)) {
      try {
        const meteoData = await this.openMeteoFallback.getAirQuality(lat, lon, locationName);
        if (meteoData) {
          snapshot.forecastHourly = meteoData.forecastHourly;
          if (!snapshot.weather && meteoData.weather) {
            snapshot.weather = meteoData.weather;
          }
        }
      } catch {
        // Forecast enrichment is best-effort
      }
    }

    if (!snapshot) {
      throw new Error(
        `Unable to retrieve live air quality data for ${locationName || `${lat}, ${lon}`}. All data providers are currently unreachable.`
      );
    }

    // Cache the snapshot
    airCache.set(cacheKey, snapshot);
    return snapshot;
  }
}

export const airQualityService = new AirQualityService();
