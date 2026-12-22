/** 预览缩放计算（纯函数，便于测试） */
export interface PreviewBoardSize {
  width: number;
  height: number;
  scaleMode: 'fullscreen' | 'width' | 'height' | 'original';
}

/** 依据画板显示模式与预览视口尺寸计算缩放比例 */
export function computePreviewScale(
  board: PreviewBoardSize,
  viewport: { width: number; height: number },
): number {
  const padding = 64;
  const availableWidth = Math.max(120, viewport.width - padding);
  const availableHeight = Math.max(120, viewport.height - padding);
  switch (board.scaleMode) {
    case 'width':
      return Math.min(4, Math.max(0.05, availableWidth / board.width));
    case 'height':
      return Math.min(4, Math.max(0.05, availableHeight / board.height));
    case 'original':
      return 1;
    case 'fullscreen':
    default:
      return Math.min(
        4,
        Math.max(0.05, Math.min(availableWidth / board.width, availableHeight / board.height)),
      );
  }
}
