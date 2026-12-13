import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync('index.html', 'utf8');
assert.match(html, /<html lang="en">/);
assert.match(html, /<title>ELSEWHERE/);
assert.match(html, /name="description" content=".{100,}"/);
for (const tag of ['type', 'title', 'description', 'image', 'image:alt']) {
  assert.ok(html.includes(`property="og:${tag}"`), `Missing OG ${tag}`);
}
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
assert.equal(schema['@context'], 'https://schema.org');
assert.equal(schema['@type'], 'WebPage');
assert.equal(schema.inLanguage, 'en');
assert.ok(!schema.offers && !schema.aggregateRating, 'Unverified commercial claims');
assert.match(html, /name="robots" content="noindex, nofollow"/);
console.log('PASS: document metadata, Open Graph, JSON-LD syntax/shape and prototype noindex.');
console.log('DEFERRED: real domain, canonical, absolute social image, live crawl, TLS and crawler access.');
