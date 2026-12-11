// Pre-builds the resized copies that src/lib/image-loader.ts points <Image> at.
// Replaces Vercel Image Optimization, whose free monthly quota ran out (402 → blank photos).
// public/<dir>/<path>.<ext>  →  public/_v/<width>/<dir>/<path>.webp   for every width in WIDTHS.
// Existing variants newer than their source are kept, so local reruns are cheap.
import { readdir, stat, mkdir } from "node:fs/promises";
import { join, dirname, relative, extname } from "node:path";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "..", "public");
const DIRS = ["catalog", "cutouts", "images", "hero"];
const WIDTHS = { 480: 78, 1080: 80 }; // width → webp quality. Keep in sync with image-loader.ts.
const RASTER = /\.(webp|jpe?g|png|avif)$/i;

async function* walk(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (RASTER.test(e.name)) yield p;
  }
}

const jobs = [];
for (const d of DIRS) for await (const file of walk(join(ROOT, d))) jobs.push(file);

let made = 0, kept = 0, failed = 0;
async function run(file) {
  const rel = relative(ROOT, file).replaceAll("\\", "/");
  const src = await stat(file);
  for (const [w, q] of Object.entries(WIDTHS)) {
    const out = join(ROOT, "_v", w, rel.slice(0, -extname(rel).length) + ".webp");
    try {
      if ((await stat(out)).mtimeMs >= src.mtimeMs) { kept++; continue; }
    } catch {}
    try {
      await mkdir(dirname(out), { recursive: true });
      await sharp(file).rotate().resize({ width: Number(w), withoutEnlargement: true }).webp({ quality: q, effort: 4 }).toFile(out);
      made++;
    } catch (err) {
      failed++;
      console.error(`variant failed: ${rel} @${w}: ${err.message}`);
    }
  }
}

const t0 = Date.now();
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
console.log(`image variants: ${jobs.length} sources, ${made} built, ${kept} up to date, ${failed} failed (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
if (failed) process.exit(1);
