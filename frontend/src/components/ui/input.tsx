import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export const fieldControlClasses = cn(
  'h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink',
  'placeholder:text-ink-faint',
  'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15',
  'disabled:cursor-not-allowed disabled:opacity-60',
  'aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15',
);

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(fieldControlClasses, className)} {...props} />;
}
