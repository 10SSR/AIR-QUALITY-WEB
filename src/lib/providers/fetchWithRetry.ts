import { SSRF_ALLOWED_ORIGINS } from '@/lib/constants';
import { ValidationError } from '@/lib/errors/AppError';

interface FetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
}

function redactUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return rawUrl.split('?')[0] || 'unknown-url';
  }
}

function validateAllowedOrigin(url: string): void {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new ValidationError('Invalid upstream URL', 'Invalid upstream request.');
  }
  if (!(SSRF_ALLOWED_ORIGINS as readonly string[]).includes(parsedUrl.origin)) {
    throw new ValidationError(
      `Disallowed upstream origin: ${parsedUrl.origin}`,
      'Upstream origin is not permitted.'
    );
  }
}

function sanitizeError(err: unknown, safeUrl: string, timeoutMs: number): Error {
  if ((err as { name?: string })?.name === 'AbortError') {
    return new Error(`Request to ${safeUrl} timed out after ${timeoutMs}ms`);
  }
  if (err instanceof Error) {
    const sanitized = err.message.replace(/([?&](?:api-key|apiKey|key|token)=)[^&\s]+/gi, '$1[REDACTED]');
    return new Error(sanitized);
  }
  return new Error(`Failed to fetch from ${safeUrl}`);
}

async function attemptFetch(url: string, safeUrl: string, timeoutMs: number, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (response.ok) return response;
    const err = new Error(`HTTP Error ${response.status} from ${safeUrl}: ${response.statusText}`);
    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
      throw Object.assign(err, { noRetry: true });
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function waitBackoff(backoffMs: number, attempt: number): Promise<void> {
  const delay = backoffMs * Math.pow(2, attempt) + Math.random() * 100;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

export async function fetchWithRetry(url: string, options: FetchOptions = {}): Promise<Response> {
  validateAllowedOrigin(url);
  const safeUrl = redactUrl(url);
  const { timeoutMs = 6000, retries = 2, backoffMs = 500, ...fetchInit } = options;

  let lastError: Error = new Error(`Failed to fetch from ${safeUrl}`);
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await attemptFetch(url, safeUrl, timeoutMs, fetchInit);
    } catch (err: unknown) {
      if (err instanceof Error && 'noRetry' in err) throw err;
      lastError = sanitizeError(err, safeUrl, timeoutMs);
      if (attempt < retries) await waitBackoff(backoffMs, attempt);
    }
  }
  throw lastError;
}
