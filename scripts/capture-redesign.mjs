import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('docs/redesign', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [width, height] of [[1440, 900], [1920, 1080], [390, 844], [430, 932]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 768, isMobile: width < 768 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const shot = async name => {
      await page.evaluate(() => document.fonts.ready);
      await page.locator('img:visible').evaluateAll(images => Promise.all(images.filter(image => {
        const box = image.getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0;
      }).map(image => image.decode().catch(() => {}))));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow: ${name} ${width}`);
      await page.screenshot({ path: `docs/redesign/${name}-${width}.png` });
    };
    await page.goto('http://127.0.0.1:5173/product/trousers');
    await shot('after');
    await page.getByRole('button', { name: 'Фото 4', exact: true }).click();
    await shot('detail');
    await page.getByRole('button', { name: 'В корзину', exact: true }).click();
    await page.getByRole('button', { name: 'Добавить в корзину: Пальто', exact: true }).click();
    await page.locator('.drawer-scroll').evaluate(element => { element.scrollTop = 0; });
    await shot('bag');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Избранное (0)', exact: true }).click();
    await shot('favorites-empty');
    await page.keyboard.press('Escape');
    await page.goto('http://127.0.0.1:5173/collection');
    await page.waitForFunction(() => [...document.querySelectorAll('.shop-tile video')].every(video => video.readyState >= 2));
    await shot('catalogue');
    await page.goto('http://127.0.0.1:5173/');
    await shot('hero');
    await page.getByRole('button', { name: 'MENU +' }).click();
    await shot('menu');
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: 28 visual captures, four required viewports, no overflow or JS errors.');
} finally { await browser.close(); }
