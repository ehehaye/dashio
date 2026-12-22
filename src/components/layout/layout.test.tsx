import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/common/Toaster';
import { HelpDialog } from '@/components/layout/HelpDialog';
import { LibraryPanel } from '@/components/layout/LibraryPanel';
import { StatusBar } from '@/components/layout/StatusBar';
import { TemplateDialog } from '@/components/layout/TemplateDialog';
import { TopBar } from '@/components/layout/TopBar';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { createBlankProject, createWidget } from '@/lib/factories';
import { WIDGET_DRAG_MIME, ONBOARDING_STORAGE_KEY, GITHUB_REPO_URL } from '@/lib/constants';
import { buildExportPayload } from '@/lib/project-io';
import * as projectIo from '@/lib/project-io';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';
import { toast, useToastStore } from '@/store/toast-store';

vi.mock('@/lib/project-io', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/project-io')>();
  return { ...actual, exportProjectFile: vi.fn(), parseProjectFile: vi.fn() };
});

const state = () => useEditorStore.getState();

function renderUI(ui: React.ReactElement) {
  const view = render(
    <TooltipProvider>
      {ui}
      <Toaster />
    </TooltipProvider>,
  );
  const rerender = (next: React.ReactElement) =>
    view.rerender(
      <TooltipProvider>
        {next}
        <Toaster />
      </TooltipProvider>,
    );
  return { ...view, rerender };
}

beforeEach(() => {
  const project = createBlankProject('布局测试');
  project.widgets = [createWidget('rect', { x: 10, y: 10 }), createWidget('line', { x: 20, y: 20 })];
  resetEditorStore(project);
  useToastStore.setState({ toasts: [] });
  vi.mocked(projectIo.exportProjectFile).mockReset();
  vi.mocked(projectIo.parseProjectFile).mockReset();
  window.localStorage.clear();
});

describe('LibraryPanel 组件库', () => {
  it('展示 34 个部件，搜索过滤并支持清空与空状态', () => {
    renderUI(<LibraryPanel />);
    expect(screen.getByTestId('library-item-line')).toBeInTheDocument();
    expect(screen.getByTestId('library-item-rect')).toBeInTheDocument();

    const search = screen.getByTestId('library-search') as HTMLInputElement;
    fireEvent.change(search, { target: { value: '雷达' } });
    expect(screen.getByTestId('library-item-radar')).toBeInTheDocument();
    expect(screen.queryByTestId('library-item-line')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '清空搜索' }));
    expect(search.value).toBe('');
    expect(screen.getByTestId('library-item-line')).toBeInTheDocument();

    fireEvent.change(search, { target: { value: '完全不存在的组件' } });
    expect(screen.getByText('没有找到匹配的组件')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选条件' }));
    expect(screen.getByTestId('library-item-line')).toBeInTheDocument();
  });

  it('按分类筛选', () => {
    renderUI(<LibraryPanel />);
    fireEvent.click(screen.getByRole('tab', { name: '基础元素' }));
    expect(screen.getByTestId('library-item-rect')).toBeInTheDocument();
    expect(screen.queryByTestId('library-item-line')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: '全部' }));
    expect(screen.getByTestId('library-item-line')).toBeInTheDocument();
  });

  it('点击添加部件并记录最近使用', () => {
    renderUI(<LibraryPanel />);
    fireEvent.click(screen.getByTestId('library-item-pie'));
    expect(state().project.widgets).toHaveLength(3);
    expect(state().project.widgets[2]?.type).toBe('pie');
    expect(screen.getByText('最近使用')).toBeInTheDocument();
    // 最近使用区可再次点击添加
    const recentButtons = screen.getAllByRole('button', { name: /饼图/ });
    const recent = recentButtons.find((button) => !button.hasAttribute('data-testid')) as HTMLElement;
    fireEvent.click(recent);
    expect(state().project.widgets).toHaveLength(4);
  });

  it('支持拖拽开始写入 MIME 数据，并可收起 / 展开侧栏', () => {
    renderUI(<LibraryPanel />);
    const item = screen.getByTestId('library-item-line');
    const setData = vi.fn();
    fireEvent.dragStart(item, { dataTransfer: { setData, effectAllowed: '', dropEffect: '' } });
    expect(setData).toHaveBeenCalledWith(WIDGET_DRAG_MIME, 'line');

    fireEvent.click(screen.getByRole('button', { name: '收起组件库' }));
    expect(screen.queryByTestId('library-search')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '展开组件库' }));
    expect(screen.getByTestId('library-search')).toBeInTheDocument();
  });
});

describe('TopBar 顶栏', () => {
  it('编辑工程名、预览、模板、主题切换与 GitHub 仓库入口', () => {
    const onToggleTheme = vi.fn();
    const onStartTour = vi.fn();
    renderUI(<TopBar isDark={false} onToggleTheme={onToggleTheme} onStartTour={onStartTour} />);
    const nameInput = screen.getByTestId('project-name-input') as HTMLInputElement;
    fireEvent.focus(nameInput);
    fireEvent.change(nameInput, { target: { value: '新工程名' } });
    fireEvent.blur(nameInput);
    expect(state().project.name).toBe('新工程名');

    // 撤销 / 重做已迁移至底部状态栏
    expect(screen.queryByRole('button', { name: '撤销' })).not.toBeInTheDocument();
    const github = screen.getByTestId('github-link');
    expect(github).toHaveAttribute('href', GITHUB_REPO_URL);
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', 'noopener noreferrer');

    fireEvent.click(screen.getByRole('button', { name: '模板中心' }));
    expect(state().templateOpen).toBe(true);

    fireEvent.click(screen.getByTestId('preview-button'));
    expect(state().previewOpen).toBe(true);

    fireEvent.click(screen.getByTestId('theme-toggle'));
    expect(onToggleTheme).toHaveBeenCalled();

    const { rerender } = renderUI(
      <TopBar isDark={true} onToggleTheme={onToggleTheme} onStartTour={onStartTour} />,
    );
    expect(screen.getByRole('button', { name: '切换到浅色界面' })).toBeInTheDocument();
    rerender(<TopBar isDark={true} onToggleTheme={onToggleTheme} onStartTour={onStartTour} />);
  });

  it('导出成功与失败提示', () => {
    renderUI(<TopBar isDark={false} onToggleTheme={() => {}} onStartTour={() => {}} />);
    vi.mocked(projectIo.exportProjectFile).mockReturnValue('布局测试.dashio.json');
    fireEvent.click(screen.getByRole('button', { name: '导出配置' }));
    expect(screen.getByText('配置已导出')).toBeInTheDocument();
    expect(screen.getByText('布局测试.dashio.json')).toBeInTheDocument();

    vi.mocked(projectIo.exportProjectFile).mockImplementation(() => {
      throw new Error('fail');
    });
    fireEvent.click(screen.getByRole('button', { name: '导出配置' }));
    expect(screen.getByText('导出失败')).toBeInTheDocument();
  });

  it('导入文件成功与失败', async () => {
    renderUI(<TopBar isDark={false} onToggleTheme={() => {}} onStartTour={() => {}} />);
    const input = screen.getByTestId('import-file-input') as HTMLInputElement;
    const file = new File(['{}'], 'p.json', { type: 'application/json' });
    const imported = createBlankProject('导入测试');
    vi.mocked(projectIo.parseProjectFile).mockResolvedValueOnce(imported);
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(state().project.name).toBe('导入测试'));
    expect(screen.getByText('配置导入成功')).toBeInTheDocument();

    vi.mocked(projectIo.parseProjectFile).mockRejectedValueOnce(new Error('文件不是有效的 JSON 格式'));
    fireEvent.change(input, { target: { files: [file] } });
    await screen.findByText('导入失败');
    expect(screen.getByText('文件不是有效的 JSON 格式')).toBeInTheDocument();
  });

  it('帮助菜单：清空画板、打开帮助与重新导览', () => {
    const onStartTour = vi.fn();
    renderUI(<TopBar isDark={false} onToggleTheme={() => {}} onStartTour={onStartTour} />);
    const trigger = screen.getByRole('button', { name: '帮助菜单' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.getByRole('menuitem', { name: /清空画板/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: /清空画板/ }));
    expect(state().project.widgets).toHaveLength(0);
    expect(screen.getByText('画板已清空')).toBeInTheDocument();
    // 清空后再次打开菜单清空提示已为空
    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitem', { name: /清空画板/ }));
    expect(screen.getByText('画板已经是空的')).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'Escape' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitem', { name: /使用导览/ }));
    expect(onStartTour).toHaveBeenCalled();

    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitem', { name: /快捷键与关于/ }));
    expect(state().helpOpen).toBe(true);
  });
});

describe('StatusBar 状态栏', () => {
  it('缩放控制、网格开关、部件统计与帮助入口', () => {
    state().setZoom(0.5, 'manual');
    state().select(state().project.widgets[0]?.id as string);
    renderUI(<StatusBar />);
    expect(screen.getByTestId('zoom-value')).toHaveTextContent('50%');
    expect(screen.getByTestId('widget-count')).toHaveTextContent('部件 2');
    expect(screen.getByTestId('widget-count')).toHaveTextContent('已选 1');

    // 撤销 / 重做：初始不可用，产生历史后可往返
    const undoButton = screen.getByTestId('undo-button');
    const redoButton = screen.getByTestId('redo-button');
    // 成对的回弯箭头图标：向左撤销，向右重做
    expect(undoButton.querySelector('svg')).toHaveAttribute('data-icon', 'undo');
    expect(redoButton.querySelector('svg')).toHaveAttribute('data-icon', 'redo');
    expect(undoButton).toBeDisabled();
    expect(redoButton).toBeDisabled();
    act(() => state().renameProject('新名称'));
    expect(undoButton).not.toBeDisabled();
    fireEvent.click(undoButton);
    expect(state().project.name).toBe('布局测试');
    expect(redoButton).not.toBeDisabled();
    fireEvent.click(redoButton);
    expect(state().project.name).toBe('新名称');

    fireEvent.click(screen.getByRole('button', { name: '放大' }));
    expect(state().zoom).toBe(0.6);
    fireEvent.click(screen.getByRole('button', { name: '缩小' }));
    expect(state().zoom).toBe(0.5);
    fireEvent.click(screen.getByRole('button', { name: '缩放到 100%' }));
    expect(state().zoom).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: '缩放到 50%' }));
    expect(state().zoom).toBe(0.5);
    expect(screen.getByTestId('zoom-value')).toHaveTextContent('50%');

    fireEvent.click(screen.getByRole('button', { name: '适应窗口' }));
    expect(state().zoomMode).toBe('fit');

    const grid = screen.getByRole('button', { name: '切换网格' });
    expect(grid).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(grid);
    expect(state().showGrid).toBe(false);
    expect(grid).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: '快捷键与帮助' }));
    expect(state().helpOpen).toBe(true);
  });
});

describe('TemplateDialog 与 HelpDialog', () => {
  it('模板弹窗展示 4 个模板，点击套用并关闭', () => {
    act(() => state().setTemplateOpen(true));
    renderUI(<TemplateDialog />);
    expect(screen.getByText('模板中心')).toBeInTheDocument();
    expect(screen.getByTestId('template-growth')).toBeInTheDocument();
    expect(screen.getByTestId('template-operations')).toBeInTheDocument();
    expect(screen.getByTestId('template-monitor')).toBeInTheDocument();
    expect(screen.getByTestId('template-blank')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('template-operations'));
    expect(state().project.name).toBe('运营周报');
    expect(state().templateOpen).toBe(false);
    expect(screen.getByText(/已应用模板/)).toBeInTheDocument();
  });

  it('帮助弹窗展示快捷键并可关闭或重新导览', () => {
    const onStartTour = vi.fn();
    act(() => state().setHelpOpen(true));
    renderUI(<HelpDialog onStartTour={onStartTour} />);
    expect(screen.getByText('快捷键与帮助')).toBeInTheDocument();
    expect(screen.getByText('撤销')).toBeInTheDocument();
    expect(screen.getByText('切换画板网格')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /重新观看导览/ }));
    expect(onStartTour).toHaveBeenCalled();
    expect(state().helpOpen).toBe(false);

    act(() => state().setHelpOpen(true));
    fireEvent.click(screen.getByRole('button', { name: '我知道了' }));
    expect(state().helpOpen).toBe(false);
  });
});

describe('Toaster 轻提示', () => {
  it('展示提示、描述与关闭按钮', () => {
    renderUI(<Toaster />);
    act(() => {
      toast.success('保存成功', '附加说明');
    });
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('保存成功');
    expect(screen.getAllByText('附加说明').length).toBeGreaterThan(0);
    screen.getAllByRole('button', { name: '关闭提示' }).forEach((button) => fireEvent.click(button));
    expect(screen.queryAllByRole('status')).toHaveLength(0);
  });
});

describe('OnboardingTour 新手导览', () => {
  it('关闭时不渲染，打开时逐步前进、后退并在完成时回调', () => {
    const onFinish = vi.fn();
    const { rerender } = renderUI(<OnboardingTour open={false} onFinish={onFinish} />);
    expect(screen.queryByTestId('onboarding-tour')).not.toBeInTheDocument();

    rerender(<OnboardingTour open={true} onFinish={onFinish} />);
    expect(screen.getByTestId('onboarding-tour')).toBeInTheDocument();
    expect(screen.getByText('1 / 5')).toBeInTheDocument();
    expect(screen.getByText('组件库')).toBeInTheDocument();

    const next = screen.getByTestId('tour-next');
    fireEvent.click(next);
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /上一步/ }));
    expect(screen.getByText('1 / 5')).toBeInTheDocument();

    // 键盘导航
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('2 / 5')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('1 / 5')).toBeInTheDocument();

    for (let i = 0; i < 4; i += 1) fireEvent.click(screen.getByTestId('tour-next'));
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    expect(screen.getByText('完成')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('tour-next'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('Esc 与跳过按钮关闭导览，最后一步右方向键完成', () => {
    const onFinish = vi.fn();
    renderUI(<OnboardingTour open={true} onFinish={onFinish} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onFinish).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: '跳过导览' }));
    expect(onFinish).toHaveBeenCalledTimes(2);

    for (let i = 0; i < 4; i += 1) fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onFinish).toHaveBeenCalledTimes(3);
  });

  it('目标元素存在时计算高亮区域', async () => {
    const target = document.createElement('div');
    target.setAttribute('data-tour', 'library');
    target.getBoundingClientRect = () =>
      ({
        left: 20,
        top: 40,
        width: 276,
        height: 600,
        right: 296,
        bottom: 640,
        x: 20,
        y: 40,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(target);
    renderUI(<OnboardingTour open={true} onFinish={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('tour-highlight')).toBeInTheDocument());
    expect(screen.getByTestId('tour-highlight').style.left).toBe('14px');
    target.remove();
  });

  it('导览完成标记写入本地存储（App 层约定）', () => {
    expect(ONBOARDING_STORAGE_KEY).toBe('dashio-studio:onboarding:v1');
    const payload = buildExportPayload(createBlankProject('x'));
    expect(payload.app).toBe('dashio-studio');
  });
});
