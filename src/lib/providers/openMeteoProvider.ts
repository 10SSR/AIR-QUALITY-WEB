import { AirDataProvider } from './types';
import { AirSnapshot, HourlyForecast, WeatherData } from '@/types/air';
import { calculateIndianAQI } from '@/lib/aqi/calculator';
import { fetchWithRetry } from './fetchWithRetry';

export interface OpenMeteoHourlyRaw {
  time?: string[];
  pm2_5?: Array<number | null>;
  pm10?: Array<number | null>;
}

export function parseHourlyForecast(hourly?: OpenMeteoHourlyRaw): HourlyForecast[] {
  if (!hourly || !Array.isArray(hourly.time)) return [];
  return hourly.time.slice(0, 48).map((time, i) => {
    const hPm25 = Math.round(Number(hourly.pm2_5?.[i]) || 0);
    const hPm10 = Math.round(Number(hourly.pm10?.[i]) || 0);
    const hAqi = calculateIndianAQI(hPm25, hPm10);
    return { time, pm25: hPm25, pm10: hPm10, aqi: hAqi.aqi, category: hAqi.category };
  });
}

export async function parseWeatherResponse(weatherRes: Response | null): Promise<WeatherData | undefined> {
  if (!weatherRes || !weatherRes.ok) return undefined;
  const wData = await weatherRes.json();
  const wCur = wData?.current;
  if (!wCur) return undefined;
  return {
    temperatureC: Math.round(Number(wCur.temperature_2m) || 20),
    relativeHumidity: Math.round(Number(wCur.relative_humidity_2m) || 50),
    windSpeedKmh: Math.round(Number(wCur.wind_speed_10m) || 10),
    weatherCode: wCur.weather_code,
  };
}

function buildOpenMeteoSnapshot(
  lat: number,
  lon: number,
  aqData: { current: { pm2_5: unknown; pm10?: unknown; time?: string }; hourly?: OpenMeteoHourlyRaw },
  weather: WeatherData | undefined,
  locationName?: string
): AirSnapshot {
  const pm25 = Math.round(Number(aqData.current.pm2_5) || 0);
  const pm10 = Math.round(Number(aqData.current.pm10) || 0);
  const aqiResult = calculateIndianAQI(pm25, pm10);
  return {
    location: locationName || `Grid (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`,
    lat,
    lon,
    pm25,
    pm10,
    aqi: aqiResult.aqi,
    category: aqiResult.category,
    dominantPollutant: aqiResult.dominantPollutant,
    dataType: 'modelled',
    source: 'Open-Meteo High-Resolution Air Quality (CAMS/ECMWF)',
    stationName: `Atmospheric Model Grid (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`,
    observedAt: aqData.current.time ? new Date(aqData.current.time).toISOString() : new Date().toISOString(),
    fetchedAt: new Date().toISOString(),
    forecastHourly: parseHourlyForecast(aqData.hourly),
    weather,
  };
}

/**
 * Open-Meteo Air Quality & Weather API
 * Free, no API key required, provides PM2.5, PM10, NO2, O3, and hourly forecast
 */
export class OpenMeteoProvider implements AirDataProvider {
  name = 'Open-Meteo Air Quality';

  async getAirQuality(lat: number, lon: number, locationName?: string): Promise<AirSnapshot | null> {
    try {
      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=pm10,pm2_5,nitrogen_dioxide,ozone&hourly=pm10,pm2_5&forecast_days=2&timezone=auto`;
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;

      const [aqRes, weatherRes] = await Promise.all([
        fetchWithRetry(aqUrl, { timeoutMs: 5000, retries: 2 }),
        fetchWithRetry(weatherUrl, { timeoutMs: 5000, retries: 1 }).catch(() => null),
      ]);

      const aqData = await aqRes.json();
      if (!aqData?.current || aqData.current.pm2_5 === undefined) return null;

      const weather = await parseWeatherResponse(weatherRes);
      return buildOpenMeteoSnapshot(lat, lon, aqData, weather, locationName);
    } catch (error) {
      console.warn('[OpenMeteoProvider] Failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }
}
