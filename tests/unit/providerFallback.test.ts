import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AirQualityService } from '@/lib/providers';
import { airCache } from '@/lib/providers/cache';

describe('DataProvider Resilient Fallback Chain', () => {
  let service: AirQualityService;

  beforeEach(() => {
    airCache.clear();
    service = new AirQualityService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serves instant demo snapshot when forceDemo is true', async () => {
    const snapshot = await service.getAirSnapshot(28.6139, 77.209, 'Delhi', true);
    expect(snapshot.isDemo).toBe(true);
    expect(snapshot.location).toContain('Delhi');
    expect(snapshot.aqi).toBeGreaterThan(300);
    expect(snapshot.forecastHourly.length).toBe(24);
  });

  it('falls back seamlessly to Open-Meteo when OpenAQ and CPCB keys are absent', async () => {
    // Mock global fetch to simulate Open-Meteo success
    const mockMeteoResponse = {
      current: {
        time: new Date().toISOString(),
        pm2_5: 110,
        pm10: 190,
      },
      hourly: {
        time: [new Date().toISOString(), new Date(Date.now() + 3600000).toISOString()],
        pm2_5: [105, 95],
        pm10: [180, 160],
      },
    };

    const mockWeatherResponse = {
      current: {
        temperature_2m: 19,
        relative_humidity_2m: 72,
        wind_speed_10m: 6.5,
      },
    };

    vi.spyOn(global, 'fetch').mockImplementation(async (url: any) => {
      const urlStr = String(url);
      if (urlStr.includes('air-quality-api')) {
        return new Response(JSON.stringify(mockMeteoResponse), { status: 200 });
      }
      if (urlStr.includes('forecast')) {
        return new Response(JSON.stringify(mockWeatherResponse), { status: 200 });
      }
      return new Response('Not Found', { status: 404 });
    });

    const snapshot = await service.getAirSnapshot(28.61, 77.2, 'Delhi Test', false);
    expect(snapshot).toBeDefined();
    expect(snapshot.pm25).toBe(110);
    expect(snapshot.pm10).toBe(190);
    expect(snapshot.source).toContain('Open-Meteo');
    expect(snapshot.forecastHourly.length).toBe(2);
    expect(snapshot.weather?.temperatureC).toBe(19);
  });
});
