import { AlertTriangle, ArrowUpDown, Check, Heart, Loader2, RefreshCw, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { loadFont } from '../../fonts/font-loader';
import { DEFAULT_FONT_PREVIEW_SAMPLE } from '../../fonts/font-metadata';
import { getFontCssStack } from '../../fonts/font-registry';
import { useFontStatus } from '../../hooks/useFontStatus';
import type { FontCategory, HandwritingFontRecord } from '../../types/document';

interface FontLibraryViewProps {
  fonts: HandwritingFontRecord[];
  selectedFontId: string;
  favouriteIds: string[];
  onSelectFont: (fontId: string) => void;
  onToggleFavourite: (fontId: string) => void;
}

const CATEGORIES: FontCategory[] = [
  'All',
  'Cursive',
  'Print',
  'Neat',
  'Casual',
  'Rounded',
  'Decorative',
  'Formal',
];

interface FontCardProps {
  font: HandwritingFontRecord;
  previewText: string;
  isSelected: boolean;
  isFavourite: boolean;
  onSelect: () => void;
  onToggleFavourite: () => void;
}

function FontCard({
  font,
  previewText,
  isSelected,
  isFavourite,
  onSelect,
  onToggleFavourite,
}: FontCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const { status, error } = useFontStatus(font.id);

  // Lazy-load the font when its card enters the viewport
  useEffect(() => {
    const el = cardRef.current;
    if (!el || status === 'loaded' || status === 'loading') return;

    if (typeof IntersectionObserver === 'undefined') {
      void loadFont(font);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadFont(font);
          observer.disconnect();
        }
      },
      { rootMargin: '120px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [font, status]);

  return (
    <article
      ref={cardRef}
      className={`flex flex-col justify-between rounded-3xl border bg-white/85 p-5 shadow-[0_4px_20px_rgba(159,65,34,0.04)] backdrop-blur-md transition-colors dark:bg-[#231f19]/85 ${
        isSelected
          ? 'border-[#9f4122] ring-1 ring-[#9f4122] dark:border-[#ffb59e] dark:ring-[#ffb59e]'
          : 'border-[#ddc0b8]/70 dark:border-[#4b3e37]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#1d1c15] dark:text-[#f6f0e5]">
              {font.displayName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-[#bbe9ff]/55 px-2.5 py-0.5 text-[11px] font-semibold text-[#074457] dark:bg-[#326578]/40 dark:text-[#bbe9ff]">
                {font.category}
              </span>
              {status === 'loading' && (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Loading
                </span>
              )}
              {status === 'error' && (
                <span
                  title={error}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400"
                >
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Unavailable
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleFavourite}
            aria-label={
              isFavourite
                ? `Remove ${font.displayName} from favourites`
                : `Add ${font.displayName} to favourites`
            }
            aria-pressed={isFavourite}
            className={`rounded-lg p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
              isFavourite
                ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div
          className="mt-3.5 flex min-h-[96px] items-center rounded-2xl border border-[#ddc0b8]/55 bg-[#fff9ee] px-4 py-3.5 shadow-inner dark:border-[#4b3e37] dark:bg-[#1a1712]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(221, 192, 184, 0.35) 27px, rgba(221, 192, 184, 0.35) 28px)',
          }}
        >
          <p
            className="w-full text-xl leading-snug text-[#1d1c15] sm:text-2xl dark:text-[#f6f0e5]"
            style={{ fontFamily: getFontCssStack(font) }}
          >
            {previewText.trim() || font.previewSample}
          </p>
        </div>

        {status === 'error' && (
          <div className="mt-2 flex items-center justify-between text-[11px] text-rose-600 dark:text-rose-400">
            <span>Using fallback font.</span>
            <button
              type="button"
              onClick={() => void loadFont(font)}
              className="inline-flex items-center gap-1 font-semibold hover:underline"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ddc0b8]/45 pt-3 dark:border-[#4b3e37]">
        <a
          href={font.licenseUrl}
          target="_blank"
          rel="noreferrer"
          title={`${font.source} — ${font.attribution}`}
          className="truncate text-[11px] text-[#56423c] hover:underline dark:text-[#c7b9b2]"
        >
          {font.licenseName}
        </a>

        <button
          type="button"
          onClick={onSelect}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
            isSelected
              ? 'bg-gradient-to-r from-[#9f4122] to-[#ff8a65] text-white shadow-xs'
              : 'bg-[#f3ede2] text-[#1d1c15] hover:bg-[#ffdbd0] hover:text-[#752305] dark:bg-[#2c2720] dark:text-[#f6f0e5] dark:hover:bg-[#9f4122]/40'
          }`}
        >
          {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          {isSelected ? 'Selected' : 'Use Font'}
        </button>
      </div>
    </article>
  );
}

export function FontLibraryView({
  fonts,
  selectedFontId,
  favouriteIds,
  onSelectFont,
  onToggleFavourite,
}: FontLibraryViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FontCategory>('All');
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [sortAsc, setSortAsc] = useState(true);
  const [customPreviewText, setCustomPreviewText] = useState(DEFAULT_FONT_PREVIEW_SAMPLE);

  const filteredFonts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fonts
      .filter((font) => {
        if (category !== 'All' && font.category !== category) return false;
        if (onlyFavourites && !favouriteIds.includes(font.id)) return false;
        if (
          q &&
          !font.displayName.toLowerCase().includes(q) &&
          !font.category.toLowerCase().includes(q) &&
          !font.attribution.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortAsc
          ? a.displayName.localeCompare(b.displayName)
          : b.displayName.localeCompare(a.displayName),
      );
  }, [fonts, category, onlyFavourites, favouriteIds, query, sortAsc]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1d1c15] dark:text-[#f6f0e5]">
            Handwriting Font Library
          </h1>
          <p className="mt-1 text-sm text-[#56423c] dark:text-[#c7b9b2]">
            {fonts.length} licensed open-source handwriting fonts loaded on demand.
          </p>
        </div>
      </div>

      {/* Search, Preview Sample & Controls */}
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#89726b]"
            aria-hidden="true"
          />
          <label htmlFor="font-search-input" className="sr-only">
            Search fonts
          </label>
          <input
            id="font-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, style, or author..."
            className="w-full rounded-full border border-[#ddc0b8] bg-white/90 py-2.5 pr-4 pl-10 text-sm text-[#1d1c15] placeholder:text-[#89726b] focus:border-[#9f4122] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#231f19] dark:text-[#f6f0e5]"
          />
        </div>

        <div>
          <label htmlFor="font-preview-sample-input" className="sr-only">
            Preview comparison sentence
          </label>
          <input
            id="font-preview-sample-input"
            type="text"
            value={customPreviewText}
            onChange={(e) => setCustomPreviewText(e.target.value)}
            placeholder="Type a custom comparison sentence..."
            className="w-full rounded-full border border-[#ddc0b8] bg-white/90 px-4 py-2.5 text-sm text-[#1d1c15] placeholder:text-[#89726b] focus:border-[#9f4122] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#231f19] dark:text-[#f6f0e5]"
          />
        </div>

        <button
          type="button"
          onClick={() => setSortAsc((prev) => !prev)}
          aria-label={sortAsc ? 'Sort Z to A' : 'Sort A to Z'}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#ddc0b8] bg-white/90 px-4 py-2.5 text-xs font-semibold text-[#1d1c15] hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#231f19] dark:text-[#f6f0e5]"
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          {sortAsc ? 'A–Z' : 'Z–A'}
        </button>

        <button
          type="button"
          onClick={() => setOnlyFavourites((prev) => !prev)}
          aria-pressed={onlyFavourites}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
            onlyFavourites
              ? 'border-[#9f4122] bg-[#ffdbd0] text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/40 dark:text-[#ffb59e]'
              : 'border-[#ddc0b8] bg-white/90 text-[#1d1c15] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#231f19] dark:text-[#f6f0e5]'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${onlyFavourites ? 'fill-current' : ''}`} aria-hidden="true" />
          Favourites ({favouriteIds.length})
        </button>
      </div>

      {/* Category Pills */}
      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Font categories">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={active}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                active
                  ? 'bg-gradient-to-r from-[#9f4122] to-[#ff8a65] text-white shadow-2xs'
                  : 'border border-[#ddc0b8]/80 bg-white/75 text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#231f19] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Font Cards */}
      {filteredFonts.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No fonts match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setOnlyFavourites(false);
            }}
            className="mt-3 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFonts.map((font) => (
            <FontCard
              key={font.id}
              font={font}
              previewText={customPreviewText}
              isSelected={font.id === selectedFontId}
              isFavourite={favouriteIds.includes(font.id)}
              onSelect={() => onSelectFont(font.id)}
              onToggleFavourite={() => onToggleFavourite(font.id)}
            />
          ))}
        </div>
      )}
    </main>
  );
}
