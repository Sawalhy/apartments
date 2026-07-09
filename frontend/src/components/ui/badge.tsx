import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'success' | 'warning' | 'neutral' | 'outline';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-accent-soft text-accent-deep',
  warning: 'bg-amber-soft text-amber-ink',
  neutral: 'bg-line/70 text-ink-soft',
  outline: 'border border-line bg-surface text-ink-soft',
};

export type BadgeProps = ComponentProps<'span'> & { variant?: BadgeVariant };

export function Badge({ variant = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
