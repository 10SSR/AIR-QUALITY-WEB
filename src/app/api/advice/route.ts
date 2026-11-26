import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { geminiService } from '@/lib/advice/geminiService';
import { HouseholdProfileSchema } from '@/types/advice';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

const AdviceRequestSchema = z.object({
  airSnapshot: z.object({
    location: z.string(),
    lat: z.number(),
    lon: z.number(),
    pm25: z.number(),
    pm10: z.number(),
    aqi: z.number(),
    category: z.any(),
    dominantPollutant: z.enum(['PM2.5', 'PM10']),
    source: z.string(),
    stationName: z.string(),
    observedAt: z.string(),
    fetchedAt: z.string(),
    forecastHourly: z.array(z.any()),
    weather: z.any().optional(),
    isDemo: z.boolean().optional(),
  }),
  profile: HouseholdProfileSchema,
  language: z.enum(['en', 'hi']).default('en'),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  // Limit AI guidance to 20 calls per minute per IP
  const limit = checkRateLimit(`advice:${ip}`, 20, 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'AI consultation rate limit reached. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(limit.resetInSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload' }, { status: 400 });
  }

  const parsed = AdviceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid advice request schema', details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const { airSnapshot, profile, language } = parsed.data;
    const result = await geminiService.getPersonalizedAdvice(airSnapshot, profile, language);

    return NextResponse.json(result);
  } catch (err) {
    console.error('[API /api/advice] Internal error:', err);
    return NextResponse.json({ error: 'Failed to generate guidance' }, { status: 500 });
  }
}
