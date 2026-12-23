import { DownOutlined } from '@ant-design/icons';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { isHotkey } from '@/lib/hotkeys';
import { cn, round } from '@/lib/utils';

/** 折叠分区 */
export function Section({
  title,
  description,
  defaultOpen = true,
  action,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <section className="tw:border-b tw:border-border/70 tw:px-4 tw:py-3.5 tw:last:border-b-0">
      <div className="tw:flex tw:items-center tw:justify-between tw:gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
          className="tw:group tw:flex tw:min-w-0 tw:flex-1 tw:items-center tw:gap-1.5 tw:text-left tw:text-[13px] tw:font-semibold tw:text-foreground tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:rounded-md"
        >
          <DownOutlined
            className={cn(
              'tw:text-[9px] tw:text-muted-foreground tw:transition-transform tw:duration-200',
              !open && 'tw:-rotate-90',
            )}
          />
          <span className="tw:truncate">{title}</span>
        </button>
        {action}
      </div>
      {description && (
        <p className="tw:mt-1.5 tw:pl-4 tw:text-xs tw:leading-relaxed tw:text-muted-foreground">
          {description}
        </p>
      )}
      {open && (
        <div id={contentId} className="tw:mt-3 tw:flex tw:flex-col tw:gap-3">
          {children}
        </div>
      )}
    </section>
  );
}

/** 标签 + 控件行 */
export function FieldRow({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('tw:flex tw:flex-col tw:gap-1', className)}>
      <div className="tw:grid tw:grid-cols-[68px_minmax(0,1fr)] tw:items-center tw:gap-2.5">
        <Label htmlFor={htmlFor} className="tw:h-auto tw:py-1 tw:leading-tight">
          {label}
        </Label>
        <div className="tw:min-w-0">{children}</div>
      </div>
      {hint && (
        <p className="tw:pl-19.5 tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** 提交式数字输入：聚焦时保留草稿，失焦或回车时校验并提交，避免逐字符写入历史 */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step = 1,
  precision = 0,
  suffix,
  disabled,
  placeholder,
  id,
  ariaLabel,
  testId,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  suffix?: string;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  testId?: string;
}) {
  const [draft, setDraft] = useState(() => String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(String(value));
  }, [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (draft.trim() === '' || !Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    let next = parsed;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    next = round(next, precision);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className="tw:relative tw:flex tw:items-center">
      <Input
        id={id}
        data-testid={testId}
        aria-label={ariaLabel}
        inputMode="decimal"
        disabled={disabled}
        placeholder={placeholder}
        value={draft}
        onFocus={(event) => {
          focusedRef.current = true;
          event.currentTarget.select();
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          focusedRef.current = false;
          commit();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            setDraft(String(value));
            event.currentTarget.blur();
          } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            const direction = event.key === 'ArrowUp' ? 1 : -1;
            const base = Number.isFinite(Number(draft)) ? Number(draft) : value;
            let next = base + direction * step * (event.shiftKey ? 10 : 1);
            if (min !== undefined) next = Math.max(min, next);
            if (max !== undefined) next = Math.min(max, next);
            next = round(next, precision);
            setDraft(String(next));
            if (next !== value) onChange(next);
          }
        }}
        className={cn('tw:h-8 tw:font-medium tw:tabular-nums', suffix && 'tw:pr-7')}
      />
      {suffix && (
        <span className="tw:pointer-events-none tw:absolute tw:right-2.5 tw:text-[11px] tw:text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}

/** 颜色选择：色板触发原生取色器 + 文本输入（支持 hex / rgb / transparent） */
export function ColorField({
  value,
  onChange,
  disabled,
  placeholder = '#000000',
  id,
  testId,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  testId?: string;
}) {
  const [draft, setDraft] = useState(value);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(value);
  }, [value]);

  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : '#000000';
  const isTransparent = value === 'transparent' || value.trim() === '';

  const commitText = () => {
    const next = draft.trim();
    if (!next) {
      setDraft(value);
      return;
    }
    setDraft(next);
    if (next !== value) onChange(next);
  };

  return (
    <div className="tw:flex tw:items-center tw:gap-2">
      <div
        className="tw:relative tw:h-8 tw:w-8 tw:shrink-0 tw:overflow-hidden tw:rounded-lg tw:border tw:border-input tw:shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
        style={{
          background: isTransparent
            ? 'repeating-conic-gradient(#d9dde7 0% 25%, #ffffff 0% 50%) 50% / 10px 10px'
            : value,
        }}
      >
        <input
          type="color"
          aria-label="选择颜色"
          disabled={disabled}
          value={pickerValue}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="tw:absolute tw:inset-0 tw:h-full tw:w-full tw:cursor-pointer tw:opacity-0 tw:disabled:cursor-not-allowed"
        />
      </div>
      <Input
        id={id}
        data-testid={testId}
        disabled={disabled}
        value={draft}
        placeholder={placeholder}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          focusedRef.current = false;
          commitText();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commitText();
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            setDraft(value);
            event.currentTarget.blur();
          }
        }}
        className="tw:h-8 tw:font-mono tw:text-xs tw:uppercase"
      />
    </div>
  );
}

/** 提交式文本输入 */
export function CommitInput({
  value,
  onCommit,
  placeholder,
  disabled,
  id,
  testId,
  className,
}: {
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  testId?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(value);
  }, [value]);

  const commit = () => {
    if (draft !== value) onCommit(draft);
  };

  return (
    <Input
      id={id}
      data-testid={testId}
      disabled={disabled}
      value={draft}
      placeholder={placeholder}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        focusedRef.current = false;
        commit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          setDraft(value);
          event.currentTarget.blur();
        }
      }}
    />
  );
}

/** 提交式多行输入（失焦或 Cmd/Ctrl + Enter 提交） */
export function CommitTextarea({
  value,
  onCommit,
  placeholder,
  disabled,
  id,
  testId,
  className,
  minHeight,
}: {
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  testId?: string;
  className?: string;
  minHeight?: number;
}) {
  const [draft, setDraft] = useState(value);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(value);
  }, [value]);

  const commit = () => {
    if (draft !== value) onCommit(draft);
  };

  return (
    <Textarea
      id={id}
      data-testid={testId}
      disabled={disabled}
      value={draft}
      placeholder={placeholder}
      style={minHeight ? { minHeight } : undefined}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        focusedRef.current = false;
        commit();
      }}
      onKeyDown={(event) => {
        if (isHotkey(event, { mod: true, key: 'Enter' })) {
          event.preventDefault();
          commit();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          setDraft(value);
          event.currentTarget.blur();
        }
      }}
    />
  );
}

/** 分段控制器 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: { label: ReactNode; value: T; title?: string }[];
  onChange: (value: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="tw:flex tw:w-full tw:items-center tw:gap-0.5 tw:rounded-lg tw:bg-muted tw:p-0.5"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              'tw:inline-flex tw:h-7 tw:min-w-0 tw:flex-1 tw:items-center tw:justify-center tw:gap-1 tw:rounded-md tw:px-1.5 tw:text-xs tw:font-medium tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
              active
                ? 'tw:bg-card tw:text-foreground tw:shadow-[0_1px_3px_rgba(16,24,40,0.12)]'
                : 'tw:text-muted-foreground tw:hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** 滑块 + 数值展示行：拖动时仅更新本地预览，松手时提交一次，避免历史栈被连续事件刷爆 */
export function SliderField({
  value,
  onChange,
  min,
  max,
  step,
  format,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  format?: (value: number) => string;
  disabled?: boolean;
}) {
  const [local, setLocal] = useState(value);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!draggingRef.current) setLocal(value);
  }, [value]);

  return (
    <div className="tw:flex tw:items-center tw:gap-3">
      <Slider
        value={[local]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(values) => {
          draggingRef.current = true;
          const next = values[0] ?? local;
          setLocal(next);
        }}
        onValueCommit={(values) => {
          draggingRef.current = false;
          const next = round(values[0] ?? local, 4);
          setLocal(next);
          if (next !== value) onChange(next);
        }}
        aria-label="数值滑块"
      />
      <span className="tw:w-11 tw:shrink-0 tw:text-right tw:text-xs tw:font-medium tw:tabular-nums tw:text-muted-foreground">
        {format ? format(local) : String(local)}
      </span>
    </div>
  );
}
