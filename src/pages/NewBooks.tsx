import { useEffect, useMemo, useState } from "react";
import { BookModal } from "../components/BookModal";
import { GenreBadge } from "../components/GenreBadge";
import {
  ADULTS_SOURCE,
  fetchFreshDetails,
  fetchFreshNewBooks,
  fetchFreshReviews,
  formatAuthorDisplay,
  getCachedDetails,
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
  const [reviews, setReviews] = useState<Review[]>(
    () => getCachedReviews(ADULTS_SOURCE) ?? [],
  );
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
    fetchFreshReviews(ADULTS_SOURCE)
      .then((fresh) => setReviews(fresh))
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

          <div className="overflow-hidden rounded-2xl border border-amber-200 bg-[#fffdf8] shadow-sm dark:border-stone-700 dark:bg-stone-800">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-amber-200/80 bg-amber-50/70 text-stone-700 dark:border-stone-700 dark:bg-stone-900/50 dark:text-stone-200">
                <tr>
                  <th className="w-24 px-4 py-3 font-semibold">{t.newBooksColCover}</th>
                  <th className="px-4 py-3 font-semibold">{t.newBooksColBook}</th>
                  <th className="px-4 py-3 font-semibold">{t.newBooksColAuthor}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 dark:divide-stone-700/70">
                {activeBooks.map((b, idx) => {
                  const d = details.get(normalizeTitle(b.book));
                  const coverUrl = d?.coverUrl;
                  const author = formatAuthorDisplay(d?.author || b.author);
                  const bookReviews =
                    reviewsByBook.get(normalizeTitle(b.book)) ??
                    d?.reviewsKeys?.flatMap((k) => reviewsByBook.get(k) ?? []);
                  const reviewCount = bookReviews?.length ?? 0;
                  return (
                    <tr
                      key={`${b.month}-${b.book}-${idx}`}
                      className="hover:bg-amber-50/40 dark:hover:bg-stone-700/30"
                    >
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveBook(b)}
                          aria-label={b.book}
                          className="block rounded transition hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {coverUrl ? (
                            <img
                              src={coverUrl}
                              alt={b.book}
                              loading="lazy"
                              className="h-24 w-16 rounded object-cover shadow-sm ring-1 ring-stone-200 dark:ring-stone-700"
                            />
                          ) : (
                            <div
                              aria-hidden
                              className="flex h-24 w-16 items-center justify-center rounded bg-gradient-to-br from-amber-100 to-amber-200 text-sm font-bold text-amber-800 dark:from-stone-700 dark:to-stone-600 dark:text-stone-200"
                            >
                              {b.book.slice(0, 1)}
                            </div>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-stone-900 dark:text-stone-100">
                        <button
                          type="button"
                          onClick={() => setActiveBook(b)}
                          className="text-right font-medium hover:text-amber-700 hover:underline dark:hover:text-amber-400"
                        >
                          {b.book}
                        </button>
                        {(d?.genre || reviewCount > 0) && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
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
                      </td>
                      <td className="px-4 py-2.5 text-stone-600 dark:text-stone-300">
                        {author}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
            onClose={() => setActiveBook(null)}
          />
        );
      })()}
    </div>
  );
}
