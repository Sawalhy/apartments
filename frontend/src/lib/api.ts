/**
 * Server-side API client — used only by Server Components.
 *
 * Requests go straight to the backend over the internal network
 * (http://backend:4000 inside Docker) rather than through the public proxy.
 * Everything is fetched with `cache: 'no-store'`: listings are live inventory,
 * and stale prices/availability are worse than the extra round-trip. See
 * docs/rendering-strategy.md for the caching discussion.
 */
import { cache } from 'react';
import { throwApiError } from './api-error';
import { ListingQuery, toApiSearchParams } from './search-params';
import type {
  ApartmentDetails,
  ApartmentListItem,
  Paginated,
  Project,
} from './types';

const API_BASE_URL = process.env.INTERNAL_API_URL ?? 'http://localhost:4000';

async function apiFetch<TResponse>(path: string): Promise<TResponse> {
  const response = await fetch(`${API_BASE_URL}${path}`, { cache: 'no-store' });
  if (!response.ok) {
    await throwApiError(response);
  }
  return (await response.json()) as TResponse;
}

export function getApartments(
  query: ListingQuery,
): Promise<Paginated<ApartmentListItem>> {
  const params = toApiSearchParams(query);
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return apiFetch<Paginated<ApartmentListItem>>(`/api/v1/apartments${suffix}`);
}

/**
 * `cache()` deduplicates within a single render pass — the details page and
 * its generateMetadata share one request instead of fetching twice.
 */
export const getApartment = cache(
  (apartmentId: string): Promise<ApartmentDetails> =>
    apiFetch<ApartmentDetails>(`/api/v1/apartments/${apartmentId}`),
);

export const getProjects = cache(
  (): Promise<Project[]> => apiFetch<Project[]>('/api/v1/projects'),
);
