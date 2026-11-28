import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OpenAQProvider } from '@/lib/providers/openAQProvider';
import { CPCBDataProvider } from '@/lib/providers/cpcbProvider';

describe('OpenAQ & CPCB Mocked Provider Payloads', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = {
      ...originalEnv,
      OPENAQ_API_KEY: 'test-openaq-key',
      DATA_GOV_IN_API_KEY: 'test-cpcb-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('OpenAQProvider parses nearest sensor data and computes Indian AQI', async () => {
    const mockLocations = {
      results: [
        {
          id: 12345,
          name: 'Delhi Anand Vihar DPCC',
        },
      ],
    };

    const mockLatestMeasurements = {
      results: [
        { parameter: { name: 'pm25' }, value: 240, datetime: { utc: '2026-11-28T08:00:00Z' } },
        { parameter: { name: 'pm10' }, value: 360, datetime: { utc: '2026-11-28T08:00:00Z' } },
      ],
    };

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => mockLocations })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => mockLatestMeasurements });

    vi.stubGlobal('fetch', mockFetch);

    const provider = new OpenAQProvider();
    const result = await provider.getAirQuality(28.64, 77.31, 'Delhi Anand Vihar');

    expect(result).not.toBeNull();
    expect(result?.pm25).toBe(240);
    expect(result?.pm10).toBe(360);
    expect(result?.stationName).toContain('Anand Vihar');
    expect(result?.source).toContain('OpenAQ v3');
    expect(result?.aqi).toBeGreaterThan(300);
  });

  it('CPCBDataProvider parses data.gov.in CAAQMS records and calculates NAQI', async () => {
    const mockCpcbResponse = {
      records: [
        {
          city: 'Delhi',
          station: 'Anand Vihar, Delhi - DPCC',
          pollutant_id: 'PM2.5',
          pollutant_avg: '280',
          last_update: '28-11-2026 08:00:00',
        },
        {
          city: 'Delhi',
          station: 'Anand Vihar, Delhi - DPCC',
          pollutant_id: 'PM10',
          pollutant_avg: '420',
          last_update: '28-11-2026 08:00:00',
        },
      ],
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockCpcbResponse,
    });
    vi.stubGlobal('fetch', mockFetch);

    const provider = new CPCBDataProvider();
    const result = await provider.getAirQuality(28.64, 77.31, 'Delhi');

    expect(result).not.toBeNull();
    expect(result?.pm25).toBe(280);
    expect(result?.pm10).toBe(420);
    expect(result?.stationName).toContain('Anand Vihar');
    expect(result?.source).toContain('CPCB');
    expect(result?.category).toBe('Severe');
  });
});
