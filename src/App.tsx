import { useDebounceFn, useEventListener, useLocalStorage } from '@reactuses/core';
import { useCallback, useEffect, useState } from 'react';
import { CanvasWorkspace } from '@/components/canvas/CanvasWorkspace';
import { Toaster } from '@/components/common/Toaster';
import { HelpDialog } from '@/components/layout/HelpDialog';
import { InspectorPanel } from '@/components/inspector/InspectorPanel';
import { LibraryPanel } from '@/components/layout/LibraryPanel';
import { StatusBar } from '@/components/layout/StatusBar';
import { TemplateDialog } from '@/components/layout/TemplateDialog';
import { TopBar } from '@/components/layout/TopBar';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { PreviewOverlay } from '@/components/preview/PreviewOverlay';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { ONBOARDING_STORAGE_KEY } from '@/lib/constants';
import { saveStoredProject } from '@/lib/factories';
import { useEditorStore } from '@/store/editor-store';

/** 应用外壳：顶栏 + 组件库 + 画布工作区 + 检查器，以及全局弹层 */
export default function App() {
  const project = useEditorStore((state) => state.project);
  const { isDark, toggle } = useAppTheme();
  const [, setOnboarded] = useLocalStorage<boolean>(ONBOARDING_STORAGE_KEY, false);
  // 首次访问自动开启导览：同步读取本地完成标记作为初始状态
  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
    } catch {
      return false;
    }
  });

  // 自动保存：工程变化后 350ms 防抖写入 localStorage
  const { run: scheduleSave, flush: flushSave } = useDebounceFn(() => {
    saveStoredProject(useEditorStore.getState().project);
  }, 350);

  useEffect(() => {
    scheduleSave();
  }, [project, scheduleSave]);

  // 页面隐藏 / 关闭前立即落盘，避免丢失最后一次修改
  useEventListener('pagehide', () => {
    flushSave();
  });
  useEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });

  useKeyboardShortcuts(!tourOpen);

  const handleStartTour = useCallback(() => {
    setTourOpen(true);
  }, []);

  const handleFinishTour = useCallback(() => {
    setTourOpen(false);
    setOnboarded(true);
  }, [setOnboarded]);

  return (
    <TooltipProvider delayDuration={320} skipDelayDuration={120}>
      <div
        data-testid="app-shell"
        className="tw:flex tw:h-full tw:w-full tw:flex-col tw:overflow-hidden tw:bg-background tw:text-foreground"
      >
        <TopBar isDark={isDark} onToggleTheme={toggle} onStartTour={handleStartTour} />

        <div className="tw:flex tw:min-h-0 tw:min-w-0 tw:flex-1">
          <LibraryPanel />
          <main className="tw:relative tw:flex tw:min-h-0 tw:min-w-0 tw:flex-1">
            <CanvasWorkspace />
            <StatusBar />
          </main>
          <InspectorPanel />
        </div>

        <PreviewOverlay />
        <TemplateDialog />
        <HelpDialog onStartTour={handleStartTour} />
        <OnboardingTour open={tourOpen} onFinish={handleFinishTour} />
        <Toaster />
      </div>
    </TooltipProvider>
  );
}
