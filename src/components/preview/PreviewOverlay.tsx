import { CloseOutlined, FullscreenExitOutlined, FullscreenOutlined } from '@ant-design/icons';
import { useEventListener, useFullscreen } from '@reactuses/core';
import { useMemo, useRef, useState } from 'react';
import { computePreviewScale } from '@/lib/preview';
import { formatZoom } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { BoardFrame } from '@/components/canvas/BoardFrame';
import { WidgetView } from '@/components/canvas/WidgetView';

const SCALE_MODE_LABEL = {
  fullscreen: '全屏适应',
  width: '适应宽度',
  height: '适应高度',
  original: '原始尺寸',
} as const;

function PreviewSession() {
  const board = useEditorStore((state) => state.project.board);
  const widgets = useEditorStore((state) => state.project.widgets);
  const projectName = useEditorStore((state) => state.project.name);
  const setPreviewOpen = useEditorStore((state) => state.setPreviewOpen);

  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, { toggleFullscreen, isEnabled: fullscreenEnabled }] = useFullscreen(containerRef);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  useEventListener('resize', () => {
    setViewport({ width: window.innerWidth, height: window.innerHeight });
  });

  const scale = useMemo(() => computePreviewScale(board, viewport), [board, viewport]);
  const visibleWidgets = useMemo(() => widgets.filter((widget) => widget.visible), [widgets]);

  return (
    <div
      ref={containerRef}
      data-testid="preview-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${projectName} 预览`}
      className="preview-mode tw:fixed tw:inset-0 tw:z-[90] tw:flex tw:items-center tw:justify-center tw:overflow-hidden tw:bg-[#070a12]"
    >
      {/* 背景光晕 */}
      <div
        aria-hidden
        className="tw:pointer-events-none tw:absolute tw:inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 50% 40%, rgba(59,91,255,0.18), transparent 70%), radial-gradient(40% 40% at 85% 90%, rgba(124,92,255,0.12), transparent 70%)',
        }}
      />

      {/* 画板 */}
      <div
        data-testid="preview-stage"
        className="tw:relative tw:shrink-0"
        style={{ width: board.width * scale, height: board.height * scale }}
      >
        <div
          style={{
            width: board.width,
            height: board.height,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <BoardFrame
            board={board}
            testId="preview-board"
            className="tw:rounded-[4px] tw:shadow-[0_40px_120px_-30px_rgba(0,0,0,0.85)] tw:ring-1 tw:ring-white/10"
          >
            {visibleWidgets.map((widget) => (
              <WidgetView key={widget.id} widget={widget} boardTheme={board.theme} />
            ))}
            {visibleWidgets.length === 0 && (
              <div className="tw:absolute tw:inset-0 tw:flex tw:items-center tw:justify-center tw:text-2xl tw:text-muted-foreground">
                画板为空，退出预览后添加部件
              </div>
            )}
          </BoardFrame>
        </div>
      </div>

      {/* 顶部悬浮控制条 */}
      <div className="tw:absolute tw:left-1/2 tw:top-3 tw:z-10 tw:flex tw:-translate-x-1/2 tw:items-center tw:gap-2 tw:rounded-2xl tw:border tw:border-white/10 tw:bg-[#111522]/90 tw:px-2 tw:py-1.5 tw:text-white tw:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.7)] tw:backdrop-blur-xl">
        <div className="tw:flex tw:items-center tw:gap-2 tw:pl-2">
          <span className="tw:flex tw:h-5 tw:w-5 tw:items-center tw:justify-center tw:rounded-md tw:bg-gradient-to-br tw:from-[#3b5bff] tw:to-[#7c5cff]">
            <svg width="11" height="11" viewBox="0 0 18 18" fill="none" aria-hidden>
              <rect x="2" y="9" width="3.2" height="7" rx="1.2" fill="white" fillOpacity="0.85" />
              <rect x="7.4" y="5.5" width="3.2" height="10.5" rx="1.2" fill="white" />
              <rect x="12.8" y="2" width="3.2" height="14" rx="1.2" fill="white" fillOpacity="0.78" />
            </svg>
          </span>
          <span className="tw:max-w-[200px] tw:truncate tw:text-[13px] tw:font-semibold">{projectName}</span>
          <span className="tw:rounded-md tw:bg-white/10 tw:px-1.5 tw:py-0.5 tw:text-[10px] tw:font-medium tw:text-white/75">
            预览
          </span>
        </div>
        <span className="tw:h-4 tw:w-px tw:bg-white/15" />
        <span className="tw:px-1 tw:text-xs tw:font-medium tw:text-white/75" data-testid="preview-scale">
          {SCALE_MODE_LABEL[board.scaleMode]} · {formatZoom(scale)}
        </span>
        <span className="tw:h-4 tw:w-px tw:bg-white/15" />
        {fullscreenEnabled && (
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
            className="tw:inline-flex tw:h-7 tw:w-7 tw:items-center tw:justify-center tw:rounded-lg tw:text-[13px] tw:text-white/75 tw:transition-colors tw:hover:bg-white/10 tw:hover:text-white tw:focus-visible:ring-2 tw:focus-visible:ring-white/40 tw:outline-none"
          >
            {isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
          </button>
        )}
        <button
          type="button"
          data-testid="preview-exit"
          onClick={() => setPreviewOpen(false)}
          className="tw:inline-flex tw:h-7 tw:items-center tw:gap-1.5 tw:rounded-lg tw:bg-white tw:px-2.5 tw:text-xs tw:font-semibold tw:text-[#111522] tw:transition-transform tw:hover:bg-white/90 tw:active:scale-[0.97] tw:focus-visible:ring-2 tw:focus-visible:ring-white/50 tw:outline-none"
        >
          <CloseOutlined className="tw:text-[10px]" />
          退出预览
          <kbd className="tw:ml-0.5 tw:rounded tw:bg-black/10 tw:px-1 tw:font-mono tw:text-[10px] tw:font-medium">
            Esc
          </kbd>
        </button>
      </div>
    </div>
  );
}

/** 全屏预览层：按画板设定的缩放模式自适应视口 */
export function PreviewOverlay() {
  const open = useEditorStore((state) => state.previewOpen);
  if (!open) return null;
  return <PreviewSession />;
}
