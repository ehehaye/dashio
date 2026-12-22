import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createBlankProject, createWidget } from '@/lib/factories';
import { formatDateTime } from '@/hooks/useNow';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { toast, useToastStore } from '@/store/toast-store';

const state = () => useEditorStore.getState();

/** 派发键盘事件到指定目标（默认 window） */
function press(init: KeyboardEventInit, target: EventTarget = window) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  });
}

function seedWidgets() {
  const project = createBlankProject('快捷键');
  project.widgets = [
    { ...createWidget('rect', { x: 100, y: 100 }), id: 'a' },
    { ...createWidget('rect', { x: 200, y: 200 }), id: 'b' },
  ];
  resetEditorStore(project);
}

describe('hooks/useKeyboardShortcuts', () => {
  beforeEach(() => {
    seedWidgets();
  });

  it('Cmd/Ctrl + Z 撤销，Shift + Z / Ctrl + Y 重做', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().moveWidgetsBy(['a'], 10, 0);
    expect(state().project.widgets[0]?.x).toBe(110);
    press({ key: 'z', metaKey: true });
    expect(state().project.widgets[0]?.x).toBe(100);
    press({ key: 'z', metaKey: true, shiftKey: true });
    expect(state().project.widgets[0]?.x).toBe(110);
    press({ key: 'z', ctrlKey: true });
    expect(state().project.widgets[0]?.x).toBe(100);
    press({ key: 'y', ctrlKey: true });
    expect(state().project.widgets[0]?.x).toBe(110);
  });

  it('输入框聚焦时忽略编辑快捷键', () => {
    renderHook(() => useKeyboardShortcuts(true));
    const input = document.createElement('input');
    document.body.appendChild(input);
    state().select('a');
    state().moveWidgetsBy(['a'], 10, 0);
    press({ key: 'z', metaKey: true }, input);
    expect(state().project.widgets[0]?.x).toBe(110);
    press({ key: 'ArrowRight' }, input);
    expect(state().project.widgets[0]?.x).toBe(110);
    input.remove();
  });

  it('滑块等自身消费方向键的控件聚焦时不移动部件', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().select('a');
    const slider = document.createElement('span');
    slider.setAttribute('role', 'slider');
    slider.tabIndex = 0;
    document.body.appendChild(slider);
    press({ key: 'ArrowRight' }, slider);
    expect(state().project.widgets[0]?.x).toBe(100);
    slider.remove();
  });

  it('Cmd + D 复制、Cmd + A 全选、Delete 删除', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().select('a');
    press({ key: 'd', metaKey: true });
    expect(state().project.widgets).toHaveLength(3);
    press({ key: 'a', metaKey: true });
    expect(state().selectedIds).toHaveLength(3);
    press({ key: 'Delete' });
    expect(state().project.widgets).toHaveLength(0);
  });

  it('方向键微移 1px，Shift 加速 10px', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().select('a');
    press({ key: 'ArrowRight' });
    press({ key: 'ArrowDown', shiftKey: true });
    press({ key: 'ArrowLeft' });
    press({ key: 'ArrowUp', shiftKey: true });
    expect(state().project.widgets[0]).toMatchObject({ x: 100, y: 100 });
    press({ key: 'ArrowUp', shiftKey: true });
    expect(state().project.widgets[0]?.y).toBe(90);
  });

  it('按 ? 打开帮助弹窗', () => {
    renderHook(() => useKeyboardShortcuts(true));
    press({ key: '?' });
    expect(state().helpOpen).toBe(true);
  });

  it('缩放快捷键与网格快捷键', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().setZoom(0.5, 'manual');
    press({ key: '=', metaKey: true });
    expect(state().zoom).toBe(0.6);
    press({ key: '-', metaKey: true });
    expect(state().zoom).toBe(0.5);
    press({ key: '0', metaKey: true });
    expect(state().zoom).toBe(1);
    expect(state().zoomMode).toBe('manual');
    press({ code: 'Digit1', key: '!', shiftKey: true });
    expect(state().zoomMode).toBe('fit');
    press({ key: 'G', shiftKey: true });
    expect(state().showGrid).toBe(false);
  });

  it('Esc 优先退出预览，其次退出选择', () => {
    renderHook(() => useKeyboardShortcuts(true));
    state().select('a');
    state().setPreviewOpen(true);
    press({ key: 'Escape' });
    expect(state().previewOpen).toBe(false);
    expect(state().selectedIds).toEqual(['a']);
    press({ key: 'Escape' });
    expect(state().selectedIds).toEqual([]);
  });

  it('enabled 为 false 或模态框打开时禁用编辑快捷键', () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts(false));
    state().select('a');
    press({ key: 'ArrowRight' });
    expect(state().project.widgets[0]?.x).toBe(100);
    unmount();

    renderHook(() => useKeyboardShortcuts(true));
    state().setHelpOpen(true);
    press({ key: 'ArrowRight' });
    expect(state().project.widgets[0]?.x).toBe(100);
  });
});

describe('hooks/useNow formatDateTime', () => {
  const date = new Date(2026, 0, 4, 9, 5, 7);

  it('支持 full / date / time / cn-date 四种格式', () => {
    expect(formatDateTime(date, 'full')).toBe('2026-01-04 09:05:07');
    expect(formatDateTime(date, 'date')).toBe('2026-01-04');
    expect(formatDateTime(date, 'time')).toBe('09:05:07');
    expect(formatDateTime(date, 'cn-date')).toBe('2026年1月4日 星期日');
  });

  it('未知格式回退为 full', () => {
    expect(formatDateTime(date, 'unknown')).toBe('2026-01-04 09:05:07');
  });
});

describe('store/toast-store', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
  });

  it('push 添加提示，dismiss 可手动移除', () => {
    toast.success('成功', '描述');
    toast.error('失败');
    toast.info('提示');
    const toasts = useToastStore.getState().toasts;
    expect(toasts.map((item) => item.type)).toEqual(['success', 'error', 'info']);
    expect(toasts[0]?.description).toBe('描述');
    const id = toasts[1]?.id as number;
    useToastStore.getState().dismiss(id);
    expect(useToastStore.getState().toasts).toHaveLength(2);
  });

  it('最多保留最近 3 条提示', () => {
    for (let i = 0; i < 5; i += 1) toast.info(`消息${i}`);
    expect(useToastStore.getState().toasts.map((item) => item.message)).toEqual(['消息2', '消息3', '消息4']);
  });
});
