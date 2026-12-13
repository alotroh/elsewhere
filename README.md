# ELSEWHERE — Stage 1

Vite + React + TypeScript strict mode. The only original asset was `raw-assets/hero elsewhere.jpeg`.

```sh
npm install
npm run dev
```

Open the local address printed by Vite (normally http://127.0.0.1:5173).

```sh
npm run build
npx tsc --noEmit
npm run preview
npm run check:seo
node scripts/verify-browser.mjs
```

Browser verification expects the dev server to be running and Google Chrome installed. It exercises desktop/mobile, high-DPI, intermediate progress, GPU shutdown/restart, dialogs and reduced motion, and saves evidence in `docs/`.

## Structure

- `src/App.tsx`: accessible menu/bag dialogs, Lenis + ScrollTrigger, sticky track and reduced-motion branch.
- `src/PaperScene.ts`: high-DPI canvas print, GPU lifecycle, exact projected grips, directional shadow pass and cleanup. The stationary photo is a direct image, not a canvas copy. The title/tagline use the generated transparent `public/assets/hero-typography-editorial-v2.png`, also baked into the paper for crumpling.
- `src/Collection.tsx`: GLTF turntables for approved people in collection outfits, triggered after the paper exits. Assets are configured in `public/assets/collection.json`, currently empty because no models were supplied.
- `src/shaders.ts`: ridged simplex and Voronoi fields, tension, Z-buckling and compact wad deformation, derivative normals and crease AO.
- `scripts/cutout.py`: archived segmentation experiment; the cutout is no longer used.
- `ASSET_STATUS.md`: asset provenance and Stage 2 replacement instructions.
- `docs/`: implementation notes, SEO audit evidence and browser verification.

The 340svh track has 240svh of scroll travel. Progress 1 is its bottom-minus-viewport position, reached by the COLLECTION 001 control. All deformation is a pure function of progress, so reversing scroll reverses every phase. The paper renderer is demand-driven and clears/stops at progress 1; the collection then fades in. Configured collection models rotate only while visible. Reduced motion and WebGL failure use the DOM print with a short vertical crossfade. No backend, products or checkout exist in this stage.

The paper is a deterministic artistic deformation, not a collision-solving cloth simulation. Self-intersections can occur in dense folds. Screen 02 currently shows only its collection heading until approved 3D people are supplied. Live SEO is deferred until a real domain and finished content exist; prototype indexing is disabled.

`node scripts/verify-collection.mjs` verifies the model loader, rotation and lifecycle using an in-memory synthetic glTF fixture. It does not create or validate any real collection model.

Implementation references: [Three.js ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial), [Lenis integration](https://www.npmjs.com/package/lenis).
