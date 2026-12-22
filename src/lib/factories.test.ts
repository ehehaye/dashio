import { describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, PROJECT_STORAGE_KEY } from './constants';
import {
  createBlankProject,
  createDefaultBoard,
  createDefaultWidgetStyle,
  createWidget,
  loadStoredProject,
  mergeWidget,
  nextZIndex,
  normalizeBoard,
  parseImportedProject,
  pushHistory,
  saveStoredProject,
} from './factories';

describe('lib/factories', () => {
  it('createDefaultWidgetStyle 返回透明默认外观', () => {
    const style = createDefaultWidgetStyle();
    expect(style.background).toBe('transparent');
    expect(style.border.style).toBe('none');
    expect(style.padding).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  it('createDefaultBoard 依据主题明暗选择背景色', () => {
    expect(createDefaultBoard('gpt-vis').backgroundColor).toBe('#ffffff');
    expect(createDefaultBoard('midnight').backgroundColor).toBe('#0b1220');
    expect(createDefaultBoard().width).toBe(1920);
  });

  it('createWidget 依据注册表生成默认实例并应用覆盖项', () => {
    const widget = createWidget('line', { x: 10, y: 20, name: '趋势' });
    expect(widget.type).toBe('line');
    expect(widget.name).toBe('趋势');
    expect(widget.x).toBe(10);
    expect(widget.y).toBe(20);
    expect(widget.id).toMatch(/^w_/);
    expect(Array.isArray(widget.props.data)).toBe(true);
    expect(widget.visible).toBe(true);
    expect(widget.locked).toBe(false);
  });

  it('createWidget 对未知类型回退为文本元素', () => {
    const widget = createWidget('not-exist' as never);
    expect(widget.type).toBe('text');
  });

  it('mergeWidget 对 props 浅合并、对 style 深合并', () => {
    const widget = createWidget('rect');
    const merged = mergeWidget(widget, {
      props: { fill: '#ff0000' },
      style: { opacity: 0.5, border: { width: 2 }, padding: { top: 8 } },
    });
    expect(merged.props.fill).toBe('#ff0000');
    // 未覆盖的 props 字段保留
    expect(merged.props.radius).toBe(widget.props.radius);
    expect(merged.style.opacity).toBe(0.5);
    expect(merged.style.border.width).toBe(2);
    expect(merged.style.border.style).toBe('none');
    expect(merged.style.padding.top).toBe(8);
    expect(merged.style.padding.left).toBe(0);
  });

  it('nextZIndex 返回当前最大层级加一', () => {
    const widgets = [createWidget('rect', { zIndex: 2 }), createWidget('rect', { zIndex: 7 })];
    expect(nextZIndex(widgets)).toBe(8);
    expect(nextZIndex([])).toBe(1);
  });

  it('createBlankProject 创建空白工程', () => {
    const project = createBlankProject('新画板', 'paper');
    expect(project.name).toBe('新画板');
    expect(project.widgets).toEqual([]);
    expect(project.board.theme).toBe('paper');
  });

  it('normalizeBoard 归一化非法字段并限制尺寸范围', () => {
    expect(normalizeBoard(null).width).toBe(1920);
    const board = normalizeBoard({
      width: 100,
      height: 99999,
      theme: 'paper',
      backgroundRepeat: 'repeat-x',
      backgroundSize: 'contain',
      scaleMode: 'width',
    });
    expect(board.width).toBe(320);
    expect(board.height).toBe(8000);
    expect(board.theme).toBe('paper');
    expect(board.backgroundRepeat).toBe('repeat-x');
    expect(board.backgroundSize).toBe('contain');
    expect(board.scaleMode).toBe('width');
    const fallback = normalizeBoard({ backgroundRepeat: 'bad', backgroundSize: 'bad', scaleMode: 'bad' });
    expect(fallback.backgroundRepeat).toBe('no-repeat');
    expect(fallback.backgroundSize).toBe('cover');
    expect(fallback.scaleMode).toBe('fullscreen');
  });

  it('parseImportedProject 解析合法工程并补全缺失字段', () => {
    const project = parseImportedProject({
      name: '导入工程',
      board: { width: 1280, height: 720 },
      widgets: [{ type: 'pie', x: 100 }, { type: 'unknown', name: '自定义' }, 'bad'],
    });
    expect(project).not.toBeNull();
    const parsed = project!;
    expect(parsed.name).toBe('导入工程');
    expect(parsed.board.width).toBe(1280);
    expect(parsed.widgets).toHaveLength(3);
    expect(parsed.widgets[0]?.type).toBe('pie');
    expect(parsed.widgets[0]?.x).toBe(100);
    expect(parsed.widgets[1]?.type).toBe('text');
    expect(parsed.widgets[1]?.name).toBe('自定义');
    expect(parsed.widgets[1]?.zIndex).toBe(2);
  });

  it('parseImportedProject 支持导出载荷包装与非法输入返回 null', () => {
    expect(parseImportedProject({ project: { widgets: [] } })?.widgets).toEqual([]);
    expect(parseImportedProject(null)).toBeNull();
    expect(parseImportedProject({})).toBeNull();
    expect(parseImportedProject({ widgets: 'no' })).toBeNull();
  });

  it('parseImportedProject 对空名称使用默认名', () => {
    const parsed = parseImportedProject({ name: '   ', widgets: [] });
    expect(parsed?.name).toBe('未命名画板');
  });

  it('本地持久化读写与损坏数据回退', () => {
    const project = createBlankProject('持久化测试');
    saveStoredProject(project);
    const loaded = loadStoredProject();
    expect(loaded?.name).toBe('持久化测试');
    expect(loaded?.id).toBe(project.id);

    window.localStorage.setItem(PROJECT_STORAGE_KEY, '{broken json');
    expect(loadStoredProject()).toBeNull();
    expect(loadStoredProject(undefined)).toBeNull();
  });

  it('saveStoredProject 捕获存储异常', () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    } as unknown as Storage;
    expect(() => saveStoredProject(createBlankProject(), broken)).not.toThrow();
  });

  it('pushHistory 截断超出上限的历史', () => {
    let stack: number[] = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) stack = pushHistory(stack, i);
    expect(stack).toHaveLength(HISTORY_LIMIT);
    expect(stack[0]).toBe(5);
    expect(stack[stack.length - 1]).toBe(HISTORY_LIMIT + 4);
  });
});
