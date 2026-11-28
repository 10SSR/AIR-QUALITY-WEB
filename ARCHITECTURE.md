# SaansSaathi System Architecture

SaansSaathi is a production-grade GenAI Urban Air Quality Companion engineered specifically for Indian winter smog scenarios (Delhi NCR, Mumbai, Kolkata, Lucknow, Patna).

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Browser                         │
│  Next.js 16 App Router (React 19, Tailwind, WCAG 2.2 AA)     │
└───────────────┬─────────────────────────────▲───────────────┘
                │ HTTP Requests               │ SSR / JSON
                ▼                             │
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Route Handlers                   │
│  - /api/air    (Multi-provider fallback chain, 10m TTL)     │
│  - /api/cities (Open-Meteo Geocoding, IP rate-limited)      │
│  - /api/advice (Gemini 2.5 Flash / Rule Engine Fallback)    │
│  - /api/ask    (Strictly grounded conversational Q&A)       │
└───────┬──────────────────────┬──────────────────────┬───────┘
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│  Data Layer  │       │  GenAI Layer │       │ Rule Engine  │
│ OpenAQ v3    │       │ Gemini Flash │       │ CPCB Break-  │
│ data.gov.in  │       │ Structured   │       │ points &     │
│ Open-Meteo   │       │ JSON (Zod)   │       │ WHO Ratios   │
└──────────────┘       └──────────────┘       └──────────────┘
```

## 2. Core Modules

- **`/src/lib/constants`**: Centralized AQI breakpoints (CPCB), WHO 2021 air quality limits, cache TTLs, timeouts, and rate limits.
- **`/src/lib/aqi`**: Deterministic CPCB NAQI formula implementation, WHO ratio calculation, and 2-hour minimum exposure window optimizer.
- **`/src/lib/providers`**: Resilient multi-provider fallback hierarchy:
  1. OpenAQ v3 (station-level PM2.5/PM10)
  2. CPCB via data.gov.in (national monitoring network)
  3. Open-Meteo Air Quality & Weather API (modelled fallback + 24h forecast curve)
  - In-memory `MemoryCache` with 10-minute TTL.
  - Exponential backoff with jitter and 6000ms timeouts.
- **`/src/lib/advice`**:
  - `geminiService.ts`: Lazily instantiated `@google/genai` client invoking Gemini 2.5 Flash with structured responseSchema and Zod runtime validation.
  - `ruleEngine.ts` & `ruleTemplates.ts`: Clinical, deterministic fallback ensuring 100% service uptime even when Gemini API keys expire or networks partition.
- **`/src/prompts`**:
  - Versioned system prompt (`saansSaathiPrompt.ts`) strictly prohibiting the model from fabricating or recalculating PM/AQI values.
  - `builder.ts`: Grounded prompt assembler injecting verified data only.
- **`/src/lib/security`**:
  - Sliding-window rate limiting per IP.
  - Upstream host allowlisting (SSRF protection).
  - Strongly typed `AppError` hierarchy preventing internal leakages.

## 3. Data Integrity & Anti-Hallucination Invariant

Under no circumstances does the LLM invent or estimate AQI/PM numbers. All air quality metrics displayed to users originate from verified sensor stations or clearly labelled numerical forecast models.
