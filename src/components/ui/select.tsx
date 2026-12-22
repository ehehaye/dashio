import { CheckOutlined, DownOutlined } from '@ant-design/icons';
import * as SelectPrimitive from '@radix-ui/react-select';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;
export const SelectGroup = SelectPrimitive.Group;

export function SelectTrigger({
  className,
  children,
  size = 'default',
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger> & { size?: 'sm' | 'default' }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        'tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-2 tw:rounded-lg tw:border tw:border-input tw:bg-card tw:px-2.5 tw:text-[13px] tw:text-foreground tw:shadow-[0_1px_2px_rgba(16,24,40,0.03)] tw:outline-none tw:transition-[border-color,box-shadow] tw:focus-visible:border-primary tw:focus-visible:ring-2 tw:focus-visible:ring-primary/15 tw:data-[placeholder]:text-muted-foreground tw:disabled:cursor-not-allowed tw:disabled:opacity-50 tw:[&_svg]:shrink-0',
        size === 'sm' ? 'tw:h-8' : 'tw:h-8',
        className,
      )}
      {...props}
    >
      <span className="tw:min-w-0 tw:flex-1 tw:truncate tw:text-left">{children}</span>
      <SelectPrimitive.Icon asChild>
        <DownOutlined className="tw:text-[10px] tw:text-muted-foreground" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  className,
  children,
  position = 'popper',
  ...props
}: ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        sideOffset={6}
        className={cn(
          'tw:relative tw:z-[125] tw:max-h-[min(20rem,var(--radix-select-content-available-height))] tw:min-w-[8rem] tw:overflow-hidden tw:rounded-xl tw:border tw:border-border tw:bg-popover tw:text-popover-foreground tw:shadow-[var(--shadow-float)] tw:animate-in tw:fade-in-0 tw:zoom-in-95 tw:data-[state=closed]:animate-out tw:data-[state=closed]:fade-out-0 tw:data-[state=closed]:zoom-out-95',
          position === 'popper' &&
            'tw:w-full tw:min-w-[var(--radix-select-trigger-width)] tw:data-[side=bottom]:translate-y-0.5',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="thin-scrollbar tw:p-1.5 tw:max-h-72 tw:overflow-y-auto">
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        'tw:relative tw:flex tw:w-full tw:cursor-pointer tw:select-none tw:items-center tw:rounded-lg tw:py-1.5 tw:pl-2.5 tw:pr-7 tw:text-[13px] tw:text-foreground tw:outline-none tw:transition-colors tw:focus:bg-secondary tw:data-[disabled]:pointer-events-none tw:data-[disabled]:opacity-45 tw:data-[state=checked]:font-medium',
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="tw:absolute tw:right-2 tw:flex tw:h-3.5 tw:w-3.5 tw:items-center tw:justify-center tw:text-primary">
        <SelectPrimitive.ItemIndicator>
          <CheckOutlined className="tw:text-[11px]" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
}

export function SelectLabel({ className, ...props }: ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      className={cn(
        'tw:px-2.5 tw:py-1.5 tw:text-[11px] tw:font-semibold tw:text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** 便捷封装：传入 options 的受控下拉 */
export function SimpleSelect({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  disabled,
  id,
  ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: { label: ReactNode; value: string }[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
}) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger className={className} id={id} aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
