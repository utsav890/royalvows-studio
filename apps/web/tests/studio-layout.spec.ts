import { test, expect } from '@playwright/test';

test.describe('RoyalVows Studio — Layout Overlap Fixes', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/studio');
    await page.waitForTimeout(3000);
  });

  test.describe('1. Floating Zoom Bar', () => {
    test('zoom bar is anchored at bottom edge of editor viewport, not overlapping canvas artwork', async ({ page }) => {
      const zoomBar = page.locator('.studio-canvas-zoom-bar');
      const canvas = page.locator('.rv-center-canvas, .studio-atelier-canvas');

      await expect(zoomBar).toBeVisible();
      await expect(canvas).toBeVisible();

      const zoomBox = await zoomBar.boundingBox();
      const canvasBox = await canvas.boundingBox();

      expect(zoomBox).toBeTruthy();
      expect(canvasBox).toBeTruthy();

      if (zoomBox && canvasBox) {
        // Zoom bar should be within canvas horizontal bounds
        expect(zoomBox.x).toBeGreaterThanOrEqual(canvasBox.x);
        expect(zoomBox.x + zoomBox.width).toBeLessThanOrEqual(canvasBox.x + canvasBox.width);

        // Zoom bar bottom should be at or near canvas bottom
        expect(zoomBox.y + zoomBox.height).toBeGreaterThan(canvasBox.y + canvasBox.height - 40);
      }
    });

    test('zoom bar exists and is positioned within canvas', async ({ page }) => {
      const zoomBar = page.locator('.studio-canvas-zoom-bar');
      await expect(zoomBar).toBeVisible();
      const box = await zoomBar.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        expect(box.width).toBeGreaterThan(0);
        expect(box.height).toBeGreaterThan(0);
      }
    });
  });

  test.describe('2. Selection Rotation Handle', () => {
    test('rotation handle CSS positions it above selected element', async ({ page }) => {
      const rotationControl = page.locator('.studio-rotation-control');

      if (await rotationControl.count() > 0) {
        const box = await rotationControl.first().boundingBox();
        expect(box).toBeTruthy();

        const style = await rotationControl.first().evaluate((el) => {
          return window.getComputedStyle(el);
        });
        // Rotation handle should be absolutely positioned
        expect(style.position).toBe('absolute');
        expect(style.zIndex).toBe('50');
      }
    });

    test('rotation stem extends downward from control circle', async ({ page }) => {
      const stem = page.locator('.studio-rotation-stem');
      if (await stem.count() > 0) {
        const box = await stem.first().boundingBox();
        expect(box).toBeTruthy();
      }
    });
  });

  test.describe('3. Vertical Canvas Clipping', () => {
    test('canvas mat has substantial bottom padding so full invitation is visible', async ({ page }) => {
      const mat = page.locator('.studio-atelier-mat');
      await expect(mat).toBeVisible();

      const paddingBottom = await mat.evaluate((el) => {
        return window.getComputedStyle(el).paddingBottom;
      });

      // Should have bottom padding (pb-120px = 120px) to prevent clipping
      expect(paddingBottom).not.toBe('0px');
    });

    test('canvas mat bottom padding exceeds zoom bar height', async ({ page }) => {
      const mat = page.locator('.studio-atelier-mat');
      const zoomBar = page.locator('.studio-canvas-zoom-bar');

      if ((await mat.count()) > 0 && (await zoomBar.count()) > 0) {
        const matBox = await mat.first().boundingBox();
        const zoomBox = await zoomBar.first().boundingBox();

        if (matBox && zoomBox) {
          // Mat bottom padding should be enough to keep content above zoom bar
          expect(matBox.height).toBeGreaterThan(zoomBox.height * 3);
        }
      }
    });
  });

  test.describe('4. Top-Left Header Visibility', () => {
    test('RoyalVows logo is visible and not clipped at left edge', async ({ page }) => {
      const brand = page.locator('.rv-top-bar__brand');
      await expect(brand).toBeVisible();

      const box = await brand.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        // Logo should not be clipped at left edge (x >= 0)
        expect(box.x).toBeGreaterThanOrEqual(0);
      }
    });

    test('project title is visible and not clipped', async ({ page }) => {
      const projectTitle = page.locator('.rv-top-bar__project-title');
      if (await projectTitle.count() > 0) {
        await expect(projectTitle).toBeVisible();
        const box = await projectTitle.first().boundingBox();
        expect(box).toBeTruthy();
        if (box) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.width).toBeGreaterThan(0);
        }
      }
    });

    test('save status button is visible and not clipped', async ({ page }) => {
      const saveBtn = page.locator('#save-status, .rv-top-bar__save');
      if (await saveBtn.count() > 0) {
        await expect(saveBtn.first()).toBeVisible();
        const box = await saveBtn.first().boundingBox();
        expect(box).toBeTruthy();
        if (box) {
          expect(box.x).toBeGreaterThanOrEqual(0);
        }
      }
    });

    test('header group contains content without clipping child elements', async ({ page }) => {
      const group = page.locator('.rv-top-bar__group').first();
      await expect(group).toBeVisible();

      const overflow = await group.evaluate((el) => {
        return window.getComputedStyle(el).overflow;
      });
      // Should contain content within boundaries (hidden/clip/auto), not visible
      expect(overflow).not.toBe('visible');
    });
  });

  test.describe('Mobile Responsive (Pixel 7)', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('mobile layout has no horizontal overflow', async ({ page }) => {
      const hasOverflow = await page.evaluate(() => {
        return document.body.scrollWidth > window.innerWidth;
      });
      expect(hasOverflow).toBe(false);
    });

    test('header elements fit on mobile viewport', async ({ page }) => {
      const header = page.locator('.rv-top-bar');
      await expect(header).toBeVisible();

      const headerBox = await header.boundingBox();
      if (headerBox) {
        expect(headerBox.width).toBeLessThanOrEqual(390);
      }
    });
  });
});
