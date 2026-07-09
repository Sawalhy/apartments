'use client';

import { Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { SORT_OPTIONS, type SortOption } from '@/lib/search-params';
import type { Project } from '@/lib/types';

const TEXT_INPUT_DEBOUNCE_MS = 400;

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest first',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
};

/**
 * All search/filter state lives in the URL (?q=…&project=…). Controls write
 * query params — text inputs debounced, selects immediately — and the server
 * re-renders the listing from the new searchParams inside a transition, so
 * the current results stay visible while fresh ones load.
 */
export function SearchFilterBar({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const urlSearchText = searchParams.get('q') ?? '';
  const urlMinPrice = searchParams.get('minPrice') ?? '';
  const urlMaxPrice = searchParams.get('maxPrice') ?? '';

  // Local state only for debounced text fields; selects read the URL directly.
  const [searchText, setSearchText] = useState(urlSearchText);
  const [minPriceText, setMinPriceText] = useState(urlMinPrice);
  const [maxPriceText, setMaxPriceText] = useState(urlMaxPrice);

  const applyParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams);
      mutate(params);
      params.delete('page'); // any filter change restarts from page 1
      const queryString = params.toString();
      startTransition(() => {
        router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
          scroll: false,
        });
      });
    },
    [pathname, router, searchParams],
  );

  // One debounce for all typed fields, checked against the URL to avoid loops.
  useEffect(() => {
    const isInSyncWithUrl =
      searchText === urlSearchText &&
      minPriceText === urlMinPrice &&
      maxPriceText === urlMaxPrice;
    if (isInSyncWithUrl) return;

    const timer = setTimeout(() => {
      applyParams((params) => {
        setOrDelete(params, 'q', searchText.trim());
        setOrDelete(params, 'minPrice', minPriceText.trim());
        setOrDelete(params, 'maxPrice', maxPriceText.trim());
      });
    }, TEXT_INPUT_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    searchText,
    minPriceText,
    maxPriceText,
    urlSearchText,
    urlMinPrice,
    urlMaxPrice,
    applyParams,
  ]);

  const hasActiveFilters =
    Boolean(searchParams.toString()) ||
    Boolean(searchText || minPriceText || maxPriceText);

  const handleClear = () => {
    setSearchText('');
    setMinPriceText('');
    setMaxPriceText('');
    startTransition(() => router.replace(pathname, { scroll: false }));
  };

  return (
    <section aria-label="Search and filters" className="space-y-3">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-faint"
        />
        <Input
          type="search"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Search by unit name, unit number, or project…"
          aria-label="Search apartments"
          className="h-12 pl-11"
        />
        {isPending && (
          <Spinner className="absolute top-1/2 right-4 -translate-y-1/2 text-accent" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Select
          aria-label="Filter by project"
          value={searchParams.get('project') ?? ''}
          onChange={(event) =>
            applyParams((params) => setOrDelete(params, 'project', event.target.value))
          }
        >
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name} ({project.apartmentCount})
            </option>
          ))}
        </Select>

        <Select
          aria-label="Minimum bedrooms"
          value={searchParams.get('beds') ?? ''}
          onChange={(event) =>
            applyParams((params) => setOrDelete(params, 'beds', event.target.value))
          }
        >
          <option value="">Any beds</option>
          <option value="1">1+ beds</option>
          <option value="2">2+ beds</option>
          <option value="3">3+ beds</option>
          <option value="4">4+ beds</option>
        </Select>

        <Input
          type="number"
          inputMode="numeric"
          min={0}
          value={minPriceText}
          onChange={(event) => setMinPriceText(event.target.value)}
          placeholder="Min price"
          aria-label="Minimum price"
        />

        <Input
          type="number"
          inputMode="numeric"
          min={0}
          value={maxPriceText}
          onChange={(event) => setMaxPriceText(event.target.value)}
          placeholder="Max price"
          aria-label="Maximum price"
        />

        <Select
          aria-label="Sort order"
          value={searchParams.get('sort') ?? 'newest'}
          onChange={(event) =>
            applyParams((params) =>
              setOrDelete(params, 'sort', event.target.value === 'newest' ? '' : event.target.value),
            )
          }
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_LABELS[option]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex">
        <Button
          variant="ghost"
          onClick={handleClear}
          disabled={!hasActiveFilters}
        >
          <X aria-hidden className="size-4" />
          Clear
        </Button>
      </div>
    </section>
  );
}

function setOrDelete(params: URLSearchParams, key: string, value: string): void {
  if (value) {
    params.set(key, value);
  } else {
    params.delete(key);
  }
}
