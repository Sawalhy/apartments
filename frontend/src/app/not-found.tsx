import { House } from 'lucide-react';
import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16">
      <EmptyState
        icon={House}
        title="This home isn’t on the market"
        description="The page you are looking for doesn’t exist — the listing may have been removed."
        action={
          <Link href="/" className={buttonClasses({ variant: 'primary', size: 'sm' })}>
            Browse listings
          </Link>
        }
      />
    </div>
  );
}
