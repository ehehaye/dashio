import { memo, type CSSProperties } from 'react';
import { getWidgetDefinition } from '@/data/widget-registry';
import type { BoardTheme, ChartType, Widget } from '@/types/dashboard';
import { BasicWidget } from './BasicWidget';
import { ChartWidget } from './ChartWidget';

interface WidgetViewProps {
  widget: Widget;
  boardTheme: BoardTheme;
}

/**
 * 画布中的单个部件视图：
 * 外层负责绝对定位与变换（供 React-Moveable 直接操作 DOM），
 * 内层负责背景、边框、圆角、内边距等容器样式。
 */
export const WidgetView = memo(function WidgetView({ widget, boardTheme }: WidgetViewProps) {
  const definition = getWidgetDefinition(widget.type);
  const { style } = widget;

  const wrapperStyle: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: widget.width,
    height: widget.height,
    transform: `translate(${widget.x}px, ${widget.y}px) rotate(${widget.rotation}deg)`,
    transformOrigin: 'center center',
    zIndex: widget.zIndex,
  };

  const frameStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    padding: `${style.padding.top}px ${style.padding.right}px ${style.padding.bottom}px ${style.padding.left}px`,
    backgroundColor: style.background === 'transparent' ? undefined : style.background,
    opacity: style.opacity,
    borderStyle: style.border.style === 'none' ? undefined : style.border.style,
    borderWidth: style.border.style === 'none' ? 0 : style.border.width,
    borderColor: style.border.color,
    borderRadius: style.border.radius,
    overflow: 'hidden',
  };

  return (
    <div
      className="dashio-widget"
      data-widget-id={widget.id}
      data-widget-type={widget.type}
      data-widget-name={widget.name}
      data-testid={`widget-${widget.id}`}
      style={wrapperStyle}
    >
      <div className="dashio-widget__frame" style={frameStyle}>
        {definition.isChart ? (
          <ChartWidget type={widget.type as ChartType} props={widget.props} boardTheme={boardTheme} />
        ) : (
          <BasicWidget type={widget.type} props={widget.props} />
        )}
      </div>
    </div>
  );
});
