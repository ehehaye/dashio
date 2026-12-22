import {
  BorderOutlined,
  ExpandOutlined,
  MinusOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { Slider } from '@/components/ui/slider';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { MAX_ZOOM, MIN_ZOOM } from '@/lib/constants';
import { cn, formatZoom } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { HistoryActionIcon } from './HistoryActionIcon';

const pillButton =
  'tw:inline-flex tw:h-7 tw:min-w-7 tw:items-center tw:justify-center tw:gap-1 tw:whitespace-nowrap tw:rounded-lg tw:px-2 tw:text-xs tw:font-medium tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40';

/** 底部悬浮状态栏：撤销重做、缩放控制、网格开关、部件统计与帮助入口 */
export function StatusBar() {
  const zoom = useEditorStore((state) => state.zoom);
  const zoomMode = useEditorStore((state) => state.zoomMode);
  const showGrid = useEditorStore((state) => state.showGrid);
  const total = useEditorStore((state) => state.project.widgets.length);
  const selectedCount = useEditorStore((state) => state.selectedIds.length);
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const setZoom = useEditorStore((state) => state.setZoom);
  const zoomBy = useEditorStore((state) => state.zoomBy);
  const toggleGrid = useEditorStore((state) => state.toggleGrid);
  const setHelpOpen = useEditorStore((state) => state.setHelpOpen);

  return (
    <div
      data-tour="statusbar"
      data-testid="statusbar"
      className="tw:absolute tw:bottom-4 tw:left-1/2 tw:z-30 tw:flex tw:-translate-x-1/2 tw:items-center tw:gap-1 tw:rounded-2xl tw:border tw:border-border tw:bg-panel/95 tw:px-2 tw:py-1.5 tw:shadow-[var(--shadow-float)] tw:backdrop-blur-xl"
      role="toolbar"
      aria-label="画布状态与缩放"
    >
      <SimpleTooltip content="撤销（⌘/Ctrl + Z）">
        <button
          type="button"
          aria-label="撤销"
          data-testid="undo-button"
          disabled={!canUndo}
          onClick={undo}
          className={cn(
            pillButton,
            'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground tw:disabled:pointer-events-none tw:disabled:opacity-35',
          )}
        >
          <HistoryActionIcon action="undo" className="tw:text-[15px]" />
        </button>
      </SimpleTooltip>

      <SimpleTooltip content="重做（⇧ + ⌘/Ctrl + Z）">
        <button
          type="button"
          aria-label="重做"
          data-testid="redo-button"
          disabled={!canRedo}
          onClick={redo}
          className={cn(
            pillButton,
            'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground tw:disabled:pointer-events-none tw:disabled:opacity-35',
          )}
        >
          <HistoryActionIcon action="redo" className="tw:text-[15px]" />
        </button>
      </SimpleTooltip>

      <div className="tw:mx-1 tw:h-4 tw:w-px tw:bg-border" />

      <SimpleTooltip content="缩小（⌘/Ctrl + -）">
        <button
          type="button"
          aria-label="缩小"
          onClick={() => zoomBy(-0.1)}
          className={cn(
            pillButton,
            'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
          )}
        >
          <MinusOutlined className="tw:text-[11px]" />
        </button>
      </SimpleTooltip>

      <div className="tw:mx-1 tw:w-24">
        <Slider
          value={[zoom]}
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          aria-label="缩放比例"
          onValueChange={(values) => setZoom(values[0] ?? zoom, 'manual')}
        />
      </div>

      <SimpleTooltip content="放大（⌘/Ctrl + +）">
        <button
          type="button"
          aria-label="放大"
          onClick={() => zoomBy(0.1)}
          className={cn(
            pillButton,
            'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
          )}
        >
          <PlusOutlined className="tw:text-[11px]" />
        </button>
      </SimpleTooltip>

      <span
        data-testid="zoom-value"
        className="tw:w-11 tw:text-center tw:text-xs tw:font-semibold tw:tabular-nums tw:text-foreground"
      >
        {formatZoom(zoom)}
      </span>

      <div className="tw:mx-1 tw:h-4 tw:w-px tw:bg-border" />

      <SimpleTooltip content="适应窗口（Shift + 1）">
        <button
          type="button"
          aria-label="适应窗口"
          onClick={() => setZoom(zoom, 'fit')}
          className={cn(
            pillButton,
            zoomMode === 'fit'
              ? 'tw:bg-primary tw:text-primary-foreground tw:shadow-sm'
              : 'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
          )}
        >
          <ExpandOutlined className="tw:text-[11px]" />
          适应
        </button>
      </SimpleTooltip>

      <button
        type="button"
        aria-label="缩放到 100%"
        onClick={() => setZoom(1, 'manual')}
        className={cn(pillButton, 'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground')}
      >
        100%
      </button>
      <button
        type="button"
        aria-label="缩放到 50%"
        onClick={() => setZoom(0.5, 'manual')}
        className={cn(
          pillButton,
          'tw:hidden tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground tw:xl:inline-flex',
        )}
      >
        50%
      </button>

      <div className="tw:mx-1 tw:h-4 tw:w-px tw:bg-border" />

      <SimpleTooltip content="显示 / 隐藏画板网格（Shift + G）">
        <button
          type="button"
          aria-label="切换网格"
          aria-pressed={showGrid}
          onClick={toggleGrid}
          className={cn(
            pillButton,
            showGrid
              ? 'tw:bg-accent tw:text-accent-foreground'
              : 'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
          )}
        >
          <BorderOutlined className="tw:text-[12px]" />
          <span className="tw:hidden tw:lg:inline">网格</span>
        </button>
      </SimpleTooltip>

      <div className="tw:mx-1 tw:h-4 tw:w-px tw:bg-border" />

      <div
        data-testid="widget-count"
        className="tw:flex tw:h-7 tw:min-w-[76px] tw:shrink-0 tw:items-center tw:gap-1.5 tw:whitespace-nowrap tw:px-2 tw:text-xs tw:font-medium tw:text-muted-foreground"
      >
        <span className="tw:inline-flex tw:items-center tw:gap-1 tw:whitespace-nowrap">
          部件 <span className="tw:font-semibold tw:text-foreground">{total}</span>
        </span>
        {selectedCount > 0 && (
          <span className="tw:whitespace-nowrap tw:rounded-full tw:bg-primary/10 tw:px-1.5 tw:py-0.5 tw:text-[10px] tw:font-semibold tw:text-primary">
            已选 {selectedCount}
          </span>
        )}
      </div>

      <div className="tw:mx-1 tw:h-4 tw:w-px tw:bg-border" />

      <SimpleTooltip content="快捷键与帮助">
        <button
          type="button"
          aria-label="快捷键与帮助"
          onClick={() => setHelpOpen(true)}
          className={cn(
            pillButton,
            'tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
          )}
        >
          <QuestionCircleOutlined className="tw:text-[13px]" />
        </button>
      </SimpleTooltip>
    </div>
  );
}
