/**
 * Builds background-free jersey shots for the collection heroes.
 *
 *   node scripts/build-cutouts.mjs        (needs .catalog/snapshot.json — run `npm run build` once first)
 *
 * For every team it takes the best photo per kit (home / away / third; buyable Fan first — the same
 * order the hero uses), removes the studio backdrop with scripts/cutout.py and writes
 * public/cutouts/<product-slug>-<photo-hash>.webp plus src/data/cutouts.json (product slug → image).
 * Files already present are reused, so a rerun only processes new or changed photos.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const snap = JSON.parse(fs.readFileSync(path.join(ROOT, ".catalog/snapshot.json"), "utf8"));
const OUT = path.join(ROOT, "public/cutouts");
const MANIFEST = path.join(ROOT, "src/data/cutouts.json");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });

const score = (p) => (p.status === "active" ? 0 : 2) + (p.kitType === "home" ? 0 : 1) + (p.version === "fan" ? 0 : 0.5);
const best = new Map();
for (const p of snap.products) {
  if (p.status === "draft" || !p.images?.front || !p.teamSlug) continue;
  const key = `${p.teamSlug}|${p.kitType ?? p.slug}`;
  const cur = best.get(key);
  if (!cur || score(p) < score(cur)) best.set(key, p);
}

// Shots checked by eye whose matting left backdrop remnants or holes (catalog-import/cutouts-exclude.json).
const EXCLUDE_FILE = path.join(ROOT, "catalog-import/cutouts-exclude.json");
const exclude = new Set(fs.existsSync(EXCLUDE_FILE) ? JSON.parse(fs.readFileSync(EXCLUDE_FILE, "utf8")).slugs : []);

const jobs = [];
const manifest = {};
for (const p of best.values()) {
  const src = path.join(ROOT, "public", decodeURIComponent(p.images.front));
  if (!fs.existsSync(src)) continue;
  const hash = path.basename(src, path.extname(src)).split("-").pop();
  const file = `${p.slug}-${hash}.webp`;
  const dst = path.join(OUT, file);
  if (exclude.has(p.slug)) {
    fs.rmSync(dst, { force: true });
    continue;
  }
  manifest[p.slug] = `/cutouts/${file}`;
  if (!fs.existsSync(dst)) jobs.push([src, dst]);
}

console.log(`${best.size} shots, ${jobs.length} to process`);
if (jobs.length) {
  const list = path.join(OUT, ".jobs.json");
  fs.writeFileSync(list, JSON.stringify(jobs));
  const r = spawnSync(process.env.HERO_PYTHON ?? "python", [path.join(ROOT, "scripts/cutout.py"), list], { stdio: "inherit" });
  fs.rmSync(list, { force: true });
  if (r.status !== 0) process.exitCode = 1;
}

// Keep only entries whose file exists (a failed job must not point the page at a missing image).
const out = {};
for (const [slug, src] of Object.entries(manifest).sort()) {
  const f = path.join(ROOT, "public", src);
  if (!fs.existsSync(f)) continue;
  const { width, height } = await sharp(f).metadata();
  out[slug] = { src, w: width, h: height };
}
fs.writeFileSync(MANIFEST, JSON.stringify(out, null, 0) + "\n");
console.log(`manifest: ${Object.keys(out).length} cutouts → src/data/cutouts.json`);
