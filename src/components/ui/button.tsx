import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** shadcn 风格按钮变体 */
const buttonVariants = cva(
  'tw:inline-flex tw:items-center tw:justify-center tw:gap-1.5 tw:whitespace-nowrap tw:rounded-lg tw:text-[13px] tw:font-medium tw:leading-none tw:transition-all tw:outline-none tw:select-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/45 tw:disabled:pointer-events-none tw:disabled:opacity-45 tw:[&_svg]:pointer-events-none tw:[&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'tw:bg-primary tw:text-primary-foreground tw:shadow-[0_1px_2px_rgba(24,39,75,0.18)] tw:hover:bg-primary/90 tw:active:scale-[0.98]',
        secondary:
          'tw:bg-secondary tw:text-secondary-foreground tw:hover:bg-secondary/75 tw:active:scale-[0.98]',
        outline:
          'tw:border tw:border-border tw:bg-card tw:text-foreground tw:shadow-[0_1px_2px_rgba(16,24,40,0.04)] tw:hover:bg-secondary/70 tw:hover:border-input',
        ghost: 'tw:text-foreground tw:hover:bg-secondary/80',
        destructive:
          'tw:bg-destructive/10 tw:text-destructive tw:hover:bg-destructive/16 tw:active:scale-[0.98]',
        link: 'tw:text-primary tw:underline-offset-4 tw:hover:underline',
      },
      size: {
        xs: 'tw:h-7 tw:gap-1 tw:rounded-md tw:px-2 tw:text-xs',
        sm: 'tw:h-8 tw:px-3 tw:text-xs',
        default: 'tw:h-9 tw:px-3.5',
        lg: 'tw:h-10 tw:px-4',
        icon: 'tw:h-9 tw:w-9',
        iconSm: 'tw:h-8 tw:w-8',
        iconXs: 'tw:h-7 tw:w-7 tw:rounded-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
