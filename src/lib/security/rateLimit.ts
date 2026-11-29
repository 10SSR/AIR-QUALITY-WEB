interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const MAX_RATE_LIMIT_ENTRIES = 5000;
const ipMap = new Map<string, RateLimitRecord>();

function sweepExpired(now: number): void {
  for (const [key, record] of ipMap.entries()) {
    if (now > record.resetAt) {
      ipMap.delete(key);
    }
  }
  if (ipMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    // Evict oldest inserted entries until under cap
    const overflow = ipMap.size - MAX_RATE_LIMIT_ENTRIES + 1;
    let removed = 0;
    for (const key of ipMap.keys()) {
      if (removed >= overflow) break;
      ipMap.delete(key);
      removed++;
    }
  }
}

/**
 * In-memory sliding window rate limiter.
 * Limits requests per key per windowMs. Caps map size at 5,000 entries.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60 * 1000
): { allowed: boolean; remaining: number; resetInSec: number } {
  const now = Date.now();
  const record = ipMap.get(key);

  // Clean expired
  if (!record || now > record.resetAt) {
    if (ipMap.size >= MAX_RATE_LIMIT_ENTRIES) {
      sweepExpired(now);
    }
    ipMap.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetInSec: Math.ceil(windowMs / 1000),
    };
  }

  if (record.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetInSec: Math.ceil((record.resetAt - now) / 1000),
    };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: maxRequests - record.count,
    resetInSec: Math.ceil((record.resetAt - now) / 1000),
  };
}

/**
 * Derive client IP from trusted proxy headers first (`x-real-ip`, `x-vercel-forwarded-for`),
 * falling back to the rightmost proxy hop of `x-forwarded-for` to prevent client spoofing.
 */
export function getClientIp(req: Request): string {
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const vercelIp = req.headers.get('x-vercel-forwarded-for')?.trim();
  if (vercelIp) {
    const parts = vercelIp.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1]!;
  }

  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1]!;
  }

  return '127.0.0.1';
}
