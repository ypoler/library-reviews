import { useEffect, useMemo, useState } from "react";
import { BookModal } from "../components/BookModal";
import { GenreBadge } from "../components/GenreBadge";
import { config } from "../config";
import {
  ADULTS_SOURCE,
  KIDS_SOURCE,
  LIFT_ADULTS_SOURCE,
  LIFT_KIDS_SOURCE,
  fetchFreshDetails,
  fetchFreshLift,
  fetchFreshReviews,
  formatAuthorDisplay,
  getCachedDetails,
  getCachedLift,
  getCachedReviews,
  groupByBook,
  normalizeTitle,
  type CatalogDetails,
} from "../data";
import { t } from "../strings";
import type { Review } from "../types";

const collator = new Intl.Collator("he");

type Scope = "all" | "book" | "author";
type Sort = "bookAsc" | "authorAsc" | "genreAsc";

const FIELD =
  "rounded-lg border px-2 py-2 text-base sm:text-sm shadow-sm outline-none border-amber-300 bg-white text-stone-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:focus:border-amber-500 dark:focus:ring-amber-900/40";

type CatalogBook = {
  key: string;
  title: string;
  author: string;
  genre: string;
  coverUrl: string;
  details: CatalogDetails;
};

export function Recommender({ variant = "adults" }: { variant?: "adults" | "kids" }) {
  const reviewsSource = variant === "kids" ? KIDS_SOURCE : ADULTS_SOURCE;
  const liftSource = variant === "kids" ? LIFT_KIDS_SOURCE : LIFT_ADULTS_SOURCE;

  const [details, setDetails] = useState(() => getCachedDetails());
  const [liftMap, setLiftMap] = useState(() => getCachedLift(liftSource));
  const [reviews, setReviews] = useState<Review[]>(
    () => getCachedReviews(reviewsSource) ?? [],
  );
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState<Sort>("bookAsc");
  const [visible, setVisible] = useState<number>(config.pageSize);
  const [modalBook, setModalBook] = useState<string | null>(null);

  useEffect(() => {
    fetchFreshDetails()
      .then((fresh) => {
        if (fresh.size > 0) setDetails(fresh);
      })
      .catch(() => {});
    fetchFreshReviews(reviewsSource)
      .then((fresh) => setReviews(fresh))
      .catch(() => {});
    fetchFreshLift(liftSource)
      .then((fresh) => {
        if (fresh.size > 0) setLiftMap(fresh);
      })
      .catch(() => {});
  }, [liftSource, reviewsSource]);

  const reviewsByBook = useMemo(() => {
    const map = new Map<string, Review[]>();
    for (const g of groupByBook(reviews)) {
      map.set(g.key, g.reviews);
    }
    return map;
  }, [reviews]);

  const allBooks = useMemo(() => {
    const seen = new Set<string>();
    const list: CatalogBook[] = [];
    for (const [key, d] of details.entries()) {
      const id = d.catalogUrl || key;
      if (seen.has(id)) continue;
      seen.add(id);
      list.push({
        key,
        title: key,
        author: d.author,
        genre: d.genre,
        coverUrl: d.coverUrl,
        details: d,
      });
    }
    list.sort((a, b) => collator.compare(a.title, b.title));
    return list;
  }, [details]);

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    for (const b of allBooks) {
      if (b.genre) set.add(b.genre);
    }
    return [...set].sort((a, b) => collator.compare(a, b));
  }, [allBooks]);

  const filtered = useMemo(() => {
    const q = normalizeTitle(query);
    const list = allBooks.filter((b) => {
      if (genre !== "all" && b.genre !== genre) return false;
      if (!q) return true;
      const authorDisplay = formatAuthorDisplay(b.author).toLowerCase();
      if (scope === "book") return b.title.includes(q);
      if (scope === "author") {
        return b.author.toLowerCase().includes(q) || authorDisplay.includes(q);
      }
      return (
        b.title.includes(q) ||
        b.author.toLowerCase().includes(q) ||
        authorDisplay.includes(q) ||
        b.genre.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sort === "authorAsc") {
        return collator.compare(
          formatAuthorDisplay(a.author),
          formatAuthorDisplay(b.author),
        );
      }
      if (sort === "genreAsc") {
        return (
          collator.compare(a.genre, b.genre) ||
          collator.compare(a.title, b.title)
        );
      }
      return collator.compare(a.title, b.title);
    });
  }, [allBooks, genre, query, scope, sort]);

  const shown = filtered.slice(0, visible);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-50">
          {t.recommenderTitle}
        </h1>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          {t.recommenderSub}
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <select
          value={scope}
          onChange={(e) => {
            setScope(e.target.value as Scope);
            setVisible(config.pageSize);
          }}
          aria-label={t.searchScopeLabel}
          className={FIELD}
        >
          <option value="all">{t.searchScopeAll}</option>
          <option value="book">{t.searchScopeBook}</option>
          <option value="author">{t.searchScopeAuthor}</option>
        </select>

        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisible(config.pageSize);
          }}
          placeholder={t.searchPlaceholder}
          className={`min-w-[12rem] flex-1 ${FIELD}`}
        />

        {allGenres.length > 0 && (
          <select
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setVisible(config.pageSize);
            }}
            aria-label={t.genreLabel}
            className={FIELD}
          >
            <option value="all">{t.genreAll}</option>
            {allGenres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        )}

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          aria-label={t.sortLabel}
          className={FIELD}
        >
          <option value="bookAsc">{t.sortBookAsc}</option>
          <option value="authorAsc">{t.sortAuthorAsc}</option>
          <option value="genreAsc">{t.sortGenreAsc}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-stone-500 dark:text-stone-400">
          {t.emptyState}
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {shown.map((b) => {
              const bookReviews =
                reviewsByBook.get(b.key) ??
                b.details.reviewsKeys?.flatMap((k) => reviewsByBook.get(k) ?? []);
              const reviewCount = bookReviews?.length ?? 0;
              const author = formatAuthorDisplay(b.author);
              return (
                <div
                  key={b.key}
                  className="overflow-hidden rounded-xl border border-amber-200 bg-[#fffdf8] shadow-sm dark:border-stone-700 dark:bg-stone-800"
                >
                  <button
                    type="button"
                    onClick={() => setModalBook(b.title)}
                    className="flex w-full items-stretch gap-4 p-4 text-right transition hover:bg-amber-50/40 dark:hover:bg-stone-700/30"
                  >
                    {b.coverUrl ? (
                      <img
                        src={b.coverUrl}
                        alt={b.title}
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
                          {b.title.split(/\s+/).slice(0, 3).join(" ")}
                        </span>
                      </div>
                    )}

                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <h3
                        className="truncate text-lg font-bold text-stone-900 dark:text-stone-50"
                        dir="auto"
                      >
                        {b.title}
                      </h3>
                      {author && (
                        <p
                          className="mt-0.5 truncate text-sm text-stone-500 dark:text-stone-400"
                          dir="auto"
                        >
                          {author}
                        </p>
                      )}
                      {(b.genre || reviewCount > 0) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {b.genre && <GenreBadge value={b.genre} />}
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

          {visible < filtered.length && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + config.pageSize)}
                className="rounded-lg bg-amber-700 px-5 py-2 text-sm font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
              >
                {t.loadMore}
              </button>
            </div>
          )}
        </>
      )}

      {modalBook && (() => {
        const key = normalizeTitle(modalBook);
        const d = details.get(key);
        const bookReviews =
          reviewsByBook.get(key) ??
          d?.reviewsKeys?.flatMap((k) => reviewsByBook.get(k) ?? []);
        return (
          <BookModal
            book={modalBook}
            author={d?.author}
            coverUrl={d?.coverUrl}
            summary={d?.summary}
            genre={d?.genre}
            catalogUrl={d?.catalogUrl}
            reviews={bookReviews && bookReviews.length > 0 ? bookReviews : undefined}
            defaultReviewsOpen={false}
            series={d?.series}
            related={d?.related}
            liftRecs={liftMap.get(key)}
            details={details}
            onSelectBook={(title) => setModalBook(title)}
            onClose={() => setModalBook(null)}
          />
        );
      })()}
    </div>
  );
}
