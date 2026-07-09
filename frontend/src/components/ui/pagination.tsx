import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { PaginationMeta } from '@/lib/types';

interface PaginationProps {
  meta: PaginationMeta;
  buildHref: (page: number) => string;
}

/**
 * Numbered pagination with a compact window (1 … 4 [5] 6 … 12).
 * Pure links — pagination state lives in the URL, so back/forward and
 * shareable links work with zero client JavaScript.
 */
export function Pagination({ meta, buildHref }: PaginationProps) {
  if (meta.totalPages <= 1) return null;

  const pageItems = buildPageWindow(meta.page, meta.totalPages);

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1">
      <PageLink
        href={buildHref(meta.page - 1)}
        disabled={meta.page === 1}
        ariaLabel="Previous page"
      >
        <ChevronLeft aria-hidden className="size-4" />
      </PageLink>

      {pageItems.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-2 text-sm text-ink-faint">
            …
          </span>
        ) : (
          <PageLink
            key={item}
            href={buildHref(item)}
            current={item === meta.page}
            ariaLabel={`Page ${item}`}
          >
            {item}
          </PageLink>
        ),
      )}

      <PageLink
        href={buildHref(meta.page + 1)}
        disabled={meta.page === meta.totalPages}
        ariaLabel="Next page"
      >
        <ChevronRight aria-hidden className="size-4" />
      </PageLink>
    </nav>
  );
}

type PageWindowItem = number | 'ellipsis';

function buildPageWindow(currentPage: number, totalPages: number): PageWindowItem[] {
  const wanted = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const pages = [...wanted]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const items: PageWindowItem[] = [];
  let previous = 0;
  for (const page of pages) {
    if (page - previous > 1) items.push('ellipsis');
    items.push(page);
    previous = page;
  }
  return items;
}

interface PageLinkProps {
  href: string;
  children: React.ReactNode;
  ariaLabel: string;
  current?: boolean;
  disabled?: boolean;
}

function PageLink({ href, children, ariaLabel, current, disabled }: PageLinkProps) {
  const classes = cn(
    'flex size-9 items-center justify-center rounded-full text-sm transition-colors',
    current
      ? 'bg-accent font-semibold text-white'
      : 'text-ink-soft hover:bg-accent-soft hover:text-accent-deep',
    disabled && 'pointer-events-none opacity-40',
  );

  if (disabled) {
    return (
      <span aria-disabled className={classes}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      aria-current={current ? 'page' : undefined}
      className={classes}
    >
      {children}
    </Link>
  );
}
