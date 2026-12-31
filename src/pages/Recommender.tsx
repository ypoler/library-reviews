import { useEffect, useMemo, useState } from "react";
import { BookModal } from "../components/BookModal";
import { GenreBadge } from "../components/GenreBadge";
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
  isHttpUrl,
  normalizeTitle,
  type CatalogDetails,
  type LiftRecommendation,
  type RelatedBook,
} from "../data";
import { t } from "../strings";
import type { Review } from "../types";

export function Recommender({ variant = "adults" }: { variant?: "adults" | "kids" }) {
  const liftSource = variant === "kids" ? LIFT_KIDS_SOURCE : LIFT_ADULTS_SOURCE;
  const reviewsSource = variant === "kids" ? KIDS_SOURCE : ADULTS_SOURCE;

  const [details, setDetails] = useState(() => getCachedDetails());
  const [liftMap, setLiftMap] = useState(() => getCachedLift(liftSource));
  const [reviews, setReviews] = useState<Review[]>(
    () => getCachedReviews(reviewsSource) ?? [],
  );
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [modalBook, setModalBook] = useState<string | null>(null);

  useEffect(() => {
    fetchFreshDetails()
      .then((fresh) => {
        if (fresh.size > 0) setDetails(fresh);
      })
      .catch(() => {});
    fetchFreshLift(liftSource)
      .then((fresh) => {
        if (fresh.size > 0) setLiftMap(fresh);
      })
      .catch(() => {});
    fetchFreshReviews(reviewsSource)
      .then((fresh) => setReviews(fresh))
      .catch(() => {});
  }, [liftSource, reviewsSource]);

  const reviewsByBook = useMemo(() => {
    const map = new Map<string, Review[]>();
    for (const g of groupByBook(reviews)) {
      map.set(g.key, g.reviews);
    }
    return map;
  }, [reviews]);

  const catalogTitles = useMemo(() => {
    const seen = new Set<string>();
    const list: { key: string; title: string; author: string }[] = [];
    for (const [key, d] of details.entries()) {
      const id = d.catalogUrl || key;
      if (seen.has(id)) continue;
      seen.add(id);
      list.push({ key, title: key, author: d.author });
    }
    list.sort((a, b) => a.title.localeCompare(b.title, "he"));
    return list;
  }, [details]);

  const suggestions = useMemo(() => {
    const q = normalizeTitle(query);
    if (!q) return [];
    return catalogTitles.filter((item) => item.key.includes(q)).slice(0, 12);
  }, [catalogTitles, query]);

  const selectedDetails: CatalogDetails | undefined = selectedKey
    ? details.get(selectedKey)
    : undefined;

  const liftRecs: LiftRecommendation[] = useMemo(() => {
    if (!selectedKey) return [];
    const direct = liftMap.get(selectedKey);
    if (direct && direct.length > 0) return direct;
    const alt = details.get(selectedKey);
    if (!alt) return [];
    for (const [k, v] of details.entries()) {
      if (v === alt) {
        const found = liftMap.get(k);
        if (found && found.length > 0) return found;
      }
    }
    return [];
  }, [selectedKey, liftMap, details]);

  function openModalFor(title: string) {
    setModalBook(title);
  }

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

      <div className="relative mb-6">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim()) setSelectedKey("");
          }}
          placeholder={t.recommenderPlaceholder}
          className="w-full rounded-xl border border-amber-300 bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:focus:border-amber-500 dark:focus:ring-amber-900/40"
        />

        {suggestions.length > 0 && normalizeTitle(query) !== selectedKey && (
          <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-amber-200 bg-[#fffdf8] shadow-lg dark:border-stone-700 dark:bg-stone-800">
            {suggestions.map((s) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedKey(s.key);
                    setQuery(s.title);
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-right text-sm hover:bg-amber-50 dark:hover:bg-stone-700/50"
                >
                  <span className="font-medium text-stone-900 dark:text-stone-100" dir="auto">
                    {s.title}
                  </span>
                  {s.author && (
                    <span className="text-xs text-stone-500 dark:text-stone-400" dir="auto">
                      {formatAuthorDisplay(s.author)}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedKey && (
        <div className="space-y-6">
          {(selectedDetails?.series?.items.length ||
            selectedDetails?.related?.length) ? (
            <section className="rounded-2xl border border-amber-200 bg-[#fffdf8] p-5 shadow-sm dark:border-stone-700 dark:bg-stone-800">
              <h2 className="mb-3 text-lg font-bold text-stone-900 dark:text-stone-50">
                {t.recommenderAgronHeading}
              </h2>
              {selectedDetails.series && selectedDetails.series.items.length > 0 && (
                <AgronStrip
                  title={
                    selectedDetails.series.series
                      ? `עוד בסדרה: ${selectedDetails.series.series}`
                      : "עוד בסדרה"
                  }
                  items={selectedDetails.series.items}
                />
              )}
              {selectedDetails.related && selectedDetails.related.length > 0 && (
                <AgronStrip title="אולי תאהבו גם" items={selectedDetails.related} />
              )}
            </section>
          ) : null}

          <section className="rounded-2xl border border-amber-200 bg-[#fffdf8] p-5 shadow-sm dark:border-stone-700 dark:bg-stone-800">
            <h2 className="mb-3 text-lg font-bold text-stone-900 dark:text-stone-50">
              {t.recommenderLiftHeading}
            </h2>
            {liftRecs.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {t.recommenderEmpty}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {liftRecs.map((rec) => {
                  const d = details.get(normalizeTitle(rec.target));
                  return (
                    <button
                      key={rec.target}
                      type="button"
                      onClick={() => openModalFor(rec.target)}
                      className="flex items-stretch gap-3 rounded-xl border border-amber-200/80 bg-white p-3 text-right shadow-xs transition hover:border-amber-400 hover:bg-amber-50/40 dark:border-stone-700 dark:bg-stone-900/40 dark:hover:border-amber-500"
                    >
                      {d?.coverUrl ? (
                        <img
                          src={d.coverUrl}
                          alt={rec.target}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-20 w-14 flex-none rounded object-cover shadow-sm"
                        />
                      ) : (
                        <div className="flex h-20 w-14 flex-none items-center justify-center rounded bg-amber-100 text-xs font-bold text-amber-800 dark:bg-stone-700 dark:text-stone-200">
                          {rec.target.slice(0, 1)}
                        </div>
                      )}
                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                        <div className="truncate font-bold text-stone-900 dark:text-stone-100" dir="auto">
                          {rec.target}
                        </div>
                        {d?.author && (
                          <div className="truncate text-xs text-stone-500 dark:text-stone-400" dir="auto">
                            {formatAuthorDisplay(d.author)}
                          </div>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {d?.genre && <GenreBadge value={d.genre} />}
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                            ליפט {rec.lift.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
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
            details={details}
            onSelectBook={(title) => setModalBook(title)}
            onClose={() => setModalBook(null)}
          />
        );
      })()}
    </div>
  );
}

function AgronStrip({ title, items }: { title: string; items: RelatedBook[] }) {
  return (
    <div className="mt-3 first:mt-0">
      <h3 className="mb-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
        {title}
      </h3>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {items.map((item) => (
          <a
            key={item.id}
            href={`https://nmonosson.agronplus.org/title-details/?title_no=${encodeURIComponent(item.id)}`}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex w-20 flex-none flex-col items-center text-center"
          >
            {item.cover && isHttpUrl(item.cover) ? (
              <img
                src={item.cover}
                alt={item.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-24 w-16 rounded object-cover shadow-sm ring-1 ring-stone-200 transition group-hover:scale-105 dark:ring-stone-700"
              />
            ) : (
              <div className="flex h-24 w-16 items-center justify-center rounded bg-amber-100 text-xs font-bold text-amber-800 dark:bg-stone-700 dark:text-stone-200">
                {item.title.slice(0, 1)}
              </div>
            )}
            <span
              className="mt-1 line-clamp-2 text-[11px] leading-tight text-stone-700 group-hover:text-amber-700 group-hover:underline dark:text-stone-300 dark:group-hover:text-amber-400"
              dir="auto"
            >
              {item.title}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
