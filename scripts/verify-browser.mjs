import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--disable-back-forward-cache'] });
const url = process.env.TEST_URL || 'http://127.0.0.1:5173/';

try {
  for (const [width, height] of [[1440, 900], [1920, 1080], [390, 844], [430, 932]]) {
    const mobile = width < 768;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile });
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    await page.goto(url);
    const photograph = page.locator('.hero-desert');
    assert.ok(await photograph.evaluate(async image => {
      await image.decode();
      return image.naturalWidth > 0;
    }));
    assert.equal(await page.locator('.hero-photograph img').count(), mobile ? 1 : 2);
    assert.equal(await photograph.evaluate(img => new URL(img.currentSrc).pathname),
      mobile ? '/assets/elsewhere-mobile-day.webp' : '/assets/elsewhere-mirror-desert.webp');
    assert.equal(await page.locator('.hero-contact-shadows').count(), 1);
    const wordmark = page.getByRole('heading', { name: 'ELSEWHERE', exact: true });
    await wordmark.locator('img').evaluate(image => image.decode());
    if (!mobile) {
      await page.locator('.hero-water[data-ready=true]').waitFor();
      const sample = { clip: { x: width - 190, y: 120, width: 140, height: 130 } };
      const flat = await page.screenshot(sample);
      await page.mouse.move(width - 118, 181);
      await page.mouse.move(width - 750, 225, { steps: 10 });
      const trail = page.locator('.hero-night-defs mask path');
      assert.ok(await trail.count() > 8, 'The night layer leaves a continuous trail');
      assert.equal(await page.locator('.hero-dragon-head').count(), 0);
      const firstShape = await trail.first().getAttribute('d');
      await page.waitForTimeout(600);
      assert.ok(!flat.equals(await page.screenshot(sample)), 'Night remains visible where the pointer has passed');
      await page.mouse.move(width - 540, 410, { steps: 8 });
      await page.waitForFunction(shape => {
        const stamps = [...document.querySelectorAll('.hero-night-defs mask path')];
        const first = stamps.find(stamp => stamp.getAttribute('d') === shape);
        const opacity = first?.getAttribute('opacity');
        return opacity !== null && opacity !== undefined && Number(opacity) < .95 &&
          stamps.at(-1)?.getAttribute('opacity') === null;
      }, firstShape);
      await trail.first().waitFor({ state: 'detached' });
      const tree = await page.locator('.hero-olive').boundingBox();
      const x = Math.round(tree.x + tree.width * .53);
      const y = Math.round(tree.y + tree.height * .18);
      await page.mouse.move(x, y);
      // Remove the night overlay from the canopy before checking the daytime animation.
      await trail.first().waitFor({ state: 'detached' });
      const canopy = { clip: { x: x - 40, y: y - 25, width: 80, height: 50 } };
      const roots = { clip: { x: x - 24, y: Math.round(tree.y + tree.height * .89), width: 48, height: 20 } };
      const beforeCanopy = await page.screenshot(canopy);
      const beforeRoots = await page.screenshot(roots);
      await page.waitForTimeout(230);
      assert.ok(!beforeCanopy.equals(await page.screenshot(canopy)), 'The canopy moves in the wind');
      const afterRoots = await page.screenshot(roots);
      // Compositor rounding can shift a color channel by one level without moving the roots.
      const maxRootDifference = await page.evaluate(async frames => {
        const canvas = new OffscreenCanvas(48, 20);
        const context = canvas.getContext('2d');
        const [before, after] = await Promise.all(frames.map(async frame => {
          const blob = await (await fetch(`data:image/png;base64,${frame}`)).blob();
          return createImageBitmap(blob);
        }));
        const pixels = bitmap => {
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, canvas.width, canvas.height).data;
        };
        const first = pixels(before);
        return pixels(after).reduce((max, value, index) => Math.max(max, Math.abs(value - first[index])), 0);
      }, [beforeRoots.toString('base64'), afterRoots.toString('base64')]);
      assert.ok(maxRootDifference <= 1, 'The roots stay anchored');
    }
    assert.ok(!await page.locator('.hud').isVisible());
    assert.equal(await page.locator('.garden-video').count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.screenshot({ path: join(tmpdir(), `other-${width}.png`) });
    const scrollHero = fraction => page.evaluate(p => {
      const stage = document.querySelector('.stage');
      const track = document.querySelector('.other-track');
      window.scrollTo(0, Math.ceil((track.offsetHeight - stage.offsetHeight * 2.35) * p));
    }, fraction);
    assert.equal(await page.locator('.shop-tile video').count(), 4);
    await scrollHero(.52);
    const grid = page.locator('.shop-grid');
    await page.waitForFunction(() => {
      const top = parseFloat(document.querySelector('.stage').style.getPropertyValue('--sheet-top'));
      return top > 0 && top < 60;
    });
    const mask = () => grid.evaluate(el => getComputedStyle(el).clipPath);
    const stopped = await mask();
    await page.waitForTimeout(100);
    assert.equal(await mask(), stopped);
    const masks = await page.locator('.shop-tile').evaluateAll(items =>
      items.map(item => parseFloat(getComputedStyle(item).getPropertyValue('--portrait-top'))));
    assert.equal(masks.length, 4);
    assert.ok(masks.every((value, i) => i === 0 || value > masks[i - 1]));
    assert.ok(await page.locator('.other-camera').evaluate(el => {
      const { a, b, c } = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return a < 1 && a >= .97 && b === 0 && c === 0;
    }));
    assert.ok(await grid.evaluate(el => el.inert));
    await scrollHero(0);
    await page.waitForFunction(() => document.querySelector('.stage').style.getPropertyValue('--sheet-top') === '100%');
    await scrollHero(1.01);
    await page.waitForFunction(() => document.querySelector('.shop-grid').dataset.visible === 'true');
    await page.locator('.hud').waitFor({ state: 'visible' });
    assert.equal(await grid.evaluate(el => getComputedStyle(el).clipPath), 'none');
    const reveal = page.getByRole('button', { name: 'Смотреть фильм Beyond the Familiar' });
    const film = page.locator('.cinema-screen video');
    await page.evaluate(() => {
      const track = document.querySelector('.other-track');
      const stage = document.querySelector('.stage');
      window.scrollTo(0, track.offsetHeight - stage.offsetHeight * 1.35);
    });
    await reveal.waitFor();
    assert.equal(await page.locator('.stage').getAttribute('data-cinema'), 'opening');
    assert.ok(await grid.evaluate(el => el.inert));
    assert.ok(await reveal.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      return [.43, .52].every(x => button.contains(document.elementFromPoint(
        bounds.left + bounds.width * x, bounds.top + bounds.height / 2,
      )));
    }), 'The visible spoiler receives clicks even while the cinema is opening');
    assert.ok(await page.locator('.cinema-frame-art').evaluate(async image => {
      await image.decode();
      return image.naturalWidth === 1672;
    }));
    assert.equal(await film.getAttribute('src'), null);
    assert.ok(!requests.some(request => /elsewhere-film\.mp4/.test(request)));
    assert.ok(!requests.some(request => /cinema-room\.webp/.test(request)));
    await page.screenshot({ path: join(tmpdir(), `cinema-spoiler-${width}.png`) });
    await reveal.click();
    assert.equal(new URL(page.url()).pathname, '/');
    await page.waitForFunction(() => document.querySelector('.cinema-screen video').currentTime > 0);
    await page.waitForFunction(() => document.querySelector('.stage').dataset.cinema === 'open');
    await page.waitForFunction(() => !document.documentElement.classList.contains('lenis-smooth'));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.cinema-spoiler')).opacity === '0');
    assert.equal(await film.getAttribute('src'), '/assets/elsewhere-film.mp4');
    await page.screenshot({ path: join(tmpdir(), `cinema-revealed-${width}.png`) });
    if (width === 1440) {
      assert.equal(await film.evaluate(video => video.controls || !video.playsInline || !video.disablePictureInPicture), false);
      await page.getByRole('button', { name: 'Пауза', exact: true }).click();
      assert.ok(await film.evaluate(video => video.paused));
      await page.getByRole('button', { name: 'Продолжить фильм', exact: true }).click();
      await page.waitForFunction(() => !document.querySelector('.cinema-screen video').paused);
    }
    await scrollHero(1.01);
    await page.waitForFunction(() => document.querySelector('.cinema').inert);
    assert.ok(await film.evaluate(video => video.paused));
    await page.locator('.shop-tile').first().click();
    await page.waitForURL('**/product/coat');
    await page.evaluate(() => history.back()).catch(() => {});
    await page.locator('.other-track').waitFor();
    await page.locator('.hud').waitFor({ state: 'visible' });
    if (mobile) {
      const touch = await page.context().newCDPSession(page);
      for (let swipe = 0; swipe < 3; swipe++) {
        if (await page.locator('.stage').getAttribute('data-cinema') === 'open') break;
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: height * .9 }] });
        for (const y of [.8, .7, .6, .5, .4, .3, .2, .1]) {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: width / 2, y: height * y }] });
        }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
    } else {
      const gap = await page.evaluate(() => document.querySelector('.other-track').offsetHeight - innerHeight - scrollY);
      await page.mouse.wheel(0, Math.ceil(gap));
    }
    await page.waitForFunction(() => document.querySelector('.stage').dataset.cinema === 'open');
    assert.ok(!requests.some(request => /garden-crumple|reference-only/.test(request)));
    assert.deepEqual(errors, []);
    await page.close();
  }
  const reduced = await browser.newPage({ reducedMotion: 'reduce' });
  await reduced.goto(url);
  assert.equal(await reduced.locator('.hero-water[data-ready=true]').count(), 0);
  await reduced.evaluate(() => scrollTo(0, innerHeight * .25));
  assert.equal(await reduced.locator('.other-layer').evaluate(el => el.style.getPropertyValue('--editorial-scale')), '1');
  console.log('PASS: Editorial Reveal, inline playback, catalogue navigation and scrolling to the cinema after browser Back.');
} finally {
  await browser.close();
}

