# SaansSaathi System Architecture

SaansSaathi is a GenAI Urban Air Quality Companion engineered specifically for Indian winter smog scenarios (Delhi NCR, Mumbai, Kolkata, Lucknow, Patna).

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
│  - /api/cities (India-only Open-Meteo Geocoding, rate limit)│
│  - /api/advice (Server-verified snapshot + Gemini/Rule)     │
│  - /api/ask    (Server-verified snapshot + grounded Q&A)    │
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

- **`/src/lib/constants`**: Centralized AQI breakpoints (CPCB), WHO 2021 air quality limits, cache TTLs, timeouts, rate limits, and `SSRF_ALLOWED_ORIGINS`.
- **`/src/lib/aqi`**: Deterministic CPCB NAQI formula implementation, WHO ratio calculation, and 2-hour minimum exposure window optimizer.
- **`/src/lib/providers`**: Resilient multi-provider fallback hierarchy:
  1. `OpenAQProvider` (station-level PM2.5/PM10, `dataType: 'measured'`)
  2. `CPCBDataProvider` via `data.gov.in` (national monitoring network, `dataType: 'measured'`, returns `null` when no station matches or both PM2.5 and PM10 are missing/invalid)
  3. `OpenMeteoProvider` (CAMS/ECMWF atmospheric model fallback + 48h forecast curve, `dataType: 'modelled'`)
  - City search (`searchCities`) filters strictly to `country_code === 'IN'`.
  - In-memory `MemoryCache` with 10-minute TTL (`s-maxage=600`).
  - `fetchWithRetry`: enforces `SSRF_ALLOWED_ORIGINS`, redacts query-string API keys, and uses exponential backoff with jitter.
- **`/src/lib/advice`**:
  - `geminiService.ts`: Lazily instantiated `@google/genai` client invoking Gemini 2.5 Flash with structured `responseSchema`, `zod` runtime validation, and `hasHallucinatedAirNumbers` output guard that falls back to deterministic guidance if the model introduces ungrounded AQI/PM figures.
  - `ruleEngine.ts` & `ruleTemplates.ts`: Clinical, deterministic fallback ensuring 100% service uptime when `GEMINI_API_KEY` is absent or Gemini fails, labelled `"Basic guidance (AI unavailable)"`.
- **`/src/prompts`**:
  - System prompt (`saansSaathiPrompt.ts`) strictly prohibiting the model from fabricating or recalculating PM/AQI values.
  - `builder.ts`: Grounded prompt assembler injecting verified data only.
- **`/src/lib/security` & `/src/lib/errors`**:
  - Route-prefixed sliding-window rate limiting per IP (`air:`, `cities:`, `advice:`, `ask:`) with a 5,000-entry cap and `Retry-After` on 429.
  - Strongly typed `AppError` hierarchy (`ValidationError`, `RateLimitError`, `ProviderError`, etc.) mapped to safe user responses in API routes.

## 3. Data Integrity & Anti-Hallucination Invariant

- Every `AirSnapshot` carries an explicit `dataType: 'measured' | 'modelled'` (and optional `isDemo: boolean`), validated by strict `AirSnapshotSchema` (`.strict()`, bounded numerics).
- `/api/advice` and `/api/ask` ignore client-supplied AQI/PM numbers and resolve the authoritative snapshot server-side via `airQualityService.getAirSnapshot(...)` (using the 10-minute server cache or demo fixtures when `isDemo` is true).
- `ObservationProvenance` and `Navbar` render provenance directly from `dataType` and `isDemo` so modelled estimates are never badged as "Live".
