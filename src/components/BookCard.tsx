import { useState } from "react";
import type { BookGroup, Review } from "../types";
import { isHttpUrl, formatAuthorDisplay } from "../data";
import { t } from "../strings";
import { GenreBadge } from "./GenreBadge";
import { AverageRankBadge, RankBadge } from "./RankBadge";

const dateFmt = new Intl.DateTimeFormat("he-IL", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

function formatDate(d: Date | null): string {
  return d ? dateFmt.format(d) : "";
}

// Deterministic "book cover" color from the title so each book looks distinct
// but stable across renders.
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

const CARD =
  "overflow-hidden rounded-xl border border-amber-200 bg-[#fffdf8] shadow-sm dark:border-stone-700 dark:bg-stone-800";

export function BookCard({
  group,
  coverUrl,
  onSelect,
}: {
  group: BookGroup;
  coverUrl?: string;
  onSelect: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const grad = coverGradient(group.book + group.author);
  const coverText = group.book.split(/\s+/).slice(0, 3).join(" ");
  const showImage = Boolean(coverUrl) && !imgFailed;

  return (
    <div className={CARD}>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-stretch gap-4 p-4 text-right transition hover:bg-amber-50/40 dark:hover:bg-stone-700/30"
      >
        {/* book cover: real image when available, otherwise a colored tile */}
        {showImage ? (
          <img
            src={coverUrl}
            alt={group.book}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-16 flex-none rounded-md object-cover shadow-md sm:w-20"
          />
        ) : (
          <div
            className={`relative flex w-16 flex-none items-center justify-center rounded-md bg-gradient-to-b ${grad} p-1.5 shadow-md sm:w-20`}
          >
            <span className="absolute inset-y-1.5 start-1 w-1 rounded-full bg-white/25" />
            <span
              className="line-clamp-4 text-center text-xs font-bold leading-tight text-white/95"
              dir="auto"
            >
              {coverText}
            </span>
          </div>
        )}

        {/* details */}
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <h3
            className="truncate text-lg font-bold text-stone-900 dark:text-stone-50"
            dir="auto"
          >
            {group.book}
          </h3>
          {group.author && (
            <p
              className="mt-0.5 truncate text-sm text-stone-500 dark:text-stone-400"
              dir="auto"
            >
              {t.by} {formatAuthorDisplay(group.author)}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <AverageRankBadge score={group.avgScore} />
            {group.genres.map((g) => (
              <GenreBadge key={g} value={g} />
            ))}
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {t.reviewsCount(group.count)}
            </span>
          </div>
        </div>

      </button>
    </div>
  );
}

function SummaryText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 220;
  const shown = isLong && !expanded ? text.slice(0, 220) + "…" : text;
  return (
    <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
      <span dir="auto">{shown}</span>{" "}
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="font-medium text-amber-700 hover:underline dark:text-amber-400"
        >
          {expanded ? t.showLess : t.showMore}
        </button>
      )}
    </p>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.review.length > 180;
  const text =
    isLong && !expanded ? review.review.slice(0, 180) + "…" : review.review;

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="text-sm font-semibold text-stone-800 dark:text-stone-100"
          dir="auto"
        >
          {review.reader || "—"}
        </span>
        <div className="flex items-center gap-2">
          <GenreBadge value={review.genre} />
          <RankBadge value={review.rank} />
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {formatDate(review.date)}
          </span>
        </div>
      </div>
      {review.review && (
        <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
          <span dir="auto">{text}</span>{" "}
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="font-medium text-amber-700 hover:underline dark:text-amber-400"
            >
              {expanded ? t.showLess : t.showMore}
            </button>
          )}
        </p>
      )}
      {review.sourceUrl && isHttpUrl(review.sourceUrl) && (
        <p className="mt-1.5 text-sm">
          <a
            href={review.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-amber-700 hover:underline dark:text-amber-400"
            dir="auto"
          >
            {t.readFullReview}
          </a>
        </p>
      )}
    </li>
  );
}
