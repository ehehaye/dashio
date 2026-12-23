import * as SwitchPrimitive from '@radix-ui/react-switch';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'tw:peer tw:inline-flex tw:h-4.5 tw:w-8 tw:shrink-0 tw:cursor-pointer tw:items-center tw:rounded-full tw:border tw:border-transparent tw:bg-input tw:p-0.5 tw:shadow-inner tw:transition-colors tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:cursor-not-allowed tw:disabled:opacity-50 tw:data-[state=checked]:bg-primary',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'tw:pointer-events-none tw:block tw:h-3 tw:w-3 tw:rounded-full tw:bg-white tw:shadow-[0_1px_2px_rgba(16,24,40,0.3)] tw:ring-0 tw:transition-transform tw:data-[state=checked]:translate-x-3.5 tw:data-[state=unchecked]:translate-x-0',
        )}
      />
    </SwitchPrimitive.Root>
  );
}
