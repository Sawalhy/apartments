import { ApartmentGridSkeleton } from '@/components/apartments/apartment-grid-skeleton';
import { Skeleton } from '@/components/ui/skeleton';

/** Streams instantly on first navigation while the listing page renders. */
export default function ListingLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-11 w-72 sm:w-96" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="mb-8 space-y-3">
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-11 rounded-xl" />
          ))}
        </div>
      </div>
      <ApartmentGridSkeleton />
    </div>
  );
}
