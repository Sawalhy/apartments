import { Badge, type BadgeVariant } from '@/components/ui/badge';
import type { ApartmentStatus } from '@/lib/types';

const STATUS_PRESENTATION: Record<ApartmentStatus, { label: string; variant: BadgeVariant }> = {
  AVAILABLE: { label: 'Available', variant: 'success' },
  RESERVED: { label: 'Reserved', variant: 'warning' },
  SOLD: { label: 'Sold', variant: 'neutral' },
};

export function StatusBadge({
  status,
  className,
}: {
  status: ApartmentStatus;
  className?: string;
}) {
  const { label, variant } = STATUS_PRESENTATION[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
