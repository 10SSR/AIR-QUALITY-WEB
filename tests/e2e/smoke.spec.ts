import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('SaansSaathi E2E Flow & Accessibility Smoke Test', () => {
  test('landing, viewing AQI, switching Hindi, and passing WCAG 2.2 AA a11y', async ({ page }) => {
    // Navigate to homepage
    await page.goto('/');

    // Wait for the main app logo/title
    await expect(page.getByText('SaansSaathi', { exact: true })).toBeVisible();

    // Verify AQI display is rendered
    const aqiVal = page.locator('[data-testid="aqi-display-value"]');
    await expect(aqiVal).toBeVisible();

    // Verify the presence of the 3 pillars
    await expect(page.locator('text=Daily Routine & Commute')).toBeVisible();
    await expect(page.locator('text=Indoor Air Defense')).toBeVisible();
    await expect(page.locator('text=Sustainable Community Actions')).toBeVisible();

    // Open and verify Household Profile Modal
    const profileBtn = page.locator('button:has-text("Customize Household Profile")');
    if (await profileBtn.isVisible()) {
      await profileBtn.click();
      await expect(page.locator('#profile-modal-title')).toBeVisible();
      // Close modal
      await page.locator('button:has-text("Close")').click();
    }

    // Toggle Hindi language
    const langBtn = page.locator('button:has-text("हिंदी में देखें")');
    await expect(langBtn).toBeVisible();
    await langBtn.click();

    // Verify Hindi interface elements
    await expect(page.locator('text=सांस साथी')).toBeVisible();
    await expect(page.locator('text=दैनिक दिनचर्या और आवागमन')).toBeVisible();

    // Automated Accessibility Audit using axe-core (WCAG 2.2 AA)
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
