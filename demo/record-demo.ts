import { chromium, Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const DEMO_DIR = path.resolve(__dirname);
const RAW_VIDEO_DIR = path.join(DEMO_DIR, 'raw_recordings');

if (!fs.existsSync(RAW_VIDEO_DIR)) {
  fs.mkdirSync(RAW_VIDEO_DIR, { recursive: true });
}

// Overlay helper for high-contrast legible captions + mouse click indicator
async function setupCaptionAndCursorOverlay(page: Page) {
  await page.evaluate(() => {
    // 1. Caption Container
    const bar = document.createElement('div');
    bar.id = 'demo-caption-overlay';
    bar.setAttribute('style', `
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      width: 85%;
      max-width: 1200px;
      background: rgba(15, 23, 42, 0.95);
      border: 2px solid #4f46e5;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(12px);
      color: #ffffff;
      padding: 16px 28px;
      border-radius: 18px;
      z-index: 9999999;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 24px;
      font-weight: 700;
      line-height: 1.4;
      text-align: center;
      letter-spacing: -0.01em;
      transition: all 0.3s ease-in-out;
      pointer-events: none;
    `);
    bar.innerHTML = '<span id="demo-caption-text">SaansSaathi: Real-time, Personalised Air-Quality Guidance</span>';
    document.body.appendChild(bar);

    // 2. Click effect ring
    const clickRing = document.createElement('div');
    clickRing.id = 'demo-click-indicator';
    clickRing.setAttribute('style', `
      position: fixed;
      width: 36px;
      height: 36px;
      border: 3px solid #6366f1;
      background: rgba(99, 102, 241, 0.25);
      border-radius: 50%;
      pointer-events: none;
      z-index: 9999998;
      display: none;
      transform: translate(-50%, -50%);
      transition: transform 0.25s ease-out, opacity 0.25s ease-out;
    `);
    document.body.appendChild(clickRing);

    window.addEventListener('click', (e) => {
      clickRing.style.left = `${e.clientX}px`;
      clickRing.style.top = `${e.clientY}px`;
      clickRing.style.display = 'block';
      clickRing.style.transform = 'translate(-50%, -50%) scale(1.6)';
      clickRing.style.opacity = '1';
      setTimeout(() => {
        clickRing.style.transform = 'translate(-50%, -50%) scale(1)';
        clickRing.style.opacity = '0';
        setTimeout(() => { clickRing.style.display = 'none'; }, 250);
      }, 350);
    }, true);
  });
}

async function setCaption(page: Page, text: string) {
  console.log(`[CAPTION] ${text}`);
  await page.evaluate((msg: string) => {
    const el = document.getElementById('demo-caption-text');
    if (el) {
      el.textContent = msg;
      const bar = document.getElementById('demo-caption-overlay');
      if (bar) {
        bar.style.transform = 'translateX(-50%) scale(1.02)';
        setTimeout(() => {
          bar.style.transform = 'translateX(-50%) scale(1)';
        }, 180);
      }
    }
  }, text);
}

// Gentle smooth scroll helper
async function smoothScroll(page: Page, targetY: number, steps = 12, delayMs = 30) {
  await page.evaluate(async (params: { targetY: number; steps: number; delayMs: number }) => {
    const startY = window.scrollY;
    const diff = params.targetY - startY;
    for (let i = 1; i <= params.steps; i++) {
      window.scrollTo(0, startY + (diff * (i / params.steps)));
      await new Promise(r => setTimeout(r, params.delayMs));
    }
  }, { targetY, steps, delayMs });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runDemo() {
  console.log('🚀 Starting SaansSaathi Playwright Video Recording Session...');

  const browser = await chromium.launch({
    headless: false, // Windowed capture preserves 30fps smooth compositor
    args: [
      '--window-size=1920,1080',
      '--start-maximized',
      '--force-device-scale-factor=1',
      '--disable-infobars',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: RAW_VIDEO_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();

  try {
    // ----------------------------------------------------
    // SCENE 1 (0 - 8s): Landing and Onboarding
    // ----------------------------------------------------
    console.log('--- SCENE 1: Landing & Initialization ---');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await setupCaptionAndCursorOverlay(page);
    await setCaption(page, 'SaansSaathi: Real-time, Personalised Air-Quality Guidance for Indian Families');
    await sleep(4000);

    // Highlight app header and badges
    await page.hover('text=Live Verified Ground Data');
    await sleep(2500);

    // ----------------------------------------------------
    // SCENE 2 (8 - 22s): Live Delhi Data Provenance & WHO Ratios
    // ----------------------------------------------------
    console.log('--- SCENE 2: Delhi Live AQI & Provenance ---');
    await setCaption(page, 'All numbers come from live public APIs (OpenAQ / CPCB). The AI never invents AQI values.');
    await page.click('button:has-text("Delhi")');
    await page.waitForSelector('[data-testid="aqi-display-value"]', { timeout: 8000 });
    await sleep(1500);

    // Hover over CPCB gauge and WHO multiplier cards
    await page.hover('[data-testid="aqi-display-value"]');
    await sleep(2500);

    await page.hover('text=WHO 24h limit');
    await sleep(2500);

    // Zoom attention into source and timestamp
    await page.hover('text=Data Source:');
    await sleep(2500);

    // ----------------------------------------------------
    // SCENE 3 (22 - 34s): 24h Forecast Strip & Best Window Card
    // ----------------------------------------------------
    console.log('--- SCENE 3: Forecast Strip & Best Outdoor Window ---');
    await setCaption(page, 'Best time to step out: Algorithmic 2-hour lowest exposure window computed from hourly forecast.');
    await smoothScroll(page, 320);
    await sleep(1500);

    await page.hover('text=Best Window to Step Outside');
    await sleep(3500);

    await page.hover('text=24-Hour Forecast & Particulate Curve');
    await sleep(4000);

    // ----------------------------------------------------
    // SCENE 4 (34 - 64s): Household Profile & 3 Pillars Expansion
    // ----------------------------------------------------
    console.log('--- SCENE 4: Household Profile & 3 Pillars Detailed Walkthrough ---');
    await smoothScroll(page, 0);
    await sleep(1000);

    await setCaption(page, 'Customising Household Profile: Young children, senior citizens, two-wheeler commute.');
    const profileBtn = page.locator('button:has-text("Customize Household Profile")');
    await profileBtn.click();
    await page.waitForSelector('#profile-modal-title', { timeout: 5000 });
    await sleep(1500);

    // Toggle Young Children & Seniors
    const childrenCheckbox = page.locator('label:has-text("Young Children") input');
    if (!(await childrenCheckbox.isChecked())) {
      await childrenCheckbox.click();
      await sleep(700);
    }

    const seniorsCheckbox = page.locator('label:has-text("Senior Citizens") input');
    if (!(await seniorsCheckbox.isChecked())) {
      await seniorsCheckbox.click();
      await sleep(700);
    }

    // Select Commute Mode: Motorbike / Scooter (two-wheeler)
    await page.selectOption('select', 'two-wheeler');
    await sleep(1200);

    // Click Close or Save & Update Guidance
    const closeBtn = page.locator('div[role="dialog"] button:has-text("Close")');
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await sleep(2000);

    // Scroll to Advice Section
    await smoothScroll(page, 620);
    await sleep(1200);

    // Pillar 1: Daily Routine & Commute
    await setCaption(page, 'Pillar 1: Daily Routine & Commute — Explaining physiological "Why this works" and expected exposure impact.');
    const routineExpand = page.locator('button[aria-label*="Show scientific rationale"]').first();
    await routineExpand.click();
    await sleep(5500);

    // Pillar 2: Indoor Air Defense
    await smoothScroll(page, 950);
    await setCaption(page, 'Pillar 2: Indoor Air Defense — Purifier placement, wet mopping, and eliminating indoor incense hazards.');
    const indoorExpand = page.locator('button[aria-label*="Show scientific rationale"]').nth(2);
    if (await indoorExpand.isVisible()) {
      await indoorExpand.click();
      await sleep(5500);
    }

    // Pillar 3: Sustainable Alternatives
    await smoothScroll(page, 1250);
    await setCaption(page, 'Pillar 3: Sustainable Community Actions — Public transit and zero waste-burning alternatives.');
    const sustainExpand = page.locator('button[aria-label*="Show scientific rationale"]').nth(4);
    if (await sustainExpand.isVisible()) {
      await sustainExpand.click();
      await sleep(5000);
    }

    // ----------------------------------------------------
    // SCENE 5 (64 - 76s): Location Switch to Mumbai
    // ----------------------------------------------------
    console.log('--- SCENE 5: Switch to Mumbai (Proving Live Dynamic Data) ---');
    await smoothScroll(page, 0);
    await setCaption(page, 'Switching City to Mumbai: Proving live non-hardcoded data with distinct coastal dispersion metrics.');
    await sleep(1000);

    await page.click('button:has-text("Mumbai")');
    await sleep(3500);

    await page.hover('[data-testid="aqi-display-value"]');
    await sleep(3500);

    // ----------------------------------------------------
    // SCENE 6 (76 - 86s): Complete Hindi Language Toggle
    // ----------------------------------------------------
    console.log('--- SCENE 6: Hindi Localization Toggle ---');
    await setCaption(page, 'Full Hindi Support: Instant bilingual toggle into natural, culturally fluent Devanagari Hindi.');
    await page.click('button:has-text("हिंदी में देखें")');
    await sleep(2000);

    await smoothScroll(page, 450);
    await sleep(3500);

    await smoothScroll(page, 0);
    // Switch back to English for follow-up inquiry
    await page.click('button:has-text("View in English")');
    await sleep(1500);

    // ----------------------------------------------------
    // SCENE 7 (86 - 96s): Grounded Follow-up Question
    // ----------------------------------------------------
    console.log('--- SCENE 7: Grounded Follow-Up AI Inquiry ---');
    await smoothScroll(page, 1400);
    await setCaption(page, 'Grounded Follow-up: Answering sensitive health questions anchored strictly on verified live data.');

    const askInput = page.locator('input[placeholder*="play cricket"]');
    await askInput.fill('Is it safe for my 7-year-old to play cricket at 5 pm?');
    await sleep(800);

    await page.click('button:has-text("Ask SaansSaathi")');
    await sleep(4500);

    // ----------------------------------------------------
    // SCENE 8 (96 - 104s): Graceful Fallback Mode Proof
    // ----------------------------------------------------
    console.log('--- SCENE 8: Graceful Fallback Demonstration ---');
    await smoothScroll(page, 0);
    await setCaption(page, 'Graceful Fallback: Deterministic rule engine activates if AI is unavailable. The app is always useful.');

    // Toggle Demo Mode
    await page.click('button:has-text("Demo Mode")');
    await sleep(2500);

    // ----------------------------------------------------
    // SCENE 9 (104 - 110s): Dark Mode, Mobile Viewport & Quality Montage
    // ----------------------------------------------------
    console.log('--- SCENE 9: Closing Montage ---');
    await setCaption(page, 'Tested, Accessible (WCAG 2.2 AA), Containerized for Google Cloud Run. Built for Indian lungs.');
    
    // Resize viewport to mobile view to showcase responsive design
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(2500);

    // Restore 1080p desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await sleep(2500);

    console.log('✅ Video scenario flow completed smoothly!');
  } catch (error) {
    console.error('❌ Error during demo automation:', error);
    throw error;
  } finally {
    await page.close();
    await context.close();
    await browser.close();
  }
}

runDemo().catch((err) => {
  console.error(err);
  process.exit(1);
});
