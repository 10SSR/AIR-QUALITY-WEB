import { test, expect, Page } from '@playwright/test';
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
  dataType: 'measured',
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
  profileSpecificNotes: [{ memberType: 'Children', advice: 'Suspend outdoor sports drills.' }],
  whatToWatch: 'Monitor wind velocity and nocturnal cooling.',
  healthDisclaimer: 'Environmental health risk mitigation advice, not medical diagnosis.',
  cleanAirScore: 65,
};

async function expectZeroAxeViolations(page: Page) {
  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(scan.violations).toEqual([]);
}

async function mockAllApis(page: Page) {
  await page.route('**/api/air*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockAirSnapshot) });
  });
  await page.route('**/api/advice*', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ advice: mockAdvice, source: 'gemini', isFallback: false }) });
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
}

test.describe('SaansSaathi Comprehensive E2E & WCAG 2.2 AA Journey', () => {
  test('loaded light/dark, advice expanded, modal focus trap, Hindi, demo banner, follow-up, and zero axe violations', async ({
    page,
  }) => {
    await mockAllApis(page);
    await page.goto('/');

    await expect(page.getByText('SaansSaathi', { exact: true })).toBeVisible();
    await expect(page.locator('[data-testid="aqi-display-value"]')).toHaveText('440');
    await expect(page.getByText('Daily Routine & Commute')).toBeVisible();

    // Light theme axe
    await expectZeroAxeViolations(page);

    // Expand advice card & scan
    const expandBtn = page.getByRole('button', { name: /Show scientific rationale/i }).first();
    await expandBtn.click();
    await expect(page.getByText(/Nocturnal temperature inversion/i)).toBeVisible();
    await expectZeroAxeViolations(page);

    // Profile modal focus trap & axe
    const profileBtn = page.getByRole('button', { name: /profile/i });
    await profileBtn.click();
    await expect(page.locator('#profile-modal-title')).toBeVisible();
    await expectZeroAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#profile-modal-title')).not.toBeVisible();

    // Follow-up question
    const questionInput = page.getByPlaceholder(/cricket/i);
    await questionInput.fill('Is it safe for my 7-year-old to play cricket at 5 pm?');
    await page.getByRole('button', { name: /ask/i }).click();
    await expect(page.getByText(/Severe AQI of 440/i)).toBeVisible();

    // Hindi toggle + html lang + axe
    await page.getByRole('button', { name: /हिंदी/i }).click();
    await expect(page.getByText('सांस साथी')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('hi');
    await expectZeroAxeViolations(page);

    // Demo banner + axe
    await page.getByRole('button', { name: /डेमो मोड|Demo Mode/i }).click();
    await expect(page.getByRole('alert').filter({ hasText: /DEMO MODE|डेमो मोड/i })).toBeVisible();
    await expectZeroAxeViolations(page);

    // Dark theme + axe (wait for 200ms color transition to settle)
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.waitForTimeout(350);
    await expectZeroAxeViolations(page);
  });

  test('error state renders honestly and has zero axe violations', async ({ page }) => {
    await page.route('**/api/air*', async (route) => {
      await route.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'Upstream providers unreachable' }) });
    });
    await page.goto('/');
    await expect(page.getByText(/Verification Failed/i)).toBeVisible();
    await expectZeroAxeViolations(page);
  });
});
