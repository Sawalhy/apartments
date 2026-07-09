import { Bath, BedDouble, Ruler } from 'lucide-react';
import { cn } from '@/lib/cn';
import { bathroomsLabel, bedroomsLabel, formatArea } from '@/lib/format';

interface SpecListProps {
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  size?: 'sm' | 'md';
  className?: string;
}

/** The bed / bath / area facts row used on cards and the details page. */
export function SpecList({ bedrooms, bathrooms, areaSqm, size = 'sm', className }: SpecListProps) {
  const iconClasses = cn('text-ink-faint', size === 'sm' ? 'size-4' : 'size-[18px]');

  return (
    <ul
      className={cn(
        'flex flex-wrap items-center text-ink-soft',
        size === 'sm' ? 'gap-x-4 gap-y-1 text-sm' : 'gap-x-6 gap-y-2',
        className,
      )}
    >
      <li className="flex items-center gap-1.5">
        <BedDouble aria-hidden className={iconClasses} />
        {bedroomsLabel(bedrooms)}
      </li>
      <li className="flex items-center gap-1.5">
        <Bath aria-hidden className={iconClasses} />
        {bathroomsLabel(bathrooms)}
      </li>
      <li className="flex items-center gap-1.5">
        <Ruler aria-hidden className={iconClasses} />
        {formatArea(areaSqm)}
      </li>
    </ul>
  );
}
