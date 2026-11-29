# SaansSaathi (सांस साथी) — Urban Air Quality & Smog Companion

[![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%20Mode-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Gemini 2.5](https://img.shields.io/badge/GenAI-Gemini%202.5%20Flash-4285F4?logo=google)](https://aistudio.google.com/)
[![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-success)](https://www.w3.org/WAI/standards-guidelines/wcag/)
[![Deploy](https://img.shields.io/badge/Cloud%20Run-Container%20Ready-blue?logo=googlecloud)](https://cloud.google.com/run)

**SaansSaathi** ("breath companion" in Hindi) is a production-grade, GenAI-powered urban air quality assistant purpose-built for Indian families and communities navigating seasonal winter smog (Delhi NCR, Noida, Gurugram, Mumbai, Kolkata, Lucknow, Patna, etc.).

Built for **PromptWars Challenge 6 (Hack2skill)**.

---

## 1. Core Principle: The Grounding Law
> **The LLM NEVER invents, estimates, or "recalls" AQI or particulate matter (PM) values.**

In SaansSaathi:
1. **Quantitative metrics (AQI, PM2.5, PM10, WHO ratios)** are derived exclusively from verified live public monitoring APIs (or verified historical demo snapshots during testing).
2. **CPCB Indian NAQI sub-indices** are calculated deterministically using pure mathematical linear interpolation functions adhering to Central Pollution Control Board breakpoints.
3. **Gemini 2.5 Flash** acts exclusively as a calm, culturally grounded contextual interpreter that converts verified measurements into actionable household lifestyle, commute, and indoor air defense advice.
4. Every metric display renders an explicit provenance trail: **Data Source**, **Monitoring Station/Grid Coordinates**, and **Observation Timestamp ("Updated 12 min ago")**. If no live data is retrievable, the system displays an honest error state; it never fabricates numbers.

---

## 2. Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Client [Browser Client: Next.js / Tailwind / i18n]
        UI[Dashboard / Gauge / 3 Pillars]
        Store[LocalStorage: Profile / Lang / Demo]
        Geo[Browser Geolocation / City Search]
    end

    subgraph API [Next.js Route Handlers: Edge / Server]
        AirRoute["/api/air: Sliding-window Rate Limiter"]
        CitiesRoute["/api/cities: Open-Meteo Geocoding"]
        AdviceRoute["/api/advice: Rate Limited 20/min"]
        AskRoute["/api/ask: Grounded Follow-up"]
    end

    subgraph DataLayer [Resilient Fallback Provider Chain: 10m TTL Cache]
        P1[1. OpenAQ v3 API: Station Radius]
        P2[2. CPCB CAAQMS via data.gov.in]
        P3[3. Open-Meteo Air Quality & 48h Forecast]
        Calc[Deterministic CPCB AQI Calculator & WHO Ratios]
        Demo[5-City Demo Mode Snapshots]
    end

    subgraph GenAI [AI & Fallback Layer]
        PromptBuilder[Ground-Truth Prompt Builder]
        Gemini[Google Gemini 2.5 Flash SDK: Structured JSON]
        Zod[Zod Schema Validation & Retry Mechanism]
        RuleEngine[Deterministic Rule-Based Fallback Engine]
    end

    Client --> API
    AirRoute --> DataLayer
    P1 -.->|Fail / Skip| P2
    P2 -.->|Fail / Skip| P3
    P3 --> Calc
    Demo -.->|Toggle On| Calc
    Calc --> AirRoute
    AirRoute --> Client
    Client --> AdviceRoute
    AdviceRoute --> PromptBuilder
    PromptBuilder --> Gemini
    Gemini -->|Validate| Zod
    Gemini -.->|Fail / No Key| RuleEngine
    RuleEngine --> Zod
    Zod --> AdviceRoute
    AdviceRoute --> Client
```

---

## 3. Key Features

- **Big CPCB NAQI Gauge**: Multi-sensory presentation with color codes, descriptive risk text, dominant pollutant identifier, and Lucide icons (never color-only signaling).
- **WHO Guidelines Ratio**: Displays real-time multiplier ratios against WHO 2021 24-hour safe limits (15 ug/m3 for PM2.5, 45 ug/m3 for PM10).
- **24-Hour Forecast & Particulate Curve**: Horizontal scrollable forecast strip highlighting diurnal smog variations.
- **Best Outdoor Window Card**: Algorithmically identifies the lowest continuous 2-hour ambient particulate window in the next 24 hours.
- **Three Core Advice Pillars**:
  1. *Daily Routine & Commute*: Rescheduling exercise, metro vs open two-wheelers, certified N95 respirator fitment.
  2. *Indoor Air Defense*: HEPA purifier placement, door latching, wet mopping vs dry sweeping, eliminating agarbatti/dhoop/mosquito coil spikes, DIY Corsi-Rosenthal box fans.
  3. *Sustainable Community Alternatives*: Carpooling, public transit, reporting leaf burning, off-peak engine starts.
- **Myth Busting**: Honestly clarifies that houseplants do not filter ambient particulate matter and cloth masks leak sub-micron particles.
- **Household Personalization**: Onboarding modal targeting infants, children, seniors, pregnancy, respiratory/cardiac conditions, commuters, and purifier ownership.
- **Bilingual Interface**: Seamless instant toggle between English and natural Devanagari Hindi.
- **Grounded Follow-up Box**: Ask targeted questions (e.g., *"Is it safe for my 7-year-old to play cricket at 5 PM?"*) grounded strictly on verified station metrics.
- **Print & Share Action Plan**: Web Share API integration and clean print stylesheet for household action plans.
- **Clean-Air Score**: Delighter score calculating exposure mitigation if recommendations are implemented.

---

## 4. Tech Stack & Engineering Standards

- **Framework**: Next.js 16 (App Router), React 19, TypeScript in strict mode.
- **Styling**: Tailwind CSS with dark/light themes and WCAG 2.2 AA contrast ratios.
- **GenAI SDK**: `@google/genai` official SDK utilizing `gemini-2.5-flash` with structured `responseSchema`, `zod` validation, server-side snapshot verification, and a numeric output guard.
- **Data Provenance**: Explicit `dataType: 'measured' | 'modelled'` and `isDemo` flags so ground-station readings (`OpenAQ v3`, `CPCB`) are clearly distinguished from `Open-Meteo` modelled estimates and demo fixtures.
- **Testing**: `vitest` for unit/integration testing; Playwright with `@axe-core/playwright` for desktop and mobile E2E + WCAG 2.2 AA accessibility audits.
- **Security**: Route-prefixed in-memory sliding-window IP rate limiting (`Retry-After`, 5,000-entry cap), SSRF origin allowlisting (`SSRF_ALLOWED_ORIGINS`), query-string key redaction, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `connect-src 'self'`, and production `script-src 'self' 'unsafe-inline'` (no `'unsafe-eval'`).

---

## 5. Local Setup & Testing

### Prerequisites
- Node.js 20+ (Node 24 supported)
- npm or pnpm

### Installation
```bash
# Clone the repository
git clone <repo-url>
cd "hawa  hawai"

# Install dependencies
npm install
# or
npm ci

# Configure environment variables
cp .env.example .env.local
```

### Run Commands
```bash
# 1. Run Unit Tests (AQI boundaries, WHO ratios, prompt builder, fallback engine)
npm run test

# 2. Typecheck
npm run typecheck

# 3. Lint
npm run lint

# 4. Production Build
npm run build

# 5. Start Development Server
npm run dev
```

---

## 6. Deployment

### A. Vercel Deployment (Recommended for Web)

SaansSaathi is optimized for zero-config Vercel deployment with standard Next.js App Router serverless execution.

1. **Import Git Repository**:
   - Push your code to GitHub / GitLab / Bitbucket.
   - Go to [vercel.com](https://vercel.com), select **New Project**, and import the repository.
   - Framework Preset will auto-detect as **Next.js**.

2. **Configure Environment Variables** in Project Settings → Environment Variables:
   - `GEMINI_API_KEY` (*Required*): Your Google Gemini API key.
   - `GEMINI_MODEL` (*Optional*, defaults to `gemini-2.5-flash`).
   - `OPENAQ_API_KEY` (*Optional*): For primary station-level PM2.5/PM10 readings.
   - `DATA_GOV_IN_API_KEY` (*Optional*): For CPCB direct station data.
   - `DEMO_MODE` (*Optional*, defaults to `false`).

3. **Deploy**:
   - Click **Deploy**. Vercel runs `npm install` and `npm run build` cleanly from `package-lock.json`.
   - Missing build-time keys will not break the build because API clients are instantiated lazily at request time.

### B. Google Cloud Run Deployment

SaansSaathi includes an optimized multi-stage Dockerfile producing a minimal standalone container.

#### Step 1: Set Google Cloud Project
```bash
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com
```

#### Step 2: Build and Deploy to Cloud Run
```bash
# Build & Deploy in one command via Cloud Build
gcloud run deploy saans-saathi \
  --source . \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="your-gemini-key",GEMINI_MODEL="gemini-2.5-flash",DEMO_MODE="false" \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 5
```

---

## 7. Automated Testing Summary
- **AQI Calculation**: Tests CPCB breakpoints across all 6 tiers (0-50, 51-100, 101-200, 201-300, 301-400, 401-500) and dominant pollutant determination.
- **WHO Ratio**: Tests strict 2021 guideline ratio accuracy.
- **Best Window**: Validates 2-hour continuous minimal exposure window selection.
- **Rule Engine**: Verifies schema-compliant fallback in both English and Hindi.
- **Prompt Grounding**: Guarantees that zero hallucinated or unverified numbers enter the LLM context.
- **Security Rate Limiting**: Validates IP rate-limiting boundaries.
- **Accessibility**: Playwright Axe scan asserting zero WCAG 2.2 AA violations.
