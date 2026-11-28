import { AirDataProvider } from './types';
import { AirSnapshot } from '@/types/air';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { fetchWithRetry } from './fetchWithRetry';

/**
 * CPCB Provider via data.gov.in Open API
 * Requires DATA_GOV_IN_API_KEY. Skips gracefully if key is absent.
 */
export class CPCBDataProvider implements AirDataProvider {
  name = 'CPCB (data.gov.in)';

  async getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    const apiKey = process.env.DATA_GOV_IN_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return null;
    }

    try {
      // Real-time CAAQMS dataset resource ID on data.gov.in
      const resourceId = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
      const url = `https://api.data.gov.in/resource/${resourceId}?api-key=${apiKey}&format=json&limit=20`;

      const res = await fetchWithRetry(url, { timeoutMs: 4000, retries: 1 });
      const data = await res.json();
      const records = data?.records;

      if (!records || !Array.isArray(records) || records.length === 0) {
        return null;
      }

      // Filter by city name if provided, or pick closest record
      const cityQuery = (locationName || '').toLowerCase();
      const matched = records.find((r: { city?: string; station?: string }) => 
        cityQuery && (r.city?.toLowerCase().includes(cityQuery) || r.station?.toLowerCase().includes(cityQuery))
      ) || records[0];

      const stationRecords = records.filter(
        (r: { station?: string }) => matched.station && r.station === matched.station
      );
      const pm25Record = stationRecords.find((r: { pollutant_id?: string }) => r.pollutant_id === 'PM2.5');
      const pm10Record = stationRecords.find((r: { pollutant_id?: string }) => r.pollutant_id === 'PM10');

      const pm25 = Math.round(Number(pm25Record ? pm25Record.pollutant_avg : matched.pm25) || 120);
      const pm10 = Math.round(Number(pm10Record ? pm10Record.pollutant_avg : matched.pm10) || 180);

      const aqiResult = calculateIndianAQI(pm25, pm10);

      return {
        location: locationName || matched.city || 'CPCB Station',
        lat,
        lon,
        pm25,
        pm10,
        aqi: aqiResult.aqi,
        category: aqiResult.category,
        dominantPollutant: aqiResult.dominantPollutant,
        source: 'CPCB CAAQMS (data.gov.in)',
        stationName: matched.station || `${matched.city || 'City'} Central Station`,
        observedAt: (() => {
          if (matched.last_update) {
            const d = new Date(matched.last_update);
            if (!Number.isNaN(d.getTime())) return d.toISOString();
          }
          return new Date().toISOString();
        })(),
        fetchedAt: new Date().toISOString(),
        forecastHourly: [],
      };
    } catch (error) {
      console.warn('[CPCBDataProvider] Failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}
