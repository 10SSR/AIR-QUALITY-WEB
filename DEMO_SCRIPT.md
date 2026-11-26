# DEMO_SCRIPT.md — SaansSaathi 2-3 Minute Video Walkthrough Script

This script is structured for a 2.5-minute recorded video submission showcasing both code rigor and live user experience.

---

### [0:00 - 0:25] Introduction & The Grounding Law
- **Visual**: Open browser at `http://localhost:3000`. Clean UI with Delhi selected.
- **Speaker**:
  > "Hello judges! This is SaansSaathi, a GenAI air quality assistant built for Indian families battling winter smog.
  > Our non-negotiable core principle: The LLM NEVER invents, estimates, or guesses AQI or PM numbers.
  > Notice right here on the dashboard: The CPCB AQI of 418, PM2.5 of 285 µg/m³, and the 19x WHO limit ratio are calculated deterministically in TypeScript code from live public stations.
  > You can see the full observation provenance right here: station name, data source, and an exact timestamp showing 'Updated 12 min ago'."

---

### [0:25 - 0:55] 24h Forecast & Best Outdoor Window
- **Visual**: Scroll to the Best Window Card and 24-Hour Forecast Strip.
- **Speaker**:
  > "Rather than generic warnings, SaansSaathi analyzes the next 24 hours of hourly atmospheric forecast data to find the safest 2-hour window to step outside.
  > Right now, it identifies 12:00 PM to 2:00 PM when solar heating breaks the morning temperature inversion.
  > The horizontal forecast strip displays hourly PM curves so commuters can plan their daily travel."

---

### [0:55 - 1:30] Three Pillars & Household Personalization
- **Visual**: Open the "Customize Household Profile" modal. Toggle "Young Children", "Senior Citizens", and select "Owns Air Purifier". Save.
- **Speaker**:
  > "No two families face the same risk. Let's open our zero-login Household Profile.
  > We toggle young children with developing lungs, senior citizens, and indicate that we have a bedroom air purifier.
  > Instantly, Gemini 2.5 Flash synthesizes this context against the verified station numbers into three distinct pillars:
  > 1. Daily Routine & Commute: Recommending enclosed Metro transit over open two-wheelers, and strict N95 usage.
  > 2. Indoor Air Defense: Specifying exact purifier placement away from corners and warning against indoor agarbatti or dry sweeping.
  > 3. Sustainable Alternatives: Actionable steps to prevent open waste burning.
  > Notice every single card includes a scientific 'Why This Works' and qualitative 'Expected Impact' explanation."

---

### [1:30 - 1:55] Hindi Toggle & Grounded Follow-Up
- **Visual**: Click "हिंदी में देखें". The entire dashboard and advice seamlessly switch to natural Hindi. Type into the follow-up box: *"Can my 7-year-old play football outside at 5 PM?"*
- **Speaker**:
  > "With one click, our UI switches completely to natural Devanagari Hindi.
  > We also have a grounded follow-up box. Let's ask: 'Can my 7-year-old play football outside at 5 PM?'
  > Even with free-form questions, our prompt builder treats user text as untrusted data and strictly grounds the answer on today's verified AQI, explaining why developing lungs must avoid vigorous exertion during peak evening smog."

---

### [1:55 - 2:30] Demo Mode, Fallback Architecture & Test Suite
- **Visual**: Switch on the Demo Mode toggle (shows persistent banner). Then switch to the terminal to display passing test suites.
- **Speaker**:
  > "For judging resilience, we have an explicit Demo Mode with historical data for Delhi, Noida, Mumbai, Kolkata, and Patna—clearly labeled with a persistent warning banner.
  > If the AI API ever fails or keys expire, our deterministic rule-based advice engine takes over automatically.
  > In the terminal: our full Vitest unit test suite covering AQI boundaries, WHO ratios, prompt builders, rate limiters, and our Playwright automated WCAG 2.2 AA accessibility scan all pass with zero errors.
  > SaansSaathi is containerized and ready for Google Cloud Run deployment. Thank you!"
