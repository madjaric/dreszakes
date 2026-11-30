# Prelazak dreszakes.shop na novu verziju (i povratak)

Stanje 2026-11-30:
- Nova verzija (grana `redesign`, commit d7fe286) je deployovana u Vercel projekat **dreszakes-redesign**.
- Stari sajt (Vite, grana `main`, tag `old-site-before-redesign`) je u Vercel projektu **dreszakes** i ostaje
  dostupan na https://dreszakes.vercel.app — ništa od njega se ne briše.
- DNS: domen koristi Vercel nameservere, pa se **DNS ne menja**. `dreszakes.online` nije u ovim projektima i ne dira se.
- Indeksiranje: samo `www.dreszakes.shop` / `dreszakes.shop` su indeksabilni. Svaki drugi host (vercel.app) dobija
  `X-Robots-Tag: noindex` i `robots.txt` sa `Disallow: /`. Env `NOINDEX` je uklonjen iz projekta.

## Prelazak (Vercel dashboard, ~1 minut)

1. vercel.com → projekat **dreszakes** → Settings → Domains
   - kod `dreszakes.shop` i `www.dreszakes.shop` izaberi **Remove** (uklanja domen samo iz projekta;
     NE brisati domen iz naloga pod Domains na nivou tima).
2. projekat **dreszakes-redesign** → Settings → Domains → Add
   - `www.dreszakes.shop` → Production (glavni, canonical)
   - `dreszakes.shop` → **Redirect to `www.dreszakes.shop`** (308) — isto kao do sada.
3. Sačekaj da oba domena pokažu „Valid Configuration” (SSL se izdaje automatski).

Isto preko CLI-ja (iz ovog foldera):

    T=team_m9bTRKb25u0OJoFzhjAFO57y
    vercel api "/v9/projects/dreszakes/domains/dreszakes.shop?teamId=$T" --method DELETE
    vercel api "/v9/projects/dreszakes/domains/www.dreszakes.shop?teamId=$T" --method DELETE
    echo '{"name":"www.dreszakes.shop"}' > d1.json
    vercel api "/v10/projects/dreszakes-redesign/domains?teamId=$T" --method POST --input d1.json
    echo '{"name":"dreszakes.shop","redirect":"www.dreszakes.shop","redirectStatusCode":308}' > d2.json
    vercel api "/v10/projects/dreszakes-redesign/domains?teamId=$T" --method POST --input d2.json

## Povratak na stari sajt

Isti koraci obrnutim redom: ukloni oba domena iz **dreszakes-redesign**, dodaj ih nazad u **dreszakes**
(`www.dreszakes.shop` glavni, `dreszakes.shop` → redirect 308 na www).

## Šta proveriti posle prelaska

- `https://dreszakes.shop` → 308 → `https://www.dreszakes.shop/`
- `https://www.dreszakes.shop/robots.txt` → `Allow: /` + `Sitemap:`; bez `X-Robots-Tag` zaglavlja
- `https://dreszakes-redesign.vercel.app/robots.txt` → `Disallow: /` + `X-Robots-Tag: noindex`
- Svi stari URL-ovi iz starog sitemapa (194) vraćaju 200; stari `/#/world-cup/...` linkovi vode na čist URL.
