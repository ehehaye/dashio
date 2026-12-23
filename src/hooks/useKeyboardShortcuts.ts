import { useEventListener } from '@reactuses/core';
import { isHotkey } from '@/lib/hotkeys';
import { useEditorStore } from '@/store/editor-store';

/**
 * 判断事件目标是否正在使用自身的键盘交互：
 * 输入框、下拉、滑块、标签页、单选组与菜单会消费方向键 / Esc，此时不触发画布快捷键
 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return true;
  return Boolean(
    target.closest(
      '[role="tablist"], [role="slider"], [role="listbox"], [role="menu"], [role="combobox"], [role="radiogroup"]',
    ),
  );
}

/**
 * 全局键盘快捷键：
 * - Cmd/Ctrl + Z 撤销，Shift + Cmd/Ctrl + Z / Ctrl + Y 重做
 * - Cmd/Ctrl + D 复制选中，Cmd/Ctrl + A 全选，Delete/Backspace 删除
 * - 方向键微移（Shift 10px），Esc 取消选择 / 退出预览
 * - Cmd/Ctrl + +/- 缩放，Cmd/Ctrl + 0 恢复 100%，Shift + 1 适应窗口
 * - ? 打开快捷键与帮助，Shift + G 切换网格
 */
export function useKeyboardShortcuts(enabled: boolean): void {
  useEventListener('keydown', (event: KeyboardEvent) => {
    const state = useEditorStore.getState();
    const hit = (spec: Parameters<typeof isHotkey>[1]) => isHotkey(event, spec);

    // Esc：优先退出预览
    if (hit({ key: 'Escape' })) {
      if (state.previewOpen) {
        event.preventDefault();
        state.setPreviewOpen(false);
        return;
      }
      if (isEditableTarget(event.target)) return;
      if (state.selectedIds.length > 0) {
        event.preventDefault();
        state.clearSelection();
      }
      return;
    }

    if (!enabled || isEditableTarget(event.target)) return;
    if (state.previewOpen || state.templateOpen || state.helpOpen) return;

    if (hit({ key: '?' })) {
      event.preventDefault();
      state.setHelpOpen(true);
      return;
    }
    if (hit({ mod: true, key: 'z' })) {
      event.preventDefault();
      if (event.shiftKey) state.redo();
      else state.undo();
      return;
    }
    if (hit({ mod: true, key: 'y' })) {
      event.preventDefault();
      state.redo();
      return;
    }
    if (hit({ mod: true, key: 'd' })) {
      event.preventDefault();
      if (state.selectedIds.length > 0) state.duplicateSelected();
      return;
    }
    if (hit({ mod: true, key: 'a' })) {
      event.preventDefault();
      state.selectAll();
      return;
    }
    if (hit({ key: ['Delete', 'Backspace'] })) {
      if (state.selectedIds.length > 0) {
        event.preventDefault();
        state.removeSelected();
      }
      return;
    }
    if (hit({ key: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] })) {
      if (state.selectedIds.length === 0) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      state.moveWidgetsBy(state.selectedIds, dx, dy);
      return;
    }
    if (hit({ mod: true, key: ['=', '+'] })) {
      event.preventDefault();
      state.zoomBy(0.1);
      return;
    }
    if (hit({ mod: true, key: '-' })) {
      event.preventDefault();
      state.zoomBy(-0.1);
      return;
    }
    if (hit({ mod: true, key: '0' })) {
      event.preventDefault();
      state.setZoom(1, 'manual');
      return;
    }
    if (hit({ shift: true, code: 'Digit1' })) {
      event.preventDefault();
      state.setZoom(state.zoom, 'fit');
      return;
    }
    if (hit({ shift: true, key: 'g' })) {
      event.preventDefault();
      state.toggleGrid();
    }
  });
}
