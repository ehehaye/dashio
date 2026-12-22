import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function ScrollArea({
  className,
  children,
  ...props
}: ComponentProps<typeof ScrollAreaPrimitive.Root>) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn('tw:relative tw:overflow-hidden', className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport className="tw:h-full tw:w-full tw:rounded-[inherit]">
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.ScrollAreaScrollbar
        orientation="vertical"
        className="tw:flex tw:touch-none tw:select-none tw:p-[2px] tw:transition-colors tw:w-2.5"
      >
        <ScrollAreaPrimitive.ScrollAreaThumb className="tw:relative tw:flex-1 tw:rounded-full tw:bg-border tw:hover:bg-muted-foreground/40" />
      </ScrollAreaPrimitive.ScrollAreaScrollbar>
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}
