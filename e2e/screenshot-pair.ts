import type { Page } from '@playwright/test';

export async function screenshotPair(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.screenshot({
      path: `docs/screenshots/${name}${scheme === 'dark' ? '.dark' : ''}.png`,
      animations: 'disabled',
    });
  }
}
