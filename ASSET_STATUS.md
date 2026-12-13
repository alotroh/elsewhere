# Asset status — Stage 1

## Active typography — editorial V2

- Active file: `public/assets/hero-typography-editorial-v2.png`, **2172 × 724 RGBA**, transparent alpha verified (0–255).
- Generated with built-in image_gen: high-contrast serif ELSEWHERE with shallow satin-silver depth; contrasting handwritten **Beyond the Familiar** with swashes aligned toward the right.
- Replaces the rejected chunky ceramic lettering. Both previous assets and source photo remain on disk; only the V2 asset is requested by the app.
- Checked on desktop and mobile against the intact photo. Exact prompt: `docs/TYPOGRAPHY-EDITORIAL-V2.md`.

## Previous typography — generated chunky PNG (superseded)

- `public/assets/hero-typography-3d.png`: **2172 × 724 RGBA**, real alpha from 0 to 255. Generated with built-in image_gen at the user's request; original copied into the project without image processing.
- Single transparent composition includes **ELSEWHERE** and **BEYOND THE FAMILIAR**, with ivory sculptural faces and blue-gray extruded sides. Spelling visually checked.
- Fills 94% of HERO width, between the HUD and the man's head. Desktop height is fitted to the available sky; mobile preserves the PNG's natural 3:1 ratio.
- Previous runtime TextGeometry title and separately drawn tagline have been removed. The intact photograph remains a direct JPEG at rest; the generated PNG is composited into the same paper texture during crumpling.
- Reduced-motion view uses the same PNG. Semantic HTML heading and tagline remain available to assistive technology.
- Exact generation prompt and provenance: `docs/TYPOGRAPHY-GENERATION.md`.

## Previous revision — original photo and procedural 3D title (superseded)

- The cutout below is **RETIRED**. It remains on disk as an earlier artifact but is not requested or displayed by the app.
- At rest the approved JPEG is displayed directly by the browser. The title is real beveled/extruded Three.js geometry rendered to a high-resolution transparent image. Both are combined into the paper texture only for the existing crumple effect.
- Title and tagline are positioned at 26% / 37.5% viewport height, above the standing man.
- Local typeface: `public/fonts/helvetiker-bold.typeface.json`, from the Three.js examples; license in `public/fonts/LICENSE.txt`.
- Collection direction confirmed by the user: **people wearing collection outfits, slowly rotating in place, no walking**.
- No GLB/GLTF assets exist in the workspace. `public/assets/collection.json` is intentionally empty. The viewer is implemented, but real collection people cannot appear until those files are supplied. No substitute people or mannequin models have been invented.
- To connect approved assets, place them under `public/assets/` and add records such as `{ "name": "<approved look name>", "url": "/assets/<actual filename>.glb" }` to the array. These are instructions, not existing filenames.
- Appearance begins at paper progress 1, then fades/rises in over 1.1–1.4 seconds. Rotation is 0.22 radians/second, stops when hidden, and is disabled for reduced motion. Imported walking clips are not started.

## Approved HERO

- Source found on disk: `raw-assets/hero elsewhere.jpeg`.
- `public/assets/hero-base.jpeg` is an unchanged copy, **2720 × 1530** (16:9).
- No other original imagery, hand PNGs, font files or application files were present during initial inspection.

## Archived subject cutout — AUTOMATICALLY GENERATED, NO LONGER USED

- File: `public/assets/hero-subject-cutout.png`.
- **2720 × 1530, RGBA**, transparent full-size canvas; source pixels retain their original coordinates.
- Generated locally with Python `rembg` / ONNX Runtime / Pillow using `u2netp`. The larger `u2net_human_seg` download timed out; the compact model completed successfully. No substitute person or generative image was used.
- Inference uses a tight crop around the man, keeps the largest connected alpha component and removes isolated background remnants. A source-coordinate sole mask removes attached water/splash fringe below the boots. Hair, head, coat, hands, pants and boots are included; water ripples and the cast shadow are excluded.
- Inspected against a contrasting background and aligned over the source in the browser. Fine hair edges are machine-segmented, not a manually retouched commercial matte.
- Reproduce with `.venv/Scripts/python.exe scripts/cutout.py` after `uv pip install --python .venv/Scripts/python.exe "rembg[cpu]" pillow`.
- No fallback silhouette is currently used. Python/model files are not needed to launch the website.

## Hands — PROTOTYPE

- Minimal vector grip proxies are embedded in `Hand` in `src/App.tsx`. These are intentionally flat placeholders, not approved photography.
- `PaperScene.setProgress()` projects the exact left/right paper grip vertices `(uv.x = 0 or 1, uv.y = 0.5)` through the paper's rotation and camera. Each `.hand` wrapper's local `(0,0)` is the grip point.
- Replace the inline SVG with a transparent image. Position the PNG so its pinch point lands at the wrapper origin; keep the outer transform and right-hand mirroring unchanged. Desktop proxy artwork uses `viewBox="-280 -65 300 130"`; mobile scales to 68%. Both hands share a left-hand source orientation.
- Real hand PNGs should include full wrists/forearms with transparent backgrounds, consistent upper-right light and no baked shadows. Stage 2 may adjust their artwork without changing scroll timing or grips.

## Render material

- The intact HERO photo, rendered 3D title and tagline are baked into one high-DPI canvas texture before deformation.
- Title uses the locally stored Helvetiker bold geometry; UI uses Arial/Helvetica.
- Fold shadows use a directional depth pass with the same vertex shader and PCF filtering. Crevice AO is procedural, not full global illumination.
- The paper is a reversible artistic GPU deformation, not a self-collision physics solver.
