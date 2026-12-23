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
  await expect(page.locator(wrapper)).toHaveCount(2);
  await expect(page.locator(wrapper).last()).toHaveCSS('clip-path', 'inset(0px)');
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
  await expect(page.locator(wrapper)).toHaveCSS('clip-path', 'inset(0px)');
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
  await expect(page.locator(wrapper)).toHaveCSS('clip-path', 'none');
});

for (const [speed, height] of [[-5, 1200], [0, 600], [5, 1000]]) {
  test(`speed ${speed} respects the -1 to 2 range`, async ({ page }) => {
    await page.locator(wrapper).evaluate((el, value) => el.dataset.moduleSpeed = value, speed);
    await page.addScriptTag({ url: '/dist/domorallax.js' });
    await expect(page.locator(image)).toHaveCSS('height', `${height}px`);
  });
}

test('reduced motion takes precedence and restores author styles on live changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const container = page.locator(wrapper);
  const layer = page.locator(image);
  await container.evaluate(el => {
    el.dataset.moduleOn = '(min-width: 700px)';
    el.style.clipPath = 'inset(5px)';
    el.firstElementChild.style.cssText = 'height: 100%; background: teal';
  });
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  await expect(container).toHaveAttribute('data-module-uid', /.+/);
  await expect(layer).toHaveCSS('position', 'static');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(layer).toHaveCSS('position', 'fixed');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(layer).toHaveCSS('position', 'static');
  await expect(layer).toHaveCSS('height', '200px');
  await expect(layer).toHaveCSS('transform', 'none');
  await expect(layer).toHaveCSS('background-color', 'rgb(0, 128, 128)');
  await expect(container).toHaveCSS('clip-path', 'inset(5px)');
});

test('wrapper-only resizes recalculate the layer', async ({ page }) => {
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  const layer = page.locator(image);
  await expect(layer).toHaveCSS('width', '800px');
  await page.locator(wrapper).evaluate(el => {
    el.style.width = '300px';
    el.style.height = '400px';
  });
  await expect(layer).toHaveCSS('width', '300px');
  await expect(layer).toHaveCSS('height', '500px');
});

test('entering the viewport without scrolling updates the transform', async ({ page }) => {
  const container = page.locator(wrapper);
  await container.evaluate(el => el.style.top = '900px');
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  await expect(container).toHaveAttribute('data-module-uid', /.+/);
  await expect(container).not.toBeInViewport();
  await container.evaluate(el => el.style.top = '100px');
  await expect(page.locator(image)).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -50)');
});

test('scroll, resize and clipping still work without observers or clip-path', async ({ page }) => {
  await page.evaluate(() => {
    window.IntersectionObserver = undefined;
    window.ResizeObserver = undefined;
    CSS.supports = () => false;
  });
  await page.addScriptTag({ url: '/dist/domorallax.js' });
  const container = page.locator(wrapper);
  await expect(container).toHaveCSS('clip', 'rect(0px, 800px, 200px, 0px)');
  await page.setViewportSize({ width: 375, height: 600 });
  await expect(container).toHaveCSS('clip', 'rect(0px, 375px, 200px, 0px)');
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(container).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(page.locator(image)).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -150)');
});
