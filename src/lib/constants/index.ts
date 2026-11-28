/**
 * Central constants for SaansSaathi air quality computation, thresholds,
 * timeouts, caching, and rate limiting.
 */

/**
 * World Health Organization (WHO) 2021 24-hour Air Quality Guidelines (µg/m³)
 */
export const WHO_GUIDELINES = {
  PM25_24H: 15,
  PM10_24H: 45,
  NO2_24H: 25,
  O3_8H: 100,
  SO2_24H: 40,
} as const;

/**
 * Central Pollution Control Board (CPCB) Indian National AQI Breakpoints
 */
export const AQI_BREAKPOINTS = {
  GOOD: { min: 0, max: 50, label: 'Good', labelHi: 'अच्छा' },
  SATISFACTORY: { min: 51, max: 100, label: 'Satisfactory', labelHi: 'संतोषजनक' },
  MODERATE: { min: 101, max: 200, label: 'Moderate', labelHi: 'मध्यम' },
  POOR: { min: 201, max: 300, label: 'Poor', labelHi: 'खराब' },
  VERY_POOR: { min: 301, max: 400, label: 'Very Poor', labelHi: 'बहुत खराब' },
  SEVERE: { min: 401, max: 500, label: 'Severe', labelHi: 'गंभीर' },
} as const;

/**
 * Application cache & networking defaults
 */
export const NETWORK_CONFIG = {
  /** In-memory cache TTL in minutes */
  CACHE_TTL_MINUTES: 10,
  /** In-memory cache TTL in milliseconds */
  CACHE_TTL_MS: 10 * 60 * 1000,
  /** Outbound upstream API timeout in milliseconds */
  FETCH_TIMEOUT_MS: 6000,
  /** Maximum retry attempts for upstream providers */
  MAX_RETRIES: 2,
  /** Base backoff delay in milliseconds */
  RETRY_BACKOFF_MS: 400,
} as const;

/**
 * Security & Rate Limiting Thresholds (requests per window)
 */
export const RATE_LIMIT_CONFIG = {
  /** Standard window in seconds */
  WINDOW_SECONDS: 60,
  /** Maximum requests per window for public air data endpoint */
  AIR_ROUTE_LIMIT: 60,
  /** Maximum requests per window for city search */
  CITIES_ROUTE_LIMIT: 60,
  /** Maximum requests per window for AI advice generation */
  ADVICE_ROUTE_LIMIT: 20,
  /** Maximum requests per window for interactive follow-up Q&A */
  ASK_ROUTE_LIMIT: 15,
} as const;

/**
 * Allowed outbound upstream origins to guard against SSRF
 */
export const ALLOWED_UPSTREAM_ORIGINS = [
  'https://api.openaq.org',
  'https://air-quality-api.open-meteo.com',
  'https://api.open-meteo.com',
  'https://geocoding-api.open-meteo.com',
  'https://api.data.gov.in',
  'https://generativelanguage.googleapis.com',
] as const;

export const SSRF_ALLOWED_ORIGINS = ALLOWED_UPSTREAM_ORIGINS;
