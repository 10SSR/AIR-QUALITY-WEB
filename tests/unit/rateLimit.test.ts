import { describe, it, expect } from 'vitest';
import { checkRateLimit } from '@/lib/security/rateLimit';

describe('Security Sliding Window Rate Limiter', () => {
  it('allows requests within threshold and blocks excess requests', () => {
    const testIp = '192.168.1.100';
    const maxReq = 3;
    const windowMs = 5000;

    // 1st request
    const r1 = checkRateLimit(testIp, maxReq, windowMs);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    // 2nd request
    const r2 = checkRateLimit(testIp, maxReq, windowMs);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    // 3rd request
    const r3 = checkRateLimit(testIp, maxReq, windowMs);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    // 4th request - blocked
    const r4 = checkRateLimit(testIp, maxReq, windowMs);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.resetInSec).toBeGreaterThan(0);
  });
});
