# SEO plan — Dres za Keš (www.dreszakes.shop)

Last updated: 2026-11-30. Language: Serbian (Latin script, `sr-Latn`), market: Serbia, delivery 10–14 working days.
Facts used on the site and in copy (do not change without the owner): Fan 4.200 RSD, Player 4.500 RSD,
Mystery Dres 3.000 RSD, 4+ jerseys → one free Mystery Dres, ordering confirmed via WhatsApp, no online payment.

## 1. Market and competitors (research 2026-11-30, Google results seen from search tools)

| Type | Sites | What they rank with | Gap we can use |
|---|---|---|---|
| Sports chains | djaksport.com, decathlon.rs, bazzar.rs, sportzon.rs, givsport.rs, (sportvision.rs, buzzsneakers.rs, n-sport.net) | One big "fudbalski dresovi" category, mostly team/training kits and Serbian clubs; strong domains | Almost no pages per European club / per kit / per season; no 26/27 club coverage |
| Classifieds | kupujemprodajem.com, halooglasi.com, olx.ba | Huge long-tail ("dres srbije", "retro dres", club + year) | Used/unclear items, no guarantee, no size info → we win on clarity, photos, fixed prices |
| Price comparison | eponuda.com | "muški dresovi cene", brand pages | Lists national/basketball kits; weak on club kits |
| Marketplaces | trendyol.com/rs | Generic "fudbal dres" fashion | Not club-specific |
| Official club shops | partizanshop.rs, crvenazvezdafk.com shop, shop.realmadrid.com etc. | Brand queries | Foreign shops: price in EUR, shipping/customs to Serbia |

Observed on 2026-11-30: dreszakes.shop already appears on page 1 for "fudbalski dresovi prodaja online Srbija" (old site, World Cup copy).
For "<klub> dres" queries in Serbian, results are mostly foreign shops, news articles and classifieds → **club pages are the biggest realistic opportunity.**

## 2. Keyword map (page = one intent)

| Intent | Keywords (latin; Google also matches no-diacritic "kes", "dresovi srbija") | Page |
|---|---|---|
| Head / commercial | fudbalski dresovi, fudbalski dres, dresovi, dres, fudbalski dresovi online, prodaja/kupovina fudbalskih dresova, fudbalski dresovi Srbija | `/` (H1 "Fudbalski dresovi · Sezona 2026/27") + `/prodavnica` |
| Season | dresovi 26/27, novi fudbalski dresovi, klupski dresovi 2026/27 | `/klubovi` |
| League | premier league dresovi, la liga dresovi, serie a dresovi … | `/klubovi/<liga>` |
| Club | real madrid dres, barcelona dres, arsenal dres, liverpool dres, psg dres, inter dres, milan dres, juventus dres, bayern dres (+ "cena", "26/27", "novi") | `/klubovi/<liga>/<klub>` — title "<Klub> dres 2026/27 od 4.200 RSD" |
| Product | <klub> domaći/gostujući/treći dres 26/27, fan/player | `/dres/<slug>` |
| National teams | dres srbije, reprezentativni dresovi, dres argentine/brazila… 2026 | `/world-cup`, `/world-cup/<tim>` |
| Mystery / gift | poklon za ljubitelje fudbala, dres iznenađenja | `/mystery-dres`, `/saveti/fudbalski-dres-kao-poklon` |
| Informational | fan ili player dres razlika, kako prati dres, kako izabrati veličinu dresa | `/saveti/*`, `/vodic-za-velicine` |
| Retro / vintage | retro fudbalski dresovi, vintage dresovi | **No page until there are real retro products** (avoid a thin/empty page; `/retro` returns 404 now) |
| Kids | fudbalski dresovi za decu | **No page** — no kids' sizes in the catalog; do not target until the owner adds kids' products |

Not targeted on purpose: Cyrillic duplicates (Google treats Serbian Latin/Cyrillic queries largely together; a second script version would be duplicate content).

## 3. What is implemented (commits on branch `redesign`, deployed to www.dreszakes.shop)

- a58ec16 — keyword H1s on home/collections/clubs, factual club summaries + sibling club links, club titles with real from-price, Product JSON-LD for every priced model (availability only when buyable; never InStock), `/saveti` with 3 articles (Article + BreadcrumbList), IndexNow key.
- 773d5f2 — GA4 (Consent Mode v2, official domain only), events: view_item, add_to_cart, remove_from_cart, begin_checkout, whatsapp_order, whatsapp_inquiry; `/privatnost`.
- 2026-11-30 — /klubovi redesigned: sticky league bar (flag marks, not official league logos), search, compact club rows per league; every club and league link stays in the HTML.
- Earlier: canonical www, host-based noindex for previews, sitemap, robots, llms.txt, Organization/WebSite/FAQPage, BreadcrumbList/CollectionPage/ItemList, OG per page, 194 old URLs preserved, old `/#/` links redirected.

Deliberately not done: SearchAction (Google retired the sitelinks search box in 2024), Review/AggregateRating (no real reviews), brand/GTIN/MPN (unknown), Merchant Center feed (see §5).

## 4. Accounts

- Google Search Console: Domain property `dreszakes.shop` verified 2026-11-30 (DNS TXT). Sitemap submitted → "Success, 604 discovered". Indexing requested: `/`, `/saveti`, `/prodavnica`, `/klubovi`.
- Bing Webmaster Tools: `https://www.dreszakes.shop/` verified (DNS CNAME), sitemap submitted. IndexNow: 608 URLs accepted (HTTP 200).
- GA4: account "Dres za Keš" (417711565), property "dreszakes.shop" (566271007, Serbia time zone, RSD), web stream G-T2CE3YLV5X. Optional data sharing switched off. Verified in Realtime 2026-11-30: page_view, view_item, add_to_cart, remove_from_cart received. To do once it first appears: mark `whatsapp_order` as a key event.
- DNS records added for verification: TXT `google-site-verification=…` at apex, CNAME `e750c277…` → verify.bing.com at apex and under `www`, plus an explicit `www` CNAME → cname.vercel-dns-017.com (required: the `…​.www` record otherwise hides www from the zone wildcard — this caused a ~4 h resolution outage on 2026-11-30, fixed the same day).
- AEO/GEO audit (best-aeo-skill, live): home 86/100, article 88/100, Arsenal club page 78/100 (before dateModified). Remaining suggestions not applied on purpose: FAQPage on non-FAQ pages, named author credentials (no real author), external citations for prices.

## 5. Google Merchant Center — not set up (owner decision 2026-11-30: products are NOT officially licensed, so no Merchant Center / Shopping feed)

The catalog consists of club and national-team kits sourced from a supplier, sold well below official retail prices, with no brand/GTIN data and no confirmation that they are official licensed products. Google Shopping's counterfeit-goods policy applies to products that copy brand logos of other companies; listing them risks product disapproval and **suspension of the Merchant account**. Free listings are therefore not recommended unless the owner can confirm the products are officially licensed. If confirmed, the feed can be generated from `.catalog/snapshot.json` (title, link, image, price in RSD, availability `backorder` only for buyable items).

## 6. Off-page plan (no outreach or spending without the owner's OK)

1. Brand consistency: same name "Dres za Keš", logo and URL on Instagram bio, WhatsApp Business profile, TikTok if used.
2. Instagram: link to `https://www.dreszakes.shop/` (and per-club links in highlights/posts). Social links are nofollow but drive branded searches.
3. Serbian football communities and media where a real story exists (e.g. new season kits overview, World Cup 2026 kits): b92 sport, Mozzart Sport, Sportske.net, Telegraf sport, Nova.rs sport — pitch a useful article, not a paid link.
4. Price-comparison listing: eponuda.com (free merchant listing if available) — gives a relevant link and product visibility.
5. Local directories with real business data only (Google Business Profile only if there is a real address/pickup point — currently none on the site, so **no GBP**).
6. Avoid: bought links, PBNs, forum/comment spam, fake reviews.

## 7. Next priorities

1. After 7–14 days: Search Console → Pages report (indexed vs discovered), Performance (queries, CTR), Core Web Vitals field data.
2. Done 2026-12-01: owner confirmed sizes for every model (Fan S–4XL, Player S–2XL, no XS) — all 270 club and 192 national-team models are buyable and carry full Product markup.
3. One article per month only where there is real demand (e.g. "Novi dresovi sezone 2026/27 — pregled po ligama" when the catalog has full coverage).
4. Club pages: add real, owner-supplied photos where only supplier photos exist; consider short owner-written notes per top club (no invented specs).
5. Re-run `/seo audit` + best-aeo-skill monthly; compare against the benchmark below.

## 8. Benchmark (2026-11-30)

| Metric | Value | Source |
|---|---|---|
| Indexed pages | Homepage indexed (old site version), others pending | GSC URL inspection |
| Sitemap | 604 discovered (608 in current build) | GSC |
| Clicks / impressions / CTR / positions | Not available yet — new property, "data processing" | GSC |
| Backlinks | Not measured yet (GSC Links report fills in over days) | GSC / Bing |
| Lab performance (Slow 4G, 4× CPU) | Home LCP 2.1 s, CLS 0; product pages LCP 3.0–3.6 s mobile, 1.9–3.0 s desktop | own CDP test on live site |
| Core Web Vitals field data | None yet (needs real Chrome traffic) | GSC / CrUX |

## 2026-12-11 — push for "arsenal dres", "manchester united dres", generic "dresovi" (commit d2169d9)
Baseline (GSC, 28 d to 2026-12-09): 57 clicks, 966 impressions, avg pos 8.8, 121 indexed.
"arsenal dres" pos 9.0 (31 impr), "dresovi arsenal" 19, "dres arsenala" 14.7; "manchester united dres" 43, "manchester unitedov dres" 34 (Google showed a product page, not the club page).
SERP 2026-12-11: arsenal dres → KupujemProdajem, Sport Vision ×2, then dreszakes; generic "fudbalski dresovi" = Sport Vision, Sportzon, Djak, Decathlon (big retailers).
Done: club-page model table + data-only FAQ (+FAQPage LD) with real search forms (lib/club-seo.ts), footer "Popularni dresovi" sitewide links, /prodavnica H1 "Fudbalski dresovi" + intro links, Vercel Web Analytics (cookieless).
Next: after deploy request indexing for /klubovi/premier-league/arsenal and /manchester-united; re-check positions after 14 days. Off-page (owner): Instagram bio/highlights link to club pages, real customer reviews, mentions on fan sites/forums (no paid links).
