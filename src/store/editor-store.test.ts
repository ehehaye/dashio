import { beforeEach, describe, expect, it } from 'vitest';
import { createBlankProject, createDefaultBoard, createWidget } from '@/lib/factories';
import { HISTORY_LIMIT, MAX_ZOOM, MIN_ZOOM } from '@/lib/constants';
import { computeAlignment, resetEditorStore, sortByZIndex, useEditorStore } from './editor-store';
import type { Project, Widget } from '@/types/dashboard';

/** 构造带指定位置尺寸的矩形部件 */
function rect(
  id: string,
  x: number,
  y: number,
  width = 100,
  height = 60,
  extra: Partial<Widget> = {},
): Widget {
  return { ...createWidget('rect', { x, y, width, height }), id, zIndex: 1, ...extra };
}

function projectWith(widgets: Widget[], board = createDefaultBoard()): Project {
  return { ...createBlankProject('测试工程'), board, widgets };
}

const state = () => useEditorStore.getState();

beforeEach(() => {
  resetEditorStore(createBlankProject('测试工程'));
});

describe('store/editor-store 工程与画板', () => {
  it('renameProject 去除空白并忽略空名称', () => {
    state().renameProject('  新名称  ');
    expect(state().project.name).toBe('新名称');
    state().renameProject('   ');
    expect(state().project.name).toBe('新名称');
    expect(state().past).toHaveLength(1);
  });

  it('renameProject 名称未变化时不产生历史', () => {
    state().renameProject('   ');
    expect(state().past).toHaveLength(0);
  });

  it('updateBoard 限制尺寸并保留其余字段', () => {
    state().updateBoard({ width: 10, height: 99999, theme: 'paper' });
    expect(state().project.board.width).toBe(320);
    expect(state().project.board.height).toBe(8000);
    expect(state().project.board.theme).toBe('paper');
    state().updateBoard({ width: 1280.4, height: 720.6 });
    expect(state().project.board.width).toBe(1280);
    expect(state().project.board.height).toBe(721);
  });

  it('updateBoard 对非数字宽高使用默认值', () => {
    state().updateBoard({ width: Number.NaN, height: Number.NaN });
    expect(state().project.board.width).toBe(1920);
    expect(state().project.board.height).toBe(1080);
  });

  it('applyTemplate 与 importProject 替换工程并重置视图状态', () => {
    state().setSelection([]);
    state().setZoom(1.5);
    state().setDesignTab('style');
    const template = createBlankProject('模板工程');
    template.widgets = [rect('a', 0, 0)];
    state().applyTemplate(template);
    expect(state().project.name).toBe('模板工程');
    expect(state().zoomMode).toBe('fit');
    expect(state().designTab).toBe('props');
    expect(state().past).toHaveLength(1);

    const imported = createBlankProject('导入工程');
    state().importProject(imported);
    expect(state().project.name).toBe('导入工程');
    expect(state().past).toHaveLength(2);
  });

  it('clearBoard 清空部件并撤销恢复', () => {
    resetEditorStore(projectWith([rect('a', 0, 0)]));
    state().select('a');
    state().clearBoard();
    expect(state().project.widgets).toHaveLength(0);
    expect(state().selectedIds).toEqual([]);
    state().undo();
    expect(state().project.widgets).toHaveLength(1);
  });
});

describe('store/editor-store 部件增删改', () => {
  it('addWidget 默认居中并级联偏移，点按落点添加', () => {
    const id1 = state().addWidget('rect');
    const id2 = state().addWidget('rect', { x: 200, y: 100 });
    const [first, second] = state().project.widgets;
    expect(first?.id).toBe(id1);
    expect(second?.id).toBe(id2);
    expect(first?.name).toBe('矩形');
    expect(second?.name).toBe('矩形 2');
    expect(second?.zIndex).toBe(2);
    // 落点方式以点击位置为中心
    expect(second?.x).toBe(200 - (second?.width ?? 0) / 2);
    expect(second?.y).toBe(100 - (second?.height ?? 0) / 2);
    expect(state().selectedIds).toEqual([id2]);
  });

  it('addWidget 名称重复时递增编号并裁剪到画板内', () => {
    const small = projectWith([rect('a', 0, 0, 100, 60, { name: '标题' })]);
    small.board.width = 800;
    small.board.height = 600;
    resetEditorStore(small);
    const id = state().addWidget('text', { x: -1000, y: -1000 });
    const added = state().project.widgets.find((widget) => widget.id === id);
    expect(added?.x).toBe(0);
    expect(added?.y).toBe(0);
  });

  it('removeWidgets 跳过锁定部件，removeSelected 删除选中', () => {
    resetEditorStore(
      projectWith([rect('a', 0, 0), rect('b', 0, 0, 100, 60, { locked: true }), rect('c', 0, 0)]),
    );
    state().setSelection(['a', 'b']);
    state().removeSelected();
    expect(state().project.widgets.map((widget) => widget.id)).toEqual(['b', 'c']);
    expect(state().selectedIds).toEqual(['b']);
    // 全部锁定时不产生历史
    const pastBefore = state().past.length;
    state().removeWidgets(['b']);
    expect(state().past).toHaveLength(pastBefore);
  });

  it('duplicateSelected 复制选中部件并偏移、重命名、选中副本', () => {
    resetEditorStore(projectWith([rect('a', 10, 20, 100, 60, { name: '卡片' })]));
    state().select('a');
    state().duplicateSelected();
    const copies = state().project.widgets.filter((widget) => widget.id !== 'a');
    expect(copies).toHaveLength(1);
    expect(copies[0]?.name).toBe('卡片 副本');
    expect(copies[0]?.x).toBe(34);
    expect(copies[0]?.y).toBe(44);
    expect(state().selectedIds).toEqual([copies[0]?.id]);
    // 再次复制时副本名称不重复叠加
    state().duplicateSelected();
    expect(state().project.widgets.some((widget) => widget.name === '卡片 副本 2')).toBe(true);
  });

  it('duplicateSelected 无选中时不做任何事', () => {
    state().duplicateSelected();
    expect(state().past).toHaveLength(0);
  });

  it('patchWidget / patchWidgets / patchWidgetProps / patchWidgetStyle 合并更新', () => {
    resetEditorStore(projectWith([rect('a', 0, 0), rect('b', 0, 0)]));
    state().patchWidget('a', { x: 50, style: { border: { width: 2 } } });
    expect(state().project.widgets[0]?.x).toBe(50);
    expect(state().project.widgets[0]?.style.border.width).toBe(2);
    expect(state().project.widgets[0]?.style.border.style).toBe('none');

    state().patchWidgets(['a', 'b'], { height: 88 });
    expect(state().project.widgets.every((widget) => widget.height === 88)).toBe(true);

    state().patchWidgetProps('a', { fill: '#fff' });
    expect(state().project.widgets[0]?.props.fill).toBe('#fff');
    expect(state().project.widgets[0]?.props.radius).toBeDefined();

    state().patchWidgetStyle('b', { opacity: 0.4, padding: { left: 6 } });
    expect(state().project.widgets[1]?.style.opacity).toBe(0.4);
    expect(state().project.widgets[1]?.style.padding.left).toBe(6);
    expect(state().project.widgets[1]?.style.padding.top).toBe(0);

    const past = state().past.length;
    state().patchWidget('missing', { x: 1 });
    state().patchWidgetStyle('a', undefined);
    state().patchWidgets([], { x: 1 });
    expect(state().past).toHaveLength(past);
  });

  it('patchWidgetFrames 限制最小尺寸、画板边界与旋转精度，且无变化不产生历史', () => {
    resetEditorStore(projectWith([rect('a', 10, 10, 100, 60)]));
    state().patchWidgetFrames({ a: { x: 5000, y: -20, width: 5, height: 70.4, rotation: 12.345 } });
    const updated = state().project.widgets[0];
    expect(updated?.width).toBe(40);
    expect(updated?.height).toBe(70);
    expect(updated?.x).toBe(1920 - 40);
    expect(updated?.y).toBe(0);
    expect(updated?.rotation).toBe(12.3);

    const past = state().past.length;
    state().patchWidgetFrames({
      a: {
        x: updated?.x,
        y: updated?.y,
        width: updated?.width,
        height: updated?.height,
        rotation: updated?.rotation,
      },
    });
    expect(state().past).toHaveLength(past);
    state().patchWidgetFrames({});
    expect(state().past).toHaveLength(past);
  });

  it('moveWidgetsBy 移动未锁定部件并受画板边界约束', () => {
    resetEditorStore(projectWith([rect('a', 10, 10), rect('b', 10, 10, 100, 60, { locked: true })]));
    state().moveWidgetsBy(['a', 'b'], 30, 20);
    expect(state().project.widgets[0]?.x).toBe(40);
    expect(state().project.widgets[0]?.y).toBe(30);
    expect(state().project.widgets[1]?.x).toBe(10);
    state().moveWidgetsBy(['a'], -1000, -1000);
    expect(state().project.widgets[0]?.x).toBe(0);
    expect(state().project.widgets[0]?.y).toBe(0);
    const past = state().past.length;
    state().moveWidgetsBy(['b', 'missing'], 1, 1);
    expect(state().past).toHaveLength(past);
  });
});

describe('store/editor-store 对齐与分布', () => {
  it('单选时相对画板对齐', () => {
    const widgets = [rect('a', 10, 20, 100, 60)];
    const board = { width: 1000, height: 500 };
    expect(computeAlignment(widgets, ['a'], 'left', board)[0]?.x).toBe(0);
    expect(computeAlignment(widgets, ['a'], 'hcenter', board)[0]?.x).toBe(450);
    expect(computeAlignment(widgets, ['a'], 'right', board)[0]?.x).toBe(900);
    expect(computeAlignment(widgets, ['a'], 'top', board)[0]?.y).toBe(0);
    expect(computeAlignment(widgets, ['a'], 'vcenter', board)[0]?.y).toBe(220);
    expect(computeAlignment(widgets, ['a'], 'bottom', board)[0]?.y).toBe(440);
  });

  it('多选时相对选区包围盒对齐并跳过锁定部件', () => {
    const widgets = [
      rect('a', 0, 0, 100, 50),
      rect('b', 200, 100, 60, 80),
      rect('c', 500, 500, 50, 50, { locked: true }),
    ];
    const board = { width: 1000, height: 1000 };
    const left = computeAlignment(widgets, ['a', 'b', 'c'], 'left', board);
    expect(left[0]?.x).toBe(0);
    expect(left[1]?.x).toBe(0);
    expect(left[2]?.x).toBe(500);
    const right = computeAlignment(widgets, ['a', 'b'], 'right', board);
    expect(right[0]?.x).toBe(160);
    expect(right[1]?.x).toBe(200);
    const bottom = computeAlignment(widgets, ['a', 'b'], 'bottom', board);
    expect(bottom[0]?.y).toBe(130);
    expect(bottom[1]?.y).toBe(100);
    const hcenter = computeAlignment(widgets, ['a', 'b'], 'hcenter', board);
    expect(hcenter[0]?.x).toBe(80);
    expect(hcenter[1]?.x).toBe(100);
  });

  it('水平 / 垂直等距分布至少需要 3 个可选部件', () => {
    const widgets = [rect('a', 0, 0, 100, 50), rect('b', 150, 200, 100, 50), rect('c', 500, 400, 100, 50)];
    const board = { width: 1000, height: 1000 };
    expect(computeAlignment(widgets, ['a', 'b'], 'hdistribute', board)).toBe(widgets);
    const distributed = computeAlignment(widgets, ['a', 'b', 'c'], 'hdistribute', board);
    // 起点 0，终点 600，总宽 300，间距 150
    expect(distributed.map((widget) => widget.x)).toEqual([0, 250, 500]);
    const vertical = computeAlignment(widgets, ['a', 'b', 'c'], 'vdistribute', board);
    // 起点 0，终点 450，总高 150，间距 150
    expect(vertical.map((widget) => widget.y)).toEqual([0, 200, 400]);
  });

  it('computeAlignment 对空选择返回原数组', () => {
    const widgets = [rect('a', 0, 0)];
    expect(computeAlignment(widgets, [], 'left', { width: 100, height: 100 })).toBe(widgets);
    expect(computeAlignment(widgets, ['missing'], 'left', { width: 100, height: 100 })).toBe(widgets);
  });

  it('alignSelected 写入状态并可撤销', () => {
    resetEditorStore(projectWith([rect('a', 10, 20)]));
    state().select('a');
    state().alignSelected('left');
    expect(state().project.widgets[0]?.x).toBe(0);
    state().undo();
    expect(state().project.widgets[0]?.x).toBe(10);
  });
});

describe('store/editor-store 层级排序', () => {
  beforeEach(() => {
    resetEditorStore(
      projectWith([
        rect('a', 0, 0, 100, 60, { zIndex: 1 }),
        rect('b', 0, 0, 100, 60, { zIndex: 2 }),
        rect('c', 0, 0, 100, 60, { zIndex: 3 }),
      ]),
    );
  });

  const order = () => sortByZIndex(state().project.widgets).map((widget) => widget.id);

  it('sortByZIndex 按 zIndex 升序并保持稳定', () => {
    expect(order()).toEqual(['a', 'b', 'c']);
    const same = [rect('x', 0, 0, 10, 10, { zIndex: 1 }), rect('y', 0, 0, 10, 10, { zIndex: 1 })];
    expect(sortByZIndex(same).map((widget) => widget.id)).toEqual(['x', 'y']);
  });

  it('bringForward / sendBackward 移动一层且边界安全', () => {
    state().bringForward('a');
    expect(order()).toEqual(['b', 'a', 'c']);
    state().sendBackward('a');
    expect(order()).toEqual(['a', 'b', 'c']);
    const past = state().past.length;
    state().sendBackward('a');
    state().bringForward('c');
    expect(state().past).toHaveLength(past);
  });

  it('bringToFront / sendToBack / moveLayer 重排并重编号', () => {
    state().bringToFront('a');
    expect(order()).toEqual(['b', 'c', 'a']);
    expect(sortByZIndex(state().project.widgets).map((widget) => widget.zIndex)).toEqual([1, 2, 3]);
    state().sendToBack('a');
    expect(order()).toEqual(['a', 'b', 'c']);
    state().moveLayer('c', 0);
    expect(order()).toEqual(['c', 'a', 'b']);
    state().moveLayer('missing', 0);
    expect(order()).toEqual(['c', 'a', 'b']);
  });
});

describe('store/editor-store 选择', () => {
  beforeEach(() => {
    resetEditorStore(
      projectWith([
        rect('a', 0, 0),
        rect('b', 0, 0),
        rect('c', 0, 0, 100, 60, { locked: true }),
        rect('d', 0, 0, 100, 60, { visible: false }),
      ]),
    );
  });

  it('select / additive / null 清空', () => {
    state().select('a');
    expect(state().selectedIds).toEqual(['a']);
    state().select('b', true);
    expect(state().selectedIds).toEqual(['a', 'b']);
    state().select('a', true);
    expect(state().selectedIds).toEqual(['b']);
    state().select('missing');
    expect(state().selectedIds).toEqual(['b']);
    state().select(null);
    expect(state().selectedIds).toEqual([]);
  });

  it('setSelection 过滤无效与重复 ID，toggleSelection 切换', () => {
    state().setSelection(['a', 'a', 'missing', 'b']);
    expect(state().selectedIds).toEqual(['a', 'b']);
    state().toggleSelection('a');
    expect(state().selectedIds).toEqual(['b']);
  });

  it('selectAll 仅选择可见且未锁定部件，clearSelection 清空', () => {
    state().selectAll();
    expect(state().selectedIds).toEqual(['a', 'b']);
    state().clearSelection();
    expect(state().selectedIds).toEqual([]);
    state().clearSelection();
    expect(state().selectedIds).toEqual([]);
  });
});

describe('store/editor-store 历史记录', () => {
  it('undo / redo 往返恢复并过滤失效的选中 ID', () => {
    resetEditorStore(projectWith([rect('a', 0, 0)]));
    const id = state().addWidget('rect');
    state().select(id);
    expect(state().project.widgets).toHaveLength(2);
    state().undo();
    expect(state().project.widgets).toHaveLength(1);
    expect(state().selectedIds).toEqual([]);
    state().redo();
    expect(state().project.widgets).toHaveLength(2);
    // 再撤销后执行新操作会清空未来栈
    state().undo();
    state().renameProject('新分支');
    expect(state().future).toHaveLength(0);
    state().redo();
    expect(state().project.name).toBe('新分支');
  });

  it('没有可撤销或可重做记录时安全返回', () => {
    const before = state().project;
    state().undo();
    state().redo();
    expect(state().project).toBe(before);
  });

  it('历史栈超过上限时裁剪最旧记录', () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) state().renameProject(`名称${i}`);
    expect(state().past).toHaveLength(HISTORY_LIMIT);
    // 连续撤销到最旧仍保留第 5 次及以后的状态
    for (let i = 0; i < HISTORY_LIMIT; i += 1) state().undo();
    expect(state().project.name).toBe('名称4');
  });
});

describe('store/editor-store 视图状态', () => {
  it('缩放值被限制在范围内并记录模式', () => {
    state().setZoom(5);
    expect(state().zoom).toBe(MAX_ZOOM);
    expect(state().zoomMode).toBe('manual');
    state().setZoom(0);
    expect(state().zoom).toBe(MIN_ZOOM);
    state().applyFitZoom(0.45678);
    expect(state().zoom).toBe(0.4568);
    expect(state().zoomMode).toBe('fit');
    state().setZoom(0.5, 'manual');
    state().zoomBy(0.1);
    expect(state().zoom).toBe(0.6);
    expect(state().zoomMode).toBe('manual');
  });

  it('视图开关与面板切换', () => {
    state().toggleGrid();
    expect(state().showGrid).toBe(false);
    state().setInspectorView('layers');
    expect(state().inspectorView).toBe('layers');
    state().setDesignTab('layout');
    expect(state().designTab).toBe('layout');
    state().setPreviewOpen(true);
    state().setTemplateOpen(true);
    state().setHelpOpen(true);
    expect(state().previewOpen).toBe(true);
    expect(state().templateOpen).toBe(true);
    expect(state().helpOpen).toBe(true);
  });
});
