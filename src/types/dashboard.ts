import type { BuiltinThemeName, ChartType } from '@antv/gpt-vis';
import type { ComponentType } from 'react';

export type { BuiltinThemeName, ChartType };

/** 基础图形部件类型（非图表） */
export type BasicWidgetType = 'text' | 'rect' | 'circle' | 'triangle' | 'image' | 'datetime' | 'icon';

/** 设计器支持的 34 种部件类型 */
export type WidgetType = ChartType | BasicWidgetType;

/** 组件库分类 */
export type WidgetCategory = 'trend' | 'composition' | 'distribution' | 'hierarchy' | 'textual' | 'basic';

/** 画板主题（与 GPT-Vis 内置主题一一对应） */
export type BoardTheme = BuiltinThemeName;

/** 数据字段类型 */
export type DataFieldType = 'text' | 'number' | 'boolean' | 'select';

/** 数据表格列定义 */
export interface DataField {
  key: string;
  label: string;
  type: DataFieldType;
  /** select 类型可选项 */
  options?: { label: string; value: string }[];
  placeholder?: string;
  /** 列宽权重，默认 1 */
  width?: number;
}

/**
 * 数据编辑模式：
 * - rows：结构化表格（大多数统计图）
 * - json：复杂嵌套结构（树、图、双轴、韦恩图等）以 JSON 编辑
 * - text：长文本（摘要、文本元素）
 */
export interface DataSchema {
  mode: 'rows' | 'json' | 'text' | 'none';
  fields?: DataField[];
  /** JSON 模式的格式提示 */
  jsonHint?: string;
  /** 表格行名称，例如“数据行” */
  rowLabel?: string;
}

/** 属性面板中可配置的字段类型 */
export type PropFieldType = 'text' | 'textarea' | 'number' | 'switch' | 'select' | 'slider';

/** 图表特性 / 基础元素属性的 Schema 描述 */
export interface PropField {
  key: string;
  label: string;
  type: PropFieldType;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  help?: string;
}

/** 部件注册表定义：驱动组件库、默认值、数据编辑与配置生成 */
export interface WidgetDefinition {
  type: WidgetType;
  label: string;
  category: WidgetCategory;
  description: string;
  icon: ComponentType<{ className?: string }>;
  defaultSize: { width: number; height: number };
  defaultProps: Record<string, unknown>;
  dataSchema: DataSchema;
  propFields?: PropField[];
  /** 是否为 GPT-Vis 图表 */
  isChart: boolean;
  keywords?: string[];
}

/** 内边距 */
export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** 边框样式 */
export interface WidgetBorder {
  style: 'none' | 'solid' | 'dashed' | 'dotted';
  width: number;
  color: string;
  radius: number;
}

/** 部件外观样式 */
export interface WidgetStyle {
  background: string;
  opacity: number;
  border: WidgetBorder;
  padding: Padding;
}

/** 画板配置 */
export interface BoardConfig {
  width: number;
  height: number;
  theme: BoardTheme;
  backgroundColor: string;
  backgroundImage: string;
  backgroundRepeat: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
  backgroundSize: 'cover' | 'contain' | 'auto';
  scaleMode: 'fullscreen' | 'width' | 'height' | 'original';
}

/** 画布中的部件实例 */
export interface Widget {
  id: string;
  type: WidgetType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** 旋转角度（度） */
  rotation: number;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  /** 部件业务属性：图表数据与配置 / 基础元素属性 */
  props: Record<string, unknown>;
  style: WidgetStyle;
}

/** 仪表盘工程（撤销重做与持久化的基本单元） */
export interface Project {
  id: string;
  name: string;
  board: BoardConfig;
  widgets: Widget[];
  updatedAt: number;
}

/** 导出文件结构 */
export interface ExportPayload {
  app: 'dashio-studio';
  version: 1;
  exportedAt: string;
  project: Project;
}

/** 缩放模式：fit 自动适应窗口，manual 手动缩放 */
export type ZoomMode = 'fit' | 'manual';

/** 右侧面板顶层视图 */
export type InspectorView = 'design' | 'layers';

/** 右侧设计面板子标签 */
export type DesignTab = 'props' | 'layout' | 'style';

/** 模板定义 */
export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  accent: string;
  create: () => Project;
}
