import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { fieldControlClasses } from './input';

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(fieldControlClasses, 'h-auto min-h-32 resize-y py-3 leading-relaxed', className)}
      {...props}
    />
  );
}
