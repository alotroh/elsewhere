import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const browser = await chromium.launch({ channel: 'chrome' });
const base = process.env.TEST_URL || 'http://127.0.0.1:5173/';

try {
  for (const [width, height] of [[1440, 900], [390, 844], [430, 932]]) {
    const mobile = width < 700;
    const reduced = width === 430;
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('#journal-little', base).href);
    const atlas = page.locator('#atlas');
    await page.getByRole('heading', { name: 'Little Elsewhere', exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    if (!reduced) {
      const scroll = fraction => page.locator('.atlas-arrival').evaluate((track, progress) => {
        scrollTo(0, scrollY + track.getBoundingClientRect().top + innerHeight * progress);
      }, fraction);
      const waitForFold = (min, max) => page.waitForFunction(([from, to]) => {
        const fold = Number(document.querySelector('.atlas-arrival').style.getPropertyValue('--atlas-left-fold'));
        return fold >= from && fold <= to;
      }, [min, max]);
      await scroll(-.44);
      await waitForFold(.55, .8);
      await page.locator('.atlas-gatefold').waitFor();
      assert.equal(await atlas.getAttribute('data-printed'), 'false');
      await page.screenshot({ path: join(tmpdir(), `elsewhere-fold-closing-${width}.png`) });
      await scroll(-.095);
      await waitForFold(.99, 1);
      await page.screenshot({ path: join(tmpdir(), `elsewhere-fold-closed-${width}.png`) });
      await scroll(.32);
      await waitForFold(.37, .58);
      assert.ok(Math.abs((await atlas.boundingBox()).y) < 2);
      assert.equal(await atlas.getAttribute('data-printed'), 'true');
      await atlas.locator('img').evaluate(image => image.decode());
      await page.screenshot({ path: join(tmpdir(), `elsewhere-fold-opening-${width}.png`) });
      await scroll(-.44);
      await waitForFold(.55, .8);
      assert.equal(await atlas.getAttribute('data-printed'), 'false');
    }

    await page.getByRole('button', { name: 'Open atlas', exact: true }).click();
    await page.waitForFunction(() => Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 3);
    await page.locator('.atlas-gatefold').waitFor({ state: 'hidden' });
    const city = mobile ? 'Milan' : 'Paris';
    const cityPath = new URL(`atlas/${city.toLowerCase()}`, base).href;
    if (!mobile) {
      const pin = atlas.getByRole('link', { name: /Перейти: Paris/ });
      await pin.hover();
      await pin.getByText('Перейти ↗').click();
    } else {
      await atlas.getByRole('link', { name: city, exact: true }).tap();
    }
    if (!reduced) await page.locator('.atlas-map-focus[data-approach]').waitFor();
    await page.waitForURL(cityPath);
    if (!reduced) {
      await page.waitForFunction(() => document.documentElement.dataset.atlasFlight === 'true');
      await page.screenshot({ path: join(tmpdir(), `elsewhere-billboard-mid-${width}.png`) });
      await page.waitForFunction(() => !document.documentElement.dataset.atlasFlight);
    }
    await page.getByRole('heading', { name: new RegExp(city) }).waitFor();
    if (!mobile) {
      await page.getByRole('button', { name: 'Next photograph' }).click();
      await page.getByText('02 / 03', { exact: true }).waitFor();
      await page.goBack();
      await page.waitForURL(new URL('#atlas', base).href);
      await page.waitForFunction(() => Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 3);
      await page.getByRole('heading', { name: 'Little Elsewhere', exact: true }).waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: reversible atlas gatefold, last journal page, working pin tooltip, map-to-photo transition, mobile routes, reduced motion and Back.');
} finally {
  await browser.close();
}
