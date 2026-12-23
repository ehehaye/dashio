import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type Ref,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import Moveable from 'react-moveable';

/** Moveable 实例通过 ref 暴露的刷新方法 */
interface MoveableHandle {
  updateRect: (type?: 'Start' | '' | 'End', isTarget?: boolean, isSetState?: boolean) => void;
}

/** react-moveable 的类组件泛型在 React 19 类型下推导为 never，这里收敛为显式 Props 类型 */
const MoveableBox = Moveable as unknown as ComponentType<MoveableProps & { ref?: Ref<MoveableHandle> }>;
import type {
  MoveableProps,
  OnClickGroup,
  OnDrag,
  OnDragGroup,
  OnDragGroupEnd,
  OnDragGroupStart,
  OnDragStart,
  OnResize,
  OnResizeEnd,
  OnResizeStart,
  OnRotate,
  OnRotateEnd,
  OnRotateStart,
} from 'react-moveable';
import { LockOutlined } from '@ant-design/icons';
import { useEditorStore } from '@/store/editor-store';
import type { BoardConfig, Widget } from '@/types/dashboard';

interface SelectionOverlayProps {
  boardRef: RefObject<HTMLDivElement | null>;
  /** 画布滚动容器：滚动时需同步 Moveable 控制框的屏幕坐标 */
  scrollContainerRef?: RefObject<HTMLElement | null>;
  board: BoardConfig;
  widgets: Widget[];
  zoom: number;
  /** 视口布局版本号：变化时重新挂载 Moveable，刷新屏幕坐标 */
  layoutVersion?: number;
}

interface ResizeFrame {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

/** 从 CSS transform 字符串中解析平移与旋转（DOMMatrix 不可用时回退） */
function parseTransform(
  transform: string | undefined | null,
  fallback: { x: number; y: number; rotation: number },
) {
  if (!transform) return fallback;
  try {
    const matrix = new DOMMatrixReadOnly(transform);
    const rotation = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    return { x: matrix.e, y: matrix.f, rotation };
  } catch {
    return fallback;
  }
}

/**
 * 选择与变换层：
 * - 基于 React-Moveable 实现拖拽、缩放、旋转与吸附
 * - 变换过程中直接修改目标 DOM 样式，结束时一次性提交到 store（保证流畅与单步撤销）
 * - 多选时支持整体拖拽，单选时支持缩放与旋转
 */
export function SelectionOverlay({
  boardRef,
  scrollContainerRef,
  board,
  widgets,
  zoom,
  layoutVersion = 0,
}: SelectionOverlayProps) {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const patchWidgetFrames = useEditorStore((state) => state.patchWidgetFrames);

  const [targets, setTargets] = useState<HTMLElement[]>([]);
  const [guidelines, setGuidelines] = useState<HTMLElement[]>([]);

  // 变换过程中的临时状态
  const startRef = useRef<Map<string, Widget>>(new Map());
  const dragFramesRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const resizeFrameRef = useRef<ResizeFrame | null>(null);
  const rotateRef = useRef<{ id: string; rotation: number } | null>(null);
  const elementsRef = useRef<HTMLElement[]>([]);
  const moveableRef = useRef<MoveableHandle | null>(null);

  const selectedWidgets = widgets.filter((widget) => selectedIds.includes(widget.id) && widget.visible);

  // 画布滚动后控制框仍在原地：滚动时通知 Moveable 重新计算目标屏幕坐标
  useEffect(() => {
    const container = scrollContainerRef?.current ?? window;
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        moveableRef.current?.updateRect();
      });
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef]);

  // 解析选中的可交互元素（排除锁定部件）
  useEffect(() => {
    const root = boardRef.current;
    if (!root) {
      setTargets((prev) => (prev.length === 0 ? prev : []));
      setGuidelines((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    const unlocked = new Set(
      widgets
        .filter((widget) => selectedIds.includes(widget.id) && widget.visible && !widget.locked)
        .map((widget) => widget.id),
    );
    const nextTargets: HTMLElement[] = [];
    selectedIds.forEach((id) => {
      if (!unlocked.has(id)) return;
      const element = root.querySelector<HTMLElement>(`[data-widget-id="${CSS.escape(id)}"]`);
      if (element) nextTargets.push(element);
    });
    elementsRef.current = nextTargets;
    setTargets((prev) =>
      prev.length === nextTargets.length && prev.every((element, index) => element === nextTargets[index])
        ? prev
        : nextTargets,
    );

    const targetSet = new Set(nextTargets);
    const nextGuidelines = Array.from(root.querySelectorAll<HTMLElement>('.dashio-widget')).filter(
      (element) => !targetSet.has(element),
    );
    setGuidelines((prev) =>
      prev.length === nextGuidelines.length &&
      prev.every((element, index) => element === nextGuidelines[index])
        ? prev
        : nextGuidelines,
    );
  }, [boardRef, selectedIds, widgets]);

  // 选中部件的几何签名：对齐、属性编辑、撤销重做等通过 store 更新坐标时，
  // Moveable 不会自动观测目标 transform 变化，需主动刷新控制框位置
  const selectedGeometryKey = selectedWidgets
    .map(
      (widget) => `${widget.id}:${widget.x},${widget.y},${widget.width},${widget.height},${widget.rotation}`,
    )
    .join('|');

  useLayoutEffect(() => {
    if (targets.length > 0) moveableRef.current?.updateRect();
  }, [selectedGeometryKey, targets, zoom, board.width, board.height, layoutVersion]);

  /** 记录变换开始时的部件快照 */
  const captureStart = (elements: HTMLElement[]) => {
    const current = useEditorStore.getState().project.widgets;
    const map = new Map<string, Widget>();
    elements.forEach((element) => {
      const id = element.dataset.widgetId;
      const widget = current.find((item) => item.id === id);
      if (id && widget) map.set(id, widget);
    });
    startRef.current = map;
    dragFramesRef.current = new Map();
  };

  const applyDrag = (events: Pick<OnDrag, 'target' | 'dist'>[]) => {
    events.forEach((event) => {
      const element = event.target as HTMLElement;
      const id = element?.dataset?.widgetId;
      const start = id ? startRef.current.get(id) : undefined;
      if (!id || !start) return;
      const x = start.x + (event.dist[0] ?? 0);
      const y = start.y + (event.dist[1] ?? 0);
      dragFramesRef.current.set(id, { x, y });
      element.style.transform = `translate(${x}px, ${y}px) rotate(${start.rotation}deg)`;
    });
  };

  const finishDrag = () => {
    const frames: Record<string, { x: number; y: number }> = {};
    dragFramesRef.current.forEach((frame, id) => {
      frames[id] = frame;
    });
    if (Object.keys(frames).length > 0) patchWidgetFrames(frames);
    // 下一帧以 store 中的规范值为准，清理临时内联样式
    const elements = elementsRef.current;
    requestAnimationFrame(() => {
      const latest = useEditorStore.getState().project.widgets;
      elements.forEach((element) => {
        const widget = latest.find((item) => item.id === element.dataset.widgetId);
        if (widget) {
          element.style.transform = `translate(${widget.x}px, ${widget.y}px) rotate(${widget.rotation}deg)`;
        }
      });
    });
    dragFramesRef.current = new Map();
    startRef.current = new Map();
  };

  const handleDragStart = (event: OnDragStart) => {
    captureStart([event.target as HTMLElement]);
  };

  const handleDragGroupStart = (event: OnDragGroupStart) => {
    captureStart(event.targets as HTMLElement[]);
  };

  const handleDrag = (event: OnDrag) => applyDrag([event]);
  const handleDragGroup = (event: OnDragGroup) => applyDrag(event.events);

  const handleResizeStart = (event: OnResizeStart) => {
    captureStart([event.target as HTMLElement]);
    resizeFrameRef.current = null;
  };

  const handleResize = (event: OnResize) => {
    const element = event.target as HTMLElement;
    const id = element?.dataset?.widgetId;
    const start = id ? startRef.current.get(id) : undefined;
    if (!id || !start) return;
    const width = Math.max(1, event.width);
    const height = Math.max(1, event.height);
    const parsed = parseTransform(event.drag?.transform, {
      x: start.x + (event.drag?.translate?.[0] ?? 0),
      y: start.y + (event.drag?.translate?.[1] ?? 0),
      rotation: start.rotation,
    });
    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
    if (event.drag?.transform) element.style.transform = event.drag.transform;
    else element.style.transform = `translate(${parsed.x}px, ${parsed.y}px) rotate(${start.rotation}deg)`;
    resizeFrameRef.current = {
      id,
      x: parsed.x,
      y: parsed.y,
      width,
      height,
      rotation: parsed.rotation,
    };
  };

  const handleResizeEnd = (event: OnResizeEnd) => {
    const element = event.target as HTMLElement;
    const id = element?.dataset?.widgetId;
    const start = id ? startRef.current.get(id) : undefined;
    if (!id || !start) return;
    const frame = resizeFrameRef.current;
    const width = Math.max(1, frame?.width ?? start.width);
    const height = Math.max(1, frame?.height ?? start.height);
    patchWidgetFrames({
      [id]: {
        x: frame?.x ?? start.x,
        y: frame?.y ?? start.y,
        width,
        height,
        rotation: frame?.rotation ?? start.rotation,
      },
    });
    requestAnimationFrame(() => {
      const latest = useEditorStore.getState().project.widgets.find((item) => item.id === id);
      if (latest && element) {
        element.style.width = `${latest.width}px`;
        element.style.height = `${latest.height}px`;
        element.style.transform = `translate(${latest.x}px, ${latest.y}px) rotate(${latest.rotation}deg)`;
      }
    });
    resizeFrameRef.current = null;
    startRef.current = new Map();
  };

  const handleRotateStart = (event: OnRotateStart) => {
    captureStart([event.target as HTMLElement]);
    const element = event.target as HTMLElement;
    const id = element?.dataset?.widgetId;
    const start = id ? startRef.current.get(id) : undefined;
    if (id && start) rotateRef.current = { id, rotation: start.rotation };
  };

  const handleRotate = (event: OnRotate) => {
    const element = event.target as HTMLElement;
    const id = element?.dataset?.widgetId;
    const start = id ? startRef.current.get(id) : undefined;
    if (!id || !start) return;
    const rotation = start.rotation + event.rotate;
    rotateRef.current = { id, rotation };
    element.style.transform = `translate(${start.x}px, ${start.y}px) rotate(${rotation}deg)`;
  };

  const handleRotateEnd = () => {
    const current = rotateRef.current;
    if (current) patchWidgetFrames({ [current.id]: { rotation: current.rotation } });
    const elements = elementsRef.current;
    requestAnimationFrame(() => {
      const latest = useEditorStore.getState().project.widgets;
      elements.forEach((element) => {
        const widget = latest.find((item) => item.id === element.dataset.widgetId);
        if (widget) {
          element.style.transform = `translate(${widget.x}px, ${widget.y}px) rotate(${widget.rotation}deg)`;
        }
      });
    });
    rotateRef.current = null;
    startRef.current = new Map();
  };

  const canTransform = targets.length > 0;

  return (
    <>
      {/* 选中描边环：所有选中项（含锁定项）高亮 */}
      <div className="tw:pointer-events-none tw:absolute tw:inset-0 tw:z-[9000]">
        {selectedWidgets.map((widget) => (
          <div
            key={widget.id}
            data-testid={`selection-ring-${widget.id}`}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: widget.width,
              height: widget.height,
              transform: `translate(${widget.x}px, ${widget.y}px) rotate(${widget.rotation}deg)`,
              transformOrigin: 'center center',
              border: widget.locked ? '1.5px dashed var(--primary)' : '1.5px solid var(--primary)',
              borderRadius: 4,
              boxShadow: '0 0 0 1px color-mix(in srgb, var(--primary) 22%, transparent)',
            }}
          >
            {widget.locked && (
              <span className="tw:absolute tw:-top-2 tw:-right-2 tw:flex tw:h-4 tw:w-4 tw:items-center tw:justify-center tw:rounded-full tw:bg-primary tw:text-[9px] tw:text-white">
                <LockOutlined />
              </span>
            )}
          </div>
        ))}
      </div>

      {createPortal(
        <MoveableBox
          ref={moveableRef}
          key={`${zoom}:${board.width}:${board.height}:${layoutVersion}`}
          target={canTransform ? targets : undefined}
          draggable={canTransform}
          resizable={canTransform && targets.length === 1}
          rotatable={canTransform && targets.length === 1}
          origin={false}
          edge={false}
          keepRatio={false}
          className="dashio-moveable"
          bounds={{ left: 0, top: 0, right: board.width, bottom: board.height }}
          snappable={canTransform}
          snapGap
          snapThreshold={8}
          isDisplaySnapDigit
          elementGuidelines={guidelines}
          snapDirections={{ top: true, left: true, bottom: true, right: true, center: true, middle: true }}
          elementSnapDirections={{
            top: true,
            left: true,
            bottom: true,
            right: true,
            center: true,
            middle: true,
          }}
          onClickGroup={(event: OnClickGroup) => {
            // 多选组内点击某个部件（非拖拽）时收敛为单选，并切回配置面板
            if (event.isDouble) return;
            const clicked = event.targets?.[event.targetIndex] as HTMLElement | undefined;
            const id = clicked?.dataset?.widgetId;
            if (!id) return;
            const state = useEditorStore.getState();
            state.select(id);
            if (state.inspectorView !== 'design') state.setInspectorView('design');
          }}
          onDragStart={handleDragStart}
          onDrag={handleDrag}
          onDragEnd={finishDrag}
          onDragGroupStart={handleDragGroupStart}
          onDragGroup={handleDragGroup}
          onDragGroupEnd={(_event: OnDragGroupEnd) => finishDrag()}
          onResizeStart={handleResizeStart}
          onResize={handleResize}
          onResizeEnd={handleResizeEnd}
          onRotateStart={handleRotateStart}
          onRotate={handleRotate}
          onRotateEnd={(_event: OnRotateEnd) => handleRotateEnd()}
        />,
        document.body,
      )}
    </>
  );
}
