import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 360, height: 690 }, isMobile: true, hasTouch: true });

async function ready(page) {
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/animations-ready/);
  await page.waitForTimeout(1600);
}

async function heroAlignment(page) {
  return page.evaluate(() => {
    const chip = document.querySelector('#headphone').getBoundingClientRect();
    const letter = document.querySelector('#hero-o').getBoundingClientRect();
    // The round body is 7.5% left of the transparent image's center after scaleX(-1).
    return {
      xError: chip.x + chip.width * (0.5 - 0.075) - (letter.x + letter.width / 2),
      yError: chip.y + chip.height / 2 - (letter.y + letter.height / 2),
      opacity: getComputedStyle(document.querySelector('#headphone')).opacity,
    };
  });
}

test('mobile Hero aligns the chip with O when browser chrome changes the visible viewport', async ({ page }) => {
  // Headless Chrome has no Android address bar. Model its viewport-height mismatch
  // explicitly: CSS vh stays at the layout height while innerHeight is smaller.
  await page.addInitScript(() => {
    window.__browserChromeHeight = 64;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => document.documentElement.clientHeight - window.__browserChromeHeight,
    });
  });
  await ready(page);
  for (const browserChromeHeight of [64, 0, 88]) {
    await page.evaluate((height) => {
      window.__browserChromeHeight = height;
      window.dispatchEvent(new Event('resize'));
    }, browserChromeHeight);
    await page.waitForTimeout(500);
    const alignment = await heroAlignment(page);
    expect(Math.abs(alignment.xError)).toBeLessThan(1);
    expect(Math.abs(alignment.yError)).toBeLessThan(1);
    expect(alignment.opacity).toBe('1');
  }
});

test('mobile Hero stays aligned on short and tall screens and after scrolling back', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await ready(page);
  for (const [width, height] of [[360, 690], [360, 780], [390, 844], [412, 915], [430, 932], [390, 1100]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    let alignment = await heroAlignment(page);
    expect(Math.abs(alignment.xError), `${width}×${height}: chip x`).toBeLessThan(1);
    expect(Math.abs(alignment.yError), `${width}×${height}: chip y`).toBeLessThan(1);
    await page.evaluate(() => document.querySelector('#section5').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(900);
    alignment = await heroAlignment(page);
    expect(Math.abs(alignment.xError), `${width}×${height}: return x`).toBeLessThan(1);
    expect(Math.abs(alignment.yError), `${width}×${height}: return y`).toBeLessThan(1);
    expect(alignment.opacity).toBe('1');
  }
  expect(errors).toEqual([]);
});
