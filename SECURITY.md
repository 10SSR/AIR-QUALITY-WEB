# Security Policy

## Supported Versions

Only the latest release on the `main` branch is actively supported with security updates.

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## Security Architecture & Controls

- **Strict Input & Snapshot Validation**: All API request payloads (`/api/air`, `/api/advice`, `/api/ask`) are validated with strict Zod schemas (`AirSnapshotSchema`, `HouseholdProfileSchema`, `FollowUpRequestSchema`) with bounded numeric ranges and `.strict()`.
- **Server-Side Snapshot Verification**: In non-demo mode, `/api/advice` and `/api/ask` ignore client-supplied AQI/PM numbers and resolve the snapshot from the server-side cached `AirQualityService` by `(lat, lon, location)`.
- **LLM Output Guard**: `GeminiService` scans generated advice and follow-up responses for AQI/PM2.5/PM10 figures that contradict the verified snapshot and falls back to deterministic rule-based advice if ungrounded numbers appear.
- **SSRF Protection & Key Redaction**: `fetchWithRetry` enforces `SSRF_ALLOWED_ORIGINS` before making any upstream request and redacts query-string credentials (`api-key`, `apiKey`, `key`, `token`) from all error messages and logs.
- **HTTP Security Headers (`next.config.ts`)**:
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `X-Frame-Options: DENY` and `frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`
  - `Content-Security-Policy`: `default-src 'self'`, `connect-src 'self'`, `script-src 'self' 'unsafe-inline'` in production (`'unsafe-eval'` is restricted to development; `'unsafe-inline'` is retained so `/` remains statically prerendered without forced dynamic rendering).
  - `poweredByHeader: false`
- **Rate Limiting (`src/lib/security/rateLimit.ts`)**:
  - Route-prefixed keys (`air:`, `cities:`, `advice:`, `ask:`), `429` responses with `Retry-After`, and a 5,000-entry map cap with expired-entry sweeping.
  - Client IP is derived from `x-real-ip`, `x-vercel-forwarded-for`, or the rightmost hop of `x-forwarded-for` to prevent client-header spoofing.
  - **Serverless Caveat**: Because the rate-limit store is in-memory per Node.js process, limits are enforced per serverless instance rather than globally across all edge/lambda replicas.
- **Dependency Audit**: `npm audit --omit=dev` reports **0 production vulnerabilities**. Remaining `npm audit` findings are dev-only (`vitest`, `@vitest/coverage-v8`, `@vitest/mocker`, `vite`, `esbuild`, `tinypool`, `glob`, `minimatch`) and are not shipped to production.

## Reporting a Vulnerability

If you believe you have found a security vulnerability in SaansSaathi, please report it responsibly:

1. **Email**: Open a confidential security report via [security@saanssaathi.org](mailto:security@saanssaathi.org) (or through GitHub Private Vulnerability Reporting).
2. **Details to Include**: Reproduction steps, impact assessment, and suggested mitigations.
3. **Response Timeline**: Acknowledgement within 24–48 hours; triage within 5 business days.

Please **do not** file public GitHub issues for undisclosed security vulnerabilities.
