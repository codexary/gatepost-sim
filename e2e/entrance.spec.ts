import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('fake gates scan through the page and meet axe checks', async ({ page }) => {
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
