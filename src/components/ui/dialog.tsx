import { CloseOutlined } from '@ant-design/icons';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  showClose = true,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { showClose?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="tw:fixed tw:inset-0 tw:z-[100] tw:bg-[#080c1a]/50 tw:backdrop-blur-[3px] tw:animate-in tw:fade-in-0 tw:data-[state=closed]:animate-out tw:data-[state=closed]:fade-out-0"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'tw:fixed tw:left-1/2 tw:top-1/2 tw:z-[101] tw:grid tw:w-[calc(100%-2rem)] tw:max-w-lg tw:-translate-x-1/2 tw:-translate-y-1/2 tw:gap-4 tw:rounded-2xl tw:border tw:border-border tw:bg-card tw:p-6 tw:text-card-foreground tw:shadow-[var(--shadow-float)] tw:outline-none tw:animate-in tw:fade-in-0 tw:zoom-in-95 tw:data-[state=closed]:animate-out tw:data-[state=closed]:fade-out-0 tw:data-[state=closed]:zoom-out-95',
          className,
        )}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            aria-label="关闭"
            className="tw:absolute tw:right-4 tw:top-4 tw:inline-flex tw:h-8 tw:w-8 tw:items-center tw:justify-center tw:rounded-lg tw:text-muted-foreground tw:transition-colors tw:outline-none tw:hover:bg-secondary tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40"
          >
            <CloseOutlined className="tw:text-xs" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('tw:flex tw:flex-col tw:gap-1.5 tw:pr-8', className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('tw:flex tw:flex-col-reverse tw:gap-2 tw:sm:flex-row tw:sm:justify-end', className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('tw:text-base tw:font-semibold tw:tracking-tight tw:text-foreground', className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('tw:text-[13px] tw:text-muted-foreground', className)}
      {...props}
    />
  );
}

/** 带图标徽章的对话框标题 */
export function DialogHeading({
  icon,
  title,
  description,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <DialogHeader>
      <div className="tw:flex tw:items-center tw:gap-3">
        {icon && (
          <div className="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-xl tw:bg-accent tw:text-lg tw:text-accent-foreground">
            {icon}
          </div>
        )}
        <div>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription className="tw:mt-0.5">{description}</DialogDescription>}
        </div>
      </div>
    </DialogHeader>
  );
}
