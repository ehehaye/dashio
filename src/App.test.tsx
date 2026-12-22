import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { ONBOARDING_STORAGE_KEY, PROJECT_STORAGE_KEY } from '@/lib/constants';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';
import { useToastStore } from '@/store/toast-store';
import { createBlankProject } from '@/lib/factories';

vi.mock('@/components/canvas/SelectionOverlay', () => ({
  SelectionOverlay: () => <div data-testid="selection-overlay-mock" />,
}));

vi.mock('@/components/canvas/ChartWidget', () => ({
  ChartWidget: ({ type }: { type: string }) => <div data-testid={`chart-mock-${type}`} />,
}));

const state = () => useEditorStore.getState();

beforeEach(() => {
  resetEditorStore(createBlankProject('应用测试'));
  useToastStore.setState({ toasts: [] });
  window.localStorage.clear();
  document.documentElement.className = '';
});

describe('App 应用外壳', () => {
  it('首次访问展示新手导览，跳过导览后写入完成标记', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
    expect(screen.getByTestId('onboarding-tour')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '跳过导览' }));
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBeTruthy();
  });

  it('已完成导览时不再显示导览，可完整完成 5 步导览', () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    const { unmount } = render(<App />);
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();
    unmount();

    window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    render(<App />);
    for (let i = 0; i < 4; i += 1) fireEvent.click(screen.getByTestId('tour-next'));
    fireEvent.click(screen.getByTestId('tour-next'));
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();
  });

  it('从组件库添加部件并在状态栏统计，自动保存到本地存储', async () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    render(<App />);
    expect(screen.getByTestId('widget-count')).toHaveTextContent('部件 0');
    fireEvent.click(screen.getByTestId('library-item-line'));
    expect(screen.getByTestId('widget-count')).toHaveTextContent('部件 1');
    expect(screen.getByTestId('chart-mock-line')).toBeInTheDocument();

    await waitFor(
      () => {
        const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY);
        expect(raw).toBeTruthy();
        expect(JSON.parse(raw as string).widgets).toHaveLength(1);
      },
      { timeout: 2000 },
    );
  });

  it('切换暗色主题、打开帮助弹窗与预览', () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    render(<App />);
    fireEvent.click(screen.getByTestId('theme-toggle'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '快捷键与帮助' }));
    expect(state().helpOpen).toBe(true);
    expect(screen.getByText('快捷键与帮助')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '我知道了' }));
    expect(state().helpOpen).toBe(false);

    fireEvent.click(screen.getByTestId('preview-button'));
    expect(screen.getByTestId('preview-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('preview-exit'));
    expect(screen.queryByTestId('preview-overlay')).not.toBeInTheDocument();
  });

  it('页面隐藏时立即落盘', () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    render(<App />);
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    // 确保事件监听已注册且不会抛错
    expect(window.localStorage.getItem(PROJECT_STORAGE_KEY)).toBeTruthy();
  });
});
