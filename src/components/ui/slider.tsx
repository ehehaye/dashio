import * as SliderPrimitive from '@radix-ui/react-slider';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Slider({ className, ...props }: ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'tw:relative tw:flex tw:w-full tw:touch-none tw:select-none tw:items-center tw:data-[disabled]:opacity-50',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="tw:relative tw:h-[4px] tw:w-full tw:grow tw:overflow-hidden tw:rounded-full tw:bg-secondary">
        <SliderPrimitive.Range className="tw:absolute tw:h-full tw:bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="tw:block tw:h-3.5 tw:w-3.5 tw:rounded-full tw:border-2 tw:border-primary tw:bg-card tw:shadow-[0_1px_4px_rgba(24,39,75,0.25)] tw:transition-transform tw:hover:scale-110 tw:focus-visible:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:pointer-events-none" />
    </SliderPrimitive.Root>
  );
}
