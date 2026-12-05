import { useEffect, useState } from "react";
import { formatAuthorDisplay, isHttpUrl } from "../data";
import { GenreBadge } from "./GenreBadge";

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
  onClose: () => void;
};

export function BookModal({
  book,
  author,
  coverUrl,
  summary,
  genre,
  catalogUrl,
  onClose,
}: BookModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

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
            {catalogUrl && isHttpUrl(catalogUrl) && (
              <div className="mt-3">
                <a
                  href={catalogUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  לצפייה בקטלוג הספרייה ↗
                </a>
              </div>
            )}
          </div>
        </div>

        {summary && (
          <div className="mt-4 border-t border-amber-200/70 pt-3 text-right dark:border-stone-700">
            <h3 className="mb-1 text-xs font-semibold text-stone-500 dark:text-stone-400">
              תקציר
            </h3>
            <p
              className="whitespace-pre-line text-sm leading-relaxed text-stone-700 dark:text-stone-200"
              dir="auto"
            >
              {summary}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
