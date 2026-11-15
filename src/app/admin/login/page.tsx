import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { login } from "../actions";

export const metadata: Metadata = { title: "Admin prijava", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  const { msg } = await searchParams;
  return (
    <main className="grid min-h-[100svh] place-items-center px-5">
      <div className="w-full max-w-sm">
        <p className="display text-3xl">DRES<span className="text-lime">ZA</span>KEŠ</p>
        <h1 className="eyebrow mt-2">Administracija</h1>
        {adminConfigured() ? (
          <form action={login} className="mt-8 space-y-4">
            <div>
              <label htmlFor="password" className="field-label">Lozinka</label>
              <input id="password" name="password" type="password" required autoFocus autoComplete="current-password" className="field" />
            </div>
            {msg && <p role="alert" className="text-sm text-signal">{msg}</p>}
            <button className="btn btn-lime btn-block">Prijavi se</button>
          </form>
        ) : (
          <p className="mt-8 border border-line bg-coal p-4 text-sm text-silver">
            Administracija je zaključana. Postavi promenljivu okruženja <code className="text-chalk">ADMIN_PASSWORD</code> (najmanje 10 karaktera) i ponovo pokreni aplikaciju.
          </p>
        )}
      </div>
    </main>
  );
}
