// Club collections — season 2026/27.
// Names only. Prices, photos, availability and specifications are NOT seeded:
// every club product starts as a Draft and is activated from the admin panel
// once real data exists.

export const CLUB_SEASON = "2026/27";

export const CLUB_LEAGUES = [
  {
    slug: "premier-league",
    name: "Premier League",
    country: "Engleska",
    theme: "premier",
    clubs: [
      "Arsenal", "Manchester United", "Manchester City", "Liverpool", "Chelsea",
      "Tottenham", "Newcastle United", "Aston Villa", "Everton", "West Ham",
    ],
  },
  {
    slug: "la-liga",
    name: "La Liga",
    country: "Španija",
    theme: "laliga",
    clubs: ["Real Madrid", "Barcelona", "Atletico Madrid", "Sevilla", "Valencia", "Athletic Bilbao"],
  },
  {
    slug: "serie-a",
    name: "Serie A",
    country: "Italija",
    theme: "seriea",
    clubs: ["Inter", "AC Milan", "Juventus", "Napoli", "AS Roma", "Lazio", "Atalanta", "Fiorentina"],
  },
  {
    slug: "ligue-1",
    name: "Ligue 1",
    country: "Francuska",
    theme: "ligue1",
    clubs: ["PSG", "Marseille", "Monaco", "Lyon", "Lille"],
  },
  {
    slug: "bundesliga",
    name: "Bundesliga",
    country: "Nemačka",
    theme: "bundesliga",
    clubs: ["Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen", "RB Leipzig", "Eintracht Frankfurt"],
  },
] as const;

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "dj")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
