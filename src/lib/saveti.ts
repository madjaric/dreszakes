/**
 * Buyer guides ("Saveti"). Written by hand, in Serbian, for concrete questions buyers search for.
 * Facts about the shop (prices, cut, delivery, Mystery Dres) come from the live site; everything else is
 * general advice and says so. Inline links use [text](/path).
 */
export type Block = { h2: string } | { p: string } | { ul: string[] };
export type Article = {
  slug: string;
  title: string;
  /** <title> without the site suffix, max ~45 characters. */
  seoTitle: string;
  description: string;
  /** One-sentence direct answer shown first (also the passage AI answers can quote). */
  answer: string;
  published: string;
  modified: string;
  image: string;
  /** Shown under the title only when the article has its own photo. */
  imageAlt?: string;
  body: Block[];
};

export const ARTICLES: Article[] = [
  {
    slug: "fan-ili-player-verzija-dresa",
    title: "Fan ili Player verzija dresa: koja je razlika i koju izabrati?",
    seoTitle: "Fan ili Player verzija dresa — razlika",
    description: "Fan verzija ima regularni kroj, Player je uža i atletska. Kako da izabereš verziju i veličinu, i koliko koja košta u Dres za Keš.",
    answer: "Fan verzija ima regularni, komotniji kroj za svakodnevno nošenje, a Player verzija ima uži, atletski kroj i lakši materijal, kao dres koji nose igrači. U Dres za Keš Fan verzija košta 4.200 RSD, a Player 4.500 RSD.",
    published: "2026-11-30",
    modified: "2026-11-30",
    image: "/images/fan-vs-player.webp",
    imageAlt: "Razlika između Fan i Player verzije dresa na grbu: levo Fan, desno Player",
    body: [
      { h2: "Kratko: po čemu se razlikuju" },
      { ul: [
        "Kroj: Fan je regularan i opušten, Player je uzak i prati telo.",
        "Materijal: Player verzija je lakša, napravljena za igru; Fan verzija je standardni materijal za svakodnevno nošenje.",
        "Cena u našoj prodavnici: Fan 4.200 RSD, Player 4.500 RSD — isto za klubove i reprezentacije.",
        "Izgled: dizajn, boje i grb su isti; razlika je u kroju i osećaju na telu.",
      ] },
      { h2: "Kada izabrati Fan verziju" },
      { p: "Fan je bolji izbor ako dres nosiš preko dana, na utakmici sa tribina, uz farmerke ili preko majice. Komotniji kroj prašta ako nisi siguran u veličinu, pa je to i sigurniji izbor kada dres kupuješ kao poklon." },
      { h2: "Kada izabrati Player verziju" },
      { p: "Player verziju biraju oni koji žele dres u kroju kakav nose igrači: uži je u grudima i struku i lakši. Dobra je za rekreativni fudbal i trening, ili ako voliš da dres stoji priljubljeno." },
      { h2: "Veličina: na šta da paziš" },
      { p: "Ako ti je između dve veličine, kod Player verzije je obično bolje uzeti veću, jer je kroj uži. Kod Fan verzije uzmi veličinu majice koju inače nosiš. Tačne veličine za svaki model su na stranici dresa — više u [vodiču za veličine](/vodic-za-velicine)." },
      { h2: "Kako da vidiš razliku na sajtu" },
      { p: "Na stranici svakog dresa postoji prekidač Fan / Player kada su obe verzije dostupne, pa možeš da uporediš cenu i fotografije istog modela. Celu ponudu po verziji možeš da filtriraš u [prodavnici](/prodavnica)." },
    ],
  },
  {
    slug: "kako-odrzavati-fudbalski-dres",
    title: "Kako održavati fudbalski dres da dugo izgleda kao nov",
    seoTitle: "Kako prati i održavati fudbalski dres",
    description: "Pranje na niskoj temperaturi, naopačke, bez omekšivača i sušilice. Praktični saveti kako da grb, brojevi i boje na dresu traju duže.",
    answer: "Fudbalski dres peri naopačke, na niskoj temperaturi (najčešće do 30 °C) i blagom programu, bez omekšivača, i suši ga na vazduhu, ne u mašini. Uvek prvo proveri uputstvo na etiketi dresa.",
    published: "2026-11-30",
    modified: "2026-11-30",
    image: "/images/logo.png",
    body: [
      { p: "Ovo su opšti saveti za dresove od sintetičkog sportskog materijala. Etiketa na samom dresu ima prednost — ako piše drugačije, prati etiketu." },
      { h2: "Pranje" },
      { ul: [
        "Okreni dres naopačke pre pranja: grb, sponzor i brojevi su tako zaštićeni od trenja.",
        "Peri na niskoj temperaturi i na blagom ili sintetičkom programu.",
        "Ne koristi omekšivač: zatvara pore materijala koji treba da „diše“.",
        "Ne peri ga zajedno sa farmerkama, rajsferšlusima i čičak trakama koje mogu da zakače tkaninu.",
        "Mrlje očisti što pre, blagim deterdžentom, bez izbeljivača.",
      ] },
      { h2: "Sušenje" },
      { p: "Ne stavljaj dres u mašinu za sušenje. Osuši ga na vazduhu, na vešalici ili položenog, dalje od radijatora i jakog direktnog sunca, da boje ne izblede i da se otisci ne iskrive." },
      { h2: "Peglanje i čuvanje" },
      { p: "Dres od sintetike uglavnom ne treba peglati. Ako moraš, pegla na najnižoj temperaturi, naopačke, i nikad direktno preko grba, brojeva ili sponzora. Dres čuvaj na vešalici ili složen, tako da se otisci ne lepe jedan za drugi." },
      { h2: "Da li se Fan i Player verzija održavaju isto?" },
      { p: "Da — osnovna pravila su ista. Player verzija je lakša i tanja, pa joj blagi program i sušenje na vazduhu još više znače. Razliku između verzija objašnjavamo u tekstu [Fan ili Player verzija](/saveti/fan-ili-player-verzija-dresa)." },
    ],
  },
  {
    slug: "fudbalski-dres-kao-poklon",
    title: "Fudbalski dres kao poklon za Novu godinu, Božić ili rođendan: kako izabrati",
    seoTitle: "Fudbalski dres kao poklon za praznike",
    description: "Dres kao novogodišnji ili božićni poklon: kako izabrati klub, veličinu i verziju, Mystery Dres za 3.000 RSD i do kada da poručiš. Dostava 10–14 radnih dana.",
    answer: "Za poklon izaberi klub ili reprezentaciju za koju osoba navija, Fan verziju u veličini majice koju inače nosi, i poruči najmanje tri nedelje ranije, jer dostava traje 10–14 radnih dana. Ako ne znaš koji dres da uzmeš, Mystery Dres (3.000 RSD) je poklon-iznenađenje gde biraš samo veličinu.",
    published: "2026-11-30",
    modified: "2026-12-12",
    image: "/images/logo.png",
    body: [
      { h2: "Do kada da poručiš za praznike" },
      { p: "Dostava traje 10–14 radnih dana; vikendi i državni praznici (1. i 2. januar, 7. januar) se ne računaju. Zato računaj 14 radnih dana unazad od dana kada ti dres treba. Primer: porudžbina potvrđena 15. decembra stiže najkasnije 5. januara, pre Božića. Za Novu godinu poruči što pre u prvoj polovini decembra." },
      { h2: "1. Klub ili reprezentacija" },
      { p: "Najsigurniji poklon je dres tima za koji osoba navija. Klupske dresove sezone 2026/27 pronađi po ligama u delu [Klubovi](/klubovi), a dresove reprezentacija (modeli sa Svetskog prvenstva 2026) u delu [Reprezentacije](/world-cup)." },
      { h2: "2. Veličina" },
      { p: "Pogledaj koju veličinu majice osoba nosi i uzmi istu u Fan verziji. Ako nisi siguran, veća veličina je sigurniji izbor. Fan verzija postoji u veličinama S–4XL, Player u S–XXL, a tačne veličine su na stranici svakog dresa. Više u [vodiču za veličine](/vodic-za-velicine)." },
      { h2: "3. Fan ili Player" },
      { p: "Za poklon preporučujemo Fan verziju (4.200 RSD): komotnija je i lakše se pogađa veličina. Player verzija (4.500 RSD) je za one koji žele uži, atletski kroj — razlika je objašnjena u tekstu [Fan ili Player verzija](/saveti/fan-ili-player-verzija-dresa)." },
      { h2: "4. Domaći, gostujući ili treći dres" },
      { p: "Domaći dres je klasičan izbor u prepoznatljivim bojama kluba. Gostujući i treći dres su dobar izbor za nekoga ko već ima domaći. Najtraženiji klupski dresovi kod nas su [Arsenal](/klubovi/premier-league/arsenal), [Manchester United](/klubovi/premier-league/manchester-united), [Real Madrid](/klubovi/la-liga/real-madrid) i [Barcelona](/klubovi/la-liga/barcelona)." },
      { h2: "5. Kada ne znaš koji dres da izabereš" },
      { p: "[Mystery Dres](/mystery-dres) košta 3.000 RSD: biraš samo veličinu, a dres je iznenađenje. Uz porudžbinu od 4 ili više dresova dobija se jedan Mystery Dres gratis — praktično kada kupuješ poklone za više ljudi." },
      { h2: "6. Rok: poruči na vreme" },
      { p: "Dostava širom Srbije traje 10–14 radnih dana, a porudžbina se potvrđuje preko WhatsApp-a. Dostava je besplatna. Za rođendan ili praznike poruči bar tri nedelje ranije. Detalji su na stranici [Dostava i naručivanje](/dostava-i-narucivanje)." },
    ],
  },
];

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug) ?? null;
