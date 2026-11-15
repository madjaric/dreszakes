"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useUi } from "@/lib/ui";
import { rsd, KIT_LABEL, VERSION_LABEL } from "@/lib/format";
import type { SearchResult } from "@/lib/search";

const RECENT_KEY = "dzk-recent-searches";
const readRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
};

export default function SearchOverlay() {
  const open = useUi((s) => s.search);
  const setOpen = useUi((s) => s.setSearch);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setRecent(readRecent());
    const t = setTimeout(() => input.current?.focus(), 60);
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open, setOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: SearchResult) => { setRes(d); setLoading(false); })
        .catch(() => {});
    }, q ? 140 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  const remember = (term: string) => {
    const t = term.trim();
    if (t.length < 2) return;
    const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
  };
  const go = (href: string) => { remember(q); setOpen(false); router.push(href); };
  const empty = res && q.trim().length >= 2 && !res.teams.length && !res.products.length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="Pretraga" className="fixed inset-0 z-[75] overflow-y-auto bg-ink/97 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="shell pb-24 pt-5">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Pretraga</span>
              <button type="button" onClick={() => setOpen(false)} className="eyebrow -mr-2 h-11 px-2 hover:text-chalk">Zatvori</button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(`/prodavnica?q=${encodeURIComponent(q.trim())}`); }} className="mt-4 border-b border-line focus-within:border-lime">
              <label htmlFor="search-q" className="sr-only">Pretraži klub, državu ili dres</label>
              <input
                id="search-q" ref={input} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search"
                placeholder="Klub, država ili dres"
                className="display display-md w-full bg-transparent py-3 outline-none placeholder:text-slate"
              />
            </form>

            {q.trim().length < 2 ? (
              <div className="mt-8 grid gap-10 sm:grid-cols-2">
                {recent.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-4">Nedavne pretrage</h3>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((r) => <button key={r} type="button" onClick={() => setQ(r)} className="btn btn-dark btn-sm">{r}</button>)}
                    </div>
                  </div>
                )}
                <div>
                  <h3 className="eyebrow mb-4">Predlozi</h3>
                  <div className="flex flex-wrap gap-2">
                    {(res?.suggestions ?? []).map((r) => <button key={r} type="button" onClick={() => setQ(r)} className="btn btn-dark btn-sm">{r}</button>)}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`mt-8 grid gap-10 transition-opacity lg:grid-cols-[1fr_2fr] ${loading ? "opacity-60" : ""}`} aria-live="polite">
                {empty && <p className="text-silver">Nema rezultata za „{q}”. Probaj naziv kluba ili države.</p>}
                {res && res.teams.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-3">Timovi</h3>
                    <ul className="divide-y divide-line border-y border-line">
                      {res.teams.map((t) => (
                        <li key={t.path}>
                          <Link href={t.path} onClick={(e) => { e.preventDefault(); go(t.path); }} className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-lime">
                            <span className="display text-2xl">{t.flag ? `${t.flag} ` : ""}{t.name}</span>
                            <span className="eyebrow">{t.sub}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {res && res.products.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-3">Dresovi</h3>
                    <ul className="divide-y divide-line border-y border-line">
                      {res.products.map((p) => (
                        <li key={p.slug}>
                          <Link href={p.path} onClick={(e) => { e.preventDefault(); go(p.path); }} className="flex items-center justify-between gap-4 py-3 transition-colors hover:text-lime">
                            <span>
                              <span className="block font-semibold">{p.teamName ?? p.title}</span>
                              <span className="text-[0.8125rem] text-steel">{[p.kitType && KIT_LABEL[p.kitType], p.version && VERSION_LABEL[p.version]].filter(Boolean).join(" · ")}</span>
                            </span>
                            <span className="shrink-0 text-sm tabular-nums text-silver">{p.price != null && p.status !== "draft" ? rsd(p.price) : p.image ? "Na upit" : "Uskoro"}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <button type="button" onClick={() => go(`/prodavnica?q=${encodeURIComponent(q.trim())}`)} className="btn btn-ghost mt-6">Svi rezultati</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
