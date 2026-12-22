import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        'tw:flex tw:h-8 tw:min-w-0 tw:w-full tw:rounded-lg tw:border tw:border-input tw:bg-card tw:px-2.5 tw:text-[13px] tw:text-foreground tw:shadow-[0_1px_2px_rgba(16,24,40,0.03)] tw:transition-[border-color,box-shadow] tw:outline-none tw:placeholder:text-muted-foreground/60 tw:focus-visible:border-primary tw:focus-visible:ring-2 tw:focus-visible:ring-primary/15 tw:disabled:cursor-not-allowed tw:disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'thin-scrollbar tw:flex tw:min-h-20 tw:w-full tw:resize-y tw:rounded-lg tw:border tw:border-input tw:bg-card tw:px-2.5 tw:py-2 tw:text-[13px] tw:leading-relaxed tw:text-foreground tw:shadow-[0_1px_2px_rgba(16,24,40,0.03)] tw:transition-[border-color,box-shadow] tw:outline-none tw:placeholder:text-muted-foreground/60 tw:focus-visible:border-primary tw:focus-visible:ring-2 tw:focus-visible:ring-primary/15 tw:disabled:cursor-not-allowed tw:disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}
