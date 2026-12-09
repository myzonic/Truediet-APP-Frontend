import { expect, test } from '@playwright/test';

/**
 * Screen 26 UI shell regression on the exported Expo web build.
 *
 * These tests render the real app at the required viewport sizes and check
 * that it boots without uncaught errors and without horizontal overflow.
 * Viewport simulation is not physical-device testing.
 */
const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 320, height: 640 },
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 393, height: 852 },
  { width: 412, height: 915 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1000, height: 700 },
];

test('app boots on the web build without uncaught page errors', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  await page.goto('/');
  await expect(page.locator('#root')).toBeVisible();
  // Let fonts/navigation settle.
  await page.waitForTimeout(4000);
  expect(pageErrors).toEqual([]);
});

for (const viewport of VIEWPORTS) {
  test(`no horizontal overflow at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('#root')).toBeVisible();
    await page.waitForTimeout(2500);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.screenshot({
      path: `artifacts/ui-${viewport.width}x${viewport.height}.png`,
      fullPage: false,
    });
  });
}
