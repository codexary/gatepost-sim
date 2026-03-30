import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
for (const scheme of ['light', 'dark'] as const)
  test(`fake gates scan and meet axe checks in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Entrance control' })).toBeVisible();
    const lane = page.getByRole('region', { name: 'gate1 lane' });
    await expect(lane.getByText('Scanner: connected')).toBeVisible();
    await lane.getByLabel('Barcode').fill('GP-000000000000');
    await lane.getByRole('button', { name: 'Scan' }).click();
    await expect(lane.getByLabel('Green light on')).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
