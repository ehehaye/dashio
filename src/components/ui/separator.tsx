import * as SeparatorPrimitive from '@radix-ui/react-separator';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  ...props
}: ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        'tw:shrink-0 tw:bg-border',
        orientation === 'horizontal' ? 'tw:h-px tw:w-full' : 'tw:h-full tw:w-px',
        className,
      )}
      {...props}
    />
  );
}
