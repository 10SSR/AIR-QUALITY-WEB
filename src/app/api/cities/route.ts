import { NextRequest, NextResponse } from 'next/server';
import { airQualityService } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`cities:${ip}`, 60, 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.resetInSec) } }
    );
  }

  const url = new URL(req.url);
  const query = url.searchParams.get('q');

  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const sanitizedQuery = query.trim().slice(0, 50);
    const results = await airQualityService.searchCities(sanitizedQuery);
    return NextResponse.json({ results });
  } catch (err) {
    console.warn('[API /api/cities] Search failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Failed to search cities' }, { status: 500 });
  }
}
