import type { BoardTheme, Widget } from '@/types/dashboard';
import { clamp, isRecord, toFiniteNumber } from '@/lib/utils';
import { THEMES } from '@/data/themes';

/** 解析图表实际生效的主题：inherit 时跟随画板 */
export function resolveChartTheme(props: Record<string, unknown>, boardTheme: BoardTheme): BoardTheme {
  const theme = props.theme;
  if (typeof theme === 'string' && theme !== 'inherit' && THEMES.some((item) => item.id === theme)) {
    return theme as BoardTheme;
  }
  return boardTheme;
}

/** 读取字符串属性，空白返回 undefined 以便省略配置字段 */
function text(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

/** 读取有限数字 */
function num(value: unknown, fallback = 0): number {
  return toFiniteNumber(value, fallback);
}

/** 将未知值规整为对象数组 */
function records(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Record<string, unknown> => isRecord(item) && !Array.isArray(item));
}

/** 读取布尔值 */
function bool(value: unknown): boolean {
  return value === true || value === 'true';
}

/** 仅保留有值的字段 */
function compact<T extends Record<string, unknown>>(input: T): T {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined && value !== null) output[key] = value;
  }
  return output as T;
}

/** 通用标题字段 */
function titleFields(props: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  const title = text(props.title);
  const subtitle = text(props.subtitle);
  if (title) result.title = title;
  if (subtitle) result.subtitle = subtitle;
  return result;
}

/** 趋势图数据：保留分组字段（空分组省略） */
function normalizeSeriesRows(
  value: unknown,
  keyField: 'time' | 'category',
): { key: string; value: number; group?: string }[] {
  return records(value)
    .map((row) => {
      const key = text(row[keyField]);
      if (key === undefined) return null;
      const item: { key: string; value: number; group?: string } = {
        key,
        value: num(row.value),
      };
      const group = text(row.group);
      if (group) item.group = group;
      return item;
    })
    .filter((item): item is { key: string; value: number; group?: string } => item !== null);
}

/** 简单分类数据（饼图 / 漏斗图 / 词云） */
function normalizeCategoryRows(
  value: unknown,
  keyField: 'category' | 'text',
): { key: string; value: number }[] {
  return records(value)
    .map((row) => {
      const key = text(row[keyField]);
      if (key === undefined) return null;
      return { key, value: num(row.value) };
    })
    .filter((item): item is { key: string; value: number } => item !== null);
}

/** 分位数 / 分布数据 */
function normalizeDistributionRows(value: unknown): { category: string; value: number; group?: string }[] {
  return records(value)
    .map((row) => {
      const category = text(row.category);
      if (category === undefined) return null;
      const item: { category: string; value: number; group?: string } = {
        category,
        value: num(row.value),
      };
      const group = text(row.group);
      if (group) item.group = group;
      return item;
    })
    .filter((item): item is { category: string; value: number; group?: string } => item !== null);
}

/** 规整图数据（节点 + 边），过滤引用不存在节点的边 */
function normalizeGraphData(value: unknown): {
  nodes: { name: string }[];
  edges: { source: string; target: string; name?: string }[];
} {
  if (!isRecord(value)) return { nodes: [], edges: [] };
  const nodes = records(value.nodes)
    .map((node) => text(node.name))
    .filter((name): name is string => Boolean(name))
    .map((name) => ({ name }));
  const names = new Set(nodes.map((node) => node.name));
  const edges = records(value.edges)
    .map((edge) => {
      const source = text(edge.source);
      const target = text(edge.target);
      if (!source || !target || !names.has(source) || !names.has(target)) return null;
      const edgeName = text(edge.name);
      return edgeName ? { source, target, name: edgeName } : { source, target };
    })
    .filter((edge): edge is { source: string; target: string; name?: string } => edge !== null);
  return { nodes, edges };
}

/** 将树节点规整为 { name, children? } 结构 */
function normalizeTree(value: unknown, withDescription = false): Record<string, unknown> | null {
  if (!isRecord(value)) return null;
  const name = text(value.name);
  if (!name) return null;
  const node: Record<string, unknown> = { name };
  if (withDescription) {
    const description = text(value.description);
    if (description) node.description = description;
  }
  if (Array.isArray(value.children)) {
    const children = value.children
      .map((child) => normalizeTree(child, withDescription))
      .filter((child): child is Record<string, unknown> => child !== null);
    if (children.length > 0) node.children = children;
  }
  return node;
}

/**
 * 将部件属性编译为 GPT-Vis 可渲染的配置对象。
 * 所有数据在此完成类型收敛与非法值过滤，保证图表层拿到干净配置。
 */
export function buildChartConfig(
  widget: Pick<Widget, 'type' | 'props'>,
  boardTheme: BoardTheme,
): Record<string, unknown> | null {
  const props = widget.props;
  const type = widget.type;
  const theme = resolveChartTheme(props, boardTheme);
  const base = { type, ...titleFields(props), theme };

  switch (type) {
    case 'line':
    case 'area': {
      const data = normalizeSeriesRows(props.data, 'time').map((row) => ({
        time: row.key,
        value: row.value,
        ...(row.group ? { group: row.group } : {}),
      }));
      const config: Record<string, unknown> = {
        ...base,
        data,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      };
      if (type === 'area' && bool(props.stack)) config.stack = true;
      return compact(config);
    }
    case 'column':
    case 'bar': {
      const rows = normalizeSeriesRows(props.data, 'category');
      const hasGroup = rows.some((row) => Boolean(row.group));
      const layout = text(props.seriesLayout) ?? 'none';
      const config: Record<string, unknown> = {
        ...base,
        data: rows.map((row) => ({
          category: row.key,
          value: row.value,
          ...(row.group ? { group: row.group } : {}),
        })),
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      };
      if (hasGroup && layout === 'group') config.group = true;
      if (hasGroup && layout === 'stack') config.stack = true;
      return compact(config);
    }
    case 'dual-axes': {
      const raw = isRecord(props.data) ? props.data : {};
      const categories = Array.isArray(raw.categories) ? raw.categories.map((item) => String(item)) : [];
      const series = records(raw.series)
        .map((item) => {
          const seriesType = item.type === 'line' ? 'line' : 'column';
          const data = Array.isArray(item.data) ? item.data.map((value) => num(value)) : [];
          const axisYTitle = text(item.axisYTitle);
          return compact({ type: seriesType, data, axisYTitle });
        })
        .filter((item) => item.data.length === categories.length && categories.length > 0);
      return compact({
        ...base,
        categories,
        series,
        axisXTitle: text(props.axisXTitle),
      });
    }
    case 'pie': {
      const data = normalizeCategoryRows(props.data, 'category').map((row) => ({
        category: row.key,
        value: row.value,
      }));
      return compact({
        ...base,
        data,
        innerRadius: clamp(num(props.innerRadius, 0), 0, 0.95),
        label: props.label === false ? false : true,
      });
    }
    case 'funnel': {
      const data = normalizeCategoryRows(props.data, 'category').map((row) => ({
        category: row.key,
        value: row.value,
      }));
      return compact({ ...base, data, label: props.label === false ? false : true });
    }
    case 'waterfall': {
      const data = records(props.data)
        .map((row) => {
          const category = text(row.category);
          if (category === undefined) return null;
          const isTotal = bool(row.isTotal);
          const isIntermediateTotal = bool(row.isIntermediateTotal);
          const item: Record<string, unknown> = { category };
          if (!isTotal && !isIntermediateTotal) item.value = num(row.value);
          if (isTotal) item.isTotal = true;
          if (isIntermediateTotal) item.isIntermediateTotal = true;
          return item;
        })
        .filter((item): item is Record<string, unknown> => item !== null);
      return compact({
        ...base,
        data,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
        label: props.label === false ? false : true,
      });
    }
    case 'liquid': {
      const shape = text(props.shape);
      return compact({
        ...base,
        percent: clamp(num(props.percent, 0.5), 0, 1),
        shape: shape && ['rect', 'circle', 'pin', 'triangle'].includes(shape) ? shape : undefined,
        label: props.label === false ? false : true,
      });
    }
    case 'scatter': {
      const data = records(props.data)
        .map((row) => {
          const item: Record<string, unknown> = { x: num(row.x), y: num(row.y) };
          const group = text(row.group);
          if (group) item.group = group;
          if (
            row.size !== undefined &&
            row.size !== null &&
            row.size !== '' &&
            Number.isFinite(Number(row.size))
          ) {
            item.size = Number(row.size);
          }
          return item;
        })
        .filter((row) => row.x !== undefined || row.y !== undefined);
      return compact({
        ...base,
        data,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      });
    }
    case 'heatmap': {
      const data = records(props.data)
        .map((row) => {
          const rowName = text(row.row);
          const column = text(row.column);
          if (!rowName || !column) return null;
          const rawValue = row.value;
          const value = rawValue === null || rawValue === '' || rawValue === undefined ? null : num(rawValue);
          const item: Record<string, unknown> = { row: rowName, column, value };
          const label = text(row.label);
          if (label) item.label = label;
          return item;
        })
        .filter((item): item is Record<string, unknown> => item !== null);
      return compact({
        ...base,
        data,
        label: props.label === true,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      });
    }
    case 'histogram': {
      const data = Array.isArray(props.data)
        ? props.data.filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
        : [];
      return compact({
        ...base,
        data,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      });
    }
    case 'boxplot':
    case 'violin': {
      const data = normalizeDistributionRows(props.data).map((row) => ({
        category: row.category,
        value: row.value,
        ...(row.group ? { group: row.group } : {}),
      }));
      return compact({
        ...base,
        data,
        axisXTitle: text(props.axisXTitle),
        axisYTitle: text(props.axisYTitle),
      });
    }
    case 'radar': {
      const data = records(props.data)
        .map((row) => {
          const name = text(row.name);
          if (!name) return null;
          const item: Record<string, unknown> = { name, value: num(row.value) };
          const group = text(row.group);
          if (group) item.group = group;
          return item;
        })
        .filter((item): item is Record<string, unknown> => item !== null);
      return compact({ ...base, data, align: props.align === true });
    }
    case 'venn': {
      const data = records(props.data)
        .map((row) => {
          const sets = Array.isArray(row.sets)
            ? row.sets.map((item) => String(item)).filter(Boolean)
            : text(row.sets);
          if ((Array.isArray(sets) && sets.length === 0) || sets === undefined) return null;
          const item: Record<string, unknown> = { sets, value: num(row.value) };
          const label = text(row.label);
          if (label) item.label = label;
          return item;
        })
        .filter((item): item is Record<string, unknown> => item !== null);
      return compact({ ...base, data });
    }
    case 'treemap': {
      const raw = Array.isArray(props.data) ? props.data : [];
      const normalizeNode = (node: unknown): Record<string, unknown> | null => {
        if (!isRecord(node)) return null;
        const name = text(node.name);
        if (!name) return null;
        const result: Record<string, unknown> = { name };
        if (Array.isArray(node.children) && node.children.length > 0) {
          const children = node.children
            .map(normalizeNode)
            .filter((child): child is Record<string, unknown> => child !== null);
          if (children.length > 0) result.children = children;
          else result.value = num(node.value);
        } else {
          result.value = num(node.value);
        }
        return result;
      };
      const data = raw.map(normalizeNode).filter((node): node is Record<string, unknown> => node !== null);
      return compact({ ...base, data });
    }
    case 'sankey': {
      const data = records(props.data)
        .map((row) => {
          const source = text(row.source);
          const target = text(row.target);
          if (!source || !target) return null;
          return { source, target, value: num(row.value) };
        })
        .filter((item): item is { source: string; target: string; value: number } => item !== null);
      const nodeAlign = text(props.nodeAlign);
      return compact({
        ...base,
        data,
        nodeAlign:
          nodeAlign && ['left', 'center', 'right', 'justify'].includes(nodeAlign) ? nodeAlign : undefined,
      });
    }
    case 'flow-diagram':
    case 'network-graph': {
      const data = normalizeGraphData(props.data);
      if (type === 'network-graph') {
        const layout = text(props.layout);
        return compact({
          ...base,
          data,
          layout:
            layout && ['force', 'circular', 'grid', 'radial', 'concentric', 'dagre'].includes(layout)
              ? layout
              : undefined,
        });
      }
      return compact({ ...base, data });
    }
    case 'mindmap':
    case 'indented-tree': {
      const data = normalizeTree(props.data);
      if (!data) return compact({ ...base, data: null });
      const direction = text(props.direction);
      return compact({
        ...base,
        data,
        direction: direction && ['H', 'LR', 'RL'].includes(direction) ? direction : undefined,
      });
    }
    case 'organization-chart': {
      const data = normalizeTree(props.data, true);
      return compact({ ...base, data: data ?? null });
    }
    case 'fishbone-diagram': {
      const data = normalizeTree(props.data);
      const texture = text(props.texture);
      const config: Record<string, unknown> = { ...base, data: data ?? null };
      if (texture === 'rough' || texture === 'default') config.style = { texture };
      return compact(config);
    }
    case 'word-cloud': {
      const data = normalizeCategoryRows(props.data, 'text')
        .filter((row) => row.value > 0)
        .map((row) => ({ text: row.key, value: row.value }));
      return compact({ ...base, data });
    }
    case 'table': {
      const data = records(props.data);
      return compact({ ...base, data });
    }
    case 'summary': {
      const content = typeof props.text === 'string' ? props.text : '';
      return { type: 'summary', text: content, theme };
    }
    default:
      return null;
  }
}

/** 供数据编辑器判断 JSON 字段是否具备渲染条件（导出以便测试与复用） */
export function isPlainJsonValue(value: unknown): boolean {
  if (value === null) return true;
  if (['string', 'number', 'boolean'].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isPlainJsonValue);
  if (isRecord(value)) return Object.values(value).every(isPlainJsonValue);
  return false;
}
