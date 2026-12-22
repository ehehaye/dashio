import { getWidgetDefinition } from '@/data/widget-registry';
import { DEFAULT_BOARD_THEME, getThemeMeta } from '@/data/themes';
import { DEFAULT_BOARD_HEIGHT, DEFAULT_BOARD_WIDTH, HISTORY_LIMIT, PROJECT_STORAGE_KEY } from './constants';
import { clamp, createId, deepClone, isRecord } from './utils';
import type {
  BoardConfig,
  Padding,
  Project,
  Widget,
  WidgetBorder,
  WidgetStyle,
  WidgetType,
} from '@/types/dashboard';

/** 部件样式补丁：允许只传 border / padding 的部分字段 */
export type WidgetStylePatch = Partial<Omit<WidgetStyle, 'border' | 'padding'>> & {
  border?: Partial<WidgetBorder>;
  padding?: Partial<Padding>;
};

/** 部件补丁：props 浅合并，style 深合并 */
export type WidgetMergePatch = Partial<Omit<Widget, 'style' | 'props'>> & {
  props?: Record<string, unknown>;
  style?: WidgetStylePatch;
};

/** 默认部件外观：透明底、无边框、无内边距 */
export function createDefaultWidgetStyle(): WidgetStyle {
  return {
    background: 'transparent',
    opacity: 1,
    border: { style: 'none', width: 0, color: '#cfd5e3', radius: 0 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
  };
}

/** 默认画板配置 */
export function createDefaultBoard(theme: BoardConfig['theme'] = DEFAULT_BOARD_THEME): BoardConfig {
  return {
    width: DEFAULT_BOARD_WIDTH,
    height: DEFAULT_BOARD_HEIGHT,
    theme,
    backgroundColor: getThemeMeta(theme).tone === 'dark' ? '#0b1220' : '#ffffff',
    backgroundImage: '',
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'cover',
    scaleMode: 'fullscreen',
  };
}

/** 依据部件定义创建实例 */
export function createWidget(type: WidgetType, overrides: WidgetMergePatch = {}): Widget {
  const definition = getWidgetDefinition(type);
  const widget: Widget = {
    id: createId('w'),
    type: definition.type,
    name: definition.label,
    x: 0,
    y: 0,
    width: definition.defaultSize.width,
    height: definition.defaultSize.height,
    rotation: 0,
    zIndex: 1,
    visible: true,
    locked: false,
    props: deepClone(definition.defaultProps),
    style: createDefaultWidgetStyle(),
  };
  return mergeWidget(widget, overrides);
}

/** 合并部件更新（样式与嵌套对象做深合并） */
export function mergeWidget(widget: Widget, overrides: WidgetMergePatch): Widget {
  const merged: Widget = {
    ...widget,
    ...overrides,
    props: overrides.props ? { ...widget.props, ...overrides.props } : widget.props,
    style: overrides.style
      ? {
          ...widget.style,
          ...overrides.style,
          border: { ...widget.style.border, ...overrides.style.border },
          padding: { ...widget.style.padding, ...overrides.style.padding },
        }
      : widget.style,
  };
  return merged;
}

/** 计算下一个可用层级（置于最上层） */
export function nextZIndex(widgets: Widget[]): number {
  return widgets.reduce((max, widget) => Math.max(max, widget.zIndex), 0) + 1;
}

/** 创建空白工程 */
export function createBlankProject(name = '未命名画板', theme?: BoardConfig['theme']): Project {
  return {
    id: createId('p'),
    name,
    board: createDefaultBoard(theme),
    widgets: [],
    updatedAt: Date.now(),
  };
}

/** 把任意数字限制在合理画板范围内 */
export function normalizeBoard(raw: unknown): BoardConfig {
  const fallback = createDefaultBoard();
  if (!isRecord(raw)) return fallback;
  return {
    width: clamp(Math.round(Number(raw.width) || fallback.width), 320, 8000),
    height: clamp(Math.round(Number(raw.height) || fallback.height), 240, 8000),
    theme: typeof raw.theme === 'string' ? (raw.theme as BoardConfig['theme']) : fallback.theme,
    backgroundColor: typeof raw.backgroundColor === 'string' ? raw.backgroundColor : fallback.backgroundColor,
    backgroundImage: typeof raw.backgroundImage === 'string' ? raw.backgroundImage : '',
    backgroundRepeat:
      raw.backgroundRepeat === 'repeat' ||
      raw.backgroundRepeat === 'repeat-x' ||
      raw.backgroundRepeat === 'repeat-y'
        ? raw.backgroundRepeat
        : 'no-repeat',
    backgroundSize:
      raw.backgroundSize === 'contain' || raw.backgroundSize === 'auto' ? raw.backgroundSize : 'cover',
    scaleMode:
      raw.scaleMode === 'width' || raw.scaleMode === 'height' || raw.scaleMode === 'original'
        ? raw.scaleMode
        : 'fullscreen',
  };
}

/** 校验并归一化导入的工程数据，非法时返回 null */
export function parseImportedProject(input: unknown): Project | null {
  const source = isRecord(input) && isRecord(input.project) ? input.project : input;
  if (!isRecord(source)) return null;
  if (!Array.isArray(source.widgets)) return null;
  const widgets: Widget[] = source.widgets.map((raw, index) => {
    const item = isRecord(raw) ? raw : {};
    const type = (typeof item.type === 'string' ? item.type : 'text') as WidgetType;
    const definition = getWidgetDefinition(type);
    const base = createWidget(definition.type, {
      id: typeof item.id === 'string' ? item.id : createId('w'),
      name: typeof item.name === 'string' ? item.name : definition.label,
      x: Number(item.x) || 0,
      y: Number(item.y) || 0,
      width: clamp(Number(item.width) || definition.defaultSize.width, 20, 8000),
      height: clamp(Number(item.height) || definition.defaultSize.height, 20, 8000),
      rotation: Number(item.rotation) || 0,
      zIndex: Number(item.zIndex) || index + 1,
      visible: item.visible !== false,
      locked: item.locked === true,
      props: isRecord(item.props) ? item.props : {},
      style: isRecord(item.style) ? (item.style as WidgetStylePatch) : undefined,
    });
    return base;
  });
  return {
    id: typeof source.id === 'string' ? source.id : createId('p'),
    name: typeof source.name === 'string' && source.name.trim() ? source.name : '未命名画板',
    board: normalizeBoard(source.board),
    widgets,
    updatedAt: Number(source.updatedAt) || Date.now(),
  };
}

/** 读取本地持久化的工程；损坏数据返回 null */
export function loadStoredProject(storage: Storage | undefined = globalThis.localStorage): Project | null {
  try {
    const raw = storage?.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return null;
    return parseImportedProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** 写入本地持久化 */
export function saveStoredProject(
  project: Project,
  storage: Storage | undefined = globalThis.localStorage,
): void {
  try {
    storage?.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project));
  } catch {
    // 存储配额不足或隐私模式时静默失败，不影响编辑
  }
}

/** 截断历史栈，保留最近 HISTORY_LIMIT 条 */
export function pushHistory<T>(stack: T[], snapshot: T): T[] {
  const next = [...stack, snapshot];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

export type { Project };
