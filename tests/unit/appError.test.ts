import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  RateLimitError,
  ProviderError,
  TimeoutError,
  AIServiceError,
} from '@/lib/errors/AppError';
import { WHO_GUIDELINES, AQI_BREAKPOINTS, NETWORK_CONFIG } from '@/lib/constants';

describe('AppError Hierarchy', () => {
  it('creates typed AppError with safe user message and status code', () => {
    const err = new AppError({
      message: 'Internal DB failed',
      code: 'INTERNAL_ERROR',
      statusCode: 500,
      safeUserMessage: 'Something went wrong on our end.',
    });

    expect(err.code).toBe('INTERNAL_ERROR');
    expect(err.statusCode).toBe(500);
    expect(err.safeUserMessage).toBe('Something went wrong on our end.');
    expect(err.toJSON()).toEqual({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our end.',
      },
    });
  });

  it('validates specialized error classes', () => {
    const valErr = new ValidationError('Invalid lat');
    expect(valErr.statusCode).toBe(400);

    const rateErr = new RateLimitError(30);
    expect(rateErr.statusCode).toBe(429);
    expect(rateErr.retryAfterSeconds).toBe(30);

    const provErr = new ProviderError('OpenAQ', 'Connection reset');
    expect(provErr.statusCode).toBe(502);

    const timeErr = new TimeoutError('Open-Meteo', 6000);
    expect(timeErr.statusCode).toBe(504);

    const aiErr = new AIServiceError('Quota exceeded');
    expect(aiErr.statusCode).toBe(503);
  });
});

describe('Constants Verification', () => {
  it('confirms WHO 2021 air quality benchmarks', () => {
    expect(WHO_GUIDELINES.PM25_24H).toBe(15);
    expect(WHO_GUIDELINES.PM10_24H).toBe(45);
    expect(WHO_GUIDELINES.NO2_24H).toBe(25);
  });

  it('confirms CPCB National AQI breakpoints', () => {
    expect(AQI_BREAKPOINTS.GOOD.max).toBe(50);
    expect(AQI_BREAKPOINTS.SEVERE.min).toBe(401);
  });

  it('confirms network configuration parameters', () => {
    expect(NETWORK_CONFIG.CACHE_TTL_MINUTES).toBe(10);
    expect(NETWORK_CONFIG.FETCH_TIMEOUT_MS).toBe(6000);
  });
});
