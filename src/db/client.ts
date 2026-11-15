import "server-only";
import path from "node:path";
import fs from "node:fs";
import { sql } from "drizzle-orm";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { DDL } from "./schema";
import { seedIfEmpty } from "./seed";
import { syncClubCatalog } from "./sync-catalog";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<any, any, any>;

/**
 * One catalog database, two drivers:
 *  - DATABASE_URL set  → Postgres (production: Neon / Vercel Postgres / any Postgres).
 *  - otherwise         → PGlite, an embedded Postgres stored in ./.data (local development).
 * During `next build` without DATABASE_URL an in-memory PGlite is used per build worker,
 * so parallel workers never open the same data directory.
 */
async function create(): Promise<Db> {
  let db: Db;
  const url = process.env.DATABASE_URL;
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const postgres = (await import("postgres")).default;
    db = drizzle(postgres(url, { max: 5, prepare: false })) as unknown as Db;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    // Build workers and serverless (read-only filesystem) use an in-memory database seeded on start.
    const building = process.env.NEXT_PHASE === "phase-production-build" || !!process.env.VERCEL;
    let client;
    if (building) {
      client = new PGlite();
    } else {
      const dir = path.join(process.cwd(), ".data", "pglite");
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      client = new PGlite(dir);
    }
    db = drizzle(client) as unknown as Db;
  }
  for (const stmt of DDL.split(";").map((s) => s.trim()).filter(Boolean)) {
    await db.execute(sql.raw(stmt));
  }
  await seedIfEmpty(db);
  await syncClubCatalog(db);
  return db;
}

const g = globalThis as unknown as { __dzkDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!g.__dzkDb) {
    g.__dzkDb = create().catch((e) => {
      g.__dzkDb = undefined;
      throw e;
    });
  }
  return g.__dzkDb;
}
