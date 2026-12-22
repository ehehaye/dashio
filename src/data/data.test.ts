import { describe, expect, it } from 'vitest';
import { THEMES, getThemeMeta } from './themes';
import {
  CATEGORIES,
  THEME_OPTIONS,
  WIDGET_REGISTRY,
  getWidgetDefinition,
  getWidgetsByCategory,
  isWidgetType,
  searchWidgets,
} from './widget-registry';
import { PROJECT_TEMPLATES, createDefaultProject } from './templates';

describe('data/widget-registry', () => {
  it('注册表包含 34 个部件且 ID 唯一', () => {
    expect(WIDGET_REGISTRY).toHaveLength(34);
    const ids = new Set(WIDGET_REGISTRY.map((item) => item.type));
    expect(ids.size).toBe(34);
    expect(WIDGET_REGISTRY.filter((item) => item.isChart)).toHaveLength(27);
  });

  it('每个分类都有对应部件，每个部件字段完整', () => {
    CATEGORIES.forEach((category) => {
      expect(getWidgetsByCategory(category.id).length).toBeGreaterThan(0);
    });
    WIDGET_REGISTRY.forEach((definition) => {
      expect(definition.label.length).toBeGreaterThan(0);
      expect(definition.description.length).toBeGreaterThan(0);
      expect(definition.defaultSize.width).toBeGreaterThan(0);
      expect(definition.defaultSize.height).toBeGreaterThan(0);
      expect(definition.icon).toBeTruthy();
      expect(Array.isArray(definition.keywords)).toBe(true);
    });
  });

  it('getWidgetDefinition 命中返回定义，未知类型回退为文本', () => {
    expect(getWidgetDefinition('line').type).toBe('line');
    expect(getWidgetDefinition('unknown-type').type).toBe('text');
  });

  it('isWidgetType 校验类型', () => {
    expect(isWidgetType('pie')).toBe(true);
    expect(isWidgetType('rect')).toBe(true);
    expect(isWidgetType('nope')).toBe(false);
  });

  it('searchWidgets 支持中文、英文与关键词搜索', () => {
    expect(searchWidgets('').length).toBe(34);
    expect(searchWidgets('   ').length).toBe(34);
    expect(searchWidgets('雷达').map((item) => item.type)).toContain('radar');
    expect(searchWidgets('pie').map((item) => item.type)).toContain('pie');
    expect(searchWidgets('不存在的关键词')).toEqual([]);
  });

  it('主题选项首项为继承画板，其后覆盖全部内置主题', () => {
    expect(THEME_OPTIONS[0]?.value).toBe('inherit');
    expect(THEME_OPTIONS).toHaveLength(THEMES.length + 1);
  });

  it('图表类型均配置了数据 Schema 与属性字段', () => {
    WIDGET_REGISTRY.filter((item) => item.isChart).forEach((definition) => {
      expect(['rows', 'json', 'text', 'none']).toContain(definition.dataSchema.mode);
      expect(Array.isArray(definition.propFields)).toBe(true);
    });
  });
});

describe('data/themes', () => {
  it('包含 13 套主题且默认主题为 gpt-vis', () => {
    expect(THEMES).toHaveLength(13);
    expect(THEMES.some((theme) => theme.id === 'gpt-vis')).toBe(true);
  });

  it('getThemeMeta 对未知主题回退到第一套主题', () => {
    expect(getThemeMeta('paper').id).toBe('paper');
    expect(getThemeMeta('unknown' as never).id).toBe(THEMES[0]?.id);
  });

  it('明暗主题的 tone 字段符合预期', () => {
    expect(getThemeMeta('midnight').tone).toBe('dark');
    expect(getThemeMeta('paper').tone).toBe('warm');
  });
});

describe('data/templates', () => {
  it('提供 4 个内置模板', () => {
    expect(PROJECT_TEMPLATES.map((item) => item.id)).toEqual(['growth', 'operations', 'monitor', 'blank']);
    PROJECT_TEMPLATES.forEach((template) => {
      const project = template.create();
      expect(project.name.length).toBeGreaterThan(0);
      expect(project.board.width).toBeGreaterThanOrEqual(320);
      project.widgets.forEach((widget) => {
        expect(widget.id).toMatch(/^w_/);
        expect(getWidgetDefinition(widget.type).type).toBe(widget.type);
      });
    });
  });

  it('默认工程来自增长驾驶舱模板', () => {
    const project = createDefaultProject();
    expect(project.name).toBe('增长驾驶舱');
    expect(project.widgets.length).toBeGreaterThan(10);
    expect(project.board.width).toBe(1920);
  });

  it('每次创建模板返回独立副本', () => {
    const a = PROJECT_TEMPLATES[0]?.create();
    const b = PROJECT_TEMPLATES[0]?.create();
    expect(a?.widgets[0]?.id).not.toBe(b?.widgets[0]?.id);
  });
});
