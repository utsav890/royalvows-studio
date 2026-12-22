import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test.describe('Capture Studio Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/studio');
    await page.waitForTimeout(3000);
  });

  test('full studio page screenshot', async ({ page }) => {
    await page.screenshot({ path: 'test-results/full-studio-page.png', fullPage: true });
  });

  test('header area screenshot', async ({ page }) => {
    await page.screenshot({ path: 'test-results/header-area.png', fullPage: false });
  });

  test('canvas area screenshot', async ({ page }) => {
    const canvas = page.locator('.rv-center-canvas, .studio-atelier-canvas');
    await canvas.waitFor({ state: 'visible' });
    const box = await canvas.boundingBox();
    if (box) {
      await page.screenshot({
        path: 'test-results/canvas-area.png',
        clip: { x: box.x, y: box.y, width: box.width, height: box.height },
      });
    }
  });
});
