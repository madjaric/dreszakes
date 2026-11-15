"use server";
import path from "node:path";
import fs from "node:fs/promises";
import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { leagues, products, settings, teams, type KitType, type ProductImages, type ProductStatus, type Version } from "@/db/schema";
import { DEFAULT_SETTINGS } from "@/db/seed";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/admin-auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { ALL_SIZES } from "@/lib/format";
import { slugify } from "@seed/clubs";

const KIT_SR: Record<KitType, string> = { home: "Domaći", away: "Gostujući", third: "Treći" };
const VER: Record<Version, string> = { fan: "Fan Version", player: "Player Version" };
const SLOTS = ["front", "back", "side", "detail", "fabric"] as const;

function refresh() {
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (f: FormData, fallback: string, msg?: string): never => {
  const to = str(f, "_back") || fallback;
  redirect(msg ? `${to}${to.includes("?") ? "&" : "?"}msg=${encodeURIComponent(msg)}` : to);
};

// ── Session ────────────────────────────────────────────────────────────────
export async function login(f: FormData) {
  await new Promise((r) => setTimeout(r, 600)); // blunt brute-force damper
  if (!checkPassword(str(f, "password"))) redirect("/admin/login?msg=Pogre%C5%A1na%20lozinka");
  await startSession();
  redirect("/admin");
}
export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ── Leagues & teams ────────────────────────────────────────────────────────
export async function addLeague(f: FormData) {
  await requireAdmin();
  const name = str(f, "name");
  if (!name) back(f, "/admin", "Unesi naziv lige");
  const db = await getDb();
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${leagues.sort}),0)::int` }).from(leagues);
  await db.insert(leagues).values({ slug: slugify(name), name, kind: "club", country: str(f, "country") || null, theme: "default", status: "coming_soon", sort: max + 1 }).onConflictDoNothing();
  refresh();
  back(f, "/admin", "Liga dodata");
}

export async function updateLeague(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const db = await getDb();
  await db.update(leagues).set({
    name: str(f, "name"),
    country: str(f, "country") || null,
    tagline: str(f, "tagline") || null,
    theme: str(f, "theme") || "default",
    status: (str(f, "status") as "active" | "coming_soon" | "hidden") || "coming_soon",
  }).where(eq(leagues.id, id));
  refresh();
  back(f, "/admin", "Liga sačuvana");
}

/** Adds a club and prepares its draft product structure (home/away/third × fan/player). */
export async function addTeam(f: FormData) {
  await requireAdmin();
  const name = str(f, "name");
  const leagueId = Number(f.get("leagueId"));
  if (!name || !leagueId) back(f, "/admin", "Unesi naziv kluba");
  const db = await getDb();
  const [league] = await db.select().from(leagues).where(eq(leagues.id, leagueId));
  if (!league) back(f, "/admin", "Liga ne postoji");
  const slug = slugify(name);
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${teams.sort}),0)::int` }).from(teams).where(eq(teams.leagueId, leagueId));
  const [team] = await db.insert(teams).values({ slug, name, kind: league.kind, leagueId, colors: {}, sort: max + 1 }).onConflictDoNothing().returning();
  if (!team) back(f, "/admin", "Tim sa tim nazivom već postoji");
  const season = str(f, "season") || "2026/27";
  const tag = season.replace(/\D/g, "").slice(-4);
  const kits = (f.getAll("kits") as string[]).filter((k): k is KitType => ["home", "away", "third"].includes(k));
  const rows = (kits.length ? kits : (["home", "away", "third"] as KitType[])).flatMap((kit, ki) =>
    (["fan", "player"] as Version[]).map((version, vi) => ({
      slug: `${slug}-${kit}-${tag}-${version}`,
      teamId: team.id,
      kind: "jersey" as const,
      season,
      kitType: kit,
      version,
      title: `${name} ${KIT_SR[kit]} Dres ${season.replace(/^20/, "")} — ${VER[version]}`,
      status: "draft" as const,
      sizes: [],
      images: {},
      sort: ki * 2 + vi,
    })),
  );
  await db.insert(products).values(rows).onConflictDoNothing();
  refresh();
  redirect(`/admin/tim/${team.id}?msg=${encodeURIComponent("Klub dodat — proizvodi su u statusu Draft")}`);
}

export async function updateTeam(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const db = await getDb();
  await db.update(teams).set({ name: str(f, "name"), status: str(f, "status") === "hidden" ? "hidden" : "active" }).where(eq(teams.id, id));
  refresh();
  back(f, `/admin/tim/${id}`, "Sačuvano");
}

/** Reorder collections: swap sort with the neighbour. */
export async function move(f: FormData) {
  await requireAdmin();
  const kind = str(f, "kind");
  const id = Number(f.get("id"));
  const dir = str(f, "dir") === "up" ? -1 : 1;
  const db = await getDb();
  if (kind === "league") {
    const rows = await db.select().from(leagues).orderBy(asc(leagues.sort), asc(leagues.id));
    const i = rows.findIndex((r) => r.id === id);
    const j = i + dir;
    if (i >= 0 && rows[j]) {
      const order = rows.map((r) => r.id);
      [order[i], order[j]] = [order[j], order[i]];
      for (let k = 0; k < order.length; k++) await db.update(leagues).set({ sort: k }).where(eq(leagues.id, order[k]));
    }
  } else {
    const [t] = await db.select().from(teams).where(eq(teams.id, id));
    if (t?.leagueId) {
      const rows = await db.select().from(teams).where(eq(teams.leagueId, t.leagueId)).orderBy(asc(teams.sort), asc(teams.id));
      const i = rows.findIndex((r) => r.id === id);
      const j = i + dir;
      if (rows[j]) {
        const order = rows.map((r) => r.id);
        [order[i], order[j]] = [order[j], order[i]];
        for (let k = 0; k < order.length; k++) await db.update(teams).set({ sort: k }).where(eq(teams.id, order[k]));
      }
    }
  }
  refresh();
  back(f, "/admin");
}

// ── Products ───────────────────────────────────────────────────────────────
function parseProduct(f: FormData) {
  const priceRaw = str(f, "price").replace(/\D/g, "");
  const price = priceRaw ? Number(priceRaw) : null;
  const sizes = ALL_SIZES.filter((s) => f.getAll("sizes").includes(s));
  const status = (["active", "draft", "coming_soon"].includes(str(f, "status")) ? str(f, "status") : "draft") as ProductStatus;
  return { price, sizes, status };
}
/** Active means verified: it must have a real price and at least one available size. */
const activationError = (p: { price: number | null; sizes: string[]; status: ProductStatus }) =>
  p.status === "active" && (p.price == null || p.price <= 0 || p.sizes.length === 0)
    ? "Aktivan proizvod mora imati cenu i bar jednu dostupnu veličinu"
    : null;

export async function saveProductRow(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const p = parseProduct(f);
  const err = activationError(p);
  if (err) back(f, "/admin", err);
  const db = await getDb();
  await db.update(products).set({ ...p, personalization: f.get("personalization") === "on", updatedAt: new Date() }).where(eq(products.id, id));
  refresh();
  back(f, "/admin", "Sačuvano");
}

export async function saveProduct(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const p = parseProduct(f);
  const err = activationError(p);
  if (err) back(f, `/admin/proizvod/${id}`, err);
  const db = await getDb();
  await db.update(products).set({
    ...p,
    title: str(f, "title"),
    description: str(f, "description") || null,
    season: str(f, "season") || "2026/27",
    seoTitle: str(f, "seoTitle") || null,
    seoDescription: str(f, "seoDescription") || null,
    personalization: f.get("personalization") === "on",
    retro: f.get("retro") === "on",
    featured: f.get("featured") === "on",
    updatedAt: new Date(),
  }).where(eq(products.id, id));
  refresh();
  back(f, `/admin/proizvod/${id}`, "Proizvod sačuvan");
}

/** Apply price / sizes / status to every product of a team in one step (e.g. activate all drafts). */
export async function bulkTeam(f: FormData) {
  await requireAdmin();
  const teamId = Number(f.get("teamId"));
  const version = str(f, "version");
  const p = parseProduct(f);
  const err = activationError(p);
  if (err) back(f, `/admin/tim/${teamId}`, err);
  const db = await getDb();
  const where = version === "fan" || version === "player" ? and(eq(products.teamId, teamId), eq(products.version, version)) : eq(products.teamId, teamId);
  await db.update(products).set({ ...p, personalization: f.get("personalization") === "on", updatedAt: new Date() }).where(where);
  refresh();
  back(f, `/admin/tim/${teamId}`, "Primenjeno na proizvode tima");
}

export async function addProduct(f: FormData) {
  await requireAdmin();
  const teamId = Number(f.get("teamId"));
  const kit = str(f, "kit") as KitType;
  const version = str(f, "version") as Version;
  const season = str(f, "season") || "2026/27";
  const db = await getDb();
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId));
  if (!team || !KIT_SR[kit] || !VER[version]) back(f, "/admin", "Neispravni podaci");
  const retro = f.get("retro") === "on";
  const tag = season.replace(/\D/g, "").slice(-4);
  await db.insert(products).values({
    slug: `${team.slug}-${kit}-${tag}-${version}${retro ? "-retro" : ""}`,
    teamId, kind: "jersey", season, kitType: kit, version, retro,
    title: `${team.name} ${KIT_SR[kit]} Dres ${season.replace(/^20/, "")} — ${VER[version]}${retro ? " (Retro)" : ""}`,
    status: "draft", sizes: [], images: {},
  }).onConflictDoNothing();
  refresh();
  back(f, `/admin/tim/${teamId}`, "Proizvod dodat kao Draft");
}

/** Only drafts can be deleted — live products are set back to Draft instead. */
export async function deleteDraft(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const db = await getDb();
  await db.delete(products).where(and(eq(products.id, id), eq(products.status, "draft")));
  refresh();
  back(f, "/admin", "Draft obrisan");
}

// ── Images ─────────────────────────────────────────────────────────────────
async function store(file: File, key: string): Promise<string> {
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const name = `${key}-${Date.now()}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const res = await put(`products/${name}`, file, { access: "public", addRandomSuffix: false });
    return res.url;
  }
  // Local development: files live in /public/uploads (git-ignored).
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name.replace(/\//g, "_")), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name.replace(/\//g, "_")}`;
}

export async function uploadImage(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const slot = str(f, "slot");
  const files = (f.getAll("file") as File[]).filter((x) => x && x.size > 0);
  const db = await getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p || !files.length) back(f, `/admin/proizvod/${id}`, "Izaberi fotografiju");
  for (const file of files) {
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) back(f, `/admin/proizvod/${id}`, "Dozvoljeni formati: JPG, PNG, WebP, AVIF");
    if (file.size > 8 * 1024 * 1024) back(f, `/admin/proizvod/${id}`, "Fotografija je veća od 8 MB");
  }
  const images: ProductImages = { ...(p.images ?? {}) };
  if (slot === "spin") {
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) urls.push(await store(files[i], `${p.slug}/spin-${String(i).padStart(2, "0")}`));
    images.spin = urls;
  } else if ((SLOTS as readonly string[]).includes(slot)) {
    images[slot as (typeof SLOTS)[number]] = await store(files[0], `${p.slug}/${slot}`);
  }
  await db.update(products).set({ images, updatedAt: new Date() }).where(eq(products.id, id));
  refresh();
  back(f, `/admin/proizvod/${id}`, "Fotografija sačuvana");
}

/** Image references stay editable by hand: paste a URL or clear a slot. */
export async function setImageUrl(f: FormData) {
  await requireAdmin();
  const id = Number(f.get("id"));
  const slot = str(f, "slot");
  const url = str(f, "url");
  if (url && !/^(\/|https:\/\/)/.test(url)) back(f, `/admin/proizvod/${id}`, "URL mora počinjati sa / ili https://");
  const db = await getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) back(f, "/admin", "Proizvod ne postoji");
  const images: ProductImages = { ...(p.images ?? {}) };
  if (slot === "spin") images.spin = url ? url.split(/\s+/).filter(Boolean) : [];
  else if ((SLOTS as readonly string[]).includes(slot)) images[slot as (typeof SLOTS)[number]] = url || null;
  await db.update(products).set({ images, updatedAt: new Date() }).where(eq(products.id, id));
  refresh();
  back(f, `/admin/proizvod/${id}`, url ? "URL sačuvan" : "Fotografija uklonjena");
}

// ── Settings ───────────────────────────────────────────────────────────────
export async function saveSettings(f: FormData) {
  await requireAdmin();
  const number = str(f, "whatsappNumber").replace(/\D/g, "");
  if (number.length < 9) back(f, "/admin/podesavanja", "WhatsApp broj nije ispravan");
  const value = {
    ...DEFAULT_SETTINGS,
    whatsappNumber: number,
    deliveryText: str(f, "deliveryText") || DEFAULT_SETTINGS.deliveryText,
    freeShipping: f.get("freeShipping") === "on",
    freeMysteryAt: Math.max(0, Math.min(20, Number(f.get("freeMysteryAt")) || 0)),
    instagramUrl: str(f, "instagramUrl") || DEFAULT_SETTINGS.instagramUrl,
    instagramHandle: str(f, "instagramHandle") || DEFAULT_SETTINGS.instagramHandle,
    hangerTeams: str(f, "hangerTeams").split(/[\s,]+/).filter(Boolean),
  };
  const db = await getDb();
  await db.insert(settings).values({ key: "site", value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  refresh();
  back(f, "/admin/podesavanja", "Podešavanja sačuvana");
}
