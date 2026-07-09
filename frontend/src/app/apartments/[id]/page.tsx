import { ArrowLeft, MapPin } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gallery } from '@/components/apartments/gallery';
import { SpecList } from '@/components/apartments/spec-list';
import { StatusBadge } from '@/components/apartments/status-badge';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { getApartment } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import { formatListingDate, formatPrice } from '@/lib/format';
import type { ApartmentDetails } from '@/lib/types';

interface ApartmentPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Details page — Server Component. React's cache() deduplicates the fetch
 * between generateMetadata and the page body (one API call per request).
 */
async function fetchApartmentOr404(id: string): Promise<ApartmentDetails> {
  try {
    return await getApartment(id);
  } catch (error) {
    // Treat unknown ids and malformed uuids (400) as "not found" pages.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({ params }: ApartmentPageProps): Promise<Metadata> {
  const { id } = await params;
  const apartment = await fetchApartmentOr404(id);
  return {
    title: `${apartment.unitName} — ${apartment.project.name}`,
    description: apartment.description.slice(0, 155),
  };
}

export default async function ApartmentPage({ params }: ApartmentPageProps) {
  const { id } = await params;
  const apartment = await fetchApartmentOr404(id);
  const { project } = apartment;

  const locationLine = [project.name, project.city].filter(Boolean).join(' · ');

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to listings
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <Gallery images={apartment.images} alt={apartment.unitName} />

        <Card className="p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <StatusBadge status={apartment.status} />
            <span className="text-xs text-ink-faint">
              Listed {formatListingDate(apartment.createdAt)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl leading-tight tracking-tight text-ink">
            {apartment.unitName}
          </h1>

          <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-faint" />
            <span>
              {locationLine} · Unit {apartment.unitNumber}
              {apartment.floor !== null && ` · Floor ${apartment.floor}`}
            </span>
          </p>

          <p className="mt-5 text-3xl font-semibold tracking-tight text-ink">
            {formatPrice(apartment.price, apartment.currency)}
          </p>

          <div className="mt-5 border-t border-line pt-5">
            <SpecList
              bedrooms={apartment.bedrooms}
              bathrooms={apartment.bathrooms}
              areaSqm={apartment.areaSqm}
              size="md"
            />
          </div>

          {apartment.amenities.length > 0 && (
            <div className="mt-5 border-t border-line pt-5">
              <h2 className="mb-3 text-sm font-medium text-ink">Amenities</h2>
              <ul className="flex flex-wrap gap-2">
                {apartment.amenities.map((amenity) => (
                  <li key={amenity}>
                    <Badge variant="outline">{amenity}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <section className="mt-10 max-w-3xl">
        <h2 className="font-display text-2xl text-ink">About this home</h2>
        <p className="mt-3 leading-relaxed whitespace-pre-line text-ink-soft">
          {apartment.description}
        </p>
      </section>
    </div>
  );
}
