import { create } from 'zustand';
import { getWidgetDefinition } from '@/data/widget-registry';
import { createDefaultProject } from '@/data/templates';
import { createWidget, loadStoredProject, mergeWidget, nextZIndex, pushHistory } from '@/lib/factories';
import { MAX_ZOOM, MIN_WIDGET_SIZE, MIN_ZOOM } from '@/lib/constants';
import { clamp, createId, deepClone, round } from '@/lib/utils';
import type {
  BoardConfig,
  DesignTab,
  InspectorView,
  Padding,
  Project,
  Widget,
  WidgetBorder,
  WidgetStyle,
  WidgetType,
  ZoomMode,
} from '@/types/dashboard';

/** 部件补丁：允许对 style 做局部深合并 */
export interface WidgetPatch extends Partial<Omit<Widget, 'style' | 'props' | 'id' | 'type'>> {
  props?: Record<string, unknown>;
  style?: Partial<Omit<WidgetStyle, 'border' | 'padding'>> & {
    border?: Partial<WidgetBorder>;
    padding?: Partial<Padding>;
  };
}

export type AlignMode =
  'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom' | 'hdistribute' | 'vdistribute';

export interface EditorState {
  project: Project;
  past: Project[];
  future: Project[];
  selectedIds: string[];
  /** 图层列表当前悬停的部件 id（仅用于画布临时标注，不进入历史） */
  hoveredWidgetId: string | null;
  /** 画布缩放比例（0.1 ~ 2） */
  zoom: number;
  zoomMode: ZoomMode;
  showGrid: boolean;
  inspectorView: InspectorView;
  designTab: DesignTab;
  previewOpen: boolean;
  templateOpen: boolean;
  helpOpen: boolean;

  // 工程级操作
  renameProject: (name: string) => void;
  updateBoard: (patch: Partial<BoardConfig>) => void;
  applyTemplate: (project: Project) => void;
  importProject: (project: Project) => void;
  clearBoard: () => void;

  // 部件操作
  addWidget: (type: WidgetType, point?: { x: number; y: number }) => string;
  removeWidgets: (ids: string[]) => void;
  removeSelected: () => void;
  duplicateSelected: () => void;
  patchWidget: (id: string, patch: WidgetPatch) => void;
  patchWidgets: (ids: string[], patch: WidgetPatch) => void;
  patchWidgetProps: (id: string, props: Record<string, unknown>) => void;
  patchWidgetStyle: (id: string, style: WidgetPatch['style']) => void;
  /** 一次性提交多个部件的几何变更（拖拽 / 缩放 / 旋转结束时调用，仅产生一条历史） */
  patchWidgetFrames: (
    frames: Record<string, Partial<Pick<Widget, 'x' | 'y' | 'width' | 'height' | 'rotation'>>>,
  ) => void;
  moveWidgetsBy: (ids: string[], dx: number, dy: number) => void;
  alignSelected: (mode: AlignMode) => void;

  // 层级排序
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  /** 将部件移动到排序数组（按 zIndex 升序）的目标下标 */
  moveLayer: (id: string, targetIndex: number) => void;

  // 选择
  select: (id: string | null, additive?: boolean) => void;
  setSelection: (ids: string[]) => void;
  toggleSelection: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setHoveredWidgetId: (id: string | null) => void;

  // 历史
  undo: () => void;
  redo: () => void;

  // 视图
  setZoom: (zoom: number, mode?: ZoomMode) => void;
  applyFitZoom: (zoom: number) => void;
  zoomBy: (delta: number) => void;
  toggleGrid: () => void;
  setInspectorView: (view: InspectorView) => void;
  setDesignTab: (tab: DesignTab) => void;
  setPreviewOpen: (open: boolean) => void;
  setTemplateOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
}

/** 排序后的部件（按 zIndex 升序，次级按数组顺序） */
export function sortByZIndex(widgets: Widget[]): Widget[] {
  return widgets
    .map((widget, index) => ({ widget, index }))
    .sort((a, b) => a.widget.zIndex - b.widget.zIndex || a.index - b.index)
    .map((item) => item.widget);
}

/** 生成不重复的部件名称 */
function uniqueName(base: string, widgets: Widget[]): string {
  const names = new Set(widgets.map((widget) => widget.name));
  if (!names.has(base)) return base;
  let index = 2;
  while (names.has(`${base} ${index}`)) index += 1;
  return `${base} ${index}`;
}

/** 重新按下标顺序分配 zIndex（1..n） */
function reindexByOrder(ordered: Widget[]): Widget[] {
  return ordered.map((widget, index) => ({ ...widget, zIndex: index + 1 }));
}

/** 对齐 / 分布核心算法（纯函数，便于测试） */
export function computeAlignment(
  widgets: Widget[],
  selectedIds: string[],
  mode: AlignMode,
  board: Pick<BoardConfig, 'width' | 'height'>,
): Widget[] {
  const idSet = new Set(
    selectedIds.filter((id) => widgets.some((widget) => widget.id === id && !widget.locked)),
  );
  const movable = widgets.filter((widget) => idSet.has(widget.id));
  if (movable.length === 0) return widgets;

  const updates = new Map<string, Partial<Widget>>();

  if (mode === 'hdistribute' || mode === 'vdistribute') {
    if (movable.length < 3) return widgets;
    const horizontal = mode === 'hdistribute';
    const sorted = [...movable].sort((a, b) => (horizontal ? a.x - b.x : a.y - b.y));
    const first = sorted[0] as Widget;
    const last = sorted[sorted.length - 1] as Widget;
    const start = horizontal ? first.x : first.y;
    const end = horizontal ? last.x + last.width : last.y + last.height;
    const totalSize = sorted.reduce((sum, widget) => sum + (horizontal ? widget.width : widget.height), 0);
    const gap = (end - start - totalSize) / (sorted.length - 1);
    let cursor = start;
    for (const widget of sorted) {
      if (horizontal) {
        updates.set(widget.id, { x: Math.round(cursor) });
        cursor += widget.width + gap;
      } else {
        updates.set(widget.id, { y: Math.round(cursor) });
        cursor += widget.height + gap;
      }
    }
    return widgets.map((widget) =>
      updates.has(widget.id) ? { ...widget, ...updates.get(widget.id) } : widget,
    );
  }

  const single = movable.length === 1;
  const bounds = single
    ? { x: 0, y: 0, width: board.width, height: board.height }
    : {
        x: Math.min(...movable.map((widget) => widget.x)),
        y: Math.min(...movable.map((widget) => widget.y)),
        width:
          Math.max(...movable.map((widget) => widget.x + widget.width)) -
          Math.min(...movable.map((widget) => widget.x)),
        height:
          Math.max(...movable.map((widget) => widget.y + widget.height)) -
          Math.min(...movable.map((widget) => widget.y)),
      };

  for (const widget of movable) {
    switch (mode) {
      case 'left':
        updates.set(widget.id, { x: Math.round(bounds.x) });
        break;
      case 'hcenter':
        updates.set(widget.id, { x: Math.round(bounds.x + (bounds.width - widget.width) / 2) });
        break;
      case 'right':
        updates.set(widget.id, { x: Math.round(bounds.x + bounds.width - widget.width) });
        break;
      case 'top':
        updates.set(widget.id, { y: Math.round(bounds.y) });
        break;
      case 'vcenter':
        updates.set(widget.id, { y: Math.round(bounds.y + (bounds.height - widget.height) / 2) });
        break;
      case 'bottom':
        updates.set(widget.id, { y: Math.round(bounds.y + bounds.height - widget.height) });
        break;
      default:
        break;
    }
  }
  return widgets.map((widget) =>
    updates.has(widget.id) ? { ...widget, ...updates.get(widget.id) } : widget,
  );
}

/** 初始工程：优先恢复本地持久化数据，否则使用默认模板 */
function createInitialProject(): Project {
  return loadStoredProject() ?? createDefaultProject();
}

const initialProject = createInitialProject();

export const useEditorStore = create<EditorState>()((set, get) => {
  /** 以历史快照方式提交工程变更 */
  const commit = (updater: (project: Project) => Project): boolean => {
    const state = get();
    const next = updater(state.project);
    if (next === state.project) return false;
    set({
      project: { ...next, updatedAt: Date.now() },
      past: pushHistory(state.past, deepClone(state.project)),
      future: [],
    });
    return true;
  };

  /** 更新单个部件并提交历史 */
  const updateWidget = (id: string, updater: (widget: Widget) => Widget): boolean => {
    const state = get();
    if (!state.project.widgets.some((widget) => widget.id === id)) return false;
    return commit((project) => ({
      ...project,
      widgets: project.widgets.map((widget) => (widget.id === id ? updater(widget) : widget)),
    }));
  };

  /** 重排层级：传入按升序排列后的部件数组 */
  const applyOrder = (ordered: Widget[]): boolean => {
    return commit((project) => {
      const byId = new Map(reindexByOrder(ordered).map((widget) => [widget.id, widget]));
      return {
        ...project,
        widgets: project.widgets.map((widget) => byId.get(widget.id) ?? widget),
      };
    });
  };

  const moveInOrder = (id: string, resolveIndex: (index: number, length: number) => number): boolean => {
    const state = get();
    const ordered = sortByZIndex(state.project.widgets);
    const index = ordered.findIndex((widget) => widget.id === id);
    if (index === -1) return false;
    const target = clamp(resolveIndex(index, ordered.length), 0, ordered.length - 1);
    if (target === index) return false;
    const next = [...ordered];
    const [item] = next.splice(index, 1);
    if (!item) return false;
    next.splice(target, 0, item);
    return applyOrder(next);
  };

  return {
    project: initialProject,
    past: [],
    future: [],
    selectedIds: [],
    hoveredWidgetId: null,
    zoom: 0.6,
    zoomMode: 'fit',
    showGrid: true,
    inspectorView: 'design',
    designTab: 'props',
    previewOpen: false,
    templateOpen: false,
    helpOpen: false,

    renameProject: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      commit((project) => (project.name === trimmed ? project : { ...project, name: trimmed }));
    },

    updateBoard: (patch) => {
      commit((project) => {
        const next = { ...project.board, ...patch };
        next.width = clamp(Math.round(next.width) || 1920, 320, 8000);
        next.height = clamp(Math.round(next.height) || 1080, 240, 8000);
        return { ...project, board: next };
      });
    },

    applyTemplate: (project) => {
      commit(() => deepClone(project));
      set({ selectedIds: [], zoomMode: 'fit', inspectorView: 'design', designTab: 'props' });
    },

    importProject: (project) => {
      commit(() => deepClone(project));
      set({ selectedIds: [], zoomMode: 'fit', inspectorView: 'design', designTab: 'props' });
    },

    clearBoard: () => {
      commit((project) => ({ ...project, widgets: [] }));
      set({ selectedIds: [] });
    },

    addWidget: (type, point) => {
      const state = get();
      const definition = getWidgetDefinition(type);
      const { board, widgets } = state.project;
      const width = definition.defaultSize.width;
      const height = definition.defaultSize.height;
      const step = widgets.length % 6;
      const rawX = point ? point.x - width / 2 : (board.width - width) / 2 + (step - 2) * 28;
      const rawY = point ? point.y - height / 2 : (board.height - height) / 2 + (step - 2) * 24;
      const widget = createWidget(definition.type, {
        name: uniqueName(definition.label, widgets),
        x: clamp(Math.round(rawX), 0, Math.max(0, board.width - width)),
        y: clamp(Math.round(rawY), 0, Math.max(0, board.height - height)),
        zIndex: nextZIndex(widgets),
      });
      commit((project) => ({ ...project, widgets: [...project.widgets, widget] }));
      set({ selectedIds: [widget.id], inspectorView: 'design', designTab: 'props' });
      return widget.id;
    },

    removeWidgets: (ids) => {
      const idSet = new Set(ids);
      const state = get();
      // 锁定部件不允许删除
      const removable = state.project.widgets.filter((widget) => idSet.has(widget.id) && !widget.locked);
      if (removable.length === 0) return;
      const removableIds = new Set(removable.map((widget) => widget.id));
      commit((project) => ({
        ...project,
        widgets: project.widgets.filter((widget) => !removableIds.has(widget.id)),
      }));
      set({ selectedIds: state.selectedIds.filter((id) => !removableIds.has(id)) });
    },

    removeSelected: () => {
      get().removeWidgets(get().selectedIds);
    },

    duplicateSelected: () => {
      const state = get();
      const selected = new Set(state.selectedIds);
      const source = state.project.widgets.filter((widget) => selected.has(widget.id));
      if (source.length === 0) return;
      const created: Widget[] = [];
      let z = nextZIndex(state.project.widgets);
      let widgets = [...state.project.widgets];
      let names = [...state.project.widgets];
      for (const widget of source) {
        const copy: Widget = {
          ...deepClone(widget),
          id: createId('w'),
          name: uniqueName(`${widget.name.replace(/ 副本( \d+)?$/, '')} 副本`, names),
          x: widget.x + 24,
          y: widget.y + 24,
          zIndex: z,
        };
        z += 1;
        created.push(copy);
        widgets = [...widgets, copy];
        names = [...names, copy];
      }
      commit((project) => ({ ...project, widgets: [...project.widgets, ...created] }));
      set({ selectedIds: created.map((widget) => widget.id), inspectorView: 'design', designTab: 'props' });
    },

    patchWidget: (id, patch) => {
      updateWidget(id, (widget) => mergeWidget(widget, patch));
    },

    patchWidgets: (ids, patch) => {
      const idSet = new Set(ids);
      if (idSet.size === 0) return;
      commit((project) => ({
        ...project,
        widgets: project.widgets.map((widget) =>
          idSet.has(widget.id) ? mergeWidget(widget, patch) : widget,
        ),
      }));
    },

    patchWidgetProps: (id, props) => {
      updateWidget(id, (widget) => ({ ...widget, props: { ...widget.props, ...props } }));
    },

    patchWidgetStyle: (id, style) => {
      if (!style) return;
      updateWidget(id, (widget) => mergeWidget(widget, { style }));
    },

    patchWidgetFrames: (frames) => {
      const entries = Object.entries(frames);
      if (entries.length === 0) return;
      const state = get();
      const { board } = state.project;
      let changed = false;
      const widgets = state.project.widgets.map((widget) => {
        const patch = frames[widget.id];
        if (!patch) return widget;
        const width = Math.max(MIN_WIDGET_SIZE, Math.round(patch.width ?? widget.width));
        const height = Math.max(MIN_WIDGET_SIZE, Math.round(patch.height ?? widget.height));
        const next: Widget = {
          ...widget,
          width,
          height,
          x: clamp(Math.round(patch.x ?? widget.x), 0, Math.max(0, board.width - width)),
          y: clamp(Math.round(patch.y ?? widget.y), 0, Math.max(0, board.height - height)),
          rotation: round(patch.rotation ?? widget.rotation, 1),
        };
        if (
          next.x !== widget.x ||
          next.y !== widget.y ||
          next.width !== widget.width ||
          next.height !== widget.height ||
          next.rotation !== widget.rotation
        ) {
          changed = true;
          return next;
        }
        return widget;
      });
      if (!changed) return;
      commit((project) => ({ ...project, widgets }));
    },

    moveWidgetsBy: (ids, dx, dy) => {
      const idSet = new Set(ids);
      const state = get();
      const { board } = state.project;
      if (!state.project.widgets.some((widget) => idSet.has(widget.id) && !widget.locked)) return;
      commit((project) => ({
        ...project,
        widgets: project.widgets.map((widget) => {
          if (!idSet.has(widget.id) || widget.locked) return widget;
          return {
            ...widget,
            x: clamp(Math.round(widget.x + dx), 0, Math.max(0, board.width - widget.width)),
            y: clamp(Math.round(widget.y + dy), 0, Math.max(0, board.height - widget.height)),
          };
        }),
      }));
    },

    alignSelected: (mode) => {
      const state = get();
      const { widgets, board } = state.project;
      const next = computeAlignment(widgets, state.selectedIds, mode, board);
      if (next === widgets) return;
      commit((project) => ({ ...project, widgets: next }));
    },

    bringForward: (id) => {
      moveInOrder(id, (index, length) => Math.min(length - 1, index + 1));
    },

    sendBackward: (id) => {
      moveInOrder(id, (index) => Math.max(0, index - 1));
    },

    bringToFront: (id) => {
      moveInOrder(id, (_index, length) => length - 1);
    },

    sendToBack: (id) => {
      moveInOrder(id, () => 0);
    },

    moveLayer: (id, targetIndex) => {
      moveInOrder(id, () => targetIndex);
    },

    select: (id, additive = false) => {
      if (id === null) {
        set({ selectedIds: [] });
        return;
      }
      const state = get();
      if (!state.project.widgets.some((widget) => widget.id === id)) return;
      if (additive) {
        set({
          selectedIds: state.selectedIds.includes(id)
            ? state.selectedIds.filter((item) => item !== id)
            : [...state.selectedIds, id],
        });
      } else if (state.selectedIds.length !== 1 || state.selectedIds[0] !== id) {
        set({ selectedIds: [id] });
      }
    },

    setSelection: (ids) => {
      const valid = new Set(get().project.widgets.map((widget) => widget.id));
      set({ selectedIds: Array.from(new Set(ids.filter((id) => valid.has(id)))) });
    },

    toggleSelection: (id) => {
      get().select(id, true);
    },

    selectAll: () => {
      set({
        selectedIds: get()
          .project.widgets.filter((widget) => widget.visible && !widget.locked)
          .map((widget) => widget.id),
      });
    },

    clearSelection: () => {
      if (get().selectedIds.length > 0) set({ selectedIds: [] });
    },

    undo: () => {
      const state = get();
      const previous = state.past[state.past.length - 1];
      if (!previous) return;
      const restored = deepClone(previous);
      const valid = new Set(restored.widgets.map((widget) => widget.id));
      set({
        project: restored,
        past: state.past.slice(0, -1),
        future: pushHistory(state.future, deepClone(state.project)),
        selectedIds: state.selectedIds.filter((id) => valid.has(id)),
      });
    },

    redo: () => {
      const state = get();
      const next = state.future[state.future.length - 1];
      if (!next) return;
      const restored = deepClone(next);
      const valid = new Set(restored.widgets.map((widget) => widget.id));
      set({
        project: restored,
        future: state.future.slice(0, -1),
        past: pushHistory(state.past, deepClone(state.project)),
        selectedIds: state.selectedIds.filter((id) => valid.has(id)),
      });
    },

    setZoom: (zoom, mode = 'manual') => {
      set({ zoom: round(clamp(zoom, MIN_ZOOM, MAX_ZOOM), 4), zoomMode: mode });
    },

    applyFitZoom: (zoom) => {
      set({ zoom: round(clamp(zoom, MIN_ZOOM, MAX_ZOOM), 4), zoomMode: 'fit' });
    },

    zoomBy: (delta) => {
      const state = get();
      state.setZoom(state.zoom + delta, 'manual');
    },

    setHoveredWidgetId: (id) => {
      if (get().hoveredWidgetId !== id) set({ hoveredWidgetId: id });
    },

    toggleGrid: () => set({ showGrid: !get().showGrid }),
    setInspectorView: (view) => set({ inspectorView: view }),
    setDesignTab: (tab) => set({ designTab: tab }),
    setPreviewOpen: (open) => set({ previewOpen: open }),
    setTemplateOpen: (open) => set({ templateOpen: open }),
    setHelpOpen: (open) => set({ helpOpen: open }),
  };
});

/** 测试辅助：重置编辑器状态 */
export function resetEditorStore(project: Project = createDefaultProject()): void {
  useEditorStore.setState({
    project,
    past: [],
    future: [],
    selectedIds: [],
    hoveredWidgetId: null,
    zoom: 0.6,
    zoomMode: 'fit',
    showGrid: true,
    inspectorView: 'design',
    designTab: 'props',
    previewOpen: false,
    templateOpen: false,
    helpOpen: false,
  });
}
