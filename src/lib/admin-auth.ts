import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "dzk_admin";
const WEEK = 60 * 60 * 24 * 7;

/** The admin panel is locked unless ADMIN_PASSWORD is configured (min. 10 characters). */
export function adminConfigured() {
  return (process.env.ADMIN_PASSWORD ?? "").length >= 10;
}

const sign = (payload: string) => createHmac("sha256", `dzk-admin:${process.env.ADMIN_PASSWORD}`).update(payload).digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(input: string) {
  if (!adminConfigured()) return false;
  // Compare digests so length differences do not leak.
  return safeEqual(sign(`pw:${input}`), sign(`pw:${process.env.ADMIN_PASSWORD}`));
}

export async function startSession() {
  const exp = Math.floor(Date.now() / 1000) + WEEK;
  (await cookies()).set(COOKIE, `${exp}.${sign(`s:${exp}`)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: WEEK,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return false;
  const [exp, mac] = raw.split(".");
  if (!exp || !mac || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(mac, sign(`s:${exp}`));
}

/** Call at the top of every admin page and every admin server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
