/**
 * The listing URL is the single source of truth for search/filter state
 * (?q=…&project=…&beds=…). This module converts between raw URL search
 * params, the typed query object, and the backend's API parameters.
 */

export const SORT_OPTIONS = ['newest', 'price_asc', 'price_desc'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export interface ListingQuery {
  search?: string;
  projectId?: string;
  minBedrooms?: number;
  minPrice?: number;
  maxPrice?: number;
  sort: SortOption;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

function parsePositiveNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/** Tolerant parsing: malformed values fall back to defaults instead of erroring. */
export function parseListingSearchParams(raw: RawSearchParams): ListingQuery {
  const sortCandidate = firstValue(raw.sort);
  const page = parsePositiveInt(firstValue(raw.page));

  return {
    search: firstValue(raw.q)?.trim() || undefined,
    projectId: firstValue(raw.project) || undefined,
    minBedrooms: parsePositiveInt(firstValue(raw.beds)),
    minPrice: parsePositiveNumber(firstValue(raw.minPrice)),
    maxPrice: parsePositiveNumber(firstValue(raw.maxPrice)),
    sort: SORT_OPTIONS.includes(sortCandidate as SortOption)
      ? (sortCandidate as SortOption)
      : 'newest',
    page: page && page >= 1 ? page : 1,
  };
}

/** Query string for the backend API (its parameter names differ from the URL's). */
export function toApiSearchParams(query: ListingQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.projectId) params.set('projectId', query.projectId);
  if (query.minBedrooms !== undefined) params.set('minBedrooms', String(query.minBedrooms));
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
  if (query.sort !== 'newest') params.set('sort', query.sort);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

/** Query string for frontend URLs — used to build pagination links. */
export function toUrlSearchParams(query: ListingQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.search) params.set('q', query.search);
  if (query.projectId) params.set('project', query.projectId);
  if (query.minBedrooms !== undefined) params.set('beds', String(query.minBedrooms));
  if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
  if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
  if (query.sort !== 'newest') params.set('sort', query.sort);
  if (query.page > 1) params.set('page', String(query.page));
  return params;
}

export function listingHref(query: ListingQuery, page: number): string {
  const params = toUrlSearchParams({ ...query, page });
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return `/${suffix}`;
}
