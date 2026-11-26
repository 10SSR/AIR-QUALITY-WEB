import { AirDataProvider } from './types';
import { AirSnapshot, HourlyForecast } from '@/types/air';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { fetchWithRetry } from './fetchWithRetry';

/**
 * OpenAQ v3 Provider
 * Requires OPENAQ_API_KEY. Skips gracefully if key is absent.
 */
export class OpenAQProvider implements AirDataProvider {
  name = 'OpenAQ v3';

  async getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    const apiKey = process.env.OPENAQ_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return null;
    }

    try {
      // Find nearest locations within 25km radius
      const locationsUrl = `https://api.openaq.org/v3/locations?coordinates=${lat},${lon}&radius=25000&limit=5`;
      const locRes = await fetchWithRetry(locationsUrl, {
        headers: { 'X-API-Key': apiKey },
        timeoutMs: 4000,
        retries: 1,
      });

      const locData = await locRes.json();
      const locations = locData?.results;

      if (!locations || locations.length === 0) {
        return null;
      }

      // Find first location with sensors
      const loc = locations[0];
      const locId = loc.id;
      const stationName = loc.name || `OpenAQ Station #${locId}`;

      // Fetch latest measurements for this location
      const latestUrl = `https://api.openaq.org/v3/locations/${locId}/latest`;
      const latestRes = await fetchWithRetry(latestUrl, {
        headers: { 'X-API-Key': apiKey },
        timeoutMs: 4000,
        retries: 1,
      });

      const latestData = await latestRes.json();
      const measurements = latestData?.results;

      if (!measurements || !Array.isArray(measurements)) {
        return null;
      }

      let pm25 = 0;
      let pm10 = 0;
      let observedAt = new Date().toISOString();

      for (const m of measurements) {
        const param = m.parameter?.name?.toLowerCase();
        if (param === 'pm25' || param === 'pm2.5') {
          pm25 = Math.round(Number(m.value) || 0);
          if (m.datetime?.utc) observedAt = m.datetime.utc;
        } else if (param === 'pm10') {
          pm10 = Math.round(Number(m.value) || 0);
          if (m.datetime?.utc) observedAt = m.datetime.utc;
        }
      }

      // If neither pollutant is present, skip
      if (pm25 <= 0 && pm10 <= 0) {
        return null;
      }

      const aqiResult = calculateIndianAQI(pm25, pm10);

      return {
        location: locationName || loc.name || `Station ${locId}`,
        lat: loc.coordinates?.latitude || lat,
        lon: loc.coordinates?.longitude || lon,
        pm25,
        pm10,
        aqi: aqiResult.aqi,
        category: aqiResult.category,
        dominantPollutant: aqiResult.dominantPollutant,
        source: `OpenAQ v3 (${stationName})`,
        stationName,
        observedAt,
        fetchedAt: new Date().toISOString(),
        forecastHourly: [], // OpenAQ is measurement only, OpenMeteo can enrich forecast if needed
      };
    } catch (error) {
      console.warn('[OpenAQProvider] Failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}
