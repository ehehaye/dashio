import {
  AimOutlined,
  AlignLeftOutlined,
  ApartmentOutlined,
  AreaChartOutlined,
  BarChartOutlined,
  BlockOutlined,
  BorderOutlined,
  BranchesOutlined,
  ClockCircleOutlined,
  DashboardOutlined,
  DeploymentUnitOutlined,
  DotChartOutlined,
  FileTextOutlined,
  FontSizeOutlined,
  FunnelPlotOutlined,
  HeatMapOutlined,
  LineChartOutlined,
  NodeIndexOutlined,
  PartitionOutlined,
  PictureOutlined,
  PieChartOutlined,
  RadarChartOutlined,
  ShareAltOutlined,
  SmileOutlined,
  TableOutlined,
} from '@ant-design/icons';
import type { DataField, PropField, WidgetCategory, WidgetDefinition, WidgetType } from '@/types/dashboard';
import { THEMES } from './themes';

/** 组件库分类元信息 */
export const CATEGORIES: { id: WidgetCategory; label: string; description: string }[] = [
  { id: 'trend', label: '趋势', description: '随时间变化与分类比较' },
  { id: 'composition', label: '占比', description: '构成比例与阶段转化' },
  { id: 'distribution', label: '分布', description: '分布形态与变量关系' },
  { id: 'hierarchy', label: '层级', description: '层级结构与流向关系' },
  { id: 'textual', label: '文本表格', description: '文本洞察与精确查阅' },
  { id: 'basic', label: '基础元素', description: '自由排版所需的图形与装饰' },
];

/** 主题下拉选项：继承画板 + 全部内置主题 */
export const THEME_OPTIONS = [
  { label: '继承画板', value: 'inherit' },
  ...THEMES.map((theme) => ({ label: theme.label, value: theme.id })),
];

const AXIS_FIELDS: PropField[] = [
  { key: 'axisXTitle', label: 'X 轴标题', type: 'text', placeholder: '例如：时间' },
  { key: 'axisYTitle', label: 'Y 轴标题', type: 'text', placeholder: '例如：销售额（万元）' },
];

const SERIES_LAYOUT_FIELD: PropField = {
  key: 'seriesLayout',
  label: '多系列布局',
  type: 'select',
  help: '数据包含「分组」列时生效：分组为并排对比，堆叠为累计构成。',
  options: [
    { label: '默认（不分组）', value: 'none' },
    { label: '分组并排', value: 'group' },
    { label: '堆叠累计', value: 'stack' },
  ],
};

/** 通用图表配置（所有图表共有） */
const COMMON_CHART_PROPS = {
  title: '',
  subtitle: '',
  theme: 'inherit',
};

const COMMON_CHART_FIELDS: PropField[] = [
  { key: 'title', label: '标题', type: 'text', placeholder: '输入图表标题' },
  { key: 'subtitle', label: '副标题', type: 'text', placeholder: '可选的补充说明' },
  { key: 'theme', label: '主题', type: 'select', options: THEME_OPTIONS },
];

// ---------------------------------------------------------------------------
// 数据列定义（用于表格编辑）
// ---------------------------------------------------------------------------

const F_TIME: DataField = { key: 'time', label: '时间', type: 'text', width: 1.1 };
const F_VALUE: DataField = { key: 'value', label: '数值', type: 'number', width: 1 };
const F_GROUP: DataField = { key: 'group', label: '分组', type: 'text', width: 1, placeholder: '可选' };
const F_CATEGORY: DataField = { key: 'category', label: '分类', type: 'text', width: 1.2 };

const F_GROUPED: DataField[] = [F_CATEGORY, F_VALUE, F_GROUP];

// ---------------------------------------------------------------------------
// 复杂 JSON 数据的默认样例
// ---------------------------------------------------------------------------

const DUAL_AXES_DATA = {
  categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
  series: [
    { type: 'column', data: [120, 132, 101, 134, 90, 230], axisYTitle: '销售额（万元）' },
    { type: 'line', data: [0.22, 0.25, 0.28, 0.31, 0.3, 0.36], axisYTitle: '转化率' },
  ],
};

const HISTOGRAM_DATA = [
  12, 15, 18, 22, 24, 25, 27, 30, 31, 33, 34, 36, 38, 39, 41, 44, 46, 49, 52, 55, 58, 62, 67, 74,
];

const VENN_DATA = [
  { sets: ['设计', '开发'], value: 3 },
  { sets: ['设计', '产品'], value: 2 },
  { sets: ['开发', '产品'], value: 4 },
  { sets: ['设计', '开发', '产品'], value: 5 },
  { sets: '设计', value: 6 },
  { sets: '开发', value: 5 },
  { sets: '产品', value: 4 },
];

const TREEMAP_DATA = [
  {
    name: '技术',
    children: [
      { name: '前端', value: 38 },
      { name: '后端', value: 52 },
      { name: '算法', value: 24 },
    ],
  },
  {
    name: '产品',
    children: [
      { name: '增长', value: 30 },
      { name: '商业化', value: 22 },
    ],
  },
  { name: '设计', value: 42 },
  { name: '运营', value: 31 },
];

const FLOW_DATA = {
  nodes: [
    { name: '需求评审' },
    { name: '方案设计' },
    { name: '开发实现' },
    { name: '测试验收' },
    { name: '上线发布' },
  ],
  edges: [
    { source: '需求评审', target: '方案设计' },
    { source: '方案设计', target: '开发实现' },
    { source: '开发实现', target: '测试验收' },
    { source: '测试验收', target: '上线发布' },
    { source: '测试验收', target: '开发实现', name: '缺陷返工' },
  ],
};

const NETWORK_DATA = {
  nodes: [
    { name: '核心平台' },
    { name: '数据中台' },
    { name: '用户中心' },
    { name: '支付网关' },
    { name: '消息服务' },
    { name: '风控引擎' },
    { name: '报表服务' },
  ],
  edges: [
    { source: '核心平台', target: '用户中心' },
    { source: '核心平台', target: '支付网关' },
    { source: '核心平台', target: '数据中台' },
    { source: '数据中台', target: '报表服务' },
    { source: '用户中心', target: '风控引擎' },
    { source: '支付网关', target: '风控引擎' },
    { source: '核心平台', target: '消息服务' },
    { source: '支付网关', target: '消息服务' },
    { source: '数据中台', target: '风控引擎' },
  ],
};

const MINDMAP_DATA = {
  name: '可视化设计器',
  children: [
    { name: '画布', children: [{ name: '缩放' }, { name: '框选' }, { name: '网格' }] },
    { name: '组件', children: [{ name: '图表' }, { name: '基础元素' }] },
    { name: '样式', children: [{ name: '边框' }, { name: '主题' }] },
  ],
};

const INDENTED_TREE_DATA = {
  name: 'Dashio',
  children: [
    {
      name: '组件库',
      children: [{ name: '趋势图表' }, { name: '基础元素' }],
    },
    {
      name: '画布',
      children: [{ name: '缩放与适应' }, { name: '框选与对齐' }],
    },
    { name: '预览与导出' },
  ],
};

const ORG_DATA = {
  name: '产品研发中心',
  description: '负责人',
  children: [
    {
      name: '产品设计部',
      description: '产品经理 · 设计师',
      children: [{ name: '用户研究组' }, { name: '交互设计组' }],
    },
    {
      name: '前端研发部',
      description: 'Web · 可视化',
      children: [{ name: '可视化组' }, { name: '工程效能组' }],
    },
    {
      name: '后端研发部',
      description: '服务端 · 数据',
      children: [{ name: '平台组' }, { name: '数据组' }],
    },
  ],
};

const FISHBONE_DATA = {
  name: '交付延期',
  children: [
    { name: '需求', children: [{ name: '变更频繁' }, { name: '验收标准不清' }] },
    { name: '技术', children: [{ name: '历史债务' }, { name: '联调依赖多' }] },
    { name: '资源', children: [{ name: '人力不足' }] },
    { name: '流程', children: [{ name: '评审耗时' }] },
  ],
};

const TABLE_DATA = [
  { 指标: '月活跃用户', 本月: '128,430', 上月: '116,920', 环比: '+9.8%' },
  { 指标: '新增注册', 本月: '24,180', 上月: '20,640', 环比: '+17.2%' },
  { 指标: '付费转化率', 本月: '4.6%', 上月: '4.1%', 环比: '+0.5pp' },
  { 指标: '客单价', 本月: '¥328', 上月: '¥312', 环比: '+5.1%' },
  { 指标: '次日留存', 本月: '43.2%', 上月: '41.8%', 环比: '+1.4pp' },
];

const SUMMARY_TEXT = `# 增长概览

[2026 年 Q4](time_desc)，[月活跃用户](metric_name)达到 [128 万](metric_value, origin=1280000)，环比增长 [9.8%](ratio_value, origin=0.098, assessment="positive")，整体呈现[稳健增长](trend_desc, assessment="positive")趋势。

[线上渠道](dim_value)贡献了 [64%](contribute_ratio, origin=0.64, assessment="positive") 的新增用户，其中[华东地区](dim_value)表现最为突出，客单价环比提升 [5.1%](ratio_value, origin=0.051, assessment="positive")。`;

/** 箱线图 / 小提琴图共用的分布样例 */
const DISTRIBUTION_ROWS = ['A 组', 'B 组', 'C 组'].flatMap((category, index) => {
  const base = [62, 55, 70][index] ?? 60;
  const samples = [0, 7, 11, 15, 19, 24, 31];
  return samples.map((offset, i) => ({
    category,
    value: base + offset + ((i * 3 + index) % 5),
  }));
});

/** 折线 / 面积共用的趋势样例 */
const TREND_ROWS = [
  { time: '2020', value: 128 },
  { time: '2021', value: 156 },
  { time: '2022', value: 149 },
  { time: '2023', value: 188 },
  { time: '2024', value: 226 },
  { time: '2025', value: 274 },
];

/** 散点图样例：三组商品 */
const SCATTER_ROWS = [
  { x: 12, y: 34, group: '入门款' },
  { x: 18, y: 40, group: '入门款' },
  { x: 22, y: 46, group: '入门款' },
  { x: 15, y: 30, group: '入门款' },
  { x: 32, y: 68, group: '旗舰款' },
  { x: 38, y: 74, group: '旗舰款' },
  { x: 42, y: 80, group: '旗舰款' },
  { x: 35, y: 62, group: '旗舰款' },
  { x: 26, y: 52, group: '定制款' },
  { x: 30, y: 58, group: '定制款' },
  { x: 34, y: 64, group: '定制款' },
  { x: 28, y: 48, group: '定制款' },
];

/** 热力图样例：工作日 × 时段 */
const HEATMAP_ROWS = (() => {
  const days = ['周一', '周二', '周三', '周四', '周五'];
  const hours = ['09:00', '11:00', '13:00', '15:00', '17:00'];
  const matrix = [
    [12, 28, 18, 34, 22],
    [15, 32, 20, 38, 26],
    [18, 36, 22, 42, 30],
    [16, 34, 19, 40, 28],
    [20, 41, 25, 46, 33],
  ];
  return days.flatMap((row, i) => hours.map((column, j) => ({ row, column, value: matrix[i]?.[j] ?? 0 })));
})();

/** 雷达图样例：本产品 vs 竞品 */
const RADAR_ROWS = ['性能', '体验', '功能', '稳定', '服务', '性价比'].flatMap((name, index) => [
  { name, value: [88, 92, 84, 90, 86, 78][index] ?? 80, group: '本产品' },
  { name, value: [76, 74, 82, 78, 70, 84][index] ?? 75, group: '竞品' },
]);

/** 桑基图样例：转化路径 */
const SANKEY_ROWS = [
  { source: '访问', target: '注册', value: 120 },
  { source: '访问', target: '浏览', value: 260 },
  { source: '注册', target: '试用', value: 86 },
  { source: '注册', target: '流失', value: 34 },
  { source: '浏览', target: '下单', value: 96 },
  { source: '试用', target: '下单', value: 62 },
  { source: '下单', target: '支付', value: 140 },
];

/** 词云样例 */
const WORD_CLOUD_ROWS = [
  { text: '数据可视化', value: 36 },
  { text: '仪表盘', value: 28 },
  { text: '实时监控', value: 24 },
  { text: '交互设计', value: 20 },
  { text: '性能优化', value: 18 },
  { text: '数据分析', value: 16 },
  { text: '图表', value: 15 },
  { text: '拖拽布局', value: 13 },
  { text: '主题定制', value: 11 },
  { text: '多端适配', value: 9 },
  { text: '团队协作', value: 8 },
  { text: '智能洞察', value: 6 },
];

// ---------------------------------------------------------------------------
// 部件注册表（34 种）
// ---------------------------------------------------------------------------

const chart = (def: Omit<WidgetDefinition, 'isChart'>): WidgetDefinition => ({
  ...def,
  isChart: true,
  defaultProps: { ...COMMON_CHART_PROPS, ...def.defaultProps },
  propFields: [...COMMON_CHART_FIELDS, ...(def.propFields ?? [])],
});

const basic = (def: Omit<WidgetDefinition, 'isChart' | 'dataSchema'>): WidgetDefinition => ({
  ...def,
  isChart: false,
  dataSchema: { mode: 'none' },
});

export const WIDGET_REGISTRY: WidgetDefinition[] = [
  // ------------------------------ 趋势 ------------------------------
  chart({
    type: 'line',
    label: '折线图',
    category: 'trend',
    description: '展示指标随时间变化的趋势',
    icon: LineChartOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: TREND_ROWS,
      axisXTitle: '年份',
      axisYTitle: '用户数（万）',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '数据点',
      fields: [F_TIME, F_VALUE, F_GROUP],
    },
    propFields: AXIS_FIELDS,
    keywords: ['line', '趋势', '折线'],
  }),
  chart({
    type: 'area',
    label: '面积图',
    category: 'trend',
    description: '强调趋势与总量变化的面积图',
    icon: AreaChartOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: TREND_ROWS,
      stack: false,
      axisXTitle: '年份',
      axisYTitle: '用户数（万）',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '数据点',
      fields: [F_TIME, F_VALUE, F_GROUP],
    },
    propFields: [
      ...AXIS_FIELDS,
      { key: 'stack', label: '堆叠显示', type: 'switch', help: '多系列时累计堆叠展示' },
    ],
    keywords: ['area', '面积', '趋势'],
  }),
  chart({
    type: 'column',
    label: '柱状图',
    category: 'trend',
    description: '比较不同分类的数值大小',
    icon: BarChartOutlined,
    defaultSize: { width: 560, height: 340 },
    defaultProps: {
      data: [
        { category: '一季度', value: 320, group: '线上' },
        { category: '一季度', value: 210, group: '线下' },
        { category: '二季度', value: 410, group: '线上' },
        { category: '二季度', value: 260, group: '线下' },
        { category: '三季度', value: 470, group: '线上' },
        { category: '三季度', value: 300, group: '线下' },
        { category: '四季度', value: 560, group: '线上' },
        { category: '四季度', value: 340, group: '线下' },
      ],
      seriesLayout: 'group',
      axisXTitle: '季度',
      axisYTitle: '销售额（万元）',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '数据行',
      fields: F_GROUPED,
    },
    propFields: [...AXIS_FIELDS, SERIES_LAYOUT_FIELD],
    keywords: ['column', '柱状', 'bar', '对比'],
  }),
  chart({
    type: 'bar',
    label: '条形图',
    category: 'trend',
    description: '适合长标签或较多分类的横向比较',
    icon: AlignLeftOutlined,
    defaultSize: { width: 560, height: 340 },
    defaultProps: {
      data: [
        { category: '智能手表', value: 86 },
        { category: '无线耳机', value: 72 },
        { category: '平板电脑', value: 58 },
        { category: '智能音箱', value: 45 },
        { category: '运动手环', value: 39 },
      ],
      seriesLayout: 'none',
      axisXTitle: '品类',
      axisYTitle: '销量（万台）',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '数据行',
      fields: F_GROUPED,
    },
    propFields: [...AXIS_FIELDS, SERIES_LAYOUT_FIELD],
    keywords: ['bar', '条形', '排行'],
  }),
  chart({
    type: 'dual-axes',
    label: '双轴图',
    category: 'trend',
    description: '共享分类轴的两种量纲对比',
    icon: DashboardOutlined,
    defaultSize: { width: 580, height: 340 },
    defaultProps: {
      data: DUAL_AXES_DATA,
      axisXTitle: '月份',
    },
    dataSchema: {
      mode: 'json',
      jsonHint:
        '{ "categories": string[], "series": [{ "type": "line" | "column", "data": number[], "axisYTitle": string }] }',
    },
    propFields: [{ key: 'axisXTitle', label: 'X 轴标题', type: 'text', placeholder: '例如：月份' }],
    keywords: ['dual', '双轴', '组合'],
  }),

  // ------------------------------ 占比 ------------------------------
  chart({
    type: 'pie',
    label: '饼图',
    category: 'composition',
    description: '展示各类别占整体的比例',
    icon: PieChartOutlined,
    defaultSize: { width: 440, height: 340 },
    defaultProps: {
      data: [
        { category: '搜索引擎', value: 548 },
        { category: '直接访问', value: 335 },
        { category: '邮件营销', value: 234 },
        { category: '联盟广告', value: 147 },
        { category: '视频广告', value: 102 },
      ],
      innerRadius: 0.55,
      label: true,
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '扇区',
      fields: [
        { key: 'category', label: '分类', type: 'text', width: 1.3 },
        { key: 'value', label: '数值', type: 'number', width: 1 },
      ],
    },
    propFields: [
      {
        key: 'innerRadius',
        label: '内半径',
        type: 'slider',
        min: 0,
        max: 0.8,
        step: 0.05,
        help: '0 为实心饼图，0.5 左右为环形图',
      },
      { key: 'label', label: '显示数值标签', type: 'switch' },
    ],
    keywords: ['pie', '饼图', '环图', '占比'],
  }),
  chart({
    type: 'funnel',
    label: '漏斗图',
    category: 'composition',
    description: '展示业务流程各阶段的转化',
    icon: FunnelPlotOutlined,
    defaultSize: { width: 460, height: 360 },
    defaultProps: {
      data: [
        { category: '曝光', value: 1000 },
        { category: '访问', value: 760 },
        { category: '注册', value: 520 },
        { category: '试用', value: 310 },
        { category: '付费', value: 180 },
      ],
      label: true,
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '阶段',
      fields: [
        { key: 'category', label: '阶段', type: 'text', width: 1.3 },
        { key: 'value', label: '数值', type: 'number', width: 1 },
      ],
    },
    propFields: [{ key: 'label', label: '显示数值标签', type: 'switch' }],
    keywords: ['funnel', '漏斗', '转化'],
  }),
  chart({
    type: 'waterfall',
    label: '瀑布图',
    category: 'composition',
    description: '展示累计增减与阶段性汇总',
    icon: PartitionOutlined,
    defaultSize: { width: 540, height: 340 },
    defaultProps: {
      data: [
        { category: '1月', value: 120, isTotal: false, isIntermediateTotal: false },
        { category: '2月', value: 80, isTotal: false, isIntermediateTotal: false },
        { category: '3月', value: -35, isTotal: false, isIntermediateTotal: false },
        { category: '4月', value: 60, isTotal: false, isIntermediateTotal: false },
        { category: '合计', value: 0, isTotal: true, isIntermediateTotal: false },
      ],
      axisXTitle: '月份',
      axisYTitle: '利润（万元）',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '项目',
      fields: [
        { key: 'category', label: '分类', type: 'text', width: 1.1 },
        { key: 'value', label: '增减值', type: 'number', width: 1 },
        { key: 'isTotal', label: '总计', type: 'boolean', width: 0.8 },
        { key: 'isIntermediateTotal', label: '小计', type: 'boolean', width: 0.8 },
      ],
    },
    propFields: AXIS_FIELDS,
    keywords: ['waterfall', '瀑布', '累计'],
  }),
  chart({
    type: 'liquid',
    label: '水波图',
    category: 'composition',
    description: '展示单个核心指标的完成比例',
    icon: SmileOutlined,
    defaultSize: { width: 320, height: 300 },
    defaultProps: {
      percent: 0.72,
      shape: 'circle',
      label: true,
    },
    dataSchema: { mode: 'none' },
    propFields: [
      {
        key: 'percent',
        label: '占比',
        type: 'slider',
        min: 0,
        max: 1,
        step: 0.01,
        help: '取值范围 0 ~ 1，例如 0.72 表示 72%',
      },
      {
        key: 'shape',
        label: '形状',
        type: 'select',
        options: [
          { label: '圆形', value: 'circle' },
          { label: '矩形', value: 'rect' },
          { label: '水滴', value: 'pin' },
          { label: '三角形', value: 'triangle' },
        ],
      },
      { key: 'label', label: '显示百分比标签', type: 'switch' },
    ],
    keywords: ['liquid', '水波', '进度'],
  }),

  // ------------------------------ 分布 ------------------------------
  chart({
    type: 'scatter',
    label: '散点图',
    category: 'distribution',
    description: '观察两个数值变量之间的关系',
    icon: DotChartOutlined,
    defaultSize: { width: 540, height: 340 },
    defaultProps: {
      data: SCATTER_ROWS,
      axisXTitle: '客单价（百元）',
      axisYTitle: '满意度得分',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '数据点',
      fields: [
        { key: 'x', label: 'X', type: 'number', width: 0.8 },
        { key: 'y', label: 'Y', type: 'number', width: 0.8 },
        { key: 'group', label: '分组', type: 'text', width: 1, placeholder: '可选' },
        { key: 'size', label: '大小', type: 'number', width: 0.8, placeholder: '可选' },
      ],
    },
    propFields: AXIS_FIELDS,
    keywords: ['scatter', '散点', '相关'],
  }),
  chart({
    type: 'heatmap',
    label: '热力图',
    category: 'distribution',
    description: '以颜色深浅呈现行列矩阵的数值',
    icon: HeatMapOutlined,
    defaultSize: { width: 540, height: 340 },
    defaultProps: {
      data: HEATMAP_ROWS,
      label: false,
      axisXTitle: '时段',
      axisYTitle: '工作日',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '单元格',
      fields: [
        { key: 'row', label: '行', type: 'text', width: 0.9 },
        { key: 'column', label: '列', type: 'text', width: 0.9 },
        { key: 'value', label: '数值', type: 'number', width: 0.9 },
        { key: 'label', label: '文本', type: 'text', width: 0.9, placeholder: '可选' },
      ],
    },
    propFields: [...AXIS_FIELDS, { key: 'label', label: '显示单元格数值', type: 'switch' }],
    keywords: ['heatmap', '热力', '矩阵'],
  }),
  chart({
    type: 'histogram',
    label: '直方图',
    category: 'distribution',
    description: '展示连续样本的频次分布',
    icon: BarChartOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: HISTOGRAM_DATA,
      axisXTitle: '响应时长（ms）',
      axisYTitle: '频次',
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '连续原始样本的数值数组，例如 [12, 18, 24, 31, ...]',
    },
    propFields: AXIS_FIELDS,
    keywords: ['histogram', '直方', '分布'],
  }),
  chart({
    type: 'boxplot',
    label: '箱线图',
    category: 'distribution',
    description: '比较分组数据的分布与异常值',
    icon: BlockOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: DISTRIBUTION_ROWS,
      axisXTitle: '分组',
      axisYTitle: '得分',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '样本',
      fields: F_GROUPED,
    },
    propFields: AXIS_FIELDS,
    keywords: ['boxplot', '箱线', '四分位'],
  }),
  chart({
    type: 'violin',
    label: '小提琴图',
    category: 'distribution',
    description: '以密度轮廓呈现分组数据分布',
    icon: AreaChartOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: DISTRIBUTION_ROWS,
      axisXTitle: '分组',
      axisYTitle: '得分',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '样本',
      fields: F_GROUPED,
    },
    propFields: AXIS_FIELDS,
    keywords: ['violin', '小提琴', '密度'],
  }),
  chart({
    type: 'radar',
    label: '雷达图',
    category: 'distribution',
    description: '多维指标的对比与综合评估',
    icon: RadarChartOutlined,
    defaultSize: { width: 420, height: 360 },
    defaultProps: {
      data: RADAR_ROWS,
      align: true,
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '维度值',
      fields: [
        { key: 'name', label: '维度', type: 'text', width: 1 },
        { key: 'value', label: '数值', type: 'number', width: 1 },
        { key: 'group', label: '对比对象', type: 'text', width: 1.1 },
      ],
    },
    propFields: [
      {
        key: 'align',
        label: '各维度统一量纲',
        type: 'switch',
        help: '开启后各维度共享同一最大值，便于比较绝对量级',
      },
    ],
    keywords: ['radar', '雷达', '多维'],
  }),
  chart({
    type: 'venn',
    label: '韦恩图',
    category: 'distribution',
    description: '展示集合之间的交集关系',
    icon: ShareAltOutlined,
    defaultSize: { width: 460, height: 360 },
    defaultProps: {
      data: VENN_DATA,
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '[{ "sets": string | string[], "value": number, "label"?: string }]',
    },
    keywords: ['venn', '韦恩', '集合'],
  }),

  // ------------------------------ 层级 ------------------------------
  chart({
    type: 'treemap',
    label: '矩形树图',
    category: 'hierarchy',
    description: '以面积呈现层级数据的占比',
    icon: PartitionOutlined,
    defaultSize: { width: 520, height: 360 },
    defaultProps: {
      data: TREEMAP_DATA,
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '[{ "name": string, "value"?: number, "children"?: Node[] }]',
    },
    keywords: ['treemap', '矩形树', '层级'],
  }),
  chart({
    type: 'sankey',
    label: '桑基图',
    category: 'hierarchy',
    description: '展示带权重的流向与分配',
    icon: ShareAltOutlined,
    defaultSize: { width: 580, height: 360 },
    defaultProps: {
      data: SANKEY_ROWS,
      nodeAlign: 'justify',
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '流向',
      fields: [
        { key: 'source', label: '来源', type: 'text', width: 1 },
        { key: 'target', label: '去向', type: 'text', width: 1 },
        { key: 'value', label: '权重', type: 'number', width: 0.8 },
      ],
    },
    propFields: [
      {
        key: 'nodeAlign',
        label: '节点对齐',
        type: 'select',
        options: [
          { label: '两端对齐', value: 'justify' },
          { label: '左对齐', value: 'left' },
          { label: '居中', value: 'center' },
          { label: '右对齐', value: 'right' },
        ],
      },
    ],
    keywords: ['sankey', '桑基', '流向'],
  }),
  chart({
    type: 'flow-diagram',
    label: '流程图',
    category: 'hierarchy',
    description: '呈现步骤顺序与依赖关系',
    icon: BranchesOutlined,
    defaultSize: { width: 620, height: 300 },
    defaultProps: {
      data: FLOW_DATA,
    },
    dataSchema: {
      mode: 'json',
      jsonHint:
        '{ "nodes": [{ "name": string }], "edges": [{ "source": string, "target": string, "name"?: string }] }',
    },
    keywords: ['flow', '流程', '步骤'],
  }),
  chart({
    type: 'network-graph',
    label: '关系图',
    category: 'hierarchy',
    description: '展示实体之间的关联网络',
    icon: NodeIndexOutlined,
    defaultSize: { width: 520, height: 380 },
    defaultProps: {
      data: NETWORK_DATA,
      layout: 'force',
    },
    dataSchema: {
      mode: 'json',
      jsonHint:
        '{ "nodes": [{ "name": string }], "edges": [{ "source": string, "target": string, "name"?: string }] }',
    },
    propFields: [
      {
        key: 'layout',
        label: '布局算法',
        type: 'select',
        options: [
          { label: '力导向', value: 'force' },
          { label: '环形', value: 'circular' },
          { label: '网格', value: 'grid' },
          { label: '辐射', value: 'radial' },
          { label: '同心圆', value: 'concentric' },
          { label: '分层（dagre）', value: 'dagre' },
        ],
      },
    ],
    keywords: ['network', '关系', '网络'],
  }),
  chart({
    type: 'mindmap',
    label: '思维导图',
    category: 'hierarchy',
    description: '以树状分支梳理知识结构',
    icon: DeploymentUnitOutlined,
    defaultSize: { width: 560, height: 360 },
    defaultProps: {
      data: MINDMAP_DATA,
      direction: 'H',
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '{ "name": string, "children"?: Node[] }',
    },
    propFields: [
      {
        key: 'direction',
        label: '展开方向',
        type: 'select',
        options: [
          { label: '水平双向', value: 'H' },
          { label: '从左到右', value: 'LR' },
          { label: '从右到左', value: 'RL' },
        ],
      },
    ],
    keywords: ['mindmap', '思维导图', '脑图'],
  }),
  chart({
    type: 'indented-tree',
    label: '缩进树',
    category: 'hierarchy',
    description: '以缩进列表呈现目录层级',
    icon: FileTextOutlined,
    defaultSize: { width: 520, height: 360 },
    defaultProps: {
      data: INDENTED_TREE_DATA,
      direction: 'LR',
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '{ "name": string, "children"?: Node[] }',
    },
    propFields: [
      {
        key: 'direction',
        label: '展开方向',
        type: 'select',
        options: [
          { label: '从左到右', value: 'LR' },
          { label: '从右到左', value: 'RL' },
          { label: '水平双向', value: 'H' },
        ],
      },
    ],
    keywords: ['indented', '缩进树', '目录'],
  }),
  chart({
    type: 'organization-chart',
    label: '组织架构',
    category: 'hierarchy',
    description: '展示组织层级与岗位说明',
    icon: ApartmentOutlined,
    defaultSize: { width: 640, height: 360 },
    defaultProps: {
      data: ORG_DATA,
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '{ "name": string, "description"?: string, "children"?: Node[] }',
    },
    keywords: ['organization', '组织', '架构'],
  }),
  chart({
    type: 'fishbone-diagram',
    label: '鱼骨图',
    category: 'hierarchy',
    description: '用于根因分析与问题拆解',
    icon: NodeIndexOutlined,
    defaultSize: { width: 640, height: 360 },
    defaultProps: {
      data: FISHBONE_DATA,
      texture: 'default',
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '{ "name": string, "children"?: Node[] }（根节点为问题，一级子节点为主要原因类别）',
    },
    propFields: [
      {
        key: 'texture',
        label: '绘制质感',
        type: 'select',
        options: [
          { label: '默认', value: 'default' },
          { label: '手绘', value: 'rough' },
        ],
      },
    ],
    keywords: ['fishbone', '鱼骨', '根因'],
  }),

  // ------------------------------ 文本表格 ------------------------------
  chart({
    type: 'word-cloud',
    label: '词云',
    category: 'textual',
    description: '以字号呈现词频概览',
    icon: FontSizeOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      data: WORD_CLOUD_ROWS,
    },
    dataSchema: {
      mode: 'rows',
      rowLabel: '词条',
      fields: [
        { key: 'text', label: '词语', type: 'text', width: 1.4 },
        { key: 'value', label: '权重', type: 'number', width: 1 },
      ],
    },
    keywords: ['word-cloud', '词云', '词频'],
  }),
  chart({
    type: 'table',
    label: '表格',
    category: 'textual',
    description: '精确查阅结构化数据',
    icon: TableOutlined,
    defaultSize: { width: 560, height: 300 },
    defaultProps: {
      data: TABLE_DATA,
    },
    dataSchema: {
      mode: 'json',
      jsonHint: '对象数组，每行字段保持一致，例如 [{ "指标": "月活跃用户", "本月": "128,430" }]',
    },
    keywords: ['table', '表格', '明细'],
  }),
  chart({
    type: 'summary',
    label: '摘要卡片',
    category: 'textual',
    description: '以自然语言与语义标注解读数据',
    icon: FileTextOutlined,
    defaultSize: { width: 520, height: 320 },
    defaultProps: {
      text: SUMMARY_TEXT,
    },
    dataSchema: {
      mode: 'text',
      jsonHint: '支持 Markdown 与 T8 语义标注，例如 [128 万](metric_value, origin=1280000)',
    },
    propFields: [],
    keywords: ['summary', '摘要', '洞察', 'T8'],
  }),

  // ------------------------------ 基础元素 ------------------------------
  basic({
    type: 'text',
    label: '文本',
    category: 'basic',
    description: '标题、说明文字与注释',
    icon: FontSizeOutlined,
    defaultSize: { width: 320, height: 56 },
    defaultProps: {
      content: '在此输入文本',
      fontSize: 28,
      fontWeight: '600',
      color: '#1f2430',
      align: 'left',
      lineHeight: 1.4,
    },
    propFields: [
      { key: 'content', label: '内容', type: 'textarea', placeholder: '输入文本内容' },
      { key: 'fontSize', label: '字号', type: 'number', min: 8, max: 200, step: 1 },
      {
        key: 'fontWeight',
        label: '字重',
        type: 'select',
        options: [
          { label: '常规 400', value: '400' },
          { label: '中等 500', value: '500' },
          { label: '半粗 600', value: '600' },
          { label: '粗体 700', value: '700' },
        ],
      },
      { key: 'color', label: '颜色', type: 'text', placeholder: '#1f2430' },
      {
        key: 'align',
        label: '对齐',
        type: 'select',
        options: [
          { label: '左对齐', value: 'left' },
          { label: '居中', value: 'center' },
          { label: '右对齐', value: 'right' },
        ],
      },
      { key: 'lineHeight', label: '行高', type: 'number', min: 1, max: 3, step: 0.1 },
    ],
    keywords: ['text', '文本', '标题'],
  }),
  basic({
    type: 'rect',
    label: '矩形',
    category: 'basic',
    description: '色块、卡片底衬与装饰',
    icon: BorderOutlined,
    defaultSize: { width: 240, height: 160 },
    defaultProps: {
      fill: '#3b5bff',
      radius: 16,
      borderWidth: 0,
      borderColor: '#1f2430',
    },
    propFields: [
      { key: 'fill', label: '填充色', type: 'text', placeholder: '#3b5bff' },
      { key: 'radius', label: '圆角', type: 'number', min: 0, max: 300, step: 1 },
      { key: 'borderWidth', label: '描边宽度', type: 'number', min: 0, max: 40, step: 1 },
      { key: 'borderColor', label: '描边颜色', type: 'text', placeholder: '#1f2430' },
    ],
    keywords: ['rect', '矩形', '色块'],
  }),
  basic({
    type: 'circle',
    label: '圆形',
    category: 'basic',
    description: '圆形色块与背景装饰',
    icon: AimOutlined,
    defaultSize: { width: 160, height: 160 },
    defaultProps: {
      fill: '#ff6b4a',
      borderWidth: 0,
      borderColor: '#1f2430',
    },
    propFields: [
      { key: 'fill', label: '填充色', type: 'text', placeholder: '#ff6b4a' },
      { key: 'borderWidth', label: '描边宽度', type: 'number', min: 0, max: 40, step: 1 },
      { key: 'borderColor', label: '描边颜色', type: 'text', placeholder: '#1f2430' },
    ],
    keywords: ['circle', '圆', '圆形'],
  }),
  basic({
    type: 'triangle',
    label: '三角形',
    category: 'basic',
    description: '几何装饰与视觉引导',
    icon: AimOutlined,
    defaultSize: { width: 160, height: 140 },
    defaultProps: {
      fill: '#f5b83d',
      borderWidth: 0,
      borderColor: '#1f2430',
    },
    propFields: [
      { key: 'fill', label: '填充色', type: 'text', placeholder: '#f5b83d' },
      { key: 'borderWidth', label: '描边宽度', type: 'number', min: 0, max: 40, step: 1 },
      { key: 'borderColor', label: '描边颜色', type: 'text', placeholder: '#1f2430' },
    ],
    keywords: ['triangle', '三角', '几何'],
  }),
  basic({
    type: 'image',
    label: '图片',
    category: 'basic',
    description: '本地图片或网络图片',
    icon: PictureOutlined,
    defaultSize: { width: 320, height: 200 },
    defaultProps: {
      src: '/sample-cover.svg',
      fit: 'cover',
      alt: '示例图片',
    },
    propFields: [
      { key: 'src', label: '图片地址', type: 'text', placeholder: 'https://... 或上传本地图片' },
      {
        key: 'fit',
        label: '填充方式',
        type: 'select',
        options: [
          { label: '裁剪填满', value: 'cover' },
          { label: '完整适应', value: 'contain' },
          { label: '拉伸填满', value: 'fill' },
        ],
      },
      { key: 'alt', label: '替代文本', type: 'text', placeholder: '图片描述' },
    ],
    keywords: ['image', '图片', '媒体'],
  }),
  basic({
    type: 'datetime',
    label: '时间日期',
    category: 'basic',
    description: '实时时钟与日期展示',
    icon: ClockCircleOutlined,
    defaultSize: { width: 320, height: 72 },
    defaultProps: {
      format: 'full',
      prefix: '',
      fontSize: 28,
      fontWeight: '600',
      color: '#1f2430',
      live: true,
    },
    propFields: [
      {
        key: 'format',
        label: '显示格式',
        type: 'select',
        options: [
          { label: '日期 + 时间', value: 'full' },
          { label: '仅日期', value: 'date' },
          { label: '仅时间', value: 'time' },
          { label: '中文日期', value: 'cn-date' },
        ],
      },
      { key: 'prefix', label: '前缀文本', type: 'text', placeholder: '例如：数据更新于 ' },
      { key: 'fontSize', label: '字号', type: 'number', min: 8, max: 200, step: 1 },
      {
        key: 'fontWeight',
        label: '字重',
        type: 'select',
        options: [
          { label: '常规 400', value: '400' },
          { label: '中等 500', value: '500' },
          { label: '半粗 600', value: '600' },
          { label: '粗体 700', value: '700' },
        ],
      },
      { key: 'color', label: '颜色', type: 'text', placeholder: '#1f2430' },
      { key: 'live', label: '实时走时', type: 'switch' },
    ],
    keywords: ['datetime', '时间', '日期', '时钟'],
  }),
  basic({
    type: 'icon',
    label: '图标',
    category: 'basic',
    description: '内置矢量图标装饰',
    icon: SmileOutlined,
    defaultSize: { width: 96, height: 96 },
    defaultProps: {
      name: 'BarChartOutlined',
      size: 64,
      color: '#3b5bff',
      spin: false,
    },
    propFields: [
      {
        key: 'name',
        label: '图标',
        type: 'select',
        options: [
          { label: '柱状图', value: 'BarChartOutlined' },
          { label: '折线图', value: 'LineChartOutlined' },
          { label: '饼图', value: 'PieChartOutlined' },
          { label: '仪表盘', value: 'DashboardOutlined' },
          { label: '火箭', value: 'RocketOutlined' },
          { label: '闪电', value: 'ThunderboltOutlined' },
          { label: '星标', value: 'StarOutlined' },
          { label: '奖杯', value: 'TrophyOutlined' },
          { label: '火苗', value: 'FireOutlined' },
          { label: '灯泡', value: 'BulbOutlined' },
          { label: '团队', value: 'TeamOutlined' },
          { label: '安全', value: 'SafetyCertificateOutlined' },
          { label: '云', value: 'CloudOutlined' },
          { label: '全局', value: 'GlobalOutlined' },
          { label: '实验', value: 'ExperimentOutlined' },
        ],
      },
      { key: 'size', label: '尺寸（px）', type: 'number', min: 16, max: 400, step: 1 },
      { key: 'color', label: '颜色', type: 'text', placeholder: '#3b5bff' },
      { key: 'spin', label: '旋转动画', type: 'switch' },
    ],
    keywords: ['icon', '图标'],
  }),
];

const REGISTRY_MAP = new Map<WidgetType, WidgetDefinition>(
  WIDGET_REGISTRY.map((definition) => [definition.type, definition]),
);

/** 按类型获取部件定义；未知类型回退到文本元素，避免脏数据导致崩溃 */
export function getWidgetDefinition(type: WidgetType | string): WidgetDefinition {
  const found = REGISTRY_MAP.get(type as WidgetType);
  if (found) return found;
  const fallback = REGISTRY_MAP.get('text');
  if (!fallback) throw new Error('Widget registry is missing the text definition');
  return fallback;
}

/** 是否为已注册的部件类型 */
export function isWidgetType(type: string): type is WidgetType {
  return REGISTRY_MAP.has(type as WidgetType);
}

/** 按分类分组（保持注册顺序） */
export function getWidgetsByCategory(category: WidgetCategory): WidgetDefinition[] {
  return WIDGET_REGISTRY.filter((definition) => definition.category === category);
}

/** 搜索部件：匹配名称、描述、关键词与类型标识 */
export function searchWidgets(keyword: string): WidgetDefinition[] {
  const query = keyword.trim().toLowerCase();
  if (!query) return WIDGET_REGISTRY;
  return WIDGET_REGISTRY.filter((definition) =>
    [definition.label, definition.description, definition.type, ...(definition.keywords ?? [])]
      .join(' ')
      .toLowerCase()
      .includes(query),
  );
}
