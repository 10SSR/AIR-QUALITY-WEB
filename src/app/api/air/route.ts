import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { airQualityService } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { ProviderError, RateLimitError } from '@/lib/errors/AppError';
import { errorResponse } from '@/lib/errors/apiErrorResponse';

const coordSchema = (min: number, max: number, label: string) =>
  z.string().min(1).transform((v, ctx) => {
    const num = Number(v);
    if (Number.isNaN(num) || num < min || num > max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid ${label}` });
      return z.NEVER;
    }
    return num;
  });

const QuerySchema = z.object({
  lat: coordSchema(-90, 90, 'latitude'),
  lon: coordSchema(-180, 180, 'longitude'),
  city: z.string().max(100).optional(),
  demo: z.enum(['true', 'false']).optional(),
});

export async function GET(req: NextRequest) {
  const limit = checkRateLimit(`air:${getClientIp(req)}`, 60, 60 * 1000);
  if (!limit.allowed) {
    return errorResponse(new RateLimitError(limit.resetInSec));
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
    const snapshot = await airQualityService.getAirSnapshot(lat, lon, city, demo === 'true');
    return NextResponse.json(snapshot, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' },
    });
  } catch (err) {
    console.error('[API /api/air] Error:', err instanceof Error ? err.message : err);
    return errorResponse(new ProviderError('AirQualityService', err instanceof Error ? err.message : undefined));
  }
}
