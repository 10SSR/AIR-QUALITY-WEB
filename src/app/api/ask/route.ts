import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { geminiService } from '@/lib/advice/geminiService';
import { FollowUpRequestSchema } from '@/types/advice';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  // Rate limit follow-ups strictly: 15 per minute per IP
  const limit = checkRateLimit(`ask:${ip}`, 15, 60 * 1000);

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Follow-up question rate limit reached. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.resetInSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload' }, { status: 400 });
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
    const result = await geminiService.answerFollowUp(question, airSnapshot, profile, language);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[API /api/ask] Internal error:', err);
    return NextResponse.json({ error: 'Failed to process inquiry' }, { status: 500 });
  }
}
