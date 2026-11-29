import { AirDataProvider } from './types';
import { AirSnapshot } from '@/types/air';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { fetchWithRetry } from './fetchWithRetry';

export interface OpenAQLocation {
  id: number | string;
  name?: string;
  distance?: number;
  coordinates?: { latitude?: number; longitude?: number };
}

export interface OpenAQMeasurement {
  parameter?: { name?: string };
  value?: unknown;
  datetime?: { utc?: string };
}

function readMeasurementEntry(m: OpenAQMeasurement): { kind: 'pm25' | 'pm10'; value: number; utc?: string } | null {
  const param = m.parameter?.name?.toLowerCase();
  const val = Number(m.value);
  if (!Number.isFinite(val) || val <= 0) return null;
  if (param === 'pm25' || param === 'pm2.5') return { kind: 'pm25', value: Math.round(val), utc: m.datetime?.utc };
  if (param === 'pm10') return { kind: 'pm10', value: Math.round(val), utc: m.datetime?.utc };
  return null;
}

export function parseOpenAQMeasurements(measurements: OpenAQMeasurement[]): {
  pm25: number | null;
  pm10: number | null;
  observedAt: string;
} {
  let pm25: number | null = null;
  let pm10: number | null = null;
  let observedAt = new Date().toISOString();

  for (const m of measurements) {
    const entry = readMeasurementEntry(m);
    if (!entry) continue;
    if (entry.kind === 'pm25') pm25 = entry.value;
    else pm10 = entry.value;
    observedAt = entry.utc ?? observedAt;
  }
  return { pm25, pm10, observedAt };
}

function calcDistanceKm(distance?: number): number | undefined {
  return typeof distance === 'number' && Number.isFinite(distance) ? Number((distance / 1000).toFixed(1)) : undefined;
}

function resolveStationLocation(loc: OpenAQLocation, lat: number, lon: number, locationName?: string) {
  return {
    location: locationName ?? loc.name ?? `Station ${loc.id}`,
    lat: loc.coordinates?.latitude ?? lat,
    lon: loc.coordinates?.longitude ?? lon,
    stationName: loc.name ?? `OpenAQ Station #${loc.id}`,
  };
}

export function buildOpenAQSnapshot(
  loc: OpenAQLocation,
  lat: number,
  lon: number,
  measurements: OpenAQMeasurement[],
  locationName?: string
): AirSnapshot | null {
  const { pm25, pm10, observedAt } = parseOpenAQMeasurements(measurements);
  if (pm25 === null && pm10 === null) return null;
  const aqiResult = calculateIndianAQI(pm25 ?? 0, pm10 ?? 0);
  const meta = resolveStationLocation(loc, lat, lon, locationName);
  return {
    ...meta,
    pm25, pm10, aqi: aqiResult.aqi, category: aqiResult.category,
    dominantPollutant: aqiResult.dominantPollutant, dataType: 'measured',
    source: `OpenAQ v3 (${meta.stationName})`,
    distanceKm: calcDistanceKm(loc.distance), observedAt,
    fetchedAt: new Date().toISOString(), forecastHourly: [],
  };
}

/**
 * OpenAQ v3 Provider
 * Requires OPENAQ_API_KEY. Skips gracefully if key is absent.
 */
export class OpenAQProvider implements AirDataProvider {
  name = 'OpenAQ v3';

  async getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    const apiKey = process.env.OPENAQ_API_KEY?.trim();
    if (!apiKey) return null;

    try {
      const headers = { 'X-API-Key': apiKey };
      const locUrl = `https://api.openaq.org/v3/locations?coordinates=${lat},${lon}&radius=25000&limit=5`;
      const locData = await (await fetchWithRetry(locUrl, { headers, timeoutMs: 4000, retries: 1 })).json();
      const loc: OpenAQLocation | undefined = locData?.results?.[0];
      if (!loc) return null;

      const latestUrl = `https://api.openaq.org/v3/locations/${loc.id}/latest`;
      const latestData = await (await fetchWithRetry(latestUrl, { headers, timeoutMs: 4000, retries: 1 })).json();
      const measurements = latestData?.results;
      if (!Array.isArray(measurements)) return null;

      return buildOpenAQSnapshot(loc, lat, lon, measurements, locationName);
    } catch (error) {
      console.warn('[OpenAQProvider] Failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}
