import { AppstoreAddOutlined } from '@ant-design/icons';
import { useResizeObserver } from '@reactuses/core';
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { WIDGET_DRAG_MIME } from '@/lib/constants';
import { clamp } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { isWidgetType } from '@/data/widget-registry';
import { MAX_ZOOM, MIN_ZOOM } from '@/lib/constants';
import { BoardFrame } from './BoardFrame';
import { SelectionOverlay } from './SelectionOverlay';
import { WidgetView } from './WidgetView';

const FIT_PADDING = 56;

interface Marquee {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  additive: boolean;
}

/** 居中工作区：画板缩放、框选、拖放添加与选择变换 */
export function CanvasWorkspace() {
  const board = useEditorStore((state) => state.project.board);
  const widgets = useEditorStore((state) => state.project.widgets);
  const zoom = useEditorStore((state) => state.zoom);
  const zoomMode = useEditorStore((state) => state.zoomMode);
  const showGrid = useEditorStore((state) => state.showGrid);
  const applyFitZoom = useEditorStore((state) => state.applyFitZoom);
  const addWidget = useEditorStore((state) => state.addWidget);
  const hoveredWidgetId = useEditorStore((state) => state.hoveredWidgetId);

  const viewportRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<Marquee | null>(null);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  const [layoutVersion, setLayoutVersion] = useState(0);

  const computeFitZoom = useCallback(() => {
    const element = viewportRef.current;
    if (!element) return;
    const availableWidth = element.clientWidth - FIT_PADDING * 2;
    const availableHeight = element.clientHeight - FIT_PADDING * 2;
    if (availableWidth <= 0 || availableHeight <= 0) return;
    const next = clamp(
      Math.min(availableWidth / board.width, availableHeight / board.height),
      MIN_ZOOM,
      MAX_ZOOM,
    );
    applyFitZoom(next);
  }, [applyFitZoom, board.height, board.width]);

  // 初次布局、切换回“适应”模式或画板尺寸变化时重新计算适应比例
  useLayoutEffect(() => {
    if (zoomMode === 'fit') computeFitZoom();
  }, [zoomMode, computeFitZoom]);

  // 视口尺寸变化时，仅在适应模式下自动重新适配
  useResizeObserver(viewportRef as RefObject<HTMLElement>, () => {
    if (useEditorStore.getState().zoomMode === 'fit') computeFitZoom();
    setLayoutVersion((version) => version + 1);
  });

  const visibleWidgets = useMemo(() => widgets.filter((widget) => widget.visible), [widgets]);
  const hoveredWidget = useMemo(
    () =>
      hoveredWidgetId ? widgets.find((widget) => widget.id === hoveredWidgetId && widget.visible) : undefined,
    [hoveredWidgetId, widgets],
  );

  /** 客户端坐标 → 画板坐标 */
  const toBoardPoint = useCallback(
    (clientX: number, clientY: number) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
      return {
        x: clamp(((clientX - rect.left) / rect.width) * board.width, 0, board.width),
        y: clamp(((clientY - rect.top) / rect.height) * board.height, 0, board.height),
      };
    },
    [board.height, board.width],
  );

  /** 在画板按下：点选部件，或从空白处开始框选 */
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('.moveable-control-box')) return;

    // 点击部件：更新选择（Shift 追加 / 取消）
    const widgetElement = target.closest<HTMLElement>('[data-widget-id]');
    if (widgetElement) {
      const id = widgetElement.dataset.widgetId;
      if (!id) return;
      const state = useEditorStore.getState();
      if (event.shiftKey) {
        state.toggleSelection(id);
      } else if (!state.selectedIds.includes(id)) {
        state.select(id);
      }
      if (state.inspectorView !== 'design') state.setInspectorView('design');
      return;
    }

    if (event.target !== event.currentTarget) return;
    const point = toBoardPoint(event.clientX, event.clientY);
    const next: Marquee = {
      x0: point.x,
      y0: point.y,
      x1: point.x,
      y1: point.y,
      additive: event.shiftKey,
    };
    marqueeRef.current = next;
    setMarquee(next);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 某些环境不支持指针捕获，忽略即可
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = marqueeRef.current;
    if (!current) return;
    const point = toBoardPoint(event.clientX, event.clientY);
    const next: Marquee = { ...current, x1: point.x, y1: point.y };
    marqueeRef.current = next;
    setMarquee(next);
  };

  const finishMarquee = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = marqueeRef.current;
    if (!current) return;
    marqueeRef.current = null;
    setMarquee(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // 忽略释放失败
    }
    const width = Math.abs(current.x1 - current.x0);
    const height = Math.abs(current.y1 - current.y0);
    const state = useEditorStore.getState();
    if (width < 4 && height < 4) {
      if (!current.additive) state.clearSelection();
      return;
    }
    const left = Math.min(current.x0, current.x1);
    const right = Math.max(current.x0, current.x1);
    const top = Math.min(current.y0, current.y1);
    const bottom = Math.max(current.y0, current.y1);
    const hits = state.project.widgets
      .filter(
        (widget) =>
          widget.visible &&
          !widget.locked &&
          widget.x < right &&
          widget.x + widget.width > left &&
          widget.y < bottom &&
          widget.y + widget.height > top,
      )
      .map((widget) => widget.id);
    if (current.additive) {
      state.setSelection([...state.selectedIds, ...hits]);
    } else {
      state.setSelection(hits);
    }
  };

  const handlePointerCancel = () => {
    marqueeRef.current = null;
    setMarquee(null);
  };

  /** 从组件库拖拽释放：在落点创建部件 */
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes(WIDGET_DRAG_MIME)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const type = event.dataTransfer.getData(WIDGET_DRAG_MIME);
    if (!type || !isWidgetType(type)) return;
    event.preventDefault();
    const point = toBoardPoint(event.clientX, event.clientY);
    addWidget(type, point);
  };

  const scaledWidth = board.width * zoom;
  const scaledHeight = board.height * zoom;
  const marqueeRect = marquee
    ? {
        left: Math.min(marquee.x0, marquee.x1),
        top: Math.min(marquee.y0, marquee.y1),
        width: Math.abs(marquee.x1 - marquee.x0),
        height: Math.abs(marquee.y1 - marquee.y0),
      }
    : null;

  return (
    <div data-tour="canvas" className="tw:relative tw:flex tw:min-h-0 tw:min-w-0 tw:flex-1">
      <div
        ref={viewportRef}
        data-testid="canvas-viewport"
        // 需保持 relative 定位：Moveable 计算目标坐标时依赖 offsetParent 链，静态定位的滚动容器会被跳过导致滚动不同步
        className={`workspace-surface thin-scrollbar tw:relative tw:h-full tw:w-full tw:overflow-auto ${showGrid ? '' : 'workspace-surface--plain'}`}
      >
        <div
          className="tw:flex tw:items-center tw:justify-center"
          style={{
            width: scaledWidth + FIT_PADDING * 2,
            minWidth: '100%',
            height: scaledHeight + FIT_PADDING * 2,
            minHeight: '100%',
          }}
        >
          <div className="tw:shrink-0" style={{ width: scaledWidth, height: scaledHeight }}>
            <div
              className="dashio-editor"
              style={{
                width: board.width,
                height: board.height,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
              }}
            >
              <BoardFrame
                ref={boardRef}
                board={board}
                className="tw:rounded-[2px] tw:shadow-[0_24px_70px_-24px_rgba(15,23,42,0.45)] tw:ring-1 tw:ring-slate-900/[0.06] tw:dark:ring-white/10"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishMarquee}
                onPointerCancel={handlePointerCancel}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                {showGrid && <div className="board-grid-overlay tw:absolute tw:inset-0 tw:z-0" />}

                {visibleWidgets.map((widget) => (
                  <WidgetView key={widget.id} widget={widget} boardTheme={board.theme} />
                ))}

                {/* 图层列表悬停时在画布上以虚线框 + 名称标签标注对应部件 */}
                {hoveredWidget && (
                  <div
                    data-testid="layer-hover-highlight"
                    className="tw:pointer-events-none tw:absolute tw:inset-0 tw:z-[9200]"
                  >
                    <div
                      data-testid={`hover-highlight-${hoveredWidget.id}`}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: hoveredWidget.width,
                        height: hoveredWidget.height,
                        transform: `translate(${hoveredWidget.x}px, ${hoveredWidget.y}px) rotate(${hoveredWidget.rotation}deg)`,
                        transformOrigin: 'center center',
                        border: '2px dashed var(--primary)',
                        borderRadius: 4,
                        backgroundColor: 'color-mix(in srgb, var(--primary) 8%, transparent)',
                        boxShadow: '0 0 0 1px color-mix(in srgb, var(--primary) 22%, transparent)',
                      }}
                    >
                      <span
                        className="tw:absolute tw:top-1.5 tw:left-1.5 tw:inline-flex tw:max-w-[calc(100%-12px)] tw:items-center tw:truncate tw:rounded-md tw:bg-primary tw:px-2 tw:py-1 tw:text-[13px] tw:font-medium tw:leading-none tw:text-primary-foreground tw:shadow-sm"
                        style={{ transform: `scale(${1 / zoom})`, transformOrigin: 'top left' }}
                      >
                        {hoveredWidget.name}
                      </span>
                    </div>
                  </div>
                )}

                {widgets.length === 0 && (
                  <div
                    className="tw:pointer-events-none tw:absolute tw:inset-0 tw:z-0 tw:flex tw:flex-col tw:items-center tw:justify-center tw:gap-6 tw:text-center"
                    style={{ color: 'var(--muted-foreground)' }}
                  >
                    <div className="tw:flex tw:h-[112px] tw:w-[112px] tw:items-center tw:justify-center tw:rounded-[32px] tw:border tw:border-dashed tw:border-border tw:bg-secondary/60">
                      <AppstoreAddOutlined className="tw:text-[52px] tw:opacity-60" />
                    </div>
                    <div className="tw:flex tw:flex-col tw:gap-2">
                      <div className="tw:text-[30px] tw:font-semibold" style={{ color: 'var(--foreground)' }}>
                        从组件库开始设计
                      </div>
                      <div className="tw:text-[19px]">点击或拖拽左侧组件到画板，自由组合你的数据故事</div>
                    </div>
                  </div>
                )}

                {marqueeRect && (
                  <div
                    data-testid="marquee"
                    className="tw:pointer-events-none tw:absolute tw:z-[9500] tw:rounded-[4px] tw:border-[1.5px] tw:border-primary tw:bg-primary/10"
                    style={marqueeRect}
                  />
                )}

                <SelectionOverlay
                  boardRef={boardRef}
                  scrollContainerRef={viewportRef}
                  board={board}
                  widgets={widgets}
                  zoom={zoom}
                  layoutVersion={layoutVersion}
                />
              </BoardFrame>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
