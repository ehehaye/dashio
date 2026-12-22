import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** 键盘快捷键展示 */
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'tw:inline-flex tw:h-5 tw:min-w-5 tw:items-center tw:justify-center tw:rounded-[5px] tw:border tw:border-border tw:bg-card tw:px-1.5 tw:font-mono tw:text-[10px] tw:font-medium tw:text-muted-foreground tw:shadow-[0_1px_0_rgba(16,24,40,0.08)]',
        className,
      )}
      {...props}
    />
  );
}
