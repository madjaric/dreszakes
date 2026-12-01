// Catalog photo import — repeatable and idempotent.
//
//   node scripts/import-catalog.mjs [sourceDir]        (Node >= 22.13, uses node:sqlite)
//
// Reads the downloader's progress.sqlite3 (album titles + the photos belonging to each
// album), classifies every album, converts its photos to WebP under
// public/catalog/<club>/<product>/NN.webp and writes:
//
//   seed/club-catalog.json      manifest the app syncs into the database on startup
//   catalog-import/REPORT.md    what was found, imported, skipped and what is still unknown
//
// Rerunning never duplicates anything: products are keyed by slug, photos by content hash.
// Nothing here invents data — prices come only from catalog-import/overrides.json.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC =
  process.argv[2] ??
  "C:/Users/madja/Downloads/zapi-img/SoccerShop1688_26-27_ALL_CLUBS_DEDUP/SoccerShop1688_26-27_GlobalPages_fixed/DRESZAKES_2627";
const OUT_IMG = path.join(ROOT, "public", "catalog");
const OUT_MANIFEST = path.join(ROOT, "seed", "club-catalog.json");
const OUT_REPORT = path.join(ROOT, "catalog-import", "REPORT.md");
const OVERRIDES = path.join(ROOT, "catalog-import", "overrides.json");
const MAX_W = 1400;

// ── Collections. Clubs whose 26/27 league cannot be confirmed from the source are grouped by country.
const LEAGUES = {
  "premier-league": { name: "Premier League", country: "Engleska", theme: "premier" },
  "la-liga": { name: "La Liga", country: "Španija", theme: "laliga" },
  "serie-a": { name: "Serie A", country: "Italija", theme: "seriea" },
  "ligue-1": { name: "Ligue 1", country: "Francuska", theme: "ligue1" },
  bundesliga: { name: "Bundesliga", country: "Nemačka", theme: "bundesliga" },
  "engleski-klubovi": { name: "Engleski klubovi", country: "Engleska", theme: "england" },
  skotska: { name: "Škotska", country: "Škotska", theme: "scotland" },
  "brazilski-klubovi": { name: "Brazilski klubovi", country: "Brazil", theme: "brazil" },
  "ostali-klubovi": { name: "Ostali klubovi", country: null, theme: "world" },
};

// Source club label → canonical club. Fixes the downloader's mislabels.
const CLUBS = {
  "Bayern Munich": ["Bayern Munich", "bundesliga"],
  "Borussia Dortmund": ["Borussia Dortmund", "bundesliga"],
  "Atletico Madrid": ["Atletico Madrid", "la-liga"],
  Barcelona: ["Barcelona", "la-liga"],
  "Real Betis": ["Real Betis", "la-liga"],
  "Real Madrid": ["Real Madrid", "la-liga"],
  Lyon: ["Lyon", "ligue-1"],
  Marseille: ["Marseille", "ligue-1"],
  PSG: ["PSG", "ligue-1"],
  "Aston Villa": ["Aston Villa", "premier-league"],
  Brighton: ["Brighton", "premier-league"],
  Liverpool: ["Liverpool", "premier-league"],
  "Manchester City": ["Manchester City", "premier-league"],
  "Manchester United": ["Manchester United", "premier-league"],
  Newcastle: ["Newcastle United", "premier-league"],
  Tottenham: ["Tottenham", "premier-league"],
  "West Ham": ["West Ham", "premier-league"],
  Everton: ["Everton", "premier-league"],
  Roma: ["AS Roma", "serie-a"],
  Fenerbahce: ["Fenerbahçe", "ostali-klubovi"],
  "Real Oviedo": ["Real Oviedo", "ostali-klubovi"],
  Aberdeen: ["Aberdeen", "skotska"],
  Celtic: ["Celtic", "skotska"],
  "Heart of Midlothian FC": ["Heart of Midlothian", "skotska"],
  Rangers: ["Rangers", "skotska"],
  "Birmingham City": ["Birmingham City", "engleski-klubovi"],
  "Blackburn Rovers": ["Blackburn Rovers", "engleski-klubovi"],
  Bournemouth: ["Bournemouth", "engleski-klubovi"],
  "Crystal Palace F.C.": ["Crystal Palace", "engleski-klubovi"],
  "Verson Crystal Palace": ["Crystal Palace", "engleski-klubovi"],
  "Derby County": ["Derby County", "engleski-klubovi"],
  Fulham: ["Fulham", "engleski-klubovi"],
  "Leeds United": ["Leeds United", "engleski-klubovi"],
  "Leicester City": ["Leicester City", "engleski-klubovi"],
  "Nottingham Forest": ["Nottingham Forest", "engleski-klubovi"],
  "Sheffield United": ["Sheffield United", "engleski-klubovi"],
  Southampton: ["Southampton", "engleski-klubovi"],
  Sunderland: ["Sunderland", "engleski-klubovi"],
  "Sunderland AFC": ["Sunderland", "engleski-klubovi"],
  "West Bromwich Albion": ["West Bromwich Albion", "engleski-klubovi"],
  "Wolverhampton Wanderers Wolves": ["Wolverhampton Wanderers", "engleski-klubovi"],
  "Wrexham AFC": ["Wrexham", "engleski-klubovi"],
  Burnley: ["Burnley", "engleski-klubovi"],
  Arsenal: ["Arsenal", "premier-league"],
  Chelsea: ["Chelsea", "premier-league"],
  "AC Milan": ["AC Milan", "serie-a"],
  Juventus: ["Juventus", "serie-a"],
  "Athletic Bilbao": ["Athletic Bilbao", "la-liga"],
  Valencia: ["Valencia", "la-liga"],
  "20 Paris Two stars": ["PSG", "ligue-1"],
  Celtics: ["Celtic", "skotska"],
  Ajax: ["Ajax", "ostali-klubovi"],
  "Ajax Second": ["Ajax", "ostali-klubovi"],
  "Sporting CP": ["Sporting CP", "ostali-klubovi"],
  "Sporting CP Lisbon": ["Sporting CP", "ostali-klubovi"],
  Lens: ["Lens", "ostali-klubovi"],
  Malaga: ["Malaga", "ostali-klubovi"],
  "Rayo Vallecano": ["Rayo Vallecano", "ostali-klubovi"],
  Pumas: ["Pumas", "ostali-klubovi"],
  "AFC Richmond": ["AFC Richmond", "ostali-klubovi"],
  // "America" and "Nacional" exist in several countries; the source does not say which.
  America: ["America", "ostali-klubovi"],
  Nacional: ["Nacional", "ostali-klubovi"],
  "Athletico Paranaense": ["Athletico Paranaense", "brazilski-klubovi"],
  Bahia: ["Bahia", "brazilski-klubovi"],
  "Botafogo SP": ["Botafogo-SP", "brazilski-klubovi"],
  Corinthians: ["Corinthians", "brazilski-klubovi"],
  "Palmeiras GK": ["Palmeiras", "brazilski-klubovi"],
  Recife: ["Recife", "brazilski-klubovi"],
  "Santa Cruz": ["Santa Cruz", "brazilski-klubovi"],
  Santos: ["Santos", "brazilski-klubovi"],
  "São Paulo": ["São Paulo", "brazilski-klubovi"],
};

// National-team albums: the store already sells these teams in the World Cup 2026 collection.
const NATIONAL = new Set(["Haiti", "Costa Rica", "Versoin Columbia", "Woman Corinthians"]);

const KIT_SR = { home: "Domaći", away: "Gostujući", third: "Treći" };
const VER = { fan: "Fan Version", player: "Player Version" };
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];

const slugify = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** "S-4XL" / "S-XXL" / "S-XXXXL" in an album title is the supplier's size run. */
function sizesFromTitle(title) {
  const m = title.match(/\b(XS|S)\s*-\s*(XXXXL|4XL|XXXL|3XL|XXL|2XL|XL)\b/i);
  if (!m) return [];
  const norm = { XXXXL: "4XL", XXXL: "3XL", "2XL": "XXL" };
  const from = m[1].toUpperCase();
  const to = norm[m[2].toUpperCase()] ?? m[2].toUpperCase();
  return SIZE_ORDER.slice(SIZE_ORDER.indexOf(from), SIZE_ORDER.indexOf(to) + 1);
}

function classify(a) {
  const t = a.title;
  const goalkeeper = /goalkeeper|\bGK\b/i.test(t) || /goalkeeper|\bGK$/i.test(a.club ?? "");
  const baseClub = (a.club ?? "").replace(/\s*Goalkeeper$/i, "");
  if (/wom[ae]n|\bcrop\b/i.test(t)) return { skip: "women's cut (outside the men's jersey filter)" };
  if (NATIONAL.has(baseClub)) return { skip: "national-team kit — not a club; the World Cup 2026 collection already covers national teams (owner to decide)" };
  if (/total 90/i.test(t)) return { skip: "special edition (Total 90), not a standard Home/Away/Third kit" };
  // One source folder ("Inter") mixes Inter Milan and Inter Miami CF: the title decides.
  const club = baseClub === "Inter" ? (/miami/i.test(t) ? ["Inter Miami", "ostali-klubovi"] : /milan/i.test(t) ? ["Inter", "serie-a"] : null) : CLUBS[baseClub];
  if (!club) return { skip: `club "${a.club}" is not in the canonical club map` };
  if (/pre-?match/i.test(t)) return { skip: "pre-match top, not a match kit" };
  // The supplier calls the third kit "Second Away" (confirmed by the owner on the Ajax album).
  const kit = /second away/i.test(t) ? "third" : (a.kit ?? "").toLowerCase();
  if (!KIT_SR[kit]) return { skip: "kit type not recognised" };
  const version = /player/i.test(t) ? "player" : "fan";
  const long = /long/i.test(t);
  const noSponsor = /no sponsor/i.test(t);
  const twoStars = /two stars|champion edition/i.test(t) || /two stars/i.test(a.club ?? "");
  const pink = goalkeeper && /pink/i.test(t);
  const secondAway = /second away/i.test(t);
  const [name, league] = club;
  const teamSlug = slugify(name);
  const slug = [teamSlug, kit, "2627", version, goalkeeper && "golmanski", pink && "roze", long && "dugi-rukav", noSponsor && "bez-sponzora", twoStars && "dve-zvezdice"].filter(Boolean).join("-");
  const extras = [long && "dugi rukav", noSponsor && "bez sponzora", twoStars && "sa dve zvezdice", pink && "roze"].filter(Boolean);
  const title = `${name} ${goalkeeper ? `Golmanski Dres (${KIT_SR[kit].toLowerCase()})` : `${KIT_SR[kit]} Dres`} 26/27 — ${VER[version]}${extras.length ? ` · ${extras.join(", ")}` : ""}`;
  return { slug, teamSlug, teamName: name, leagueSlug: league, kit, version, title, sizes: sizesFromTitle(t), variant: { goalkeeper, long, noSponsor, twoStars, pink, secondAway } };
}

// ── Read source ────────────────────────────────────────────────────────────
if (!fs.existsSync(path.join(SRC, "progress.sqlite3"))) {
  console.error(`Source not found: ${SRC}`);
  process.exit(1);
}
const db = new DatabaseSync(path.join(SRC, "progress.sqlite3"), { readOnly: true });
const albums = db.prepare("select url,title,status,reason,league,club,kit,version from albums").all();
const imagesOf = db.prepare("select path,sha256 from images where album_url=? and status='ok' order by path");
const overrides = fs.existsSync(OVERRIDES) ? JSON.parse(fs.readFileSync(OVERRIDES, "utf8")) : {};
const priceFor = (p) => overrides.prices?.bySlug?.[p.slug] ?? overrides.prices?.byVersion?.[p.version] ?? null;
// Order: per-product override, owner rule per version (confirmed for every model), sizes stated by the source album, default.
const sizesFor = (p) => overrides.sizes?.bySlug?.[p.slug] ?? overrides.sizes?.byVersion?.[p.version] ?? (p.sizes.length ? p.sizes : (overrides.sizes?.default ?? []));

const products = new Map();
const skipped = [];
const filteredOut = { "excluded keyword": 0, "not 26/27": 0, "Home/Away/Third not matched uniquely": 0 };
const dupPhotos = [];
let discovered = 0;

for (const a of albums) {
  if (a.status === "skipped") { filteredOut[a.reason] = (filteredOut[a.reason] ?? 0) + 1; continue; }
  discovered++;
  const rows = imagesOf.all(a.url);
  if (!rows.length) { skipped.push({ title: a.title, why: `no photos downloaded (status: ${a.status})` }); continue; }
  const c = classify(a);
  if (c.skip) { skipped.push({ title: a.title, why: c.skip, photos: rows.length }); continue; }
  const entry = products.get(c.slug) ?? { ...c, sources: [], files: [] };
  entry.sources.push(a.title);
  if (!entry.sizes.length && c.sizes.length) entry.sizes = c.sizes;
  for (const r of rows) entry.files.push({ file: path.join(SRC, r.path.replace(/\\/g, "/")), sha: r.sha256 });
  products.set(c.slug, entry);
}

// ── Manual products (photos the owner sent directly) ───────────────────────
const MANUAL = path.join(ROOT, "catalog-import", "manual.json");
const manualList = fs.existsSync(MANUAL) ? JSON.parse(fs.readFileSync(MANUAL, "utf8")).products ?? [] : [];
for (const m of manualList) {
  if (!LEAGUES[m.leagueSlug] || !KIT_SR[m.kit] || !VER[m.version]) { skipped.push({ title: m.title, why: "manual product has an unknown league, kit or version" }); continue; }
  const files = m.photos.map((rel) => {
    const file = path.join(ROOT, "catalog-import", rel);
    const sha = fs.existsSync(file) ? createHash("sha256").update(fs.readFileSync(file)).digest("hex") : "missing";
    // Owner photos are few and shown large: keep a higher WebP quality than the supplier bulk import.
    return { file, sha, quality: 88 };
  });
  products.set(m.slug, {
    slug: m.slug, teamSlug: slugify(m.teamName), teamName: m.teamName, leagueSlug: m.leagueSlug, kit: m.kit, version: m.version,
    title: m.title, sizes: m.sizes ?? [], sources: [m.source ?? "manual"], files, manual: true, unconfirmed: m.unconfirmed ?? [],
    variant: { goalkeeper: false, long: false, noSponsor: false, twoStars: false, pink: false, secondAway: false },
  });
}

// ── Convert photos ─────────────────────────────────────────────────────────
fs.mkdirSync(OUT_IMG, { recursive: true });
const wanted = new Set();
let uniquePhotos = 0;
let converted = 0;
const manifest = [];
for (const p of [...products.values()].sort((a, b) => a.slug.localeCompare(b.slug))) {
  const seenSha = new Set();
  const gallery = [];
  for (const f of p.files) {
    if (!fs.existsSync(f.file)) { skipped.push({ title: `${p.title} — ${path.basename(f.file)}`, why: "file listed in the database is missing on disk" }); continue; }
    if (seenSha.has(f.sha)) { dupPhotos.push(`${p.slug}: ${path.basename(f.file)} (identical file)`); continue; }
    seenSha.add(f.sha);
    // Different sizes of one photograph were already collapsed by the downloader (by photo ID).
    // No perceptual matching here: a white shirt's front and back look alike to a hash and must both be kept.
    const rel = `catalog/${p.teamSlug}/${p.slug}/${String(gallery.length + 1).padStart(2, "0")}-${f.sha.slice(0, 8)}.webp`;
    const out = path.join(ROOT, "public", rel);
    wanted.add(path.normalize(out));
    if (!fs.existsSync(out)) {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await sharp(f.file).rotate().resize({ width: MAX_W, height: MAX_W, fit: "inside", withoutEnlargement: true }).webp({ quality: f.quality ?? 80 }).toFile(out);
      converted++;
    }
    gallery.push(`/${rel}`);
  }
  if (!gallery.length) { skipped.push({ title: p.title, why: "no usable photos" }); continue; }
  uniquePhotos += gallery.length;
  const price = priceFor(p);
  const sizes = sizesFor(p);
  manifest.push({
    slug: p.slug, teamSlug: p.teamSlug, teamName: p.teamName, leagueSlug: p.leagueSlug, kit: p.kit, version: p.version,
    title: p.title, sizes, sizesKnown: p.sizes.length > 0, price, gallery, sources: p.sources, variant: p.variant,
  });
}

// Remove converted files that no longer belong to any product (keeps reruns clean).
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
let removed = 0;
for (const f of walk(OUT_IMG)) if (!wanted.has(path.normalize(f))) { fs.unlinkSync(f); removed++; }

const version = createHash("sha1").update(JSON.stringify(manifest)).digest("hex").slice(0, 12);
fs.writeFileSync(OUT_MANIFEST, JSON.stringify({ version, season: "2026/27", leagues: LEAGUES, products: manifest }, null, 1) + "\n");

// ── Report ─────────────────────────────────────────────────────────────────
const byLeague = {};
for (const m of manifest) ((byLeague[m.leagueSlug] ??= {})[m.teamName] ??= []).push(m);
const withGallery = manifest.filter((m) => m.gallery.length > 1).length;
const noSizes = manifest.filter((m) => !m.sizes.length);
const noPrice = manifest.filter((m) => m.price == null);
const merged = manifest.filter((m) => m.sources.length > 1);
const bytes = walk(OUT_IMG).reduce((n, f) => n + fs.statSync(f).size, 0);
const L = [];
L.push("# Catalog import report — club collections 26/27", "");
L.push(`Source: \`${SRC}\` (downloader database \`progress.sqlite3\`)`, `Manifest version: \`${version}\``, "");
L.push("## Totals", "");
L.push("| | |", "|---|---|");
L.push(`| Albums in the downloader database | ${albums.length} |`);
L.push(`| Albums the downloader filtered out before download | ${albums.length - discovered} (excluded keyword ${filteredOut["excluded keyword"]}, kit not uniquely Home/Away/Third ${filteredOut["Home/Away/Third not matched uniquely"]}, not 26/27 ${filteredOut["not 26/27"]}) |`);
L.push(`| Albums discovered for import | ${discovered} |`);
L.push(`| Albums imported | ${manifest.reduce((n, m) => n + m.sources.length, 0)} |`);
L.push(`| Products created | ${manifest.length} |`);
L.push(`| Clubs | ${new Set(manifest.map((m) => m.teamSlug)).size} |`);
L.push(`| Unique photographs | ${uniquePhotos} |`);
L.push(`| Products with a gallery (2+ photos) | ${withGallery} |`);
L.push(`| Duplicate photos dropped | ${dupPhotos.length} |`);
L.push(`| Albums not imported | ${skipped.length} |`);
L.push(`| Image output | ${(bytes / 1048576).toFixed(1)} MB WebP in \`public/catalog\` (max ${MAX_W}px) |`, "");
const manualOut = manifest.filter((m) => products.get(m.slug)?.manual);
if (manualOut.length) {
  L.push("## Products added from owner photos (catalog-import/manual.json)", "");
  for (const m of manualOut) L.push(`- \`${m.slug}\` · ${m.gallery.length} photos · still to confirm: ${products.get(m.slug).unconfirmed.join("; ") || "nothing"}`);
  L.push("");
}
L.push("## Clubs and products", "");
for (const [ls, clubs] of Object.entries(byLeague)) {
  L.push(`### ${LEAGUES[ls].name}`, "");
  for (const [club, list] of Object.entries(clubs).sort()) {
    L.push(`- **${club}** — ${list.length} product${list.length > 1 ? "s" : ""}`);
    for (const m of list) L.push(`  - \`${m.slug}\` · ${m.gallery.length} photo${m.gallery.length > 1 ? "s" : ""} · sizes: ${m.sizes.length ? m.sizes.join(" ") : "unknown"} · price: ${m.price ?? "unknown"}`);
  }
  L.push("");
}
L.push("## Not imported", "");
if (!skipped.length) L.push("Nothing.");
for (const s of skipped) L.push(`- ${s.title} — ${s.why}${s.photos ? ` (${s.photos} photos left untouched)` : ""}`);
L.push("", "## Corrections applied to the downloader's classification", "");
L.push("- Folder `Serie A / Inter` mixes **Inter Milan** and **Inter Miami CF** albums. Each album is assigned by its title: Inter Milan stays in Serie A, Inter Miami goes to “Ostali klubovi”.\n- `20 Paris Two stars` is PSG, `Celtics` is Celtic, `Ajax Second` is Ajax (away), `Sporting CP Lisbon` is Sporting CP, `Palmeiras GK` is a Palmeiras goalkeeper kit.\n- “America” and “Nacional” are club names used in more than one country; they are listed under “Ostali klubovi” without a country.");
L.push("- `Verson Crystal Palace` (a typo of “Player Version Crystal Palace”) and `Crystal Palace F.C.` are one club: Crystal Palace.");
L.push("- `Sunderland AFC` and `Sunderland` are one club.");
L.push("- `… Goalkeeper` folders are goalkeeper kits of the base club, not separate clubs.");
L.push("- Fan / Player is read from each album title. Several folders hold more than one album (long sleeve, no sponsor, two-star, goalkeeper colour); each became its own product instead of one mixed gallery.");
L.push("- Clubs the downloader put in “Other Clubs” are grouped by country (“Engleski klubovi”, “Škotska”, “Ostali klubovi”) because their 26/27 league is not stated anywhere in the source.");
L.push("", "## Missing or ambiguous data — needs manual input", "");
const buyable = manifest.filter((m) => m.price != null && m.sizes.length > 0);
if (noPrice.length) L.push(`- **Prices: ${noPrice.length} of ${manifest.length} products have no price.** The source contains no prices. Products without a price are published as “Cena na upit” (WhatsApp inquiry). Set prices in \`catalog-import/overrides.json\` and rerun the import.`);
else L.push(`- **Prices** come from \`catalog-import/overrides.json\` (set by the owner), not from the source: ${JSON.stringify(overrides.prices?.byVersion ?? {})} RSD by version.`);
L.push(`- **Purchasable now: ${buyable.length} of ${manifest.length} products** (price and sizes both known). The other ${manifest.length - buyable.length} show their price but are ordered by WhatsApp inquiry until their sizes are confirmed.`);
L.push(`- **Sizes: ${noSizes.length} products have no size information.** Only album titles that state a range (e.g. “S-4XL”) carry sizes; ${manifest.length - noSizes.length} products have them. Add confirmed sizes under \`sizes\` in \`catalog-import/overrides.json\`.`);
for (const m of noSizes) L.push(`  - \`${m.slug}\``);
const second = manifest.filter((m) => m.variant.secondAway);
if (second.length) {
  L.push("- **“Second Away” albums are imported as the third kit.** The owner confirmed this for Ajax; the same rule is applied to the other clubs:");
  for (const m of second) L.push(`  - \`${m.slug}\``);
}
L.push("- **Descriptions, materials, personalisation:** not present in the source; left empty.");
L.push("- **Photo order:** the first photo of each album is used as the main image and the second as the hover image. This matches the albums checked by eye (front, then back) but was not verified for every album.");
if (merged.length) {
  L.push("- **Albums merged into one product** (same club, kit, version and variant):");
  for (const m of merged) L.push(`  - \`${m.slug}\` ← ${m.sources.map((s) => `“${s}”`).join(" + ")}`);
}
L.push("- **Photos show manufacturer and sponsor marks** as photographed by the supplier. Whether the shop may publish them is a business decision for the owner.");
if (dupPhotos.length) { L.push("", "## Duplicate photos dropped", ""); for (const d of dupPhotos) L.push(`- ${d}`); }
fs.mkdirSync(path.dirname(OUT_REPORT), { recursive: true });
fs.writeFileSync(OUT_REPORT, L.join("\n") + "\n");

console.log(`albums discovered ${discovered} · products ${manifest.length} · clubs ${new Set(manifest.map((m) => m.teamSlug)).size} · photos ${uniquePhotos} · converted now ${converted} · stale removed ${removed} · not imported ${skipped.length} · ${(bytes / 1048576).toFixed(1)} MB`);
