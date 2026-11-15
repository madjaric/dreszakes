// Prepares the jerseys shown on the homepage 3D rack.
//
//   node scripts/build-hero.mjs
//
// Input : hero-jerseys/*.{png,jpg,jpeg,webp}   — the jersey photos to hang (one file per jersey)
//         hero-jerseys/map.json  (optional)    — { "file-name.png": "product-slug" } to link a jersey to its product
// Output: public/hero/NN-<name>.webp           — background removed, cropped, every jersey the same height
//         src/three/hero-manifest.json         — what the scene loads
//
// The photos themselves are never altered: no retouching, recolouring or redrawing — only the
// background is cut away and the result is scaled. If hero-jerseys/ is empty the script falls
// back to existing World Cup product photos and marks the manifest as `standIn`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IN = path.join(ROOT, "hero-jerseys");
const OUT = path.join(ROOT, "public", "hero");
const MANIFEST = path.join(ROOT, "src", "three", "hero-manifest.json");
const WORK = 900; // working resolution for the cut-out
const HEIGHT = 640; // every jersey is delivered at this height

// Stand-ins (only used while hero-jerseys/ is empty).
const STAND_INS = ["argentina", "brazil", "france", "portugal", "engleska", "nemacka", "spanija", "hrvatska", "holandija", "belgija", "meksiko", "japan", "sad", "kanada", "kolumbija", "urugvaj", "ekvador", "skotska", "norveska", "svedska", "egipat", "bosna"];

const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/**
 * Supplied photos without transparency are matted with a segmentation model (scripts/hero-matte.py,
 * rembg/U2-Net) — colour-keying cannot separate a white shirt from a light backdrop. Results are
 * cached by file content. Returns null when Python/rembg is not available.
 */
const MATTE_DIR = path.join(IN, ".matte");
const mattePath = (file) => path.join(MATTE_DIR, createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 16) + ".png");
/** Mattes every file that is not cached yet in one Python run (the model loads once). */
function matteAll(files) {
  fs.mkdirSync(MATTE_DIR, { recursive: true });
  const jobs = files.filter((f) => fs.existsSync(f)).map((f) => [f, mattePath(f)]).filter(([, out]) => !fs.existsSync(out));
  if (!jobs.length) return;
  const list = path.join(MATTE_DIR, "jobs.json");
  fs.writeFileSync(list, JSON.stringify(jobs));
  const r = spawnSync(process.env.HERO_PYTHON ?? "python", [path.join(ROOT, "scripts", "hero-matte.py"), list], { stdio: ["ignore", "ignore", "pipe"] });
  fs.rmSync(list, { force: true });
  if (r.status !== 0) console.log("matting unavailable (python + rembg needed) — falling back to colour-keying");
  else if (r.stderr?.length) console.log(String(r.stderr).trim());
}
function matte(file) {
  const out = mattePath(file);
  return fs.existsSync(out) ? out : null;
}

/** Cut the garment out of a plain studio background (any light, even colour — not only pure white). */
async function cutout(file, TOL = 13) {
  const { data, info } = await sharp(file).rotate().resize(WORK, WORK, { fit: "inside", withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const px = data;
  // Background colour = median of the border pixels.
  const border = [];
  for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1);
  const transparentBorder = border.filter((i) => px[i * 4 + 3] < 24).length / border.length;
  const med = (c) => border.map((i) => px[i * 4 + c]).sort((a, b) => a - b)[border.length >> 1];
  const bg = [med(0), med(1), med(2)];
  const isBg = (i) => {
    const o = i * 4;
    if (px[o + 3] < 24) return true;
    if (transparentBorder > 0.5) return false; // already a cut-out: trust its alpha
    return Math.abs(px[o] - bg[0]) < TOL && Math.abs(px[o + 1] - bg[1]) < TOL && Math.abs(px[o + 2] - bg[2]) < TOL;
  };
  const cand = new Uint8Array(N);
  for (let i = 0; i < N; i++) cand[i] = isBg(i) ? 1 : 0;
  // Open the candidate set so the fill cannot leak into same-coloured fabric through thin gaps.
  const R = 4;
  const tmp = new Uint8Array(N), open = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let ok = 1;
    for (let k = -R; k <= R && ok; k++) { const xx = x + k; if (xx >= 0 && xx < W && !cand[y * W + xx]) ok = 0; }
    tmp[y * W + x] = ok;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let ok = 1;
    for (let k = -R; k <= R && ok; k++) { const yy = y + k; if (yy >= 0 && yy < H && !tmp[yy * W + x]) ok = 0; }
    open[y * W + x] = ok;
  }
  const reach = new Uint8Array(N);
  const stack = new Int32Array(N);
  let sp = 0;
  const push = (i) => { if (!reach[i] && open[i]) { reach[i] = 1; stack[sp++] = i; } };
  for (const i of border) push(i);
  while (sp) {
    const i = stack[--sp], x = i % W;
    if (x > 0) push(i - 1);
    if (x < W - 1) push(i + 1);
    if (i >= W) push(i - W);
    if (i < N - W) push(i + W);
  }
  let cur = reach;
  for (let pass = 0; pass <= R + 1; pass++) {
    const next = new Uint8Array(cur);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      // Grow back inside the candidate set, then one extra pixel to remove the anti-aliased fringe.
      if (!cur[i] && (pass > R || cand[i]) && (cur[i - 1] || cur[i + 1] || cur[i - W] || cur[i + W])) next[i] = 1;
    }
    cur = next;
  }
  let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
  for (let i = 0; i < N; i++) {
    if (cur[i]) { px[i * 4 + 3] = 0; continue; }
    const x = i % W, y = (i / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    n++;
  }
  const coverage = n / N;
  if (coverage < 0.08 || coverage > 0.93) return { ok: false, coverage };
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  // A real shirt fills most of its bounding box; a ragged result means the fabric was eaten.
  if (n / (cw * ch) < 0.5) return { ok: false, coverage };
  const buf = await sharp(px, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: cw, height: ch }).resize({ height: HEIGHT }).webp({ quality: 90, alphaQuality: 95 }).toBuffer({ resolveWithObject: true });
  return { ok: true, buf: buf.data, width: buf.info.width, height: buf.info.height, coverage };
}

const supplied = fs.existsSync(IN) ? fs.readdirSync(IN).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
const map = fs.existsSync(path.join(IN, "map.json")) ? JSON.parse(fs.readFileSync(path.join(IN, "map.json"), "utf8")) : {};
const standIn = supplied.length === 0;
const sources = standIn
  ? STAND_INS.map((t) => ({ file: path.join(ROOT, "public", "images", "kits", `${t}-home.jpg`), name: t, product: `${t}-home-fan` }))
  : supplied.map((f) => ({ file: path.join(IN, f), name: slugify(f.replace(/\.[^.]+$/, "")), product: map[f] ?? null }));
// (map.json values: "<product-slug>" or "team:<team-slug>")

matteAll(sources.map((s) => s.file));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const items = [];
const problems = [];
for (const [i, s] of sources.entries()) {
  if (!fs.existsSync(s.file)) { problems.push(`${s.name}: file not found`); continue; }
  const meta = await sharp(s.file).metadata();
  // Low-contrast shots (white shirt on light grey) need a tighter colour match: retry before giving up.
  let r = { ok: false, coverage: 0 };
  let method = "alpha";
  if (!meta.hasAlpha) {
    const m = matte(s.file);
    if (m) { r = await cutout(m); method = "matte"; }
  }
  if (!r.ok) { r = await cutout(s.file); if (!meta.hasAlpha) method = "colour-key"; }
  // Synthetic, perfectly flat backdrops (e.g. exact grey 231) allow a near-exact key that keeps white fabric.
  for (const tol of [9, 6, 3, 2]) { if (r.ok) break; r = await cutout(s.file, tol); if (r.ok) method = `colour-key ±${tol}`; }
  if (!r.ok) { problems.push(`${s.name}: background could not be separated (coverage ${(r.coverage * 100).toFixed(0)}%) — needs a plain, even background or a transparent PNG`); continue; }
  const out = `${String(i + 1).padStart(2, "0")}-${s.name}.webp`;
  fs.writeFileSync(path.join(OUT, out), r.buf);
  items.push({ id: s.name, src: `/hero/${out}`, aspect: +(r.width / r.height).toFixed(4), product: s.product, source: `${meta.width}x${meta.height} ${meta.format}${meta.hasAlpha ? " +alpha" : ""}`, method });
  console.log(`${out}  ${r.width}x${r.height}  aspect ${(r.width / r.height).toFixed(2)}  from ${meta.width}x${meta.height} ${meta.format}  ${method}  ${(r.buf.length / 1024).toFixed(0)} KB`);
}
fs.writeFileSync(MANIFEST, JSON.stringify({ standIn, count: items.length, items }, null, 1) + "\n");
const total = items.reduce((n, it) => n + fs.statSync(path.join(ROOT, "public", it.src)).size, 0);
console.log(`\n${standIn ? "STAND-INS (hero-jerseys/ is empty)" : "supplied jerseys"}: ${items.length} prepared, ${(total / 1024).toFixed(0)} KB total`);

for (const p of problems) console.log("PROBLEM:", p);
