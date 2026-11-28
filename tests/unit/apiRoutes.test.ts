import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { SSRF_ALLOWED_ORIGINS } from '@/lib/constants';
import { GET as getAir } from '@/app/api/air/route';
import { POST as postAdvice } from '@/app/api/advice/route';
import { POST as postAsk } from '@/app/api/ask/route';
import { GET as getCities } from '@/app/api/cities/route';

describe('Next.js API Route Handlers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/air', () => {
    it('returns 400 when lat or lon parameters are missing', async () => {
      const req = new NextRequest('http://localhost:3000/api/air?city=Delhi');
      const res = await getAir(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toContain('Invalid coordinates or parameters');
    });

    it('returns demo snapshot when demo=true', async () => {
      const req = new NextRequest('http://localhost:3000/api/air?lat=28.61&lon=77.20&city=Delhi&demo=true');
      const res = await getAir(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.isDemo).toBe(true);
      expect(json.aqi).toBeGreaterThan(0);
    });
  });

  describe('GET /api/cities', () => {
    it('returns empty array when search query is shorter than 2 characters', async () => {
      const req = new NextRequest('http://localhost:3000/api/cities?q=d');
      const res = await getCities(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.results).toEqual([]);
    });
  });

  describe('POST /api/advice', () => {
    it('returns 400 when request body is malformed or invalid', async () => {
      const req = new NextRequest('http://localhost:3000/api/advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invalid: 'payload' }),
      });
      const res = await postAdvice(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toContain('Invalid advice request schema');
    });
  });

  describe('POST /api/ask', () => {
    it('returns 400 when payload is missing required fields', async () => {
      const req = new NextRequest('http://localhost:3000/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Is it safe?' }),
      });
      const res = await postAsk(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error).toContain('Invalid question format');
    });

    it('enforces SSRF protection by verifying allowed API origins in constants', () => {
      expect(Array.from(SSRF_ALLOWED_ORIGINS)).toContain('https://api.data.gov.in');
      expect(Array.from(SSRF_ALLOWED_ORIGINS)).toContain('https://api.openaq.org');
      expect(Array.from(SSRF_ALLOWED_ORIGINS)).toContain('https://air-quality-api.open-meteo.com');
      expect(Array.from(SSRF_ALLOWED_ORIGINS)).toContain('https://geocoding-api.open-meteo.com');
    });
  });
});
