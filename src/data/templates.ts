import { createBlankProject, createDefaultWidgetStyle, createWidget } from '@/lib/factories';
import { deepClone } from '@/lib/utils';
import type {
  Project,
  ProjectTemplate,
  Widget,
  WidgetBorder,
  WidgetStyle,
  WidgetType,
} from '@/types/dashboard';

/** 构造卡片式部件：白底、细描边、圆角与内边距 */
function card(
  type: WidgetType,
  overrides: Partial<Widget> & { border?: Partial<WidgetBorder>; padding?: number } = {},
): Widget {
  const { border, padding, style, ...rest } = overrides;
  const baseStyle: WidgetStyle = {
    ...createDefaultWidgetStyle(),
    background: '#ffffff',
    border: { style: 'solid', width: 1, color: '#e6e9f2', radius: 18, ...border },
    padding: { top: padding ?? 14, right: padding ?? 14, bottom: padding ?? 14, left: padding ?? 14 },
  };
  return createWidget(type, {
    ...rest,
    style: {
      ...baseStyle,
      ...style,
      border: { ...baseStyle.border, ...style?.border, ...border },
      padding: { ...baseStyle.padding, ...style?.padding },
    },
  });
}

/** 模板一：增长驾驶舱（默认首屏示例，1920 × 1080） */
function createGrowthTemplate(): Project {
  const widgets: Widget[] = [
    // 顶部品牌色带
    createWidget('rect', {
      name: '顶部色带',
      x: 0,
      y: 0,
      width: 1920,
      height: 8,
      zIndex: 1,
      locked: true,
      props: { fill: '#3b5bff', radius: 0, borderWidth: 0, borderColor: '#3b5bff' },
    }),
    createWidget('text', {
      name: '主标题',
      x: 64,
      y: 46,
      width: 820,
      height: 60,
      zIndex: 2,
      props: {
        content: '增长驾驶舱',
        fontSize: 42,
        fontWeight: '700',
        color: '#141a2e',
        align: 'left',
        lineHeight: 1.2,
      },
    }),
    createWidget('text', {
      name: '副标题',
      x: 66,
      y: 112,
      width: 760,
      height: 32,
      zIndex: 2,
      props: {
        content: '核心业务指标总览 · 2026 年 Q4',
        fontSize: 18,
        fontWeight: '400',
        color: '#717a90',
        align: 'left',
        lineHeight: 1.4,
      },
    }),
    createWidget('datetime', {
      name: '数据时间',
      x: 1330,
      y: 72,
      width: 526,
      height: 40,
      zIndex: 2,
      props: {
        format: 'cn-date',
        prefix: '数据更新于 ',
        fontSize: 16,
        fontWeight: '500',
        color: '#717a90',
        live: false,
      },
    }),

    // 第一行：趋势与构成
    card('line', {
      name: '用户增长趋势',
      x: 64,
      y: 172,
      width: 584,
      height: 344,
      zIndex: 3,
      props: { title: '用户增长趋势', subtitle: '年度活跃用户（万）', axisXTitle: '', axisYTitle: '' },
    }),
    card('column', {
      name: '渠道销售额',
      x: 668,
      y: 172,
      width: 588,
      height: 344,
      zIndex: 3,
      props: { title: '渠道销售额', subtitle: '线上 / 线下季度对比（万元）', axisXTitle: '', axisYTitle: '' },
    }),
    card('pie', {
      name: '流量来源构成',
      x: 1276,
      y: 172,
      width: 580,
      height: 344,
      zIndex: 3,
      props: { title: '流量来源构成', subtitle: '各渠道访问占比', innerRadius: 0.58 },
    }),

    // 第二行：转化、评估与洞察
    card('funnel', {
      name: '转化漏斗',
      x: 64,
      y: 536,
      width: 400,
      height: 340,
      zIndex: 3,
      props: { title: '转化漏斗', subtitle: '从曝光到付费', label: false },
    }),
    card('radar', {
      name: '产品竞争力',
      x: 484,
      y: 536,
      width: 420,
      height: 340,
      zIndex: 3,
      props: { title: '产品竞争力', subtitle: '本产品 vs 竞品', align: true },
    }),
    card('summary', {
      name: '增长洞察',
      x: 924,
      y: 536,
      width: 932,
      height: 340,
      zIndex: 3,
      padding: 22,
      props: { text: '' },
    }),

    // 底部洞察条
    createWidget('rect', {
      name: '洞察底条',
      x: 64,
      y: 900,
      width: 1792,
      height: 104,
      zIndex: 3,
      props: { fill: '#eef1ff', radius: 20, borderWidth: 0, borderColor: '#eef1ff' },
    }),
    createWidget('icon', {
      name: '洞察图标',
      x: 92,
      y: 928,
      width: 48,
      height: 48,
      zIndex: 4,
      props: { name: 'BulbOutlined', size: 36, color: '#3b5bff', spin: false },
    }),
    createWidget('text', {
      name: '洞察文案',
      x: 156,
      y: 934,
      width: 1600,
      height: 40,
      zIndex: 4,
      props: {
        content: '洞察：线上渠道与华东区域是 Q4 增长主引擎，建议加大对高转化流量渠道的投放。',
        fontSize: 20,
        fontWeight: '500',
        color: '#2b3a67',
        align: 'left',
        lineHeight: 1.4,
      },
    }),
  ];

  const project = createBlankProject('增长驾驶舱', 'gpt-vis');
  project.board = { ...project.board, width: 1920, height: 1080, backgroundColor: '#f5f6fb' };
  // 洞察摘要使用富文本内容
  const summary = widgets.find((widget) => widget.type === 'summary');
  if (summary) summary.props.text = deepClone(SUMMARY_SAMPLE);
  project.widgets = widgets;
  return project;
}

const SUMMARY_SAMPLE = `# 增长洞察

[2026 年 Q4](time_desc)，[月活跃用户](metric_name)达到 [128 万](metric_value, origin=1280000)，环比增长 [9.8%](ratio_value, origin=0.098, assessment="positive")，整体呈现[稳健增长](trend_desc, assessment="positive")趋势。

[线上渠道](dim_value)贡献了 [64%](contribute_ratio, origin=0.64, assessment="positive") 的新增用户，其中[华东地区](dim_value)表现最为突出，客单价环比提升 [5.1%](ratio_value, origin=0.051, assessment="positive")。

[西南地区](dim_value)的[付费转化率](metric_name)仍低于均值 [1.2 个百分点](difference, detail=[4.6, 5.8])，下季度将作为重点优化市场。`;

/** 模板二：运营周报（1440 × 900，产品蓝主题） */
function createOperationsTemplate(): Project {
  const project = createBlankProject('运营周报', 'product');
  project.board = { ...project.board, width: 1440, height: 900, backgroundColor: '#eef3fb' };
  project.widgets = [
    createWidget('text', {
      name: '周报标题',
      x: 48,
      y: 36,
      width: 700,
      height: 52,
      zIndex: 2,
      props: {
        content: '运营周报 · 第 51 周',
        fontSize: 34,
        fontWeight: '700',
        color: '#0f2557',
        align: 'left',
        lineHeight: 1.25,
      },
    }),
    createWidget('text', {
      name: '周报副标题',
      x: 50,
      y: 92,
      width: 640,
      height: 28,
      zIndex: 2,
      props: {
        content: '核心渠道表现、品类销量与指标明细',
        fontSize: 16,
        fontWeight: '400',
        color: '#5b6b8c',
        align: 'left',
        lineHeight: 1.4,
      },
    }),
    card('bar', {
      name: '品类销量排行',
      x: 48,
      y: 148,
      width: 440,
      height: 360,
      zIndex: 3,
      props: { title: '品类销量排行', subtitle: '单位：万台' },
    }),
    card('area', {
      name: '访问趋势',
      x: 508,
      y: 148,
      width: 884,
      height: 360,
      zIndex: 3,
      props: { title: '访问趋势', subtitle: '近六年月均访问量（万）', stack: false },
    }),
    card('table', {
      name: '核心指标明细',
      x: 48,
      y: 528,
      width: 680,
      height: 324,
      zIndex: 3,
      props: { title: '核心指标明细' },
    }),
    card('word-cloud', {
      name: '用户反馈热词',
      x: 748,
      y: 528,
      width: 644,
      height: 324,
      zIndex: 3,
      props: { title: '用户反馈热词', subtitle: '近 7 天提及频次' },
    }),
  ];
  return project;
}

/** 模板三：夜航监控（深色主题，1600 × 900） */
function createMonitorTemplate(): Project {
  const project = createBlankProject('夜航监控', 'midnight');
  project.board = { ...project.board, width: 1600, height: 900, backgroundColor: '#0a1024' };
  const darkCard = (type: WidgetType, overrides: Partial<Widget> = {}) =>
    card(type, {
      ...overrides,
      style: {
        ...createDefaultWidgetStyle(),
        background: 'rgba(20, 30, 58, 0.72)',
        border: { style: 'solid', width: 1, color: 'rgba(120, 150, 220, 0.22)', radius: 18 },
        padding: { top: 14, right: 14, bottom: 14, left: 14 },
      },
    });
  project.widgets = [
    createWidget('text', {
      name: '监控标题',
      x: 48,
      y: 34,
      width: 700,
      height: 52,
      zIndex: 2,
      props: {
        content: '夜航监控中心',
        fontSize: 34,
        fontWeight: '700',
        color: '#eef3ff',
        align: 'left',
        lineHeight: 1.25,
      },
    }),
    createWidget('datetime', {
      name: '实时时钟',
      x: 1240,
      y: 44,
      width: 312,
      height: 40,
      zIndex: 2,
      props: { format: 'full', prefix: '', fontSize: 18, fontWeight: '500', color: '#8fa3d0', live: true },
    }),
    darkCard('liquid', {
      name: '服务可用性',
      x: 48,
      y: 140,
      width: 360,
      height: 330,
      zIndex: 3,
      props: { percent: 0.995, shape: 'circle', title: '服务可用性' },
    }),
    darkCard('sankey', {
      name: '流量路径',
      x: 428,
      y: 140,
      width: 540,
      height: 330,
      zIndex: 3,
      props: { title: '实时流量路径', nodeAlign: 'justify' },
    }),
    darkCard('network-graph', {
      name: '服务依赖',
      x: 988,
      y: 140,
      width: 564,
      height: 330,
      zIndex: 3,
      props: { title: '服务依赖拓扑', layout: 'force' },
    }),
    darkCard('heatmap', {
      name: '时段负载热力',
      x: 48,
      y: 490,
      width: 600,
      height: 362,
      zIndex: 3,
      props: { title: '时段负载热力', label: true },
    }),
    darkCard('histogram', {
      name: '响应耗时分布',
      x: 668,
      y: 490,
      width: 420,
      height: 362,
      zIndex: 3,
      props: { title: '响应耗时分布', axisXTitle: '', axisYTitle: '请求数' },
    }),
    darkCard('fishbone-diagram', {
      name: '告警根因分析',
      x: 1108,
      y: 490,
      width: 444,
      height: 362,
      zIndex: 3,
      props: { title: '告警根因分析', texture: 'default' },
    }),
  ];
  return project;
}

/** 模板列表（空白模板放最后，其余按展示顺序） */
export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'growth',
    name: '增长驾驶舱',
    description: '1920 × 1080 · 趋势、渠道、转化与洞察的完整经营看板',
    accent: '#3b5bff',
    create: createGrowthTemplate,
  },
  {
    id: 'operations',
    name: '运营周报',
    description: '1440 × 900 · 排行、趋势、明细与反馈热词',
    accent: '#0e8175',
    create: createOperationsTemplate,
  },
  {
    id: 'monitor',
    name: '夜航监控',
    description: '1600 × 900 · 深色主题实时监控大屏',
    accent: '#22d3ee',
    create: createMonitorTemplate,
  },
  {
    id: 'blank',
    name: '空白画板',
    description: '1920 × 1080 · 从零开始自由创作',
    accent: '#94a3b8',
    create: () => createBlankProject('未命名画板'),
  },
];

/** 默认模板（首次打开且无本地存储时使用） */
export function createDefaultProject(): Project {
  return createGrowthTemplate();
}
