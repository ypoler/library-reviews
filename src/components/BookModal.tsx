import { useEffect, useState } from "react";
import { config } from "../config";
import { formatAuthorDisplay, isHttpUrl, normalizeTitle, type CatalogDetails, type LiftRecommendation, type RelatedBook, type SeriesInfo } from "../data";
import type { Review } from "../types";
import { GenreBadge } from "./GenreBadge";
import { RankBadge } from "./RankBadge";

const dateFmt = new Intl.DateTimeFormat("he-IL", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const COVER_GRADIENTS = [
  "from-rose-500 to-rose-700",
  "from-amber-500 to-orange-700",
  "from-emerald-500 to-teal-700",
  "from-sky-500 to-indigo-700",
  "from-violet-500 to-fuchsia-700",
  "from-lime-500 to-green-700",
  "from-cyan-500 to-blue-700",
  "from-fuchsia-500 to-pink-700",
  "from-teal-500 to-cyan-700",
  "from-red-500 to-rose-700",
];

function coverGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_GRADIENTS[h % COVER_GRADIENTS.length];
}

export type BookModalProps = {
  book: string;
  author?: string;
  coverUrl?: string;
  summary?: string;
  genre?: string;
  catalogUrl?: string;
  formUrl?: string;
  reviews?: Review[];
  defaultReviewsOpen?: boolean;
  series?: SeriesInfo;
  related?: RelatedBook[];
  liftRecs?: LiftRecommendation[];
  details?: Map<string, CatalogDetails>;
  onSelectBook?: (title: string) => void;
  onClose: () => void;
};

export function BookModal({
  book,
  author,
  coverUrl,
  summary,
  genre,
  catalogUrl,
  formUrl = config.formNewReviewAdultsUrl,
  reviews,
  defaultReviewsOpen = false,
  series,
  related,
  liftRecs,
  details,
  onSelectBook,
  onClose,
}: BookModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [reviewsOpen, setReviewsOpen] = useState(defaultReviewsOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const showImage = Boolean(coverUrl) && !imgFailed;
  const grad = coverGradient(book + (author ?? ""));
  const coverText = book.split(/\s+/).slice(0, 3).join(" ");
  const displayAuthor = author ? formatAuthorDisplay(author) : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={book}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-amber-200 bg-[#fffdf8] p-5 shadow-xl dark:border-stone-700 dark:bg-stone-800 sm:max-w-lg sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="סגירה"
          className="absolute start-4 top-4 rounded-lg p-1.5 text-stone-500 hover:bg-amber-100/70 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-stone-100"
        >
          ✕
        </button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {showImage ? (
            <img
              src={coverUrl}
              alt={book}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="mx-auto h-40 w-28 flex-none rounded-lg object-cover shadow-md sm:mx-0"
            />
          ) : (
            <div
              className={`relative mx-auto flex h-40 w-28 flex-none items-center justify-center rounded-lg bg-gradient-to-b ${grad} p-2 shadow-md sm:mx-0`}
            >
              <span className="absolute inset-y-2 start-1.5 w-1 rounded-full bg-white/25" />
              <span
                className="line-clamp-4 text-center text-xs font-bold leading-tight text-white/95"
                dir="auto"
              >
                {coverText}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1 text-right">
            <h2
              className="text-xl font-bold text-stone-900 dark:text-stone-50"
              dir="auto"
            >
              {book}
            </h2>
            {displayAuthor && (
              <p
                className="mt-1 text-sm text-stone-600 dark:text-stone-300"
                dir="auto"
              >
                {displayAuthor}
              </p>
            )}
            {genre && (
              <div className="mt-2">
                <GenreBadge value={genre} />
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {catalogUrl && isHttpUrl(catalogUrl) && (
                <a
                  href={catalogUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  לצפייה בקטלוג הספרייה ↗
                </a>
              )}
              {formUrl && (
                <a
                  href={`${formUrl}?usp=pp_url&hl=iw&entry.148200937=${encodeURIComponent(book)}${displayAuthor ? `&entry.1114400297=${encodeURIComponent(displayAuthor)}` : ""}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-stone-600 dark:bg-stone-700 dark:text-stone-100 dark:hover:bg-stone-600"
                >
                  כתיבת ביקורת ✍️
                </a>
              )}
            </div>
          </div>
        </div>

        {summary && (
          <div className="mt-4 border-t border-amber-200/70 pt-3 text-right dark:border-stone-700">
            <h3 className="mb-1 text-xs font-semibold text-stone-500 dark:text-stone-400">
              תקציר
            </h3>
            <p
              className={`whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-200 ${
                summaryOpen ? "" : "line-clamp-3"
              }`}
              dir="auto"
            >
              {summary}
            </p>
            {(summary.length > 160 || summary.includes("\n")) && (
              <button
                type="button"
                onClick={() => setSummaryOpen((v) => !v)}
                className="mt-1 text-xs font-medium text-amber-800 hover:underline dark:text-amber-300"
              >
                {summaryOpen ? "הצג פחות" : "הצג עוד"}
              </button>
            )}
          </div>
        )}

        {reviews && reviews.length > 0 && (
          <div className="mt-4 border-t border-amber-200/70 pt-3 text-right dark:border-stone-700">
            <button
              type="button"
              onClick={() => setReviewsOpen((v) => !v)}
              aria-expanded={reviewsOpen}
              className="flex w-full items-center justify-between text-xs font-semibold text-amber-800 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200"
            >
              <span>
                {reviews.length === 1
                  ? "ביקורת אחת קיימת"
                  : `${reviews.length} ביקורות קיימות`}
              </span>
              <span aria-hidden>{reviewsOpen ? "▴" : "▾"}</span>
            </button>

            {reviewsOpen && (
              <div className="mt-3 space-y-3">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-amber-100 bg-amber-50/40 p-3 text-sm dark:border-stone-700 dark:bg-stone-900/40"
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      {r.rank && <RankBadge value={r.rank} />}
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        {[r.reader, r.date ? dateFmt.format(r.date) : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    {r.review && (
                      <p
                        className="whitespace-pre-line text-stone-700 dark:text-stone-200"
                        dir="auto"
                      >
                        {r.review}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {series && series.items.length > 0 && (
          <BookStrip
            title={series.series ? `עוד בסדרה: ${series.series}` : "עוד בסדרה"}
            items={series.items}
            details={details}
            onSelectBook={onSelectBook}
          />
        )}

        {related && related.length > 0 && (
          <BookStrip
            title="אולי תאהבו גם"
            items={related}
            details={details}
            onSelectBook={onSelectBook}
          />
        )}

        {liftRecs && liftRecs.length > 0 && (
          <BookStrip
            title="קוראים ששאלו ספר זה שאלו גם"
            items={liftRecs.map((r) => ({
              id: r.target,
              title: r.target,
              cover: details?.get(normalizeTitle(r.target))?.coverUrl,
            }))}
            details={details}
            onSelectBook={onSelectBook}
          />
        )}
      </div>
    </div>
  );
}

function BookStrip({
  title,
  items,
  details,
  onSelectBook,
}: {
  title: string;
  items: RelatedBook[];
  details?: Map<string, CatalogDetails>;
  onSelectBook?: (title: string) => void;
}) {
  return (
    <div className="mt-4 border-t border-amber-200/70 pt-3 text-right dark:border-stone-700">
      <h3 className="mb-2 text-xs font-semibold text-stone-500 dark:text-stone-400">
        {title}
      </h3>
      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {items.map((item) => {
          const hasLocal = Boolean(onSelectBook && details?.has(normalizeTitle(item.title)));
          const content = (
            <>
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
            </>
          );

          return hasLocal ? (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectBook!(item.title)}
              className="group flex w-20 flex-none flex-col items-center text-center"
            >
              {content}
            </button>
          ) : (
            <a
              key={item.id}
              href={`https://nmonosson.agronplus.org/title-details/?title_no=${encodeURIComponent(item.id)}`}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex w-20 flex-none flex-col items-center text-center"
            >
              {content}
            </a>
          );
        })}
      </div>
    </div>
  );
}
