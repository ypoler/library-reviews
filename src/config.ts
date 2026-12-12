// Central configuration. Edit these values to point the app at your own
// library's Google Sheet / Form and to change wording, without touching the
// component code.

export const config = {
  // Shown in the site header / home screen.
  libraryName: "ספריית נוה-מונוסון",

  // The library's public homepage. Linked from the library name in the footer.
  // Leave empty to render the name as plain text (no link).
  libraryUrl: "https://nmonosson.agronplus.org/",

  // Public "fill the form" URL (Google Form -> Send -> link).
  // Leave empty until you have it; the "write a review" button will be disabled.
  formNewReviewAdultsUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSc1wm6gADnW0s2TsX0TS8-g3fnK9BKZ0RfGbMmBjOTlqZi1QQ/viewform",

  // Public "fill the form" URL for the kids review form. Leave empty to keep the
  // kids "write a review" button disabled.
  formNewReviewKidsUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLScRrKC6CIRCqH3afstTwangxpf7Vzn_mIB3IIaa-SGBZVu0Cw/viewform",

  // Public CSV of the responses sheet via "File -> Share -> Publish to web -> CSV".
  // This endpoint sends `cache-control: max-age=300`, so the browser caches it for
  // ~5 min and repeat loads are instant. New form responses appear within a few
  // minutes (Google's publish refresh interval).
  // csvUrl:
  //   "https://docs.google.com/spreadsheets/d/e/2PACX-1vTl4L0RFkLX5xrr3X3CXcs5pQUBk4Q2BG-ORm90yt8-czXZlTz3E7flpSUb-Q2vmLzC4uURw2OLRZQ5/pub?gid=437656259&single=true&output=csv",
  // TMP: Copy in yinat@gmail
  reviewAdultsCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjamuODbpPllnC6XTtWcOoN-bPrBlquLIuXvqlO4nr7nlyBAHu0Dh1XGuU7M_RtLkHCq8xdk17e3JO/pub?gid=813002871&single=true&output=csv",

  // Public CSV of the kids reviews sheet (same "Publish to web -> CSV" flow).
  // Same columns as the adults sheet. Leave empty to disable the kids reviews.
  // kidsCsvUrl:
  //   "https://docs.google.com/spreadsheets/d/e/2PACX-1vQoh_rqxOaJQaxGx3E_RPS61BkyjP3OAh_s2EoJZkmQI-b9P48uP8T2lorPGxdD-33XfByxlrYFT5lB/pub?gid=564123315&single=true&output=csv",
  // TMP: Copy in yinat@gmail
  // kidsCsvUrl:
  //   "https://docs.google.com/spreadsheets/d/e/2PACX-1vSPSevxlynsJxxicXBaBoIoCg3kOxWlHSmaJ7rPmoI2a-4N-tKj5LRmWLSvkOCMwjuEeJsawfK8F-Tu/pub?gid=564123315&single=true&output=csv",
  reviewKidsCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjamuODbpPllnC6XTtWcOoN-bPrBlquLIuXvqlO4nr7nlyBAHu0Dh1XGuU7M_RtLkHCq8xdk17e3JO/pub?gid=967555310&single=true&output=csv",

  // Published CSV of catalog-enriched book details (OK rows). Leave empty to
  // skip. Author, genre, and cover from this sheet override reviews.
  // detailsCsvUrl:
  //   "https://docs.google.com/spreadsheets/d/e/2PACX-1vQyscax5CWG-5YGFP660YkB7dTbXIbRFdr1vjBiGI0WVz8cay9f552vOjeHGLv_NYHj6_X7TRRTV7CQ/pub?gid=2007793999&single=true&output=csv",
  // TMP: Copy in yinat@gmail
  detailsCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjamuODbpPllnC6XTtWcOoN-bPrBlquLIuXvqlO4nr7nlyBAHu0Dh1XGuU7M_RtLkHCq8xdk17e3JO/pub?gid=1102970655&single=true&output=csv",

  // Published CSV of the src_new_books tab. Leave empty to disable.
  newBooksCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjamuODbpPllnC6XTtWcOoN-bPrBlquLIuXvqlO4nr7nlyBAHu0Dh1XGuU7M_RtLkHCq8xdk17e3JO/pub?gid=618018744&single=true&output=csv",

  // Published CSVs for loan-related recommendations ("הממליץ").
  liftAdultsCsvUrl:
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR1Yrf6C-VlfZXeJuoRw1mjjcGq11ayV8-ZgiaprRjZQv6pQy88qn4xncYVUYiSMg/pub?gid=952462864&single=true&output=csv",
  liftKidsCsvUrl: "",
  liftMin: 2,
  liftMaxResults: 10,

  // General contact address for the library, shown as a "contact" mailto link
  // in the footer. Leave empty to hide the footer contact link.
  contactEmail: "sifria2@gmail.com",

  // Contact for accessibility issues, shown on the accessibility statement
  // page. Fill in a real address so visitors can report problems.
  accessibilityContactEmail: "sifria2@gmail.com",

  // Show the Legilo accessibility reading-aid toolbar: a free, open-source,
  // fully self-hosted floating menu (font size, contrast, spacing, dyslexia
  // font, read-aloud, reading mask, and more). The widget and its font ship in
  // public/legilo.js + public/legilo-opendyslexic-400.woff2, so nothing loads
  // from a third party. Set to false to hide the floating button.
  accessibilityWidget: true,

  // How many book cards to show per "page" before "load more".
  pageSize: 24,
} as const;

export const DETAILS_HEADER_MAP = {
  book: "שם ספר",
  author: "מחבר",
  catalogId: "מזהה כותר",
  catalogUrl: "קישור לקטלוג",
  cover: "קישור לכריכה",
  summary: "תקציר",
  genre: "סוגה",
  reviewsKey: "מפתח ביקורות",
  newBooksKey: "מפתח ספרים חדשים",
  liftKey: "מפתח ליפט",
  series: "עוד בסדרה",
  related: "אולי תאהבו גם",
  status: "סטטוס ביקורות",
} as const;

export const NEW_BOOKS_HEADER_MAP = {
  book: "כותר",
  author: "מחבר/ת",
  month: "חודש",
} as const;

export const LIFT_HEADER_MAP = {
  source: "כותר מקור",
  target: "כותר מומלץ",
  confidence: "ביטחון",
  lift: "ליפט",
} as const;

// Maps the sheet's Hebrew column headers to internal field names. If your form
// uses different headers, update the right-hand side to match row 1 exactly.
export const HEADER_MAP = {
  date: "חותמת זמן",
  book: "שם הספר",
  author: "שם הסופר",
  rank: "מה דעתי על הספר",
  review: "כמה מילים על הספר:",
  reader: "שם הקורא/ת",
  // The genre column header includes the option list in parentheses. Parsing
  // also falls back to any header starting with "סוגה", so small edits to the
  // parenthetical won't break it.
  genre: "סוגה (סיפורת / מתח / מדע בדיוני / עיון/ ילדים)",
} as const;

export type RankLevel = {
  value: string; // exact text as it appears in the sheet
  score: number; // higher = better, used for sorting and averaging
  badgeClass: string; // Tailwind classes for the colored badge
};

// Ranks ordered best -> worst. `score` drives "highest/lowest rank" sorting and
// the average-rank badge on each book. Update `value` if your form's options
// differ from the sample data.
export const RANK_LEVELS: RankLevel[] = [
  {
    value: "אחד הספרים הטובים שקראתי",
    score: 4,
    badgeClass:
      "bg-emerald-100 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-900/40 dark:text-emerald-300 dark:ring-emerald-400/20",
  },
  {
    value: "מומלץ מאוד",
    score: 3,
    badgeClass:
      "bg-green-100 text-green-800 ring-green-600/20 dark:bg-green-900/40 dark:text-green-300 dark:ring-green-400/20",
  },
  {
    value: "נחמד",
    score: 2,
    badgeClass:
      "bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-400/20",
  },
  {
    value: "משעמם",
    score: 1,
    badgeClass:
      "bg-rose-100 text-rose-800 ring-rose-600/20 dark:bg-rose-900/40 dark:text-rose-300 dark:ring-rose-400/20",
  },
];

const RANK_BY_VALUE = new Map(RANK_LEVELS.map((r) => [r.value, r]));

export function rankByValue(value: string): RankLevel | undefined {
  return RANK_BY_VALUE.get(value.trim());
}

// Given an average numeric score, return the nearest defined rank level (for
// coloring / labeling a book's average).
export function rankByScore(score: number): RankLevel {
  let best = RANK_LEVELS[0];
  let bestDiff = Infinity;
  for (const level of RANK_LEVELS) {
    const diff = Math.abs(level.score - score);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = level;
    }
  }
  return best;
}
