import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const browser = await chromium.launch({ channel: 'chrome' });
const base = process.env.TEST_URL || 'http://127.0.0.1:5173/';

try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const mobile = width < 700;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: mobile ? 'reduce' : 'no-preference' });
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    await page.goto(mobile ? new URL('#journal', base).href : base);
    const journal = page.locator('#journal');
    await journal.waitFor({ state: 'attached' });
    const scrollToOpening = visible => journal.evaluate((element, viewportShare) => {
      scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight * viewportShare);
    }, visible);
    const decodeFirstPhoto = selector => journal.locator(selector).evaluate(image => image.decode());
    if (!mobile) {
      await scrollToOpening(.33);
      await page.waitForFunction(() => {
        const value = Number(document.querySelector('#journal').style.getPropertyValue('--journal-opening'));
        return value > .6 && value < .85;
      });
      await decodeFirstPhoto('.journal-cover-feature img');
      await page.screenshot({ path: join(tmpdir(), 'elsewhere-journal-opening.png') });
      await scrollToOpening(.86);
      await page.waitForFunction(() => Number(document.querySelector('#journal').style.getPropertyValue('--journal-opening')) === 0);
      await scrollToOpening(0);
    }
    await page.waitForFunction(() => document.querySelector('.hud').dataset.journal === 'true');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await journal.locator('.journal-chapter').count(), 6);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.ok(!requests.some(request => /journal\/.*\.mp4/.test(request)));
    await decodeFirstPhoto('.journal-cover-feature img');
    await page.screenshot({ path: join(tmpdir(), `elsewhere-journal-cover-${width}.png`) });
    const next = journal.getByRole('button', { name: 'Next page' });
    const previous = journal.getByRole('button', { name: 'Previous page' });
    assert.equal(await previous.getAttribute('aria-disabled'), 'true');
    if (mobile) {
      const session = await page.context().newCDPSession(page);
      const touch = (type, x) => session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: 440 }],
      });
      await touch('touchStart', 285);
      await touch('touchMove', 245);
      await touch('touchMove', 132);
      await touch('touchEnd', 132);
    } else await next.click();
    await journal.getByRole('heading', { name: 'Solitude' }).waitFor();
    assert.match(page.url(), /#journal-solitude$/);
    assert.equal(await journal.locator('.journal-chapter:visible').count(), 1);
    await decodeFirstPhoto('#journal-solitude .journal-plate img');
    await page.screenshot({ path: join(tmpdir(), `elsewhere-journal-solitude-paged-${width}.png`), animations: 'disabled' });
    await journal.getByRole('button', { name: 'View story' }).click();
    assert.equal(await journal.locator('#journal-story img').count(), 2);
    await journal.getByRole('button', { name: 'Close story' }).click();
    assert.equal(await journal.locator('#journal-story img').count(), 0);

    const mountain = journal.getByLabel('Mountain portrait', { exact: true });
    const jungle = journal.getByLabel('On set in the jungle', { exact: true });
    await journal.getByRole('button', { name: 'Play Mountain portrait', exact: true }).click();
    await page.waitForFunction(element => element.currentTime > 0, await mountain.elementHandle());
    await next.focus();
    await page.keyboard.press('ArrowRight');
    await journal.getByRole('button', { name: 'Play On set in the jungle', exact: true }).click();
    await page.waitForFunction(element => element.currentTime > 0, await jungle.elementHandle());
    assert.ok(await mountain.evaluate(el => el.paused));

    await next.click();
    await journal.getByText('Field notes / motion').click();
    await journal.getByRole('button', { name: 'Play Field notes: locations from the campaign' }).click();
    const field = journal.getByLabel('Field notes: locations from the campaign', { exact: true });
    await page.waitForFunction(element => element.currentTime > 0, await field.elementHandle());
    assert.ok(await jungle.evaluate(el => el.paused));

    await journal.getByRole('button', { name: 'Explore The Terrain Knit', exact: true }).click();
    const panel = journal.getByRole('dialog');
    await panel.waitFor();
    assert.match(await panel.innerText(), /9\s000\s₽/);
    assert.equal(await panel.getByRole('link', { name: /View product/ }).getAttribute('href'), '/product/sweater');
    await page.screenshot({ path: join(tmpdir(), `elsewhere-journal-product-${width}.png`) });
    await panel.getByRole('button', { name: 'Add to bag' }).click();
    const bag = page.locator('.shop-drawer[open]');
    await bag.waitFor();
    assert.match(await bag.locator('.shop-line').innerText(), /Водолазка/);
    await page.keyboard.press('Escape');
    assert.equal(await journal.getByRole('button', { name: 'Bag (1)' }).count(), 1);

    await next.click();
    await next.click();
    assert.equal(await journal.locator('.journal-poster').count(), 3);
    await journal.getByRole('button', { name: 'View archive' }).click();
    assert.equal(await journal.locator('.journal-poster').count(), 6);
    await journal.getByRole('button', { name: 'Enlarge Material study' }).click();
    await panel.waitFor();
    assert.equal(await panel.locator('img').getAttribute('alt'), 'Material study');
    await page.keyboard.press('Escape');
    await next.click();
    await journal.getByRole('button', { name: 'Open atlas' }).waitFor();
    await journal.getByRole('button', { name: 'Play The miniature world', exact: true }).click();
    const miniature = journal.getByLabel('The miniature world', { exact: true });
    await page.waitForFunction(element => element.currentTime > 0, await miniature.elementHandle());
    await previous.click();
    await page.waitForFunction(element => element.paused, await miniature.elementHandle());
    assert.equal(await journal.getByRole('heading', { name: 'Social Archive' }).count(), 1);
    await page.goto(new URL('#journal-solitude', base).href);
    await journal.getByRole('heading', { name: 'Solitude' }).waitFor();
    if (!mobile) await writeFile(join(tmpdir(), 'elsewhere-journal-rendered.html'), await page.content(), 'utf8');
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: reversible scroll opening, arrows, keyboard, touch swipe, chapter links, journal media, product drawer and shared bag.');
} finally {
  await browser.close();
}

