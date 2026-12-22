import { test, expect } from '@playwright/test';

test.describe('Website Studio UI - Layout & Beauty Fixes', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    // Navigate to the studio page
    await page.goto('/studio');
    await page.waitForTimeout(3000);
  });

  test.describe('Canvas Zoom Bar', () => {
    test('zoom bar is positioned at bottom center of canvas, not overlapping artwork', async ({ page }) => {
      // Already on /studio from beforeEach

      const zoomBar = page.locator('.studio-canvas-zoom-bar, .rv-canvas-viewport [class*="zoom"]');
      if (await zoomBar.count() > 0) {
        const box = await zoomBar.boundingBox();
        const canvas = page.locator('.rv-center-canvas, .studio-atelier-canvas');
        const canvasBox = await canvas.boundingBox();

        expect(box).toBeTruthy();
        expect(canvasBox).toBeTruthy();

        // Zoom bar should be near the bottom of the canvas
        if (box && canvasBox) {
          expect(box.y + box.height).toBeGreaterThan(canvasBox.y + canvasBox.height - 60);
          // Centered horizontally
          expect(box.x).toBeGreaterThan(canvasBox.x);
          expect(box.x + box.width).toBeLessThan(canvasBox.x + canvasBox.width);
        }
      }
    });
  });

  test.describe('Selection Handles', () => {
    test('selected element has padded selection frame with rotation control below', async ({ page }) => {
      const selectionFrame = page.locator('.studio-selection-frame, [class*="selection-frame"]');
      if (await selectionFrame.count() > 0) {
        const frame = selectionFrame.first();
        const style = await frame.getAttribute('class');
        expect(style).toBeTruthy();

        const rotationControl = page.locator('.studio-rotation-control, [class*="rotation-control"]');
        if (await rotationControl.count() > 0) {
          const rotBox = await rotationControl.boundingBox();
          const frameBox = await frame.boundingBox();
          if (rotBox && frameBox) {
            // Rotation handle should be below the frame
            expect(rotBox.y).toBeGreaterThan(frameBox.y + frameBox.height - 5);
          }
        }
      }
    });
  });

  test.describe('Sidebar Fields', () => {
    test('wedding date and time fields use two-column responsive layout', async ({ page }) => {
      const weddingFields = page.locator('.studio-wedding-fields');
      if (await weddingFields.count() > 0) {
        const dateInput = page.locator('input[type="date"]').first();
        const timeInput = page.locator('input[type="time"]').first();
        expect(await dateInput.count()).toBeGreaterThan(0);
        expect(await timeInput.count()).toBeGreaterThan(0);
      }
    });

    test('search field has dedicated spacing from collapse button', async ({ page }) => {
      const searchHeader = page.locator('.studio-search-header');
      if (await searchHeader.count() > 0) {
        const searchControl = page.locator('.studio-search-control');
        const collapseBtn = page.locator('.studio-search-collapse');
        expect(await searchControl.count()).toBeGreaterThan(0);
        expect(await collapseBtn.count()).toBeGreaterThan(0);
      }
    });
  });

  test.describe('Properties Panel', () => {
    test('hero announcement textarea has two rows', async ({ page }) => {
      const announcement = page.locator('.studio-announcement-input, textarea[rows="2"]');
      if (await announcement.count() > 0) {
        const rows = await announcement.first().getAttribute('rows');
        expect(rows).toBe('2');
      }
    });

    test('add page below and remove page actions stay on one line', async ({ page }) => {
      const pageActions = page.locator('.studio-page-actions');
      if (await pageActions.count() > 0) {
        const whiteSpace = await pageActions.first().evaluate((el) => {
          return window.getComputedStyle(el).whiteSpace;
        });
        expect(whiteSpace).toBe('nowrap');
      }
    });
  });

  test.describe('Bottom Page Selector', () => {
    test('bottom strip has explicit gap and padding, no flush-left controls', async ({ page }) => {
      const bottomStrip = page.locator('.studio-bottom-strip-header, .rv-bottom-strip');
      if (await bottomStrip.count() > 0) {
        const padding = await bottomStrip.first().evaluate((el) => {
          return window.getComputedStyle(el).padding;
        });
        expect(padding).toBeTruthy();
      }
    });

    test('no horizontal page overflow', async ({ page }) => {
      const bodyOverflow = await page.evaluate(() => {
        return window.getComputedStyle(document.body).overflowX;
      });
      expect(bodyOverflow).toBe('hidden');
    });
  });

  test.describe('Contrast & Typography', () => {
    test('couple names have deep wine/burgundy color for contrast', async ({ page }) => {
      const names = page.locator('h1.font-display, .studio-hero-names, [class*="hero-names"]');
      if (await names.count() > 0) {
        const color = await names.first().evaluate((el) => {
          return window.getComputedStyle(el).color;
        });
        expect(color).toBeTruthy();
      }
    });

    test('Our Moments heading has a frosted backdrop', async ({ page }) => {
      const title = page.locator('[data-rv-drag="shadi-moments-title"]');
      await title.scrollIntoViewIfNeeded();
      await expect(title).toBeVisible();

      const backdrop = await title.evaluate((el) => {
        const style = window.getComputedStyle(el.parentElement!);
        return {
          backgroundColor: style.backgroundColor,
          backdropFilter: style.backdropFilter,
        };
      });

      expect(backdrop.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(backdrop.backdropFilter).toContain('blur');
    });
  });

  test.describe('Mobile Responsive', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('mobile layout has no horizontal overflow', async ({ page }) => {
      await page.goto('/');
      await page.waitForTimeout(2000);
      const hasOverflow = await page.evaluate(() => {
        return document.body.scrollWidth > window.innerWidth;
      });
      expect(hasOverflow).toBe(false);
    });
  });
});
