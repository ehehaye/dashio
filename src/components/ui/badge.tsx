import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'tw:inline-flex tw:items-center tw:gap-1 tw:rounded-md tw:border tw:px-1.5 tw:py-0.5 tw:text-[11px] tw:font-medium tw:leading-none tw:whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'tw:border-transparent tw:bg-primary/10 tw:text-primary',
        secondary: 'tw:border-transparent tw:bg-secondary tw:text-secondary-foreground',
        outline: 'tw:border-border tw:text-muted-foreground',
        success: 'tw:border-transparent tw:bg-emerald-500/12 tw:text-emerald-600 tw:dark:text-emerald-400',
        warning: 'tw:border-transparent tw:bg-amber-500/14 tw:text-amber-700 tw:dark:text-amber-400',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
