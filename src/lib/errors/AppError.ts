/**
 * Strongly-typed application error hierarchy for SaansSaathi.
 * Prevents leaking internal stack traces or database/key secrets to clients.
 */

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'RATE_LIMIT_EXCEEDED'
  | 'PROVIDER_UNAVAILABLE'
  | 'TIMEOUT_ERROR'
  | 'AI_SERVICE_UNAVAILABLE'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly safeUserMessage: string;
  public readonly isOperational: boolean;

  constructor(params: {
    message: string;
    code: ErrorCode;
    statusCode: number;
    safeUserMessage: string;
    isOperational?: boolean;
  }) {
    super(params.message);
    this.name = this.constructor.name;
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.safeUserMessage = params.safeUserMessage;
    this.isOperational = params.isOperational ?? true;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public toJSON() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.safeUserMessage,
      },
    };
  }
}

export class ValidationError extends AppError {
  constructor(message: string, safeMessage = 'Invalid request parameters provided.') {
    super({
      message,
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      safeUserMessage: safeMessage,
    });
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds = 60) {
    super({
      message: `Rate limit exceeded. Try again in ${retryAfterSeconds} seconds.`,
      code: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
      safeUserMessage: `Too many requests. Please wait ${retryAfterSeconds} seconds before trying again.`,
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class ProviderError extends AppError {
  constructor(provider: string, details?: string) {
    super({
      message: `Upstream air quality provider [${provider}] failed: ${details ?? 'No response'}`,
      code: 'PROVIDER_UNAVAILABLE',
      statusCode: 502,
      safeUserMessage: 'Air quality data provider temporarily unavailable. Switched to fallback.',
    });
  }
}

export class TimeoutError extends AppError {
  constructor(service: string, timeoutMs: number) {
    super({
      message: `Operation for ${service} timed out after ${timeoutMs}ms`,
      code: 'TIMEOUT_ERROR',
      statusCode: 504,
      safeUserMessage: 'Upstream data request timed out. Please retry shortly.',
    });
  }
}

export class AIServiceError extends AppError {
  constructor(details?: string) {
    super({
      message: `Gemini AI service error: ${details ?? 'unknown'}`,
      code: 'AI_SERVICE_UNAVAILABLE',
      statusCode: 503,
      safeUserMessage: 'AI guidance is currently unavailable. Using verified clinical rule-based advice.',
    });
  }
}
