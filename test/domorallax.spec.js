import { test, expect } from '@playwright/test';

const wrapper = '[data-module="Domorallax"]';
const image = wrapper + ' > div';

test.beforeEach(async ({ page }) => {
  await page.goto('/test/fixture.html');
});

test('standalone script auto-discovers and scrolls with the default speed', async ({ page }) => {
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  const layer = page.locator(image);
  await expect(layer).toHaveCSS('position', 'fixed');
  await expect(layer).toHaveCSS('height', '400px');
  await expect(layer).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -100)');
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(layer).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -150)');
});

test('manual discovery adds new modules without duplicating existing ones', async ({ page }) => {
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  const first = page.locator(wrapper).first();
  await expect(first).toHaveAttribute('data-module-uid', /.+/);
  const id = await first.getAttribute('data-module-uid');
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<div data-module="Domorallax"><div></div></div>');
    window.Domorallax();
    window.Domorallax();
  });
  await expect(first).toHaveAttribute('data-module-uid', id);
  await expect(page.locator(image).last()).toHaveCSS('position', 'fixed');
  await expect(page.locator('style[id^="domorallax-clip-"]')).toHaveCount(2);
});

test('ES module uses the host Domodule and updates clipping on resize', async ({ page }) => {
  const layer = page.locator(image);
  const sharedInstance = await page.evaluate(async () => {
    const { discoverWithHost } = await import('/test/esm.js');
    return discoverWithHost();
  });
  expect(sharedInstance).toBe(true);
  await expect(layer).toHaveCSS('width', '800px');
  await page.setViewportSize({ width: 375, height: 600 });
  await expect(layer).toHaveCSS('width', '375px');
  await expect(page.locator(wrapper)).toHaveCSS('clip', 'rect(0px, 375px, 200px, 0px)');
});

test('media queries enable and disable parallax across breakpoints', async ({ page }) => {
  await page.locator(wrapper).evaluate(el => el.dataset.moduleOn = '(min-width: 700px)');
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  const layer = page.locator(image);
  await expect(layer).toHaveCSS('position', 'fixed');
  await page.setViewportSize({ width: 375, height: 600 });
  await expect(layer).toHaveCSS('position', 'static');
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(layer).toHaveCSS('position', 'fixed');
});

test('transformed parents use absolute positioning without fixed clipping', async ({ page }) => {
  await page.evaluate(() => document.body.style.transform = 'translateX(10px)');
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  await expect(page.locator(image)).toHaveCSS('position', 'absolute');
  await expect(page.locator(wrapper)).toHaveCSS('clip', 'auto');
});

for (const [speed, height] of [[-5, 1200], [0, 600], [5, 1000]]) {
  test(`speed ${speed} respects the -1 to 2 range`, async ({ page }) => {
    await page.locator(wrapper).evaluate((el, value) => el.dataset.moduleSpeed = value, speed);
    await page.addScriptTag({ url: '/dist/domorallax.js' });
    await expect(page.locator(image)).toHaveCSS('height', `${height}px`);
  });
}
