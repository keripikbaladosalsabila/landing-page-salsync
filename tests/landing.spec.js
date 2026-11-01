import { test, expect } from '@playwright/test';
import path from 'node:path';

const runtimeErrors = new WeakMap();
test.beforeEach(({ page }) => {
  const errors = [];
  runtimeErrors.set(page, errors);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || /GSAP target .*not found/i.test(message.text())) errors.push(message.text());
  });
});
test.afterEach(({ page }) => {
  expect(runtimeErrors.get(page)).toEqual([]);
});

async function ready(page) {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('html')).toHaveClass(/animations-ready/);
  await page.waitForTimeout(1800);
}

async function jump(page, section, alignment = 'top') {
  await page.evaluate(({ section, alignment }) => {
    const element = document.querySelector(section);
    const rect = element.getBoundingClientRect();
    const target = rect.top + window.scrollY + (alignment === 'center' ? (rect.height - window.innerHeight) / 2 : 0);
    window.scrollTo({ top: Math.max(0, target), behavior: 'instant' });
  }, { section, alignment });
  await page.waitForTimeout(1700);
}

async function state(page) {
  return page.evaluate(() => {
    const chip = document.querySelector('#headphone');
    const css = getComputedStyle(chip);
    const rect = chip.getBoundingClientRect();
    const box = (selector) => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return { x: r.x, y: r.y + window.scrollY, width: r.width, height: r.height };
    };
    return {
      scroll: window.scrollY,
      chip: { x: rect.x, y: rect.y + window.scrollY, width: rect.width, height: rect.height, opacity: Number(css.opacity) },
      layout: ['#section1', '#section2', '#section3', '#section4', '#section5', '#section3 .s3-media', '.product-section', 'footer'].map(box),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
}

test('production page loads local assets, fonts, metadata and all original content', async ({ page, request }) => {
  const errors = [];
  const failed = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', (response) => { if (response.status() >= 400) failed.push(response.url()); });
  await ready(page);
  await expect(page).toHaveTitle('Keripik Balado Salsabila');
  await expect(page.locator('main > section')).toHaveCount(5);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.product')).toHaveCount(3);
  await expect(page.locator('.price')).toHaveText(['Rp 25.000', 'Rp 25.000', 'Rp 25.000']);
  await expect(page.locator('.produksi-item:not([aria-hidden])')).toHaveCount(6);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kripikbaladosalsabila.com/');
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  await expect(page.locator('script[src*="cdn"],script[src*="unpkg"]')).toHaveCount(0);
  await page.evaluate(async () => {
    const images = [...document.images];
    images.forEach((image) => { image.loading = 'eager'; });
    await Promise.all(images.map((image) => image.decode()));
  });
  expect(await page.evaluate(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('700 16px Outfit') && document.fonts.check('400 16px "DM Sans"'))).toBe(true);
  expect((await request.get('/sitemap.xml')).status()).toBe(200);
  expect((await request.get('/robots.txt')).status()).toBe(200);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
  expect(failed).toEqual([]);
});

test('scroll choreography preserves original destinations with the approved compact mobile layout', async ({ page, context }, testInfo) => {
  const original = await context.newPage();
  // Same dependency versions, supplied locally so comparison does not depend on CDN availability.
  for (const [url, file] of [
    ['**/gsap.min.js', 'gsap/dist/gsap.min.js'],
    ['**/ScrollTrigger.min.js', 'gsap/dist/ScrollTrigger.min.js'],
    ['**/SplitText.min.js', 'gsap/dist/SplitText.min.js'],
    ['**/lenis.min.js', 'lenis/dist/lenis.min.js'],
  ]) await original.route(url, (route) => route.fulfill({ path: path.resolve('node_modules', file), contentType: 'text/javascript' }));
  await original.goto('http://127.0.0.1:4320');
  await original.evaluate(() => document.fonts.ready);
  await original.waitForTimeout(1800);
  await ready(page);
  const mobile = testInfo.project.name === 'mobile';
  const samples = [];
  for (const [section, alignment] of [['#section1', 'top'], ['#section2', 'center'], ['#section3', 'center'], ['#section4', 'center'], ['#section5', 'center'], ['#section1', 'top']]) {
    // Mobile scenes finish at the section top; the shorter highlights section
    // intentionally changes its center and the document offsets below it.
    const checkpoint = mobile ? 'top' : alignment;
    await jump(original, section, checkpoint);
    await jump(page, section, checkpoint);
    const before = await state(original);
    const after = await state(page);
    samples.push({ section, before, after });
    await testInfo.attach(`geometry-${samples.length}`, { body: JSON.stringify(samples.at(-1), null, 2), contentType: 'application/json' });
    expect(after.overflow).toBeLessThanOrEqual(0);
    const compactShift = mobile ? after.layout[2].height - before.layout[2].height : 0;
    if (mobile) expect(compactShift).toBeLessThan(0);
    for (let index = 0; index < before.layout.length; index++) {
      for (const key of ['x', 'y', 'width', 'height']) {
        if (mobile && index === 2 && key === 'height') continue;
        if (mobile && index === 5 && key === 'y') {
          expect(after.layout[index].y).toBeLessThan(before.layout[index].y);
          continue;
        }
        const expected = before.layout[index][key] + (mobile && index >= 3 && key === 'y' ? compactShift : 0);
        expect(Math.abs(after.layout[index][key] - expected), `${section}: layout ${index}.${key}`).toBeLessThan(2);
      }
    }
    for (const key of ['x', 'y', 'width', 'height']) {
      const expected = before.chip[key] + (mobile && ['#section4', '#section5'].includes(section) && key === 'y' ? compactShift : 0);
      expect(Math.abs(after.chip[key] - expected), `${section}: chip.${key}`).toBeLessThan(3);
    }
    expect(Math.abs(after.chip.opacity - before.chip.opacity)).toBeLessThan(0.03);
    if (section === '#section3') await expect(page.locator('#site-header')).toHaveClass(/is-over-dark/);
    else await expect(page.locator('#site-header')).not.toHaveClass(/is-over-dark/);
    if (section !== '#section1' || samples.length === 1) {
      const suffix = `${testInfo.project.name}-${section.slice(1)}`;
      await page.screenshot({ path: `.qa/${suffix}-astro.png` });
      await original.screenshot({ path: `.qa/${suffix}-original.png` });
    }
  }
  await testInfo.attach('geometry-comparison', { body: JSON.stringify(samples, null, 2), contentType: 'application/json' });
  await original.close();
});

test('carousel auto-scrolls, supports keyboard and drag, and Buy Now reaches products', async ({ page }, testInfo) => {
  await ready(page);
  await jump(page, '#section2');
  const carousel = page.locator('#produksi-carousel');
  const start = await carousel.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(500);
  expect(await carousel.evaluate((el) => el.scrollLeft)).toBeGreaterThan(start + 5);
  if (testInfo.project.name !== 'mobile') {
    const bounds = await carousel.boundingBox();
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    const wheelStart = await carousel.evaluate((el) => el.scrollLeft);
    await page.mouse.wheel(120, 0);
    await expect.poll(() => carousel.evaluate((el) => el.scrollLeft)).toBeGreaterThan(wheelStart + 50);
  }
  await carousel.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(1300);
  const focused = await carousel.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(300);
  expect(await carousel.evaluate((el) => el.scrollLeft)).toBeCloseTo(focused, 0);
  await page.keyboard.press('ArrowRight');
  expect(Math.abs((await carousel.evaluate((el) => el.scrollLeft)) - focused)).toBeGreaterThan(100);
  if (testInfo.project.name !== 'mobile') {
    const bounds = await carousel.boundingBox();
    const dragStart = await carousel.evaluate((el) => el.scrollLeft);
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2 - 100, bounds.y + bounds.height / 2, { steps: 8 });
    await page.mouse.up();
    expect(Math.abs((await carousel.evaluate((el) => el.scrollLeft)) - dragStart)).toBeGreaterThan(50);
  } else {
    const cdp = await page.context().newCDPSession(page);
    const bounds = await carousel.boundingBox();
    const touchStart = await carousel.evaluate((el) => el.scrollLeft);
    const x = bounds.x + bounds.width * 0.75;
    const y = bounds.y + bounds.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 15, y }] });
      await page.waitForTimeout(25);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(200);
    expect(Math.abs((await carousel.evaluate((el) => el.scrollLeft)) - touchStart)).toBeGreaterThan(30);
    await cdp.detach();
  }
  await page.waitForTimeout(1800);
  const resumed = await carousel.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(300);
  expect(await carousel.evaluate((el) => el.scrollLeft)).toBeGreaterThan(resumed + 5);
  await jump(page, '#section1');
  await page.locator('.hero-btn').click();
  await expect.poll(() => page.evaluate(() => Math.abs(document.querySelector('#section5').getBoundingClientRect().top)), { timeout: 10000 }).toBeLessThan(110);
  await expect(page.locator('#site-header')).toHaveClass(/is-visible/);
});

test('reduced motion disables Lenis, entrance motion and automatic carousel scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  expect(await page.locator('html').getAttribute('class')).not.toMatch(/lenis/);
  const chip = await state(page);
  await page.waitForTimeout(400);
  expect((await state(page)).chip).toEqual(chip.chip);
  const carousel = page.locator('#produksi-carousel');
  const initial = await carousel.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(400);
  expect(await carousel.evaluate((el) => el.scrollLeft)).toBe(initial);
  await carousel.focus();
  await page.keyboard.press('ArrowRight');
  expect(await carousel.evaluate((el) => el.scrollLeft)).toBeGreaterThan(initial);
  // Changing the preference in a running page must reinitialize once and resume motion.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('html')).toHaveClass(/lenis/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).not.toHaveClass(/lenis/);
});

test('resizing across breakpoints restores the Hero chip without duplicate text or runtime errors', async ({ page }) => {
  await ready(page);
  for (const [width, height] of [[390, 844], [834, 1112], [1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(1700);
    await jump(page, '#section2', 'center');
    await jump(page, '#section1');
    const current = await state(page);
    expect(current.overflow).toBeLessThanOrEqual(0);
    expect(current.chip.opacity).toBe(1);
    expect(current.chip.y).toBeLessThan(height);
    await expect(page.locator('h1')).toHaveCount(1);
    expect((await page.locator('h1').textContent()).replace(/\s+/g, '')).toBe('KERIPIKBALADOSALSABILA');
  }
});

test('content and anchor navigation remain usable with JavaScript disabled', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: testInfo.project.use.viewport });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('#hero-o')).toHaveCSS('color', 'rgb(89, 55, 32)');
  await expect(page.locator('#headphone')).toHaveCSS('visibility', 'hidden');
  await page.locator('.hero-btn').click();
  await expect(page).toHaveURL(/#section5$/);
  await expect(page.locator('.product')).toHaveCount(3);
  await context.close();
});
