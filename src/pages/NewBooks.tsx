import { useEffect, useMemo, useState } from "react";
import { BookModal } from "../components/BookModal";
import { GenreBadge } from "../components/GenreBadge";
import {
  ADULTS_SOURCE,
  KIDS_SOURCE,
  LIFT_ADULTS_SOURCE,
  fetchFreshDetails,
  fetchFreshLift,
  fetchFreshNewBooks,
  fetchFreshReviews,
  formatAuthorDisplay,
  getCachedDetails,
  getCachedLift,
  getCachedNewBooks,
  getCachedReviews,
  groupByBook,
  normalizeTitle,
  type NewBook,
} from "../data";
import { t } from "../strings";
import type { Review } from "../types";

const HEBREW_MONTHS: Record<string, number> = {
  ינואר: 1,
  פברואר: 2,
  מרץ: 3,
  מרס: 3,
  אפריל: 4,
  מאי: 5,
  יוני: 6,
  יולי: 7,
  אוגוסט: 8,
  ספטמבר: 9,
  אוקטובר: 10,
  נובמבר: 11,
  דצמבר: 12,
};

function parseHebrewMonth(label: string): number {
  const yearMatch = label.match(/\b(\d{4})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : 0;
  let month = 0;
  for (const [name, num] of Object.entries(HEBREW_MONTHS)) {
    if (label.includes(name)) {
      month = num;
      break;
    }
  }
  return year > 0 && month > 0 ? year * 100 + month : -1;
}

export function NewBooks() {
  const [books, setBooks] = useState<NewBook[]>(() => getCachedNewBooks());
  const [details, setDetails] = useState(() => getCachedDetails());
  const [liftMap, setLiftMap] = useState(() => getCachedLift(LIFT_ADULTS_SOURCE));
  const [reviews, setReviews] = useState<Review[]>(() => [
    ...(getCachedReviews(ADULTS_SOURCE) ?? []),
    ...(getCachedReviews(KIDS_SOURCE) ?? []),
  ]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [activeBook, setActiveBook] = useState<NewBook | null>(null);

  useEffect(() => {
    fetchFreshNewBooks()
      .then((fresh) => setBooks(fresh))
      .catch(() => {});
    fetchFreshDetails()
      .then((fresh) => {
        if (fresh.size > 0) setDetails(fresh);
      })
      .catch(() => {});
    Promise.all([
      fetchFreshReviews(ADULTS_SOURCE).catch(() => []),
      fetchFreshReviews(KIDS_SOURCE).catch(() => []),
    ]).then(([adults, kids]) => setReviews([...adults, ...kids]));
    fetchFreshLift(LIFT_ADULTS_SOURCE)
      .then((fresh) => {
        if (fresh.size > 0) setLiftMap(fresh);
      })
      .catch(() => {});
  }, []);

  const reviewsByBook = useMemo(() => {
    const map = new Map<string, Review[]>();
    for (const g of groupByBook(reviews)) {
      map.set(g.key, g.reviews);
    }
    return map;
  }, [reviews]);

  const byMonth = useMemo(() => {
    const map = new Map<string, NewBook[]>();
    for (const b of books) {
      const list = map.get(b.month);
      if (list) list.push(b);
      else map.set(b.month, [b]);
    }
    return map;
  }, [books]);

  const months = useMemo(
    () =>
      [...byMonth.keys()].sort(
        (a, b) => parseHebrewMonth(b) - parseHebrewMonth(a),
      ),
    [byMonth],
  );
  const activeMonth =
    selectedMonth && byMonth.has(selectedMonth) ? selectedMonth : months[0] ?? "";
  const activeBooks = activeMonth ? byMonth.get(activeMonth) ?? [] : [];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50">
          {t.newBooksTitle}
        </h1>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          {t.newBooksSub}
        </p>
      </div>

      {months.length === 0 ? (
        <p className="py-12 text-center text-stone-500 dark:text-stone-400">
          {t.newBooksEmpty}
        </p>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label={t.newBooksTitle}>
            {months.map((m) => {
              const isActive = m === activeMonth;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedMonth(m)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-amber-700 text-white shadow-sm dark:bg-amber-600"
                      : "border border-amber-200 bg-[#fffdf8] text-stone-700 hover:border-amber-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                  }`}
                >
                  {m} ({byMonth.get(m)?.length ?? 0})
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {activeBooks.map((b, idx) => {
              const d = details.get(normalizeTitle(b.book));
              const coverUrl = d?.coverUrl;
              const author = formatAuthorDisplay(d?.author || b.author);
              const bookReviews =
                reviewsByBook.get(normalizeTitle(b.book)) ??
                d?.reviewsKeys?.flatMap((k) => reviewsByBook.get(k) ?? []);
              const reviewCount = bookReviews?.length ?? 0;
              return (
                <div
                  key={`${b.month}-${b.book}-${idx}`}
                  className="overflow-hidden rounded-xl border border-amber-200 bg-[#fffdf8] shadow-sm dark:border-stone-700 dark:bg-stone-800"
                >
                  <button
                    type="button"
                    onClick={() => setActiveBook(b)}
                    className="flex w-full items-stretch gap-4 p-4 text-right transition hover:bg-amber-50/40 dark:hover:bg-stone-700/30"
                  >
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={b.book}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-16 flex-none rounded-md object-cover shadow-md sm:w-20"
                      />
                    ) : (
                      <div
                        aria-hidden
                        className="relative flex w-16 flex-none items-center justify-center rounded-md bg-gradient-to-b from-amber-500 to-orange-700 p-1.5 shadow-md sm:w-20"
                      >
                        <span className="absolute inset-y-1.5 start-1 w-1 rounded-full bg-white/25" />
                        <span
                          className="line-clamp-4 text-center text-xs font-bold leading-tight text-white/95"
                          dir="auto"
                        >
                          {b.book.split(/\s+/).slice(0, 3).join(" ")}
                        </span>
                      </div>
                    )}

                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <h3
                        className="truncate text-lg font-bold text-stone-900 dark:text-stone-50"
                        dir="auto"
                      >
                        {b.book}
                      </h3>
                      {author && (
                        <p
                          className="mt-0.5 truncate text-sm text-stone-500 dark:text-stone-400"
                          dir="auto"
                        >
                          {author}
                        </p>
                      )}
                      {(d?.genre || reviewCount > 0) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {d?.genre && <GenreBadge value={d.genre} />}
                          {reviewCount > 0 && (
                            <span className="inline-flex items-center rounded-full bg-amber-100/80 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                              {reviewCount === 1
                                ? "💬 ביקורת אחת"
                                : `💬 ${reviewCount} ביקורות`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {activeBook && (() => {
        const d = details.get(normalizeTitle(activeBook.book));
        const directReviews = reviewsByBook.get(normalizeTitle(activeBook.book));
        const linkedReviews =
          directReviews ??
          d?.reviewsKeys?.flatMap((k) => reviewsByBook.get(k) ?? []);
        return (
          <BookModal
            book={activeBook.book}
            author={d?.author || activeBook.author}
            coverUrl={d?.coverUrl}
            summary={d?.summary}
            genre={d?.genre}
            catalogUrl={d?.catalogUrl}
            reviews={linkedReviews && linkedReviews.length > 0 ? linkedReviews : undefined}
            defaultReviewsOpen={false}
            series={d?.series}
            related={d?.related}
            liftRecs={liftMap.get(normalizeTitle(activeBook.book))}
            details={details}
            onSelectBook={(title) =>
              setActiveBook({ book: title, author: "", month: activeBook.month })
            }
            onClose={() => setActiveBook(null)}
          />
        );
      })()}
    </div>
  );
}
