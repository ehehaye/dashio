import { useId } from 'react';
import { SimpleSelect } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { PropField } from '@/types/dashboard';
import { toFiniteNumber } from '@/lib/utils';
import { ColorField, CommitInput, CommitTextarea, FieldRow, NumberField, SliderField } from './FieldControls';

const COLOR_KEYS = new Set(['color', 'fill', 'borderColor', 'backgroundColor']);

/** 依据属性 Schema 渲染对应控件（标题/副标题/主题等通用配置不含在内） */
export function PropFieldControl({
  field,
  value,
  onChange,
  disabled,
}: {
  field: PropField;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
}) {
  const id = useId();

  // 颜色类字段统一使用取色器
  if (COLOR_KEYS.has(field.key) && (field.type === 'text' || field.type === 'select')) {
    return (
      <FieldRow label={field.label} htmlFor={id} hint={field.help}>
        <ColorField
          id={id}
          disabled={disabled}
          value={typeof value === 'string' ? value : '#000000'}
          onChange={(next) => onChange(next)}
        />
      </FieldRow>
    );
  }

  switch (field.type) {
    case 'switch':
      return (
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:py-0.5">
          <div className="tw:min-w-0">
            <div className="tw:text-xs tw:font-medium tw:text-muted-foreground">{field.label}</div>
            {field.help && (
              <p className="tw:mt-0.5 tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground/80">
                {field.help}
              </p>
            )}
          </div>
          <Switch
            aria-label={field.label}
            checked={value === true}
            disabled={disabled}
            onCheckedChange={(checked) => onChange(checked)}
          />
        </div>
      );
    case 'select':
      return (
        <FieldRow label={field.label} htmlFor={id} hint={field.help}>
          <SimpleSelect
            id={id}
            disabled={disabled}
            value={String(value ?? field.options?.[0]?.value ?? '')}
            options={field.options ?? []}
            onValueChange={(next) => onChange(next)}
          />
        </FieldRow>
      );
    case 'number':
      return (
        <FieldRow label={field.label} htmlFor={id} hint={field.help}>
          <NumberField
            id={id}
            disabled={disabled}
            value={toFiniteNumber(value, field.min ?? 0)}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            precision={(field.step ?? 1) < 1 ? 2 : 0}
            onChange={(next) => onChange(next)}
          />
        </FieldRow>
      );
    case 'slider': {
      const min = field.min ?? 0;
      const max = field.max ?? 1;
      const step = field.step ?? 0.01;
      const current = toFiniteNumber(value, min);
      return (
        <FieldRow label={field.label} hint={field.help}>
          <SliderField
            value={current}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            format={(next) => (max <= 1 ? `${Math.round(next * 100)}%` : next.toFixed(1))}
            onChange={(next) => onChange(next)}
          />
        </FieldRow>
      );
    }
    case 'textarea':
      return (
        <FieldRow label={field.label} htmlFor={id} hint={field.help}>
          <CommitTextarea
            id={id}
            disabled={disabled}
            value={typeof value === 'string' ? value : ''}
            placeholder={field.placeholder}
            minHeight={96}
            onCommit={(next) => onChange(next)}
          />
        </FieldRow>
      );
    case 'text':
    default:
      return (
        <FieldRow label={field.label} htmlFor={id} hint={field.help}>
          <CommitInput
            id={id}
            disabled={disabled}
            value={typeof value === 'string' ? value : ''}
            placeholder={field.placeholder}
            onCommit={(next) => onChange(next)}
          />
        </FieldRow>
      );
  }
}
