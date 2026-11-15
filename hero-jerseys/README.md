# Hero rack jerseys

Put the jerseys for the homepage 3D rack in this folder — one image per jersey (PNG, JPG or WebP).
The rack adapts to any number of jerseys (spacing is computed from the count).

Then run (Node 22, plus Python with `rembg` for background removal):

```bash
node scripts/build-hero.mjs
```

- Transparent PNGs are used as they are. Photos on a plain background are cut out automatically.
- The jerseys are not retouched or redrawn — only the background is removed and every jersey is
  scaled to the same height.
- Files are hung in file-name order (`01-…`, `02-…`).
- To link a jersey to its product page, add `map.json` here:

```json
{ "01-arsenal.webp": "arsenal-home-2627-fan", "02-chelsea.webp": "team:chelsea" }
```

  A product slug opens that product, `team:<slug>` opens the club collection, anything else leads to the shop.
- While this folder has no images, the rack shows 22 World Cup jerseys as stand-ins.
