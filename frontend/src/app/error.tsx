'use client';

import { RefreshCcw, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

/**
 * Route error boundary. The backend never leaks internals (single error
 * envelope), and this boundary keeps unexpected frontend failures friendly
 * and recoverable.
 */
export default function ListingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        description="An unexpected error occurred while loading this page. It has been logged — please try again."
        action={
          <Button variant="secondary" onClick={reset}>
            <RefreshCcw aria-hidden className="size-4" />
            Try again
          </Button>
        }
      />
    </div>
  );
}
