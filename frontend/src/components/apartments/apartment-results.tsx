import { SearchX } from 'lucide-react';
import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { getApartments } from '@/lib/api';
import { listingHref, type ListingQuery } from '@/lib/search-params';
import { ApartmentCard } from './apartment-card';

/**
 * Async Server Component — the data-dependent half of the listing page.
 * It suspends while fetching, so the page shell (header, search bar) streams
 * to the browser first and the grid follows when ready.
 */
export async function ApartmentResults({ query }: { query: ListingQuery }) {
  const { data: apartments, meta } = await getApartments(query);

  if (meta.totalItems === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No apartments match your search"
        description="Try a different unit name or number, another project, or widen the price range."
        action={
          <Link href="/" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            Clear all filters
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
        {meta.totalItems} {meta.totalItems === 1 ? 'listing' : 'listings'}
        {meta.totalPages > 1 && ` · page ${meta.page} of ${meta.totalPages}`}
      </p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {apartments.map((apartment) => (
          <ApartmentCard key={apartment.id} apartment={apartment} />
        ))}
      </div>

      <Pagination meta={meta} buildHref={(page) => listingHref(query, page)} />
    </div>
  );
}
