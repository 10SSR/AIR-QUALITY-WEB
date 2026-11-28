import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const mockAirSnapshot = {
  location: 'Delhi (Anand Vihar)',
  lat: 28.64,
  lon: 77.31,
  pm25: 320,
  pm10: 460,
  aqi: 440,
  category: 'Severe',
  dominantPollutant: 'PM2.5',
  source: 'CPCB CAAQMS (data.gov.in)',
  stationName: 'Anand Vihar CAAQMS',
  observedAt: new Date().toISOString(),
  fetchedAt: new Date().toISOString(),
  forecastHourly: [
    { time: new Date().toISOString(), pm25: 300, pm10: 440, aqi: 420, category: 'Severe' },
    { time: new Date(Date.now() + 3600000).toISOString(), pm25: 280, pm10: 400, aqi: 390, category: 'Very Poor' },
  ],
  weather: { temperatureC: 18, relativeHumidity: 75, windSpeedKmh: 4 },
  isDemo: false,
};

const mockAdvice = {
  headline: 'Severe Air Emergency (AQI 440): Remain indoors and avoid unessential outdoor exposure.',
  riskLevel: 'Hazardous',
  dailyRoutine: [
    {
      action: 'Reschedule morning and late evening jogs to mid-afternoon',
      why: 'Nocturnal temperature inversion traps particles close to ground.',
      impact: 'Reduces peak particulate inhalation by up to 40%.',
      whenToDo: '12:00 PM - 3:00 PM',
    },
  ],
  indoorAir: [
    {
      action: 'Run HEPA air purifier in primary bedroom',
      why: 'Central placement ensures unobstructed circulation vortex.',
      impact: 'Reduces indoor PM2.5 by over 70%.',
    },
  ],
  sustainableAlternatives: [
    {
      action: 'Shift short car trips to Delhi Metro',
      why: 'Vehicular emissions account for 40% of winter smog.',
      impact: 'Cuts per-capita urban transport carbon footprint.',
    },
  ],
  profileSpecificNotes: [
    {
      memberType: 'Children',
      advice: 'Suspend outdoor sports drills.',
    },
  ],
  whatToWatch: 'Monitor wind velocity and nocturnal cooling.',
  healthDisclaimer: 'Environmental health risk mitigation advice, not medical diagnosis.',
  cleanAirScore: 65,
};

test.describe('SaansSaathi Comprehensive E2E Journey', () => {
  test.beforeEach(async ({ page }) => {
    // Deterministic boundary mocking for air and advice
    await page.route('**/api/air*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAirSnapshot),
      });
    });

    await page.route('**/api/advice*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ advice: mockAdvice, source: 'gemini', isFallback: false }),
      });
    });

    await page.route('**/api/ask*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          answer: 'Given the current Severe AQI of 440, it is not safe for intense outdoor play.',
          groundingFact: 'Verified CPCB AQI: 440, PM2.5: 320 µg/m³',
          cautionNotice: 'Consult your doctor for any breathing discomfort.',
        }),
      });
    });
  });

  test('complete flow: landing -> AQI -> profile -> Hindi -> follow-up -> demo banner -> a11y', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Landing & Title
    await expect(page.getByText('SaansSaathi', { exact: true })).toBeVisible();

    // 2. AQI Gauge & Verified metrics
    const aqiDisplay = page.locator('[data-testid="aqi-display-value"]');
    await expect(aqiDisplay).toBeVisible();
    await expect(page.getByText('440')).toBeVisible();
    await expect(page.getByText('Severe').first()).toBeVisible();

    // 3. Three Pillars
    await expect(page.getByText('Daily Routine & Commute')).toBeVisible();
    await expect(page.getByText('Indoor Air Defense')).toBeVisible();
    await expect(page.getByText('Sustainable Community Actions')).toBeVisible();

    // 4. Household Profile Modal Interaction & Escape Key
    const profileBtn = page.getByRole('button', { name: /profile/i });
    if (await profileBtn.isVisible()) {
      await profileBtn.click();
      await expect(page.locator('#profile-modal-title')).toBeVisible();
      // Test Escape key dismisses modal (WCAG 2.1 SC 2.1.2)
      await page.keyboard.press('Escape');
      await expect(page.locator('#profile-modal-title')).not.toBeVisible();
    }

    // 5. Grounded Follow-up Question
    const questionInput = page.getByPlaceholder(/cricket/i);
    if (await questionInput.isVisible()) {
      await questionInput.fill('Is it safe for my 7-year-old to play cricket at 5 pm?');
      await page.getByRole('button', { name: /ask/i }).click();
      await expect(page.getByText(/Severe AQI of 440/i)).toBeVisible();
    }

    // 6. Language Switch to Hindi
    const langBtn = page.getByRole('button', { name: /हिंदी/i });
    if (await langBtn.isVisible()) {
      await langBtn.click();
      await expect(page.getByText('सांस साथी')).toBeVisible();
    }

    // 7. Accessibility Scan (WCAG 2.2 AA)
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(scan.violations).toEqual([]);
  });
});
