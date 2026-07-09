import { Building2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { formatPrice } from '@/lib/format';
import { storageUrl } from '@/lib/storage';
import type { ApartmentListItem } from '@/lib/types';
import { SpecList } from './spec-list';
import { StatusBadge } from './status-badge';

export function ApartmentCard({ apartment }: { apartment: ApartmentListItem }) {
  const { project } = apartment;
  const locationLine = [project.name, project.city].filter(Boolean).join(' · ');

  return (
    <Link
      href={`/apartments/${apartment.id}`}
      className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Card className="h-full transition-colors group-hover:border-ink-faint/60">
        <div className="relative aspect-[4/3] bg-line/40">
          {apartment.coverImage ? (
            <Image
              src={storageUrl(apartment.coverImage.key)}
              alt={`${apartment.unitName} — cover photo`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <span className="flex h-full items-center justify-center">
              <Building2 aria-hidden className="size-10 text-ink-faint" />
            </span>
          )}
          {apartment.status !== 'AVAILABLE' && (
            <StatusBadge status={apartment.status} className="absolute top-3 left-3 shadow-sm" />
          )}
        </div>

        <div className="space-y-2 p-4">
          <p className="text-lg font-semibold tracking-tight text-ink">
            {formatPrice(apartment.price, apartment.currency)}
          </p>
          <h3 className="font-display text-lg leading-snug text-ink">{apartment.unitName}</h3>
          <p className="truncate text-sm text-ink-soft">
            {locationLine} · Unit {apartment.unitNumber}
          </p>
          <SpecList
            bedrooms={apartment.bedrooms}
            bathrooms={apartment.bathrooms}
            areaSqm={apartment.areaSqm}
            className="pt-1"
          />
        </div>
      </Card>
    </Link>
  );
}
