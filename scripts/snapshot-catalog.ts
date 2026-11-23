// Build-time catalog snapshot.
//
//   npx tsx scripts/snapshot-catalog.ts
//
// Runs the same pipeline the app runs on its first database connection (schema → seed →
// club catalog sync) in an in-memory database and writes the resulting storefront catalog to
// .catalog/snapshot.json. On Vercel without DATABASE_URL the storefront reads this file instead
// of seeding an in-memory database on every cold start (~7 s → instant).
// With DATABASE_URL set, the app keeps reading the real database (admin edits persist there).
import fs from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { DDL } from "../src/db/schema";
import { seedIfEmpty } from "../src/db/seed";
import { syncClubCatalog } from "../src/db/sync-catalog";
import { buildCatalog } from "../src/lib/catalog-build";
import type { Db } from "../src/db/client";

const out = path.join(process.cwd(), ".catalog", "snapshot.json");

async function main() {
  const t0 = Date.now();
  const db = drizzle(new PGlite()) as unknown as Db;
  for (const stmt of DDL.split(";").map((s) => s.trim()).filter(Boolean)) await db.execute(sql.raw(stmt));
  await seedIfEmpty(db);
  await syncClubCatalog(db);
  const catalog = await buildCatalog(db);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(catalog));
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`catalog snapshot: ${catalog.products.length} products, ${catalog.teams.length} teams, ${catalog.leagues.length} leagues → .catalog/snapshot.json (${kb} KB, ${Date.now() - t0} ms)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
