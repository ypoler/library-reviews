import { useState } from "react";
import type { BookGroup } from "../types";
import { formatAuthorDisplay } from "../data";
import { t } from "../strings";
import { GenreBadge } from "./GenreBadge";
import { AverageRankBadge } from "./RankBadge";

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
