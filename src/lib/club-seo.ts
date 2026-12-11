// Search wording people really use for the biggest clubs (from Search Console queries such as
// "dres arsenala", "arsenalov dres", "manchester unitedov dres", "dres milana").
// Used only in natural sentences and FAQ questions on the club page, never as hidden or repeated keyword lists.
export type ClubForms = { gen: string; poss: string };

export const CLUB_FORMS: Record<string, ClubForms> = {
  arsenal: { gen: "Arsenala", poss: "Arsenalov" },
  "manchester-united": { gen: "Manchester Uniteda", poss: "Manchester Unitedov" },
  "manchester-city": { gen: "Manchester Citija", poss: "Manchester Citijev" },
  "ac-milan": { gen: "Milana", poss: "Milanov" },
  "real-madrid": { gen: "Real Madrida", poss: "Real Madridov" },
  barcelona: { gen: "Barselone", poss: "Barselonin" },
  liverpool: { gen: "Liverpula", poss: "Liverpulov" },
  chelsea: { gen: "Čelsija", poss: "Čelsijev" },
};

/** Clubs linked from the footer on every page, ordered by Search Console impressions. */
export const POPULAR_CLUBS = ["arsenal", "manchester-united", "chelsea", "real-madrid", "barcelona", "psg", "manchester-city", "liverpool", "ac-milan", "tottenham"];
