import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { airQualityService } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

const QuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  city: z.string().max(100).optional(),
  demo: z.enum(['true', 'false']).optional(),
});

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(ip, 60, 60 * 1000); // 60 requests per minute

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.resetInSec) } }
    );
  }

  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    lat: url.searchParams.get('lat'),
    lon: url.searchParams.get('lon'),
    city: url.searchParams.get('city') || undefined,
    demo: url.searchParams.get('demo') || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid coordinates or parameters', details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const { lat, lon, city, demo } = parsed.data;
    const forceDemo = demo === 'true';
    const snapshot = await airQualityService.getAirSnapshot(lat, lon, city, forceDemo);

    return NextResponse.json(snapshot, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    console.error('[API /api/air] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: 'Unable to retrieve live air quality data. Please try again or switch to Demo mode.' },
      { status: 502 }
    );
  }
}
