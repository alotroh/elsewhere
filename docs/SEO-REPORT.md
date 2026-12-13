# Stage 1 SEO verification

## Scope and evidence

Used the available `claude-seo` skill package (`seo-plan`, `seo-page`, `seo-technical`, `seo-schema`, `seo-content`, and the `seo-audit` scope rules). The workspace had no `scripts/Codex-seo` wrapper; the installed package's actual `page_checks.py` and `content_quality.py` scripts were run directly with the project Python environment.

This is a local, unfinished Stage 1 prototype. No domain was supplied and no deployment was performed. `https://deployment-not-configured.invalid/` is only a reserved, non-resolving base for the audit parser; it is not a proposed website address and does not appear in site metadata. File mode performed no crawl or network requests.

## Page and technical checks

- Evidence: `seo-page-checks.json` (source) and `seo-rendered-checks.json` (browser-rendered HTML), 45 mechanical checks each.
- Title, 154-character description, language, viewport, image dimensions/alt text, Open Graph and JSON-LD are present.
- Source contains a real initial HERO/H1 rather than an empty root. React replaces it with the interactive experience. One H1 remains in the rendered document.
- Known findings: `noindex` and `nofollow` are intentional for this unfinished prototype; canonical is deferred until the actual domain is known; visible content is intentionally thin because only HERO and an empty Screen 02 are requested.
- No mixed-content URLs. No external runtime font/CDN dependencies. Browser checks cover desktop/mobile overflow and reduced motion; they are not field Core Web Vitals measurements.
- After adding extruded typography and the GLTF collection loader, the Three.js vendor chunk is approximately 650 kB minified / 164 kB gzip. Vite reports a size warning, not a build error. Paper rendering is demand-driven, mobile mesh resolution is reduced and the endpoint releases its render loop. Collection rotation runs only for loaded, visible models.

## HERO revision checks

Re-ran page/technical, content and schema checks after removing the cutout, moving type above the person, and adding the collection shell. Browser evidence confirms direct original-image display at rest, local 3D title rendering, no horizontal overflow, forward/reverse crumpling, and collection reveal only after the paper exit. The GLTF loader was exercised with an in-memory technical fixture; real people-in-outfits assets are still missing and are not represented as delivered or audited.

## Schema checks

`npm run check:seo` validates JSON syntax and WebPage shape, metadata and Open Graph fields. The page checker reports zero invalid JSON-LD blocks. No unsupported Product/Offer/Review data was invented. No claim is made about rich-result eligibility.

## Content / E-E-A-T

Evidence: `visible-content.txt` and `seo-content-checks.json`. The content checker finds no filler or AI-pattern phrases and flags low density / thin content. The eight-word HERO is an editorial visual introduction, not a complete commerce destination. Experience, expertise, brand authority and trust cannot be assessed from this prototype. Do not treat the heuristic quality score as proof of E-E-A-T or production SEO readiness.

## Before production

1. Supply the actual domain; configure canonical, `og:url`, and absolute social image URLs.
2. Complete collection/product/brand content using approved facts; add real navigation URLs and relevant schema.
3. Remove prototype noindex only when content and deployment are ready.
4. Run a full `seo-audit` against the live address, including TLS, response headers, robots/crawler access, sitemap and measured performance. These checks were not run against localhost.
