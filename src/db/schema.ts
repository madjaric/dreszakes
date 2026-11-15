import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Product lifecycle. Only `active` products can be purchased. */
export type ProductStatus = "active" | "draft" | "coming_soon";
export type KitType = "home" | "away" | "third";
export type Version = "fan" | "player";

/** Editable image slots. Every value is a URL (local /public path or Blob URL). */
export type ProductImages = {
  front?: string | null;
  back?: string | null;
  side?: string | null;
  detail?: string | null;
  fabric?: string | null;
  /** Every photograph of the product, in display order (imported albums). */
  gallery?: string[];
  /** Ordered frames for the 360° viewer. */
  spin?: string[];
};

export type KitColors = { primary: string; secondary: string };
export type TeamColors = { home?: KitColors; away?: KitColors; third?: KitColors };

export const leagues = pgTable("leagues", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").$type<"club" | "national">().notNull(),
  country: text("country"),
  tagline: text("tagline"),
  /** Key of the editorial theme used by the league page (see src/lib/league-themes.ts). */
  theme: text("theme").notNull().default("default"),
  status: text("status").$type<"active" | "coming_soon" | "hidden">().notNull().default("active"),
  sort: integer("sort").notNull().default(0),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").$type<"club" | "national">().notNull(),
  leagueId: integer("league_id").references(() => leagues.id),
  /** Confederation for national teams. */
  conf: text("conf"),
  flag: text("flag"),
  colors: jsonb("colors").$type<TeamColors>().notNull().default({}),
  status: text("status").$type<"active" | "hidden">().notNull().default("active"),
  sort: integer("sort").notNull().default(0),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  teamId: integer("team_id").references(() => teams.id),
  kind: text("kind").$type<"jersey" | "mystery">().notNull().default("jersey"),
  season: text("season").notNull(),
  kitType: text("kit_type").$type<KitType>(),
  version: text("version").$type<Version>(),
  retro: boolean("retro").notNull().default(false),
  title: text("title").notNull(),
  description: text("description"),
  /** Price in RSD. Null until a real price is confirmed. */
  price: integer("price"),
  status: text("status").$type<ProductStatus>().notNull().default("draft"),
  /** Sizes that can currently be ordered. */
  sizes: jsonb("sizes").$type<string[]>().notNull().default([]),
  personalization: boolean("personalization").notNull().default(false),
  images: jsonb("images").$type<ProductImages>().notNull().default({}),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  featured: boolean("featured").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
});

export type League = typeof leagues.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Product = typeof products.$inferSelect;

/** Idempotent DDL — runs on first connection for both PGlite (local) and Postgres (production). */
export const DDL = `
create table if not exists leagues (
  id serial primary key,
  slug text not null unique,
  name text not null,
  kind text not null,
  country text,
  tagline text,
  theme text not null default 'default',
  status text not null default 'active',
  sort integer not null default 0
);
create table if not exists teams (
  id serial primary key,
  slug text not null unique,
  name text not null,
  kind text not null,
  league_id integer references leagues(id),
  conf text,
  flag text,
  colors jsonb not null default '{}'::jsonb,
  status text not null default 'active',
  sort integer not null default 0
);
create table if not exists products (
  id serial primary key,
  slug text not null unique,
  team_id integer references teams(id),
  kind text not null default 'jersey',
  season text not null,
  kit_type text,
  version text,
  retro boolean not null default false,
  title text not null,
  description text,
  price integer,
  status text not null default 'draft',
  sizes jsonb not null default '[]'::jsonb,
  personalization boolean not null default false,
  images jsonb not null default '{}'::jsonb,
  seo_title text,
  seo_description text,
  featured boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_team_idx on products(team_id);
create index if not exists products_status_idx on products(status);
create table if not exists settings (
  key text primary key,
  value jsonb not null
);
`;
