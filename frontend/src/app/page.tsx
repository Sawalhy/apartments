import { Suspense } from 'react';
import { ApartmentGridSkeleton } from '@/components/apartments/apartment-grid-skeleton';
import { ApartmentResults } from '@/components/apartments/apartment-results';
import { SearchFilterBar } from '@/components/apartments/search-filter-bar';
import { getProjects } from '@/lib/api';
import { parseListingSearchParams, type RawSearchParams } from '@/lib/search-params';

/**
 * Listing page — Server Component rendered per request from the URL's
 * searchParams (the single source of truth for search/filter/page state).
 *
 * The data grid sits behind its own Suspense boundary keyed by the query:
 * the shell streams immediately, the grid streams when the API responds, and
 * on client-side filter changes the transition keeps old results visible.
 */
export default async function ListingPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const query = parseListingSearchParams(await searchParams);
  const projects = await getProjects();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16">
      <section className="mb-8">
        <h1 className="font-display text-4xl tracking-tight text-ink sm:text-5xl">
          Find your next home
        </h1>
        <p className="mt-2 max-w-xl text-ink-soft">
          Browse apartments across Egypt’s leading compounds — search by unit, project, or
          price.
        </p>
      </section>

      <div className="mb-8">
        <SearchFilterBar projects={projects} />
      </div>

      <Suspense key={JSON.stringify(query)} fallback={<ApartmentGridSkeleton />}>
        <ApartmentResults query={query} />
      </Suspense>
    </div>
  );
}
