// In-memory test fixture only: never added to public assets or presented as a collection model.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/assets/collection.json', route => route.fulfill({ json: [{ name: 'TEST FIXTURE', url: '/assets/verification-fixture.gltf' }] }));
  const bytes = Buffer.from(new Float32Array([-.5, 0, 0, .5, 0, 0, 0, 2, 0]).buffer);
  await page.route('**/assets/verification-fixture.gltf', route => route.fulfill({ json: {
    asset: { version: '2.0', generator: 'in-memory verification only' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ uri: `data:application/octet-stream;base64,${bytes.toString('base64')}`, byteLength: bytes.length }],
    bufferViews: [{ buffer: 0, byteLength: bytes.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-.5, 0, 0], max: [.5, 2, 0] }],
  } }));
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5173');
  await page.waitForFunction(() => document.querySelector('.look-viewport')?.dataset.loaded === 'true');
  assert.equal(await page.locator('.screen-two').getAttribute('data-visible'), 'false');
  await page.getByRole('button', { name: 'COLLECTION 001', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.screen-two')?.dataset.visible === 'true');
  await page.waitForFunction(() => Number(document.querySelector('.look-viewport')?.dataset.rotation) > .05);
  const rotation = async () => Number(await page.locator('.look-viewport[data-loaded]').getAttribute('data-rotation'));
  const first = await rotation(); await page.waitForTimeout(300); assert.ok(await rotation() > first);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(200); const still = await rotation();
  await page.waitForTimeout(300); assert.equal(await rotation(), still);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => Number(document.querySelector('.look-viewport')?.dataset.rotation) > .1);
  await page.mouse.wheel(0, -5000);
  await page.waitForFunction(() => document.querySelector('.screen-two')?.dataset.visible === 'false');
  const hidden = await rotation(); await page.waitForTimeout(300); assert.equal(await rotation(), hidden);
  assert.deepEqual(errors, []);
  const result = { fixture: 'synthetic glTF served in memory, not a real collection asset', loaded: true, rotatesAfterExit: true, reducedMotionStopsRotation: true, hiddenStopsRotation: true, errors };
  await writeFile('docs/collection-verification.json', JSON.stringify(result, null, 2));
  console.log(result);
} finally { await browser.close(); }
