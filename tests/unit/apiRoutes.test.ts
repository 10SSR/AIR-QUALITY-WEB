import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getAir } from '@/app/api/air/route';
import { POST as postAdvice } from '@/app/api/advice/route';
import { POST as postAsk } from '@/app/api/ask/route';
import { GET as getCities } from '@/app/api/cities/route';
import { fetchWithRetry } from '@/lib/providers/fetchWithRetry';
import { airQualityService } from '@/lib/providers';
import { geminiService } from '@/lib/advice/geminiService';
import { ValidationError } from '@/lib/errors/AppError';

const validSnapshot = {
  location: 'Delhi',
  lat: 28.61,
  lon: 77.2,
  pm25: 10,
  pm10: 20,
  aqi: 10,
  category: 'Good' as const,
  dominantPollutant: 'PM2.5' as const,
  dataType: 'measured' as const,
  source: 'ClientSpoof',
  stationName: 'FakeStation',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [],
  isDemo: false,
};

const validProfile = {
  hasChildren: true,
  hasInfants: false,
  hasSeniors: false,
  hasPregnant: false,
  hasRespiratoryOrHeartCondition: false,
  isAthleteOrOutdoorWorker: false,
  isDailyCommuter: true,
  isStudent: false,
  commuteMode: 'metro' as const,
  hasAirPurifier: true,
  purifierRoomSizeSqFt: 180,
  hasBalconyOrPlants: true,
  language: 'en' as const,
};

describe('SSRF Protection & Key Redaction in fetchWithRetry', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects disallowed origins and invalid URLs with ValidationError', async () => {
    await expect(fetchWithRetry('https://evil.example.com/data')).rejects.toThrow(ValidationError);
    await expect(fetchWithRetry('http://169.254.169.254/latest/meta-data')).rejects.toThrow(/Disallowed upstream origin/);
    await expect(fetchWithRetry('not-a-valid-url')).rejects.toThrow(ValidationError);
  });

  it('redacts api-key query parameters from error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED https://api.data.gov.in/resource/1?api-key=SUPERSECRETKEY123&format=json'))
    );
    await expect(
      fetchWithRetry('https://api.data.gov.in/resource/1?api-key=SUPERSECRETKEY123&format=json', { retries: 0 })
    ).rejects.toThrow(/api-key=\[REDACTED\]/);
  });

  it('redacts query string on HTTP 4xx/5xx and timeout errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 403, statusText: 'Forbidden' }))
    );
    await expect(
      fetchWithRetry('https://api.data.gov.in/resource/1?api-key=SECRET456', { retries: 0 })
    ).rejects.not.toThrow(/SECRET456/);
  });
});

describe('Next.js API Route Handlers - Security, Validation & Rate Limiting', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/air returns 400 for invalid coords and 200 for demo=true', async () => {
    const badRes = await getAir(new NextRequest('http://localhost:3000/api/air?city=Delhi'));
    expect(badRes.status).toBe(400);

    const outOfRange = await getAir(new NextRequest('http://localhost:3000/api/air?lat=999&lon=77'));
    expect(outOfRange.status).toBe(400);

    const demoRes = await getAir(new NextRequest('http://localhost:3000/api/air?lat=28.61&lon=77.20&city=Delhi&demo=true'));
    expect(demoRes.status).toBe(200);
    expect((await demoRes.json()).isDemo).toBe(true);
  });

  it('GET /api/air returns 502 ProviderError when AirQualityService throws', async () => {
    vi.spyOn(airQualityService, 'getAirSnapshot').mockRejectedValueOnce(new Error('All providers down'));
    const res = await getAir(new NextRequest('http://localhost:3000/api/air?lat=28.61&lon=77.20&city=Delhi'));
    expect(res.status).toBe(502);
  });

  it('GET /api/cities handles short queries, valid queries, and errors', async () => {
    const shortRes = await getCities(new NextRequest('http://localhost:3000/api/cities?q=d'));
    expect(shortRes.status).toBe(200);
    expect((await shortRes.json()).results).toEqual([]);

    vi.spyOn(airQualityService, 'searchCities').mockResolvedValueOnce([
      { name: 'Delhi', state: 'Delhi', country: 'India', lat: 28.6, lon: 77.2 },
    ]);
    const okRes = await getCities(new NextRequest('http://localhost:3000/api/cities?q=Delhi'));
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).results).toHaveLength(1);

    vi.spyOn(airQualityService, 'searchCities').mockRejectedValueOnce(new Error('Geo error'));
    const errRes = await getCities(new NextRequest('http://localhost:3000/api/cities?q=Delhi'));
    expect(errRes.status).toBe(500);
  });

  it('POST /api/advice returns 400 on invalid schema/JSON and 413 on oversized body', async () => {
    const badSchema = await postAdvice(new NextRequest('http://localhost:3000/api/advice', {
      method: 'POST',
      body: JSON.stringify({ invalid: true }),
    }));
    expect(badSchema.status).toBe(400);

    const badJson = await postAdvice(new NextRequest('http://localhost:3000/api/advice', {
      method: 'POST',
      body: '{not-json',
    }));
    expect(badJson.status).toBe(400);

    const oversized = await postAdvice(new NextRequest('http://localhost:3000/api/advice', {
      method: 'POST',
      body: 'x'.repeat(70_000),
    }));
    expect(oversized.status).toBe(413);
  });

  it('POST /api/advice ignores client-sent fake AQI and resolves snapshot server-side', async () => {
    const serverSnapshot = { ...validSnapshot, aqi: 418, pm25: 285, category: 'Severe' as const, source: 'CPCB' };
    const getSnapSpy = vi.spyOn(airQualityService, 'getAirSnapshot').mockResolvedValueOnce(serverSnapshot);
    const adviceSpy = vi.spyOn(geminiService, 'getPersonalizedAdvice').mockResolvedValueOnce({
      advice: {
        headline: 'Severe air',
        riskLevel: 'Severe',
        dailyRoutine: [],
        indoorAir: [],
        sustainableAlternatives: [],
        profileSpecificNotes: [],
        whatToWatch: 'Wind',
        healthDisclaimer: 'Not medical advice',
        cleanAirScore: 50,
      },
      source: 'rule-based',
      isFallback: true,
    });

    const res = await postAdvice(new NextRequest('http://localhost:3000/api/advice', {
      method: 'POST',
      headers: { 'x-real-ip': '10.10.10.1' },
      body: JSON.stringify({ airSnapshot: validSnapshot, profile: validProfile, language: 'en' }),
    }));
    expect(res.status).toBe(200);
    expect(getSnapSpy).toHaveBeenCalledWith(28.61, 77.2, 'Delhi', false);
    expect(adviceSpy).toHaveBeenCalledWith(serverSnapshot, expect.anything(), 'en');
  });

  it('POST /api/ask enforces 400, 413, ignores fake snapshot, and enforces 429 even with spoofed x-forwarded-for', async () => {
    const badAsk = await postAsk(new NextRequest('http://localhost:3000/api/ask', {
      method: 'POST',
      body: JSON.stringify({ question: 'hi' }),
    }));
    expect(badAsk.status).toBe(400);

    const bigAsk = await postAsk(new NextRequest('http://localhost:3000/api/ask', {
      method: 'POST',
      body: 'a'.repeat(70_000),
    }));
    expect(bigAsk.status).toBe(413);

    const serverSnapshot = { ...validSnapshot, aqi: 380, pm25: 220, category: 'Very Poor' as const };
    vi.spyOn(airQualityService, 'getAirSnapshot').mockResolvedValue(serverSnapshot);
    const followSpy = vi.spyOn(geminiService, 'answerFollowUp').mockResolvedValue({
      answer: 'AQI is 380.',
      groundingFact: 'Verified AQI: 380',
      cautionNotice: 'Wear N95',
    });

    // Exhaust 15 requests/min using different leftmost spoofed x-forwarded-for IPs, but same rightmost proxy hop
    let hit429 = false;
    let retryAfterHeader: string | null = null;
    for (let i = 0; i < 16; i++) {
      const req = new NextRequest('http://localhost:3000/api/ask', {
        method: 'POST',
        headers: { 'x-forwarded-for': `192.0.2.${i}, 203.0.113.99` },
        body: JSON.stringify({
          question: 'Is it safe to jog?',
          airSnapshot: validSnapshot,
          profile: validProfile,
          language: 'en',
        }),
      });
      const res = await postAsk(req);
      if (res.status === 429) {
        hit429 = true;
        retryAfterHeader = res.headers.get('Retry-After');
        break;
      }
    }
    expect(hit429).toBe(true);
    expect(Number(retryAfterHeader)).toBeGreaterThan(0);
    expect(followSpy).toHaveBeenCalledWith('Is it safe to jog?', serverSnapshot, expect.anything(), 'en');
  });
});
