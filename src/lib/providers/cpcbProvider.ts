import { AirDataProvider } from './types';
import { AirSnapshot } from '@/types/air';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { fetchWithRetry } from './fetchWithRetry';

export interface CpcbRecord {
  city?: string;
  station?: string;
  latitude?: string | number;
  longitude?: string | number;
  pollutant_id?: string;
  pollutant_avg?: unknown;
  pm25?: unknown;
  pm10?: unknown;
  last_update?: string;
}

export function parseCpcbPollutant(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

export function findMatchingCpcbStation(
  records: CpcbRecord[],
  lat: number,
  lon: number,
  locationName?: string
): CpcbRecord | undefined {
  const cityQuery = (locationName || '').trim().toLowerCase();
  return records.find((r) => {
    if (cityQuery) {
      return Boolean(
        r.city?.toLowerCase().includes(cityQuery) || r.station?.toLowerCase().includes(cityQuery)
      );
    }
    const rLat = Number(r.latitude);
    const rLon = Number(r.longitude);
    return Number.isFinite(rLat) && Number.isFinite(rLon) && Math.abs(rLat - lat) <= 0.5 && Math.abs(rLon - lon) <= 0.5;
  });
}

function parseObservedAt(lastUpdate?: string): string {
  if (lastUpdate) {
    const d = new Date(lastUpdate);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

function extractPollutants(records: CpcbRecord[], matched: CpcbRecord) {
  const stationRecords = records.filter((r) => matched.station && r.station === matched.station);
  const pm25Record = stationRecords.find((r) => r.pollutant_id === 'PM2.5');
  const pm10Record = stationRecords.find((r) => r.pollutant_id === 'PM10');
  return {
    pm25: parseCpcbPollutant(pm25Record ? pm25Record.pollutant_avg : matched.pm25),
    pm10: parseCpcbPollutant(pm10Record ? pm10Record.pollutant_avg : matched.pm10),
  };
}

function buildCpcbSnapshot(
  matched: CpcbRecord,
  pm25: number | null,
  pm10: number | null,
  lat: number,
  lon: number,
  locationName?: string
): AirSnapshot {
  const aqiResult = calculateIndianAQI(pm25 ?? 0, pm10 ?? 0);
  return {
    location: locationName || matched.city || 'CPCB Station',
    lat,
    lon,
    pm25,
    pm10,
    aqi: aqiResult.aqi,
    category: aqiResult.category,
    dominantPollutant: aqiResult.dominantPollutant,
    dataType: 'measured',
    source: 'CPCB CAAQMS (data.gov.in)',
    stationName: matched.station || `${matched.city || 'City'} Central Station`,
    observedAt: parseObservedAt(matched.last_update),
    fetchedAt: new Date().toISOString(),
    forecastHourly: [],
  };
}

/**
 * CPCB Provider via data.gov.in Open API
 * Requires DATA_GOV_IN_API_KEY. Skips gracefully if key is absent.
 */
export class CPCBDataProvider implements AirDataProvider {
  name = 'CPCB (data.gov.in)';

  async getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    const apiKey = process.env.DATA_GOV_IN_API_KEY?.trim();
    if (!apiKey) return null;
    try {
      const url = `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=${apiKey}&format=json&limit=20`;
      const data = await (await fetchWithRetry(url, { timeoutMs: 4000, retries: 1 })).json();
      const records: CpcbRecord[] = Array.isArray(data?.records) ? data.records : [];
      const matched = findMatchingCpcbStation(records, lat, lon, locationName);
      if (!matched) return null;

      const { pm25, pm10 } = extractPollutants(records, matched);
      return pm25 === null && pm10 === null ? null : buildCpcbSnapshot(matched, pm25, pm10, lat, lon, locationName);
    } catch (error) {
      console.warn('[CPCBDataProvider] Failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}
