import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { photo, products, productUrl, rubles, shopMetadata } from '../src/shopData.ts';
import { atlasCities, atlasCityPath, atlasFrameUrl } from '../src/atlasData.ts';

const original = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
for (const product of [undefined, ...products]) {
  const { title, description, image, alt, schema } = shopMetadata(product);
  const path = product ? productUrl(product) : '/collection';
  const fallback = product
    ? `<main lang="ru"><a href="/collection">Коллекция</a><h1>${escape(product.name)}</h1><p>${escape(description)}</p><p>${rubles(product.price)}</p><img width="720" height="1080" style="object-fit:contain;max-width:100%;height:auto" src="${photo(product, product.photos[0])}" alt="${escape(alt)}"></main>`
    : `<main lang="ru"><h1>Коллекция 001</h1><p>${escape(description)}</p><ul>${products.map(item => `<li><a href="${productUrl(item)}">${escape(item.name)}</a></li>`).join('')}</ul></main>`;
  await writePage(path, { title, description, image, alt, schema }, fallback, 'ru');
}

for (const city of atlasCities) {
  const title = `${city.name} — The Elsewhere Atlas`;
  const { description } = city;
  const image = atlasFrameUrl(city.frames[0]);
  const { alt } = city.frames[0];
  const schema = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, image, inLanguage: 'en' };
  const fallback = `<main><a href="/#atlas">Back to Atlas</a><h1>${escape(city.name)}, ${escape(city.country)}</h1><p>${escape(description)}</p>${city.frames.map(frame =>
    `<figure><img src="${atlasFrameUrl(frame)}" width="${frame.width}" height="${frame.height}" alt="${escape(frame.alt)}" loading="lazy" style="max-width:100%;height:auto"></figure>`).join('')}</main>`;
  await writePage(atlasCityPath(city), { title, description, image, alt, schema }, fallback, 'en');
}

async function writePage(path, { title, description, image, alt, schema }, fallback, lang) {
  let html = original.replace('<html lang="en">', `<html lang="${lang}">`)
    .replace(/<title>.*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(/^[ \t]*<link rel="preload" as="image"[^>]*>\r?\n/gm, '')
    .replace(/(<div id="root">)[\s\S]*?<\/main>\s*(<\/div>)/, (_, open, close) => open + fallback + close)
    .replace(/(<script type="application\/ld\+json">).*?(<\/script>)/, (_, open, close) => open + JSON.stringify(schema).replace(/</g, '\\u003c') + close);
  for (const [attribute, field, value] of [
    ['name', 'description', description],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:image', image],
    ['property', 'og:image:alt', alt],
  ]) {
    html = html.replace(new RegExp(`(<meta ${attribute}="${field}" content=")[^"]*(")`), (_, open, close) => open + escape(value) + close);
  }
  const directory = new URL(`../dist${path}/`, import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), html);
}
