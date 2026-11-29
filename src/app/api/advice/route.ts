import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { geminiService } from '@/lib/advice/geminiService';
import { airQualityService } from '@/lib/providers';
import { AirSnapshotSchema } from '@/types/air';
import { HouseholdProfileSchema } from '@/types/advice';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { RateLimitError } from '@/lib/errors/AppError';
import { errorResponse, parseJsonBody } from '@/lib/errors/apiErrorResponse';

const AdviceRequestSchema = z
  .object({
    airSnapshot: AirSnapshotSchema,
    profile: HouseholdProfileSchema,
    language: z.enum(['en', 'hi']).default('en'),
  })
  .strict();

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(`advice:${getClientIp(req)}`, 20, 60 * 1000);
  if (!limit.allowed) {
    return errorResponse(new RateLimitError(limit.resetInSec));
  }

  let body: unknown;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return errorResponse(err);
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
    const verifiedSnapshot = await airQualityService.getAirSnapshot(
      airSnapshot.lat,
      airSnapshot.lon,
      airSnapshot.location,
      Boolean(airSnapshot.isDemo)
    );
    const result = await geminiService.getPersonalizedAdvice(verifiedSnapshot, profile, language);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[API /api/advice] Internal error:', err);
    return errorResponse(err);
  }
}
