import {
  BarChartOutlined,
  BulbOutlined,
  CloudOutlined,
  DashboardOutlined,
  ExperimentOutlined,
  FireOutlined,
  GlobalOutlined,
  LineChartOutlined,
  PieChartOutlined,
  PictureOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  StarOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { memo, useState, type CSSProperties, type ComponentType } from 'react';
import { formatDateTime, useNow } from '@/hooks/useNow';
import { cn, toFiniteNumber } from '@/lib/utils';

/** 图标部件可选图标集合 */
const ICON_MAP: Record<string, ComponentType<{ className?: string; style?: CSSProperties }>> = {
  BarChartOutlined,
  LineChartOutlined,
  PieChartOutlined,
  DashboardOutlined,
  RocketOutlined,
  ThunderboltOutlined,
  StarOutlined,
  TrophyOutlined,
  FireOutlined,
  BulbOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  CloudOutlined,
  GlobalOutlined,
  ExperimentOutlined,
};

function textProp(props: Record<string, unknown>, key: string, fallback = ''): string {
  const value = props[key];
  return typeof value === 'string' ? value : fallback;
}

function numberProp(props: Record<string, unknown>, key: string, fallback: number): number {
  return toFiniteNumber(props[key], fallback);
}

const FULL_SIZE: CSSProperties = { width: '100%', height: '100%' };

/** 实时时钟部件 */
function DateTimeWidget({ props }: { props: Record<string, unknown> }) {
  const live = props.live !== false;
  const now = useNow(live);
  const format = textProp(props, 'format', 'full');
  const prefix = textProp(props, 'prefix');
  return (
    <div
      data-testid="datetime-value"
      className="tw:flex tw:h-full tw:w-full tw:items-center tw:whitespace-nowrap"
      style={{
        fontSize: numberProp(props, 'fontSize', 28),
        fontWeight: numberProp(props, 'fontWeight', 600),
        color: textProp(props, 'color', '#1f2430'),
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: '-0.01em',
      }}
    >
      <span className="tw:truncate">
        {prefix}
        {formatDateTime(now, format)}
      </span>
    </div>
  );
}

/** 图片部件：加载失败时展示占位提示 */
function ImageWidget({ props }: { props: Record<string, unknown> }) {
  const src = textProp(props, 'src');
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src;
  const fit = textProp(props, 'fit', 'cover');
  const objectFit: CSSProperties['objectFit'] =
    fit === 'contain' ? 'contain' : fit === 'fill' ? 'fill' : 'cover';

  if (failed) {
    return (
      <div className="tw:flex tw:h-full tw:w-full tw:flex-col tw:items-center tw:justify-center tw:gap-2 tw:rounded-[inherit] tw:border tw:border-dashed tw:border-border tw:bg-secondary/50 tw:text-muted-foreground">
        <PictureOutlined className="tw:text-2xl tw:opacity-60" />
        <span className="tw:text-xs">{src ? '图片加载失败，请检查地址' : '在右侧属性中设置或上传图片'}</span>
      </div>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={textProp(props, 'alt', '图片')}
      draggable={false}
      onError={() => setFailedSrc(src)}
      className="tw:block tw:h-full tw:w-full tw:select-none tw:rounded-[inherit]"
      style={{ objectFit }}
    />
  );
}

/** 基础图形部件渲染器 */
export const BasicWidget = memo(function BasicWidget({
  type,
  props,
}: {
  type: string;
  props: Record<string, unknown>;
}) {
  switch (type) {
    case 'text': {
      const align = textProp(props, 'align', 'left');
      return (
        <div
          data-testid="text-widget"
          className="widget-text tw:h-full tw:w-full tw:overflow-hidden"
          style={{
            fontSize: numberProp(props, 'fontSize', 28),
            fontWeight: numberProp(props, 'fontWeight', 600),
            color: textProp(props, 'color', '#1f2430'),
            textAlign: align === 'center' ? 'center' : align === 'right' ? 'right' : 'left',
            lineHeight: numberProp(props, 'lineHeight', 1.4),
          }}
        >
          {textProp(props, 'content')}
        </div>
      );
    }
    case 'rect': {
      const borderWidth = numberProp(props, 'borderWidth', 0);
      return (
        <div
          className="tw:h-full tw:w-full"
          style={{
            backgroundColor: textProp(props, 'fill', '#3b5bff'),
            borderRadius: numberProp(props, 'radius', 16),
            border:
              borderWidth > 0
                ? `${borderWidth}px solid ${textProp(props, 'borderColor', '#1f2430')}`
                : undefined,
            boxSizing: 'border-box',
          }}
        />
      );
    }
    case 'circle': {
      const borderWidth = numberProp(props, 'borderWidth', 0);
      return (
        <div
          className="tw:h-full tw:w-full tw:rounded-full"
          style={{
            backgroundColor: textProp(props, 'fill', '#ff6b4a'),
            border:
              borderWidth > 0
                ? `${borderWidth}px solid ${textProp(props, 'borderColor', '#1f2430')}`
                : undefined,
            boxSizing: 'border-box',
          }}
        />
      );
    }
    case 'triangle': {
      const borderWidth = numberProp(props, 'borderWidth', 0);
      const stroke = textProp(props, 'borderColor', '#1f2430');
      return (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="tw:block tw:h-full tw:w-full tw:overflow-visible"
        >
          <polygon
            points="50,2 98,98 2,98"
            fill={textProp(props, 'fill', '#f5b83d')}
            stroke={borderWidth > 0 ? stroke : 'none'}
            strokeWidth={borderWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }
    case 'image':
      return <ImageWidget props={props} />;
    case 'datetime':
      return <DateTimeWidget props={props} />;
    case 'icon': {
      const Icon = ICON_MAP[textProp(props, 'name', 'BarChartOutlined')] ?? BarChartOutlined;
      const spin = props.spin === true;
      return (
        <div className="tw:flex tw:h-full tw:w-full tw:items-center tw:justify-center">
          <Icon
            className={cn(spin && 'animate-dashio-spin', 'tw:leading-none')}
            style={{ fontSize: numberProp(props, 'size', 64), color: textProp(props, 'color', '#3b5bff') }}
          />
        </div>
      );
    }
    default:
      return (
        <div
          className="tw:flex tw:h-full tw:w-full tw:items-center tw:justify-center tw:rounded-lg tw:bg-secondary tw:text-xs tw:text-muted-foreground"
          style={FULL_SIZE}
        >
          未知元素
        </div>
      );
  }
});
