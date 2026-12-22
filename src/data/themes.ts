import type { BoardTheme } from '@/types/dashboard';

export interface ThemeMeta {
  id: BoardTheme;
  label: string;
  description: string;
  /** 主题的明暗属性，用于缩略图边框与文字对比 */
  tone: 'light' | 'dark' | 'warm';
  /** 主题预览色板（取主题代表色） */
  swatches: string[];
}

/** GPT-Vis 内置主题清单（与 1.6.0 支持的 BuiltinThemeName 保持一致） */
export const THEMES: ThemeMeta[] = [
  {
    id: 'gpt-vis',
    label: 'GPT-Vis',
    description: '紫调主色、明快多色分类，产品演示首选',
    tone: 'light',
    swatches: ['#6e4cc2', '#38bdf8', '#f59e0b', '#10b981', '#ef4444'],
  },
  {
    id: 'default',
    label: '默认浅色',
    description: '白底与经典分类色板，通用报表',
    tone: 'light',
    swatches: ['#5b8ff9', '#61ddaa', '#f6bd16', '#e8684a', '#6dc8ec'],
  },
  {
    id: 'academy',
    label: '学院',
    description: '经典学术配色，研究报告与统计分析',
    tone: 'light',
    swatches: ['#3b6291', '#c04d2d', '#d99b2c', '#5c8a58', '#8a6fa8'],
  },
  {
    id: 'paper',
    label: '纸感',
    description: '暖纸底色、衬线字体、低饱和配色',
    tone: 'warm',
    swatches: ['#a4553c', '#3f6b5e', '#b8893a', '#6b5b7b', '#4d6a86'],
  },
  {
    id: 'product',
    label: '产品',
    description: '浅蓝底、清爽蓝色系与大圆角，运营看板',
    tone: 'light',
    swatches: ['#2563eb', '#0e8175', '#b45309', '#7c3aed', '#0891b2'],
  },
  {
    id: 'terra-print',
    label: '陶土印刷',
    description: '暖纸、陶土色与利落轮廓，杂志式排版',
    tone: 'warm',
    swatches: ['#b4532a', '#2f6f62', '#d19a3f', '#7a4b6b', '#3f5d7d'],
  },
  {
    id: 'candy-pop',
    label: '糖果波普',
    description: '糖果色、粗描边与圆角，轻松活泼',
    tone: 'light',
    swatches: ['#ff5d8f', '#ffd166', '#4cc9f0', '#8ac926', '#b388ff'],
  },
  {
    id: 'pop',
    label: '波普',
    description: '暖白底、鲜明撞色与黑色粗描边，强视觉冲击',
    tone: 'warm',
    swatches: ['#ff4d3d', '#ffd23f', '#2d7ff9', '#00b884', '#111111'],
  },
  {
    id: 'bauhaus',
    label: '包豪斯',
    description: '红黄蓝三原色与几何造型，设计感提案',
    tone: 'warm',
    swatches: ['#d62828', '#f4b400', '#1d4ed8', '#111111', '#f2e9d8'],
  },
  {
    id: 'mono-signal',
    label: '黑白信号',
    description: '黑白配色、等宽字体、清晰描边，工程文档',
    tone: 'light',
    swatches: ['#111111', '#555555', '#888888', '#bbbbbb', '#eeeeee'],
  },
  {
    id: 'neon-circuit',
    label: '霓虹电路',
    description: '深底、荧光青与洋红、等宽字体，科技演示',
    tone: 'dark',
    swatches: ['#22d3ee', '#f472b6', '#a3e635', '#facc15', '#a78bfa'],
  },
  {
    id: 'midnight',
    label: '午夜',
    description: '深蓝底与柔和亮色，夜间数据报告',
    tone: 'dark',
    swatches: ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa'],
  },
  {
    id: 'dark',
    label: '深色',
    description: '默认深色底与明亮分类色，深色仪表盘',
    tone: 'dark',
    swatches: ['#5b8ff9', '#61ddaa', '#f6bd16', '#e8684a', '#9270ca'],
  },
];

const THEME_MAP = new Map<string, ThemeMeta>(THEMES.map((theme) => [theme.id, theme]));

export function getThemeMeta(id: BoardTheme): ThemeMeta {
  return THEME_MAP.get(id) ?? (THEMES[0] as ThemeMeta);
}

/** 默认画板主题 */
export const DEFAULT_BOARD_THEME: BoardTheme = 'gpt-vis';
