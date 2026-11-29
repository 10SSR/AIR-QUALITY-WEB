# Independent Adversarial Audit Report — SaansSaathi

**Auditor**: Independent Adversarial Software Auditor  
**Target**: SaansSaathi (`saans-saathi@1.0.0`, Next.js 16.4.6 + TypeScript + Tailwind + `@google/genai`)  
**Scope**: Read-only code, build, test, runtime API, security, accessibility, and problem-alignment audit.

---

## 1. Score Table & Calibration

| Category | Auditor Score | Automated Evaluator | Gap | Confidence |
|---|---:|---:|---:|---|
| Code Quality | **88** | 89 | -1 | High |
| Security | **91** | 98 | -7 | High |
| Efficiency | **94** | 100 | -6 | High |
| Testing | **91** | 98 | -7 | High |
| Accessibility (WCAG 2.2 AA) | **90** | 99 | -9 | High |
| Problem Alignment | **89** | 100 | -11 | High |
| **Overall (Weighted)** | **90.20** | **96.73** | **-6.53** | **High** |

### Overall Weighting Assumption
Assumed weights: **Code Quality 25%**, **Problem Alignment 20%**, **Security 15%**, **Efficiency 15%**, **Testing 15%**, **Accessibility 10%** (reproduces the evaluator's 96.73 within 0.18 points: `89×0.25 + 100×0.20 + 98×0.15 + 100×0.15 + 98×0.15 + 99×0.10 = 96.55`).  
With those same weights, the audited overall score is **90.20 / 100**.

### Calibration Explanation (Gaps > 4 Points & Code Quality's 11-Point Deduction)
- **What cost Code Quality its 11 points (89 vs 88)**: `npx eslint src --rule 'max-lines-per-function: [warn, 40]' --rule 'complexity: [warn, 10]'` reports **35 warnings** (monolithic `Home` at 379 lines, `ProfileModal` at 209, `AdviceSection` at 199, provider `getAirQuality` complexity up to 32), plus dead exports (`AppError`, `SSRF_ALLOWED_ORIGINS`), unused `canvas-confetti`, and `z.any()` in API schemas.
- **Security (91 vs 98 — Auditor is right)**: The automated evaluator likely checked for security headers, Zod, and rate limiting. It missed that `next.config.ts` sets `'unsafe-eval' 'unsafe-inline'` in `script-src` and `https: http: ws: wss:` in `connect-src`, lacks HSTS, trusts spoofable `x-forwarded-for` in `rateLimit.ts`, accepts `airSnapshot: z.any()` in `/api/ask` and `/api/advice`, and has 10 `npm audit` vulnerabilities (3 critical in `tinypool`, devDependencies).
- **Efficiency (94 vs 100 — Auditor is right)**: `src/app/page.tsx:164,178-180` puts `profile` and `lang` in `fetchAir`'s dependency array, causing `useEffect` to re-fetch `/api/air` AND fire a **duplicate** `/api/advice` (Gemini) call whenever the user saves their profile or toggles language.
- **Testing (91 vs 98 — Auditor is right)**: `npm test` (Vitest) passes 73/73 tests, but `npx playwright test` **fails** at `tests/e2e/smoke.spec.ts:141` on axe-core contrast violations. Additionally, `vitest.config.ts:15-27` excludes `src/app/api/**`, `src/components/**`, and `src/app/page.tsx` from coverage, and `tests/unit/apiRoutes.test.ts:70-75` tests a dead constant (`SSRF_ALLOWED_ORIGINS`).
- **Accessibility (90 vs 99 — Auditor is right)**: Running the project's own `@axe-core/playwright` E2E test (`tests/e2e/smoke.spec.ts:141`) fails with **10+ serious WCAG 2 AA `color-contrast` violations** (ratios as low as 2.33:1). `layout.tsx` also hardcodes `lang="en"`, and `ProfileModal.tsx` lacks focus trapping.
- **Problem Alignment (89 vs 100 — Auditor is right)**: `ObservationProvenance.tsx:21` checks `snapshot.source.toLowerCase().includes('model')`, but `openMeteoProvider.ts:82` sets `source: 'Open-Meteo High-Resolution Air Quality (CAMS/ECMWF)'` — so **modelled fallback data is falsely badged as green "Live"**! Worse, `cpcbProvider.ts:44-45` falls back to hardcoded `120` / `180` if pollutant values are missing/zero.

---

## 2. Detailed Deductions by Category

### A. Code Quality — Score: 88 / 100
1. **[Major] Oversized functions and high cyclomatic complexity (-4)**
   - **Evidence**: `npx eslint src --rule 'max-lines-per-function: [warn, 40]' --rule 'complexity: [warn, 10]'` → 35 warnings, including `Home` (`src/app/page.tsx:41`, 379 lines), `ProfileModal` (`src/components/ProfileModal.tsx:45`, 209 lines), `AdviceSection` (`src/components/AdviceSection.tsx:22`, 199 lines, complexity 12), `OpenAQProvider.getAirQuality` (`src/lib/providers/openAQProvider.ts:13`, complexity 32), `OpenMeteoProvider.getAirQuality` (`src/lib/providers/openMeteoProvider.ts:13`, complexity 25), `AirQualityService.getAirSnapshot` (`src/lib/providers/index.ts:65`, complexity 24), `buildAdvicePrompt` (`src/prompts/builder.ts:26`, complexity 21).
   - **Fix**: Extract custom hooks (`useAirData`, `useCitySearch`) from `page.tsx`, split modal/advice sections into subcomponents, and decompose provider parsing into small pure helpers.
2. **[Minor] Dead/unused exports and dependencies (-3)**
   - **Evidence**: `git grep` shows `SSRF_ALLOWED_ORIGINS` (`src/lib/constants/index.ts:73`) and `AppError` (`src/lib/errors/AppError.ts:15-99`) are never imported in `src/`; `canvas-confetti` in `package.json` is never imported anywhere.
   - **Fix**: Enforce `SSRF_ALLOWED_ORIGINS` in `fetchWithRetry.ts`, use `AppError` subclasses in API routes or remove them, and uninstall `canvas-confetti` / `@types/canvas-confetti`.
3. **[Major] Weak runtime typing via `z.any()` (-2)**
   - **Evidence**: `src/app/api/advice/route.ts:15,21,22` (`category: z.any()`, `forecastHourly: z.array(z.any())`, `weather: z.any().optional()`) and `src/types/advice.ts:61` (`airSnapshot: z.any()`).
   - **Fix**: Define a strict `AirSnapshotSchema` in `src/types/air.ts` or `src/types/advice.ts` and reuse it in both `/api/advice` and `/api/ask`.
4. **[Minor] Broken `npm run start` script & inaccurate README claims (-2)**
   - **Evidence**: `package.json:8` runs `node .next/standalone/server.js`, but `next.config.ts:5-7` only enables `output: 'standalone'` when `BUILD_TARGET=docker` or `OUTPUT_STANDALONE=true`. `README.md:100,103` claims HSTS, strict CSP, and WCAG 2.2 AA contrast, which are not true in code/tests.
   - **Fix**: Change `"start"` to `"next start"` (or add `"start:standalone"`), and align `README.md` with actual headers/config.
5. **[Minor] Misleading fallback log in `src/app/page.tsx:103` (-1)**
   - **Evidence**: `console.warn('Advice generation failed, using client fallback:', err);` — no client fallback is actually set; `adviceData` remains `null` or stale.
   - **Fix**: Either invoke `generateRuleBasedAdvice` or display an honest error state in `AdviceSection`.

### B. Security — Score: 91 / 100
1. **[Major] Client-supplied `airSnapshot` accepted without strict validation (-2)**
   - **Evidence**: `src/types/advice.ts:61` (`airSnapshot: z.any()`) and `src/app/api/advice/route.ts:8-24`. Live `POST /api/ask` and `POST /api/advice` trust arbitrary client-sent AQI/PM2.5 values.
   - **Fix**: Validate `airSnapshot` with a strict Zod schema (bounded numeric ranges) or fetch/verify the snapshot server-side by `(lat, lon)`.
2. **[Major] Permissive CSP (`unsafe-eval`, `unsafe-inline`, `https: http:`) & missing HSTS (-2)**
   - **Evidence**: `next.config.ts:43-47` and live `GET /api/cities` response headers (`content-security-policy: ... script-src 'self' 'unsafe-eval' 'unsafe-inline' ... connect-src 'self' ws: wss: https: http:`; no `Strict-Transport-Security`).
   - **Fix**: Remove `'unsafe-eval'` from `script-src`, restrict `connect-src` to `'self'` (all upstream calls are server-side), and add `Strict-Transport-Security`.
3. **[Major] Spoofable IP rate limiter & unbounded `ipMap` (-2)**
   - **Evidence**: `src/lib/security/rateLimit.ts:6,49-56` blindly trusts the leftmost `x-forwarded-for` entry and never evicts expired keys from `ipMap`. `/api/air` and `/api/cities` also share unprefixed keys.
   - **Fix**: Use `req.headers.get('x-real-ip')` or the rightmost trusted proxy hop, prefix all route keys (`air:`, `cities:`), and add periodic/LRU eviction on `ipMap`.
4. **[Minor] `SSRF_ALLOWED_ORIGINS` is not enforced in `fetchWithRetry` (-1)**
   - **Evidence**: `src/lib/constants/index.ts:65-73` vs `src/lib/providers/fetchWithRetry.ts:7-29`.
   - **Fix**: Assert `SSRF_ALLOWED_ORIGINS.includes(new URL(url).origin)` inside `fetchWithRetry`.
5. **[Minor] `npm audit` reports 10 vulnerabilities (3 critical, 1 high, 6 moderate) (-1)**
   - **Evidence**: `npm audit` output (`tinypool <=2.1.1` critical, `vitest`, `vite`, `esbuild`, `glob`, `minimatch` — all in `devDependencies`).
   - **Fix**: Upgrade `vitest` / `@vitest/coverage-v8` when ready.
6. **[Minor] `DATA_GOV_IN_API_KEY` passed in query string (-1)**
   - **Evidence**: `src/lib/providers/cpcbProvider.ts:22` (`api-key=${apiKey}`) combined with `fetchWithRetry.ts:60` (`Failed to fetch from ${url}`).
   - **Fix**: Redact query parameters when logging or throwing URL errors in `fetchWithRetry.ts`.

### C. Efficiency — Score: 94 / 100
1. **[Major] Duplicate `/api/air` and `/api/advice` (Gemini) calls on profile/language change (-4)**
   - **Evidence**: `src/app/page.tsx:164,178-180`: `fetchAir` includes `profile` and `lang` in its `useCallback` deps, and `useEffect` depends on `fetchAir`. Changing language or saving profile triggers `fetchAdvice` directly (lines 120, 135) AND triggers `fetchAir` → `fetchAdvice` a second time!
   - **Fix**: Remove `profile` and `lang` from `fetchAir`'s `useCallback` dependencies (or store latest refs) so `fetchAir` only re-runs when `selectedCity` or `demoMode` changes.
2. **[Minor] Unbounded in-memory rate-limit `Map` (-1)**
   - **Evidence**: `src/lib/security/rateLimit.ts:6`.
   - **Fix**: Cap `ipMap` size (e.g. max 5,000 entries) and sweep expired records.
3. **[Minor] Monolithic client page (`src/app/page.tsx`, 419 lines) (-1)**
   - **Evidence**: `src/app/page.tsx` bundles all state, handlers, and translations into a single client component.
   - **Fix**: Split into smaller feature components/hooks.

### D. Testing — Score: 91 / 100
1. **[Major] Playwright E2E suite fails (`tests/e2e/smoke.spec.ts:141`) (-4)**
   - **Evidence**: `npx playwright test` exited with code 1; `@axe-core/playwright` reported multiple WCAG 2 AA `color-contrast` violations.
   - **Fix**: Fix the underlying contrast issues so `smoke.spec.ts` passes cleanly.
2. **[Minor] Coverage config excludes UI, API routes, and i18n (-2)**
   - **Evidence**: `vitest.config.ts:15-27` omits `src/app/api/**`, `src/app/page.tsx`, `src/components/**`, and `src/lib/i18n/**`, inflating the reported 94.27% coverage.
   - **Fix**: Include `src/app/api/**` and `src/components/**` in `coverage.include`.
3. **[Minor] Tautological SSRF test & shallow prompt-injection test (-3)**
   - **Evidence**: `tests/unit/apiRoutes.test.ts:70-75` only checks static `SSRF_ALLOWED_ORIGINS` array contents; `tests/unit/promptInjection.test.ts:62-82` only checks prompt string formatting, not `GeminiService` or `/api/ask` behavior.
   - **Fix**: Test `fetchWithRetry` rejecting disallowed origins, and test `GeminiService` / `/api/ask` with adversarial inputs and mocked LLM responses.

### E. Accessibility (WCAG 2.2 AA) — Score: 90 / 100
1. **[Critical] 10+ WCAG 2 AA `color-contrast` violations (-6)**
   - **Evidence**: `npx playwright test` (`tests/e2e/smoke.spec.ts:141`) output:
     - `text-slate-400` (`#94a3b8`) on `#ffffff` = **2.56:1** (`CitySearch.tsx:104` "Hotspots:", `AppFooter.tsx` footer text).
     - `text-amber-600` (`#d97706`) on `#fffcfc` = **3.12:1** (`AQIGauge.tsx` WHO limit text).
     - `text-slate-500` (`#64748b`) on `#fff1f2`/`#fef2f2` = **4.33:1**/**4.35:1**, and `text-slate-400` = **2.33:1**/**2.34:1** (`ForecastStrip.tsx`).
     - `text-slate-500` (`#64748b`) on `#f3f6ff` = **4.40:1** (`FollowUpBox.tsx`).
   - **Fix**: Darken `text-slate-400` → `text-slate-600`, `text-amber-600` → `text-amber-800`, and `text-slate-500` on tinted cards → `text-slate-700` (with appropriate `dark:` variants).
2. **[Minor] Hardcoded `<html lang="en">` (`src/app/layout.tsx:28`) (-2)**
   - **Evidence**: Switching to Hindi (`hi`) does not update `document.documentElement.lang`.
   - **Fix**: Sync `document.documentElement.lang = lang` in a `useEffect` in `src/app/page.tsx`.
3. **[Minor] Missing focus trap & focus restoration in `ProfileModal` (`src/components/ProfileModal.tsx:98-105`) (-2)**
   - **Evidence**: Modal handles `Escape`, but Tab can escape to background elements and focus is not restored on close.
   - **Fix**: Move focus to the modal on open, trap Tab/Shift+Tab inside, and restore focus to the trigger button on close.

### F. Problem Alignment — Score: 89 / 100
1. **[Critical] Modelled fallback (Open-Meteo) is falsely labelled "Live" instead of "Modelled" (-5)**
   - **Evidence**: `src/components/ObservationProvenance.tsx:21` checks `snapshot.source.toLowerCase().includes('model')`, whereas `src/lib/providers/openMeteoProvider.ts:82` sets `source: 'Open-Meteo High-Resolution Air Quality (CAMS/ECMWF)'` (no `"model"` substring). Live `/api/air` with keys unset returned that exact `source`, causing the UI to display a green **"Live"** badge for modelled data.
   - **Fix**: Add an explicit `isModelled?: boolean` flag on `AirSnapshot` (set `true` in `OpenMeteoProvider`) or check `snapshot.stationName.toLowerCase().includes('model')` / `'open-meteo'` in `ObservationProvenance.tsx`.
2. **[Major] Hardcoded PM2.5 (`120`) / PM10 (`180`) fallback in `CPCBDataProvider` (-3)**
   - **Evidence**: `src/lib/providers/cpcbProvider.ts:44-45`: `|| 120` and `|| 180` fabricate pollutant numbers if `pollutant_avg` is missing/zero/NaN, and line 36 (`|| records[0]`) can return a completely different city's station.
   - **Fix**: Return `null` when both PM2.5 and PM10 are missing/invalid or when no station matches the requested city/coordinates.
3. **[Minor] No server-side verification of `airSnapshot` or numeric post-check on LLM output (-2)**
   - **Evidence**: `/api/advice` and `/api/ask` accept client-supplied `airSnapshot` (`z.any()`), and `geminiService.ts:149` only validates JSON shape, not that numbers in `advice` match `airSnapshot`.
   - **Fix**: Validate `airSnapshot` strictly (or re-fetch/sign it) and add a lightweight numeric sanity check or warning if LLM text introduces unexpected AQI/PM numbers.
4. **[Minor] City search returns non-Indian cities (-1)**
   - **Evidence**: Live `GET /api/cities?q=Delhi` returned `"Delhi, New York, United States"` and `"Delhi, California, United States"`.
   - **Fix**: Filter or prioritize `country === 'India'` (or `country_code === 'IN'`) in `AirQualityService.searchCities`.

---

## 3. Top 10 Fixes (Ranked by Points Gained / Effort & Risk)

1. **Fix "Modelled" vs "Live" badge mismatch** (`src/components/ObservationProvenance.tsx:21`, `src/lib/providers/openMeteoProvider.ts:82`): Add `isModelled: true` on `OpenMeteoProvider` snapshots and check `snapshot.isModelled || snapshot.source.toLowerCase().includes('open-meteo')` in `ObservationProvenance.tsx`.
2. **Fix all 10+ WCAG 2 AA `color-contrast` violations** (`CitySearch.tsx`, `AppFooter.tsx`, `AQIGauge.tsx`, `ForecastStrip.tsx`, `FollowUpBox.tsx`): Replace `text-slate-400` → `text-slate-600`, `text-amber-600` → `text-amber-800`, and `text-slate-500` on tinted backgrounds → `text-slate-700`; verify with `npx playwright test`.
3. **Eliminate duplicate `/api/air` + `/api/advice` calls** (`src/app/page.tsx:164,178-180`): Remove `profile` and `lang` from `fetchAir`'s `useCallback` dependency array so profile/language changes only call `fetchAdvice` once.
4. **Remove hardcoded `120` / `180` and `records[0]` fallbacks in `CPCBDataProvider`** (`src/lib/providers/cpcbProvider.ts:34-46`): Return `null` if no city/station matches or if both PM2.5 and PM10 are missing/0.
5. **Replace `z.any()` with strict `AirSnapshotSchema`** (`src/types/advice.ts:61`, `src/app/api/advice/route.ts:15,21-22`): Validate `aqi`, `pm25`, `pm10`, `category`, `forecastHourly`, and `weather` with bounded Zod types.
6. **Tighten CSP & add HSTS in `next.config.ts:40-50`**: Remove `'unsafe-eval'`, restrict `connect-src` to `'self'`, and add `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
7. **Harden `rateLimit.ts` (`src/lib/security/rateLimit.ts:6,49-56`)**: Cap `ipMap` size with expired-entry sweeping, prefix `/api/air` (`air:`) and `/api/cities` (`cities:`) keys, and avoid blindly trusting spoofable `x-forwarded-for`.
8. **Sync `<html lang>` on language toggle** (`src/app/page.tsx`): Add `useEffect(() => { document.documentElement.lang = lang; }, [lang]);`.
9. **Enforce `SSRF_ALLOWED_ORIGINS` in `fetchWithRetry.ts` & redact query keys on error** (`src/lib/providers/fetchWithRetry.ts`): Check `new URL(url).origin` against `SSRF_ALLOWED_ORIGINS` and strip `?api-key=...` from error messages.
10. **Filter `/api/cities` to India & fix `package.json` `start` script** (`src/lib/providers/index.ts:46-52`, `package.json:8`): Prioritize/filter `IN` results in `searchCities`, and set `"start": "next start"`.

---

## 4. "Do Not Touch" List (Strong & Risky to Change)
- **Deterministic CPCB NAQI Calculator (`src/lib/aqi/calculator.ts`)**: Clean, pure linear-interpolation breakpoints with 97.5% test coverage.
- **2-Hour Best Outdoor Window Algorithm (`src/lib/aqi/window.ts`)**: Well-tested (100% line coverage) sliding window over hourly forecast.
- **System Prompt & Ground-Truth Builder (`src/prompts/saansSaathiPrompt.ts`, `src/prompts/builder.ts`)**: Strong anti-hallucination framing, myth-busting rules, and untrusted-input fencing.
- **Rule-Based Fallback Engine (`src/lib/advice/ruleEngine.ts`, `ruleTemplates.ts`)**: Ensures full bilingual 3-pillar advice even when `GEMINI_API_KEY` is absent or Gemini fails.
- **Reduced Motion & Print Styles (`src/app/globals.css:38-68`)**: Clean `prefers-reduced-motion` and `@media print` rules.

---

## 5. What Could Not Be Verified (and Why)
- **`npx knip`**: Blocked by Windows Application Control policy on `oxc-parser`'s native `.node` binary (`@oxc-parser/binding-win32-x64-msvc/parser.win32-x64-msvc.node`). Dead exports/deps were instead checked via `git grep`.
- **Live OpenAQ v3, CPCB (`data.gov.in`), and Gemini 2.5 Flash API responses**: Tested with API keys unset (verified fallback behavior); live authenticated responses from those 3 upstream APIs were not tested.
- **Lighthouse audit**: Not installed/run in this CLI environment; accessibility was audited via `@axe-core/playwright` instead.
