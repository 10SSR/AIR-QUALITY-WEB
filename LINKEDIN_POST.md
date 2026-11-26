# LinkedIn Post Draft: Launching SaansSaathi (सांस साथी)

Every winter across northern India, the air turns into a hazardous grey soup. From Anand Vihar in Delhi to Patna and Kolkata, millions of families check air quality apps only to encounter scary red numbers, conflicting advice, and zero practical guidance on what to actually do about their morning commute, their kids' school routines, or their elderly parents' respiratory safety.

Worse: most AI apps today hallucinate AQI values or spit out generic Western advice ("just switch on central whole-home HVAC").

For **PromptWars Challenge 6 (Hack2skill)**, I built **SaansSaathi** ("breath companion"): a production-grade, GenAI-powered urban air quality assistant that puts verified ground truth first.

---

### 🛡️ The Non-Negotiable Grounding Rule
**The LLM NEVER touches or invents AQI or PM numbers.**
Every single number displayed—from the CPCB NAQI score to the 3x/12x WHO guideline ratios—comes directly from live public monitoring APIs (OpenAQ v3, CPCB data.gov.in, and Open-Meteo).

Gemini 2.5 Flash acts exclusively as a calm, culturally grounded contextual interpreter that translates verified station readings and household profiles into structured, actionable life-defense plans:
1. **Daily Routine & Commute**: Rescheduling workouts to afternoon inversion-lifting windows, metro vs open two-wheelers, certified N95 fitment.
2. **Indoor Air Defense**: Air purifier placement, wet mopping instead of dry broom sweeping, busting the indoor plant myth (houseplants do not filter toxic micro-particulates!), and DIY Corsi-Rosenthal box fans for families on a budget.
3. **Sustainable Community Actions**: Individual choices that reduce ground-level emissions during critical winter inversions.

---

### ⚙️ The Tech Architecture
- **Framework**: Next.js 16 (App Router) + TypeScript Strict + Tailwind CSS
- **GenAI**: `@google/genai` SDK + Gemini 2.5 Flash with structured JSON schemas (`responseSchema`) validated via Zod.
- **Resilient Fallback Chain**: Multi-tier data provider with in-memory TTL caching. If AI is unreachable, a deterministic rule-based advice engine takes over instantly.
- **Accessibility & Security**: Tested against WCAG 2.2 AA standards with automated Axe checks; sliding-window per-IP rate limiting, strict CSP, and full English/Hindi (हिंदी) bilingual support.
- **Deploy Ready**: Multi-stage Docker container deployed to Google Cloud Run.

---

Huge thanks to Google DeepMind and Hack2skill for creating PromptWars and pushing engineers to build AI applications where accuracy, safety, and human impact matter above all else.

🔗 GitHub: [https://github.com/your-username/saans-saathi](https://github.com/your-username/saans-saathi)
⚡ Live Prototype: [https://saans-saathi.run.app](https://saans-saathi.run.app)

#PromptWars #Hack2skill #GenAI #GoogleGemini #NextJS #AirQuality #CleanAirIndia #FullStack #BuildInPublic
