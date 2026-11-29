import { NextRequest, NextResponse } from 'next/server';
import { geminiService } from '@/lib/advice/geminiService';
import { airQualityService } from '@/lib/providers';
import { FollowUpRequestSchema } from '@/types/advice';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { RateLimitError } from '@/lib/errors/AppError';
import { errorResponse, parseJsonBody } from '@/lib/errors/apiErrorResponse';

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(`ask:${getClientIp(req)}`, 15, 60 * 1000);
  if (!limit.allowed) {
    return errorResponse(new RateLimitError(limit.resetInSec));
  }

  let body: unknown;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return errorResponse(err);
  }

  const parsed = FollowUpRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid question format', details: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const { question, airSnapshot, profile, language } = parsed.data;
    const verifiedSnapshot = await airQualityService.getAirSnapshot(
      airSnapshot.lat,
      airSnapshot.lon,
      airSnapshot.location,
      Boolean(airSnapshot.isDemo)
    );
    const result = await geminiService.answerFollowUp(question, verifiedSnapshot, profile, language);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[API /api/ask] Internal error:', err);
    return errorResponse(err);
  }
}
