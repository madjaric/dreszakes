// Share images (Open Graph) for World Cup kits: 1200×630 JPEG instead of the multi-megabyte originals.
//   node scripts/build-og.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = path.join(process.cwd(), "public", "images", "kits");
const out = path.join(process.cwd(), "public", "og", "kits");
fs.mkdirSync(out, { recursive: true });
let n = 0, bytes = 0;
for (const f of fs.readdirSync(src).filter((x) => /\.(jpe?g|png)$/i.test(x))) {
  const dest = path.join(out, f.replace(/\.(jpe?g|png)$/i, ".jpg"));
  await sharp(path.join(src, f)).rotate().resize(1200, 630, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(dest);
  n++; bytes += fs.statSync(dest).size;
}
console.log(`og images: ${n} files, ${(bytes / 1024 / 1024).toFixed(1)} MB in public/og/kits`);
