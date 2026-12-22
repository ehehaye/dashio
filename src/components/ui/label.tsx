import * as LabelPrimitive from '@radix-ui/react-label';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'tw:flex tw:items-center tw:gap-1.5 tw:text-xs tw:font-medium tw:leading-none tw:text-muted-foreground tw:select-none',
        className,
      )}
      {...props}
    />
  );
}
