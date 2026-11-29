import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryCache } from '@/lib/providers/cache';
import { fetchWithRetry } from '@/lib/providers/fetchWithRetry';
import { OpenAQProvider } from '@/lib/providers/openAQProvider';
import { CPCBDataProvider } from '@/lib/providers/cpcbProvider';
import { OpenMeteoProvider } from '@/lib/providers/openMeteoProvider';
import { AirQualityService } from '@/lib/providers';

describe('MemoryCache', () => {
  it('stores and retrieves cached data before TTL expires', () => {
    const cache = new MemoryCache(1); // 1 minute
    cache.set('test-key', { aqi: 150 });
    const cached = cache.get<{ aqi: number }>('test-key');
    expect(cached).toEqual({ aqi: 150 });
  });

  it('returns null on cache miss', () => {
    const cache = new MemoryCache(5);
    expect(cache.get('non-existent')).toBeNull();
  });

  it('evicts expired entries according to TTL', () => {
    const cache = new MemoryCache(-1); // Expired immediately
    cache.set('expired-key', { val: 'old' });
    expect(cache.get('expired-key')).toBeNull();
  });

  it('clears all cached entries on clear()', () => {
    const cache = new MemoryCache(10);
    cache.set('key1', 'val1');
    cache.clear();
    expect(cache.get('key1')).toBeNull();
  });
});

describe('fetchWithRetry', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('successfully returns on first attempt when response is ok', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'success' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const res = await fetchWithRetry('https://api.openaq.org/v3/locations', { retries: 1 });
    const data = await res.json();
    expect(data.status).toBe('success');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('retries on 500 server error and succeeds on subsequent try', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 502, statusText: 'Bad Gateway' })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ recovered: true }),
      });
    vi.stubGlobal('fetch', mockFetch);

    const res = await fetchWithRetry('https://api.openaq.org/v3/locations', { retries: 2, backoffMs: 10 });
    const data = await res.json();
    expect(data.recovered).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry 400 client error', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
    });
    vi.stubGlobal('fetch', mockFetch);

    await expect(fetchWithRetry('https://api.openaq.org/v3/locations', { retries: 2 })).rejects.toThrow(/HTTP Error 400/);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});

describe('Upstream Air Providers', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('OpenAQProvider returns null gracefully when OPENAQ_API_KEY is missing', async () => {
    delete process.env.OPENAQ_API_KEY;
    const provider = new OpenAQProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');
    expect(result).toBeNull();
  });

  it('CPCBDataProvider returns null gracefully when DATA_GOV_IN_API_KEY is missing', async () => {
    delete process.env.DATA_GOV_IN_API_KEY;
    const provider = new CPCBDataProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');
    expect(result).toBeNull();
  });

  it('OpenMeteoProvider parses real PM metrics and hourly forecast curve', async () => {
    const mockAqData = {
      current: {
        pm10: 120,
        pm2_5: 85,
        nitrogen_dioxide: 40,
        ozone: 25,
      },
      hourly: {
        time: ['2026-11-28T00:00:00Z', '2026-11-28T01:00:00Z'],
        pm2_5: [80, 85],
        pm10: [110, 120],
      },
    };

    const mockWeatherData = {
      current: {
        temperature_2m: 18.5,
        relative_humidity_2m: 75,
        wind_speed_10m: 6.2,
      },
    };

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => mockAqData })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => mockWeatherData });
    vi.stubGlobal('fetch', mockFetch);

    const provider = new OpenMeteoProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');

    expect(result).not.toBeNull();
    expect(result?.pm25).toBe(85);
    expect(result?.pm10).toBe(120);
    expect(result?.forecastHourly.length).toBe(2);
    expect(result?.weather?.temperatureC).toBe(19);
  });
});

describe('AirQualityService Integration', () => {
  it('serves demo data when forceDemo is enabled', async () => {
    const service = new AirQualityService();
    const result = await service.getAirSnapshot(28.61, 77.20, 'Delhi', true);
    expect(result.isDemo).toBe(true);
    expect(result.location).toContain('Delhi');
    expect(result.aqi).toBeGreaterThan(400);
  });

  it('falls back to default demo snapshot for unrecognized city in demo mode', async () => {
    const service = new AirQualityService();
    const result = await service.getAirSnapshot(12.34, 56.78, 'UnknownTown', true);
    expect(result.isDemo).toBe(true);
    expect(result.location).toBe('UnknownTown');
  });

  it('searches cities filtered to India and handles empty query', async () => {
    const service = new AirQualityService();
    expect(await service.searchCities('')).toEqual([]);

    const mockGeoData = {
      results: [
        { name: 'Delhi', country: 'United States', country_code: 'US', latitude: 42.27, longitude: -74.91 },
        { name: 'Noida', country: 'India', country_code: 'IN', latitude: 28.53, longitude: 77.39 },
      ],
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockGeoData,
    }));

    const searchRes = await service.searchCities('Noida');
    expect(searchRes.length).toBe(1);
    expect(searchRes[0]?.name).toBe('Noida');
    expect(searchRes[0]?.country).toBe('India');
  });
});

describe('CPCBDataProvider Honesty of Data', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv, DATA_GOV_IN_API_KEY: 'test-cpcb-key' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns null instead of fabricating numbers when both PM2.5 and PM10 are missing/zero/NaN', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        records: [
          { city: 'Delhi', station: 'Anand Vihar', pollutant_id: 'PM2.5', pollutant_avg: 'NA' },
          { city: 'Delhi', station: 'Anand Vihar', pollutant_id: 'PM10', pollutant_avg: '0' },
        ],
      }),
    }));

    const provider = new CPCBDataProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');
    expect(result).toBeNull();
  });

  it('returns null when no station matches the requested city instead of falling back to records[0]', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        records: [
          { city: 'Mumbai', station: 'BKC', pollutant_id: 'PM2.5', pollutant_avg: '90' },
        ],
      }),
    }));

    const provider = new CPCBDataProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');
    expect(result).toBeNull();
  });

  it('treats missing individual pollutant as null instead of fabricating 120/180', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        records: [
          { city: 'Delhi', station: 'Anand Vihar', pollutant_id: 'PM2.5', pollutant_avg: '150' },
        ],
      }),
    }));

    const provider = new CPCBDataProvider();
    const result = await provider.getAirQuality(28.61, 77.23, 'Delhi');
    expect(result).not.toBeNull();
    expect(result?.pm25).toBe(150);
    expect(result?.pm10).toBeNull();
    expect(result?.dataType).toBe('measured');
  });
});
