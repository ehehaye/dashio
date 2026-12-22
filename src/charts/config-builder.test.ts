import { describe, expect, it } from 'vitest';
import { WIDGET_REGISTRY, getWidgetDefinition } from '@/data/widget-registry';
import { buildChartConfig, isPlainJsonValue, resolveChartTheme } from './config-builder';
import type { Widget } from '@/types/dashboard';

/** 构造轻量部件输入 */
function make(type: string, props: Record<string, unknown> = {}): Pick<Widget, 'type' | 'props'> {
  return { type: type as Widget['type'], props };
}

describe('charts/config-builder resolveChartTheme', () => {
  it('inherit 或未知主题时跟随画板主题', () => {
    expect(resolveChartTheme({ theme: 'inherit' }, 'paper')).toBe('paper');
    expect(resolveChartTheme({ theme: 'unknown-theme' }, 'paper')).toBe('paper');
    expect(resolveChartTheme({}, 'midnight')).toBe('midnight');
  });

  it('合法主题覆盖画板主题', () => {
    expect(resolveChartTheme({ theme: 'dark' }, 'paper')).toBe('dark');
  });
});

describe('charts/config-builder isPlainJsonValue', () => {
  it('识别可序列化的普通值', () => {
    expect(isPlainJsonValue(null)).toBe(true);
    expect(isPlainJsonValue('a')).toBe(true);
    expect(isPlainJsonValue(1)).toBe(true);
    expect(isPlainJsonValue(false)).toBe(true);
    expect(isPlainJsonValue([1, 'a', { b: [true] }])).toBe(true);
    expect(isPlainJsonValue(undefined)).toBe(false);
    expect(isPlainJsonValue(() => 1)).toBe(false);
    expect(isPlainJsonValue({ a: Number.NaN })).toBe(true);
    expect(isPlainJsonValue([1, undefined])).toBe(false);
  });
});

describe('charts/config-builder 注册表默认配置', () => {
  it('每个图表类型都能生成合法配置且包含 type 与 theme', () => {
    WIDGET_REGISTRY.filter((item) => item.isChart).forEach((definition) => {
      const widget = make(definition.type, definition.defaultProps);
      const config = buildChartConfig(widget, 'gpt-vis');
      expect(config, `${definition.type} 应生成配置`).not.toBeNull();
      expect(config?.type).toBe(definition.type);
      expect(config?.theme).toBe('gpt-vis');
    });
  });

  it('基础元素类型不生成图表配置', () => {
    WIDGET_REGISTRY.filter((item) => !item.isChart).forEach((definition) => {
      expect(buildChartConfig(make(definition.type, definition.defaultProps), 'gpt-vis')).toBeNull();
    });
    expect(buildChartConfig(make('unknown'), 'gpt-vis')).toBeNull();
  });

  it('标题与副标题去除首尾空白，空白标题被省略', () => {
    const config = buildChartConfig(make('line', { data: [], title: '  标题 ', subtitle: '  ' }), 'default');
    expect(config?.title).toBe('标题');
    expect(config).not.toHaveProperty('subtitle');
  });
});

describe('charts/config-builder 各类型数据归一化', () => {
  it('line 与 area 处理 time/value/group，并过滤非法行', () => {
    const rows = [
      { time: '2026-01', value: '12', group: 'A' },
      { time: '2026-02', value: 'bad' },
      { value: 3 },
      'junk',
    ];
    const line = buildChartConfig(make('line', { data: rows, axisXTitle: '月份' }), 'default');
    expect(line?.data).toEqual([
      { time: '2026-01', value: 12, group: 'A' },
      { time: '2026-02', value: 0 },
    ]);
    expect(line?.axisXTitle).toBe('月份');

    const area = buildChartConfig(make('area', { data: rows, stack: true }), 'default');
    expect(area?.stack).toBe(true);
    const noStack = buildChartConfig(make('area', { data: rows, stack: false }), 'default');
    expect(noStack).not.toHaveProperty('stack');
  });

  it('column 与 bar 根据分组与布局输出 group / stack 且互斥', () => {
    const grouped = [
      { category: '华东', value: 10, group: '2025' },
      { category: '华南', value: 20, group: '2026' },
      { category: '华北', value: 'x' },
    ];
    const col = buildChartConfig(make('column', { data: grouped, seriesLayout: 'group' }), 'default');
    expect(col?.group).toBe(true);
    expect(col).not.toHaveProperty('stack');
    expect(col?.data).toEqual([
      { category: '华东', value: 10, group: '2025' },
      { category: '华南', value: 20, group: '2026' },
      { category: '华北', value: 0 },
    ]);

    const stacked = buildChartConfig(make('bar', { data: grouped, seriesLayout: 'stack' }), 'default');
    expect(stacked?.stack).toBe(true);
    expect(stacked).not.toHaveProperty('group');

    const none = buildChartConfig(make('column', { data: grouped, seriesLayout: 'none' }), 'default');
    expect(none).not.toHaveProperty('group');
    expect(none).not.toHaveProperty('stack');

    const ungrouped = buildChartConfig(
      make('column', { data: [{ category: 'A', value: 1 }], seriesLayout: 'group' }),
      'default',
    );
    expect(ungrouped).not.toHaveProperty('group');
  });

  it('dual-axes 仅保留长度匹配的序列', () => {
    const config = buildChartConfig(
      make('dual-axes', {
        data: {
          categories: ['Q1', 'Q2'],
          series: [
            { type: 'line', data: [1, 2], axisYTitle: '增速' },
            { type: 'bar', data: [3] },
            { type: 'column', data: ['4', 'bad'] },
            'junk',
          ],
        },
      }),
      'default',
    );
    expect(config?.categories).toEqual(['Q1', 'Q2']);
    expect(config?.series).toEqual([
      { type: 'line', data: [1, 2], axisYTitle: '增速' },
      { type: 'column', data: [4, 0] },
    ]);
    // 非对象或缺失 categories 时输出空序列
    const empty = buildChartConfig(make('dual-axes', { data: 'oops' }), 'default');
    expect(empty?.categories).toEqual([]);
    expect(empty?.series).toEqual([]);
  });

  it('pie 限制 innerRadius 范围并支持关闭标签', () => {
    const pie = buildChartConfig(
      make('pie', {
        data: [
          { category: 'A', value: 3 },
          { category: ' ', value: 1 },
        ],
        innerRadius: 2,
        label: false,
      }),
      'default',
    );
    expect(pie?.data).toEqual([{ category: 'A', value: 3 }]);
    expect(pie?.innerRadius).toBe(0.95);
    expect(pie?.label).toBe(false);
    const pieDefault = buildChartConfig(make('pie', { innerRadius: -1 }), 'default');
    expect(pieDefault?.innerRadius).toBe(0);
    expect(pieDefault?.label).toBe(true);
  });

  it('funnel 归一化分类数据', () => {
    const funnel = buildChartConfig(
      make('funnel', {
        data: [
          { category: '曝光', value: 100 },
          { category: '点击', value: '80' },
        ],
      }),
      'default',
    );
    expect(funnel?.data).toEqual([
      { category: '曝光', value: 100 },
      { category: '点击', value: 80 },
    ]);
    expect(funnel?.label).toBe(true);
  });

  it('waterfall 区分总计、阶段总计与普通项', () => {
    const config = buildChartConfig(
      make('waterfall', {
        data: [
          { category: '期初', value: 100 },
          { category: '小计', value: 999, isIntermediateTotal: true },
          { category: '期末', value: 120, isTotal: true },
          { value: 1 },
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([
      { category: '期初', value: 100 },
      { category: '小计', isIntermediateTotal: true },
      { category: '期末', isTotal: true },
    ]);
  });

  it('liquid 限制 percent 并校验 shape', () => {
    const liquid = buildChartConfig(make('liquid', { percent: 1.4, shape: 'pin' }), 'default');
    expect(liquid?.percent).toBe(1);
    expect(liquid?.shape).toBe('pin');
    const fallback = buildChartConfig(make('liquid', { percent: -0.2, shape: 'hexagon' }), 'default');
    expect(fallback?.percent).toBe(0);
    expect(fallback).not.toHaveProperty('shape');
  });

  it('scatter 保留合法 size 并过滤非法值', () => {
    const config = buildChartConfig(
      make('scatter', {
        data: [
          { x: 1, y: 2, group: 'A', size: 5 },
          { x: '3', y: '4', size: '' },
          { x: 'bad', y: null, size: 'abc' },
          null,
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([
      { x: 1, y: 2, group: 'A', size: 5 },
      { x: 3, y: 4 },
      { x: 0, y: 0 },
    ]);
  });

  it('heatmap 支持空值单元格、自定义标签与 label 开关', () => {
    const config = buildChartConfig(
      make('heatmap', {
        label: true,
        data: [
          { row: '周一', column: '上午', value: 3, label: '高' },
          { row: '周一', column: '下午', value: '' },
          { row: '', column: '上午', value: 1 },
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([
      { row: '周一', column: '上午', value: 3, label: '高' },
      { row: '周一', column: '下午', value: null },
    ]);
    expect(config?.label).toBe(true);
    expect(buildChartConfig(make('heatmap', { data: [] }), 'default')?.label).toBe(false);
  });

  it('histogram 仅保留有限数字', () => {
    const config = buildChartConfig(make('histogram', { data: [1, '2', Number.NaN, 3, null] }), 'default');
    expect(config?.data).toEqual([1, 3]);
    expect(buildChartConfig(make('histogram', { data: 'bad' }), 'default')?.data).toEqual([]);
  });

  it('boxplot 与 violin 归一化分布数据', () => {
    const rows = [
      { category: 'A', value: '1', group: 'g1' },
      { category: 'B', value: 2 },
      { category: '', value: 3 },
    ];
    expect(buildChartConfig(make('boxplot', { data: rows }), 'default')?.data).toEqual([
      { category: 'A', value: 1, group: 'g1' },
      { category: 'B', value: 2 },
    ]);
    expect(buildChartConfig(make('violin', { data: rows }), 'default')?.data).toHaveLength(2);
  });

  it('radar 归一化维度并透传 align', () => {
    const config = buildChartConfig(
      make('radar', {
        align: true,
        data: [
          { name: '性能', value: 80, group: '方案A' },
          { name: '成本', value: 60 },
          { name: '', value: 1 },
        ],
      }),
      'default',
    );
    expect(config?.align).toBe(true);
    expect(config?.data).toEqual([
      { name: '性能', value: 80, group: '方案A' },
      { name: '成本', value: 60 },
    ]);
    expect(buildChartConfig(make('radar', { data: [] }), 'default')?.align).toBe(false);
  });

  it('venn 支持字符串或数组 sets 并过滤空集合', () => {
    const config = buildChartConfig(
      make('venn', {
        data: [
          { sets: ['A', 'B'], value: 2, label: '交集' },
          { sets: 'A', value: 5 },
          { sets: [], value: 1 },
          { sets: '  ', value: 1 },
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([
      { sets: ['A', 'B'], value: 2, label: '交集' },
      { sets: 'A', value: 5 },
    ]);
  });

  it('treemap 递归归一化树节点', () => {
    const config = buildChartConfig(
      make('treemap', {
        data: [
          {
            name: '根',
            children: [{ name: '子', value: '5' }, { name: '' }, { name: '空分组', children: [], value: 2 }],
          },
          { name: '' },
          'junk',
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([
      {
        name: '根',
        children: [
          { name: '子', value: 5 },
          { name: '空分组', value: 2 },
        ],
      },
    ]);
  });

  it('sankey 过滤缺失节点并校验 nodeAlign', () => {
    const config = buildChartConfig(
      make('sankey', {
        nodeAlign: 'justify',
        data: [
          { source: 'A', target: 'B', value: 10 },
          { source: 'A', value: 1 },
          { target: 'B', value: 1 },
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([{ source: 'A', target: 'B', value: 10 }]);
    expect(config?.nodeAlign).toBe('justify');
    expect(buildChartConfig(make('sankey', { nodeAlign: 'bad', data: [] }), 'default')).not.toHaveProperty(
      'nodeAlign',
    );
  });

  it('flow-diagram 与 network-graph 过滤无效节点引用', () => {
    const graph = {
      nodes: [{ name: 'A' }, { name: 'B' }, { name: '' }],
      edges: [{ source: 'A', target: 'B', name: '边' }, { source: 'A', target: 'C' }, { source: 'B' }],
    };
    const flow = buildChartConfig(make('flow-diagram', { data: graph }), 'default');
    expect(flow?.data).toEqual({
      nodes: [{ name: 'A' }, { name: 'B' }],
      edges: [{ source: 'A', target: 'B', name: '边' }],
    });
    expect(flow).not.toHaveProperty('layout');

    const network = buildChartConfig(make('network-graph', { data: graph, layout: 'circular' }), 'default');
    expect(network?.layout).toBe('circular');
    expect(
      buildChartConfig(make('network-graph', { data: graph, layout: 'bad' }), 'default'),
    ).not.toHaveProperty('layout');
    expect(buildChartConfig(make('flow-diagram', { data: 'bad' }), 'default')?.data).toEqual({
      nodes: [],
      edges: [],
    });
  });

  it('mindmap 与 indented-tree 归一化树并校验方向', () => {
    const tree = {
      name: '主题',
      children: [{ name: '分支', children: [{ name: '叶子' }, null] }, { name: '' }],
    };
    const mindmap = buildChartConfig(make('mindmap', { data: tree, direction: 'LR' }), 'default');
    expect(mindmap?.data).toEqual({
      name: '主题',
      children: [{ name: '分支', children: [{ name: '叶子' }] }],
    });
    expect(mindmap?.direction).toBe('LR');
    expect(
      buildChartConfig(make('indented-tree', { data: tree, direction: 'X' }), 'default'),
    ).not.toHaveProperty('direction');
    expect(buildChartConfig(make('mindmap', { data: { children: [] } }), 'default')).not.toHaveProperty(
      'data',
    );
  });

  it('organization-chart 保留节点描述', () => {
    const config = buildChartConfig(
      make('organization-chart', {
        data: { name: 'CEO', description: '负责人', children: [{ name: 'CTO' }] },
      }),
      'default',
    );
    expect(config?.data).toEqual({ name: 'CEO', description: '负责人', children: [{ name: 'CTO' }] });
    expect(buildChartConfig(make('organization-chart', {}), 'default')).not.toHaveProperty('data');
  });

  it('fishbone-diagram 校验纹理样式', () => {
    const rough = buildChartConfig(
      make('fishbone-diagram', { data: { name: '结果', children: [{ name: '原因' }] }, texture: 'rough' }),
      'default',
    );
    expect(rough?.style).toEqual({ texture: 'rough' });
    const plain = buildChartConfig(
      make('fishbone-diagram', { data: { name: '结果' }, texture: 'other' }),
      'default',
    );
    expect(plain).not.toHaveProperty('style');
  });

  it('word-cloud 过滤非正数词频', () => {
    const config = buildChartConfig(
      make('word-cloud', {
        data: [
          { text: '洞察', value: 10 },
          { text: '噪声', value: 0 },
          { text: '负数', value: -2 },
          { text: '', value: 5 },
        ],
      }),
      'default',
    );
    expect(config?.data).toEqual([{ text: '洞察', value: 10 }]);
  });

  it('table 仅保留对象行', () => {
    const config = buildChartConfig(
      make('table', { data: [{ 名称: 'A', 数值: 1 }, 'junk', null, [1, 2]] }),
      'default',
    );
    expect(config?.data).toEqual([{ 名称: 'A', 数值: 1 }]);
  });

  it('summary 输出 T8 文本结构', () => {
    const config = buildChartConfig(
      make('summary', { text: 'T8 摘要正文', theme: 'paper', title: '忽略标题' }),
      'gpt-vis',
    );
    expect(config).toEqual({ type: 'summary', text: 'T8 摘要正文', theme: 'paper' });
    expect(buildChartConfig(make('summary', {}), 'dark')).toEqual({
      type: 'summary',
      text: '',
      theme: 'dark',
    });
  });

  it('默认部件配置与构建结果保持类型一致', () => {
    const line = getWidgetDefinition('line');
    const config = buildChartConfig(make('line', line.defaultProps), 'gpt-vis');
    expect(Array.isArray(config?.data)).toBe(true);
    expect((config?.data as unknown[]).length).toBeGreaterThan(0);
  });
});
