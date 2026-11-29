import { NextResponse } from 'next/server';
import { AppError, RateLimitError, ValidationError } from './AppError';

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof RateLimitError) {
    return NextResponse.json(
      { error: err.safeUserMessage, code: err.code },
      { status: err.statusCode, headers: { 'Retry-After': String(err.retryAfterSeconds) } }
    );
  }
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.safeUserMessage, code: err.code }, { status: err.statusCode });
  }
  return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
}

export async function parseJsonBody(req: Request, maxBytes = 65_536): Promise<unknown> {
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    throw new ValidationError('Unable to read request body', 'Malformed JSON payload');
  }
  if (raw.length > maxBytes) {
    throw new AppError({
      message: `Payload size ${raw.length} exceeds ${maxBytes}`,
      code: 'VALIDATION_ERROR',
      statusCode: 413,
      safeUserMessage: 'Payload too large',
    });
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new ValidationError('Malformed JSON', 'Malformed JSON payload');
  }
}
