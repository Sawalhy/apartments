import { clsx, type ClassValue } from 'clsx';

/** Conditional class names — thin alias so call sites stay short. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
