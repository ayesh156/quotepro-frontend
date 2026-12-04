import type { RefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/cn';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** Plural noun for the summary text, e.g. "quotations", "products". Defaults to "items". */
  itemLabel?: string;
  /** Optional element to scroll into view on page change; defaults to window top. */
  scrollTargetRef?: RefObject<HTMLElement | null>;
  /** Set false to disable automatic smooth scrolling on page change. */
  scrollToTop?: boolean;
  /** Optional page-size selector options. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

/** Build smart page numbers with ellipsis tokens, e.g. [1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]. */
function buildPageTokens(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const tokens: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) tokens.push('ellipsis');
  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }
  if (right < total - 1) tokens.push('ellipsis');
  tokens.push(total);

  return tokens;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'items',
  scrollTargetRef,
  scrollToTop = true,
  pageSizeOptions,
  onPageSizeChange,
  className,
}: PaginationProps) {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const firstShown = (safePage - 1) * pageSize + 1;
  const lastShown = Math.min(safePage * pageSize, totalItems);
  const tokens = buildPageTokens(safePage, totalPages);

  const goTo = (target: number) => {
    const next = Math.min(Math.max(1, target), totalPages);
    if (next === safePage) return;
    onPageChange(next);
    if (scrollToTop) {
      if (scrollTargetRef?.current) {
        scrollTargetRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'glass flex flex-col items-center justify-between gap-3 rounded-2xl px-3.5 py-3 sm:flex-row sm:px-5 sm:py-3.5',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:justify-start sm:text-sm">
        <p className="text-slate-600 dark:text-zinc-400">
          Showing <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{firstShown}</span>–
          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{lastShown}</span> of{' '}
          <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{totalItems}</span> {itemLabel}
        </p>

        {pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Items per page"
              className="rounded-lg border border-slate-200/90 bg-white/90 px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Desktop / Tablet Numbered Pagination */}
      <div className="hidden items-center gap-1 sm:flex">
        <Button
          variant="outline"
          size="sm"
          onClick={() => goTo(safePage - 1)}
          disabled={safePage === 1}
          aria-label="Previous page"
          className="h-9 px-2.5"
        >
          <ChevronLeft size={16} aria-hidden />
          <span className="hidden md:inline">Prev</span>
        </Button>

        <div className="flex items-center gap-1 px-1">
          {tokens.map((token, idx) =>
            token === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="flex h-9 w-7 items-center justify-center text-sm text-slate-400 dark:text-zinc-500"
                aria-hidden
              >
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => goTo(token)}
                aria-label={`Page ${token}`}
                aria-current={token === safePage ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-xl px-2.5 text-sm font-semibold tabular-nums transition',
                  token === safePage
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-900/20 dark:bg-brand-500'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white',
                )}
              >
                {token}
              </button>
            ),
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => goTo(safePage + 1)}
          disabled={safePage === totalPages}
          aria-label="Next page"
          className="h-9 px-2.5"
        >
          <span className="hidden md:inline">Next</span>
          <ChevronRight size={16} aria-hidden />
        </Button>
      </div>

      {/* Mobile Compact Overflow-Safe Pagination */}
      <div className="flex w-full items-center justify-between gap-2 sm:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => goTo(safePage - 1)}
          disabled={safePage === 1}
          aria-label="Previous page"
          className="h-9 shrink-0 px-3"
        >
          <ChevronLeft size={16} aria-hidden />
          Prev
        </Button>

        <span className="min-w-0 truncate text-center text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-300">
          Page {safePage} of {totalPages}
        </span>

        <Button
          variant="outline"
          size="sm"
          onClick={() => goTo(safePage + 1)}
          disabled={safePage === totalPages}
          aria-label="Next page"
          className="h-9 shrink-0 px-3"
        >
          Next
          <ChevronRight size={16} aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
