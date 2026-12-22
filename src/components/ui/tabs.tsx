import * as TabsPrimitive from '@radix-ui/react-tabs';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'tw:inline-flex tw:h-9 tw:items-center tw:rounded-xl tw:bg-muted tw:p-1 tw:text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        'tw:inline-flex tw:h-7 tw:flex-1 tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-lg tw:px-3 tw:text-xs tw:font-medium tw:whitespace-nowrap tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:pointer-events-none tw:disabled:opacity-50 tw:data-[state=active]:bg-card tw:data-[state=active]:text-foreground tw:data-[state=active]:shadow-[0_1px_3px_rgba(16,24,40,0.1)]',
        className,
      )}
      {...props}
    />
  );
}

/** 下划线式标签（用于右侧设计面板） */
export function TabsTriggerLine({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger-line"
      className={cn(
        'tw:relative tw:inline-flex tw:h-10 tw:flex-1 tw:items-center tw:justify-center tw:gap-1.5 tw:px-2 tw:text-[13px] tw:font-medium tw:text-muted-foreground tw:transition-colors tw:outline-none tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-inset tw:focus-visible:ring-ring/40 tw:data-[state=active]:text-foreground tw:after:absolute tw:after:inset-x-4 tw:after:-bottom-px tw:after:h-[2px] tw:after:rounded-full tw:after:bg-transparent tw:after:transition-colors tw:data-[state=active]:after:bg-primary',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('tw:outline-none tw:focus-visible:ring-0', className)}
      {...props}
    />
  );
}
