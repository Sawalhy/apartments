import { Plus } from 'lucide-react';
import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="font-display text-xl tracking-tight text-ink">
          Nawy <span className="text-accent italic">Apartments</span>
        </Link>

        <nav className="flex items-center gap-2">
          <Link href="/" className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            Browse
          </Link>
          <Link
            href="/apartments/new"
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            <Plus aria-hidden className="size-4" />
            <span className="hidden sm:inline">Add apartment</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
