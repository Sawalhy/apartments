import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { NewApartmentForm } from '@/components/apartments/new-apartment-form';
import { getProjects } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Add apartment',
  description: 'List a new apartment with photos.',
};

/**
 * Server Component wrapper: fetches the project options on the server, then
 * hands off to the client form (validation, photo uploads, and submission
 * are inherently interactive).
 */
export default async function NewApartmentPage() {
  const projects = await getProjects();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to listings
      </Link>

      <div className="mb-8">
        <h1 className="font-display text-3xl tracking-tight text-ink sm:text-4xl">
          List a new apartment
        </h1>
        <p className="mt-2 text-ink-soft">
          Fill in the unit details and add photos — the listing goes live immediately.
        </p>
      </div>

      <NewApartmentForm projects={projects} />
    </div>
  );
}
