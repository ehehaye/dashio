import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BasicWidget } from '@/components/canvas/BasicWidget';
import { BoardFrame } from '@/components/canvas/BoardFrame';
import { CanvasWorkspace } from '@/components/canvas/CanvasWorkspace';
import { ChartWidget } from '@/components/canvas/ChartWidget';
import { WidgetView } from '@/components/canvas/WidgetView';
import { PreviewOverlay } from '@/components/preview/PreviewOverlay';
import { createBlankProject, createDefaultBoard, createWidget } from '@/lib/factories';
import { WIDGET_DRAG_MIME } from '@/lib/constants';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';
import type { Widget } from '@/types/dashboard';

const vis = vi.hoisted(() => ({
  instances: [] as { options: Record<string, unknown>; configs: unknown[]; destroyed: boolean }[],
  renderError: null as Error | null,
  createError: null as Error | null,
}));

vi.mock('@antv/gpt-vis', () => {
  class GPTVisMock {
    record: { options: Record<string, unknown>; configs: unknown[]; destroyed: boolean };
    constructor(options: Record<string, unknown>) {
      if (vis.createError) throw vis.createError;
      this.record = { options, configs: [], destroyed: false };
      vis.instances.push(this.record);
    }
    render(config: unknown) {
      if (vis.renderError) throw vis.renderError;
      this.record.configs.push(config);
    }
    destroy() {
      this.record.destroyed = true;
    }
  }
  return { GPTVis: GPTVisMock };
});

vi.mock('@/components/canvas/SelectionOverlay', () => ({
  SelectionOverlay: () => <div data-testid="selection-overlay-mock" />,
}));

const state = () => useEditorStore.getState();

beforeEach(() => {
  vis.instances.length = 0;
  vis.renderError = null;
  vis.createError = null;
  resetEditorStore(createBlankProject('画布测试'));
});

describe('BoardFrame', () => {
  it('应用画板尺寸、背景色与背景图', () => {
    const board = {
      ...createDefaultBoard(),
      width: 800,
      height: 600,
      backgroundColor: '#f0f0f0',
      backgroundImage: '/cover.png',
      backgroundRepeat: 'repeat-x' as const,
      backgroundSize: 'contain' as const,
    };
    render(
      <BoardFrame board={board} testId="frame">
        <span>内容</span>
      </BoardFrame>,
    );
    const frame = screen.getByTestId('frame');
    expect(frame).toHaveStyle({ width: '800px', height: '600px', backgroundColor: 'rgb(240, 240, 240)' });
    expect(frame.style.backgroundImage).toContain('/cover.png');
    expect(frame.style.backgroundRepeat).toBe('repeat-x');
    expect(frame.style.backgroundSize).toBe('contain');
    expect(screen.getByText('内容')).toBeInTheDocument();
  });

  it('空白背景图时不设置 backgroundImage', () => {
    render(<BoardFrame board={createDefaultBoard()} testId="frame2" />);
    expect(screen.getByTestId('frame2').style.backgroundImage).toBe('');
  });
});

describe('BasicWidget 基础元素', () => {
  it('渲染文本、矩形、圆形与三角形', () => {
    const { rerender } = render(<BasicWidget type="text" props={{ content: '你好', align: 'center' }} />);
    const text = screen.getByTestId('text-widget');
    expect(text).toHaveTextContent('你好');
    expect(text).toHaveStyle({ textAlign: 'center' });

    rerender(<BasicWidget type="text" props={{ content: '右', align: 'right' }} />);
    expect(screen.getByTestId('text-widget')).toHaveStyle({ textAlign: 'right' });

    rerender(<BasicWidget type="rect" props={{ fill: '#123456', radius: 8, borderWidth: 2 }} />);
    expect(document.querySelector('.dashio-widget__frame, div')).toBeTruthy();

    rerender(<BasicWidget type="circle" props={{ fill: '#ff0000' }} />);
    expect(document.querySelector('.tw\\:rounded-full, div')).toBeTruthy();

    rerender(<BasicWidget type="triangle" props={{ fill: '#ffaa00', borderWidth: 2 }} />);
    const polygon = document.querySelector('polygon');
    expect(polygon?.getAttribute('fill')).toBe('#ffaa00');
    expect(polygon?.getAttribute('stroke-width')).toBe('2');
  });

  it('图片元素在无地址、加载失败时展示占位，正常时渲染 img', () => {
    const { rerender } = render(<BasicWidget type="image" props={{}} />);
    expect(screen.getByText('在右侧属性中设置或上传图片')).toBeInTheDocument();

    rerender(<BasicWidget type="image" props={{ src: '/a.png', fit: 'contain', alt: '封面' }} />);
    const img = screen.getByAltText('封面');
    expect(img).toHaveAttribute('src', '/a.png');
    expect(img).toHaveStyle({ objectFit: 'contain' });
    fireEvent.error(img);
    expect(screen.getByText('图片加载失败，请检查地址')).toBeInTheDocument();
  });

  it('时钟元素展示格式化时间并支持前缀', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 4, 9, 5, 7));
    render(<BasicWidget type="datetime" props={{ format: 'time', prefix: '时间：', live: false }} />);
    expect(screen.getByTestId('datetime-value')).toHaveTextContent('时间：09:05:07');
    vi.useRealTimers();
  });

  it('图标元素支持旋转与未知类型兜底', () => {
    const { rerender } = render(<BasicWidget type="icon" props={{ name: 'StarOutlined', spin: true }} />);
    expect(document.querySelector('.animate-dashio-spin')).toBeTruthy();
    rerender(<BasicWidget type="icon" props={{ name: '不存在图标' }} />);
    expect(document.querySelector('.anticon')).toBeTruthy();
    rerender(<BasicWidget type="unknown" props={{}} />);
    expect(screen.getByText('未知元素')).toBeInTheDocument();
  });
});

describe('WidgetView 与 ChartWidget', () => {
  const chartWidget: Widget = {
    ...createWidget('line', { x: 10, y: 20, width: 300, height: 200, rotation: 15, zIndex: 3 }),
    id: 'w-line',
  };

  it('按部件坐标与样式渲染容器，图表懒加载后调用 GPT-Vis', async () => {
    const { rerender } = render(<WidgetView widget={chartWidget} boardTheme="gpt-vis" />);
    const wrapper = screen.getByTestId('widget-w-line');
    expect(wrapper).toHaveStyle({ width: '300px', height: '200px', zIndex: '3' });
    expect(wrapper.style.transform).toContain('translate(10px, 20px)');
    expect(screen.getByTestId('chart-canvas')).toBeInTheDocument();

    await waitFor(() => expect(vis.instances.length).toBe(1));
    const instance = vis.instances[0]!;
    expect(instance.options.theme).toBe('gpt-vis');
    expect(instance.options.locale).toBe('zh-CN');
    expect(instance.configs[0]).toMatchObject({ type: 'line', theme: 'gpt-vis' });

    // 配置变化时复用实例重新 render
    const nextWidget = { ...chartWidget, props: { ...chartWidget.props, title: '更新标题' } };
    rerender(<WidgetView widget={nextWidget} boardTheme="gpt-vis" />);
    await waitFor(() => expect(vis.instances[0]?.configs.length).toBeGreaterThan(1));
    expect(vis.instances[0]?.configs.at(-1)).toMatchObject({ title: '更新标题' });
  });

  it('基础元素不走图表引擎', () => {
    const widget: Widget = { ...createWidget('text', { x: 0, y: 0, width: 120, height: 40 }), id: 'w-text' };
    render(<WidgetView widget={widget} boardTheme="gpt-vis" />);
    expect(screen.getByTestId('text-widget')).toBeInTheDocument();
    expect(vis.instances).toHaveLength(0);
  });

  it('渲染异常时降级展示错误占位，修改数据后自动重试', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vis.renderError = new Error('渲染出错');
    const { rerender } = render(<WidgetView widget={chartWidget} boardTheme="gpt-vis" />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());

    vis.renderError = null;
    const fixed = { ...chartWidget, props: { ...chartWidget.props, title: '修复' } };
    rerender(<WidgetView widget={fixed} boardTheme="gpt-vis" />);
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    await waitFor(() => expect(vis.instances.length).toBeGreaterThanOrEqual(2));
    errorSpy.mockRestore();
  });

  it('实例创建失败时展示错误占位', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vis.createError = new Error('初始化失败');
    render(<WidgetView widget={chartWidget} boardTheme="gpt-vis" />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    errorSpy.mockRestore();
  });

  it('不支持的图表类型展示提示', () => {
    render(<ChartWidget type={'unknown' as never} props={{}} boardTheme="gpt-vis" />);
    expect(screen.getByText('暂不支持该图表类型')).toBeInTheDocument();
  });
});

describe('CanvasWorkspace 画布工作区', () => {
  const rect = {
    left: 0,
    top: 0,
    width: 1920,
    height: 1080,
    right: 1920,
    bottom: 1080,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;

  function seedCanvas() {
    const project = createBlankProject('工作区');
    project.board = { ...createDefaultBoard(), width: 1920, height: 1080 };
    project.widgets = [
      { ...createWidget('rect', { x: 100, y: 100, width: 200, height: 100 }), id: 'r1' },
      { ...createWidget('rect', { x: 600, y: 500, width: 200, height: 100 }), id: 'r2' },
      { ...createWidget('rect', { x: 100, y: 700, width: 100, height: 100 }), id: 'r3', visible: false },
    ];
    resetEditorStore(project);
  }

  beforeEach(() => {
    seedCanvas();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect);
  });

  it('渲染可见部件、网格与空状态', () => {
    const { rerender } = render(<CanvasWorkspace />);
    expect(screen.getByTestId('widget-r1')).toBeInTheDocument();
    expect(screen.queryByTestId('widget-r3')).not.toBeInTheDocument();
    expect(screen.getByTestId('selection-overlay-mock')).toBeInTheDocument();
    expect(document.querySelector('.board-grid-overlay')).toBeTruthy();

    act(() => state().toggleGrid());
    rerender(<CanvasWorkspace />);
    expect(document.querySelector('.board-grid-overlay')).toBeNull();

    act(() => state().clearBoard());
    rerender(<CanvasWorkspace />);
    expect(screen.getByText('从组件库开始设计')).toBeInTheDocument();
  });

  it('图层悬停时在画布上标注对应部件，隐藏部件不标注', () => {
    render(<CanvasWorkspace />);
    expect(screen.queryByTestId('layer-hover-highlight')).not.toBeInTheDocument();

    act(() => state().setHoveredWidgetId('r2'));
    expect(screen.getByTestId('hover-highlight-r2')).toBeInTheDocument();
    expect(screen.getByTestId('hover-highlight-r2')).toHaveTextContent('矩形');
    expect(screen.getByTestId('hover-highlight-r2').style.transform).toContain('translate(600px, 500px)');
    expect(screen.getByTestId('hover-highlight-r2').style.width).toBe('200px');
    expect(screen.getByTestId('hover-highlight-r2').style.height).toBe('100px');

    act(() => state().setHoveredWidgetId('r3'));
    expect(screen.queryByTestId('layer-hover-highlight')).not.toBeInTheDocument();

    act(() => state().setHoveredWidgetId(null));
    expect(screen.queryByTestId('hover-highlight-r2')).not.toBeInTheDocument();
  });

  it('点击部件选择 / Shift 追加，点击空白清除选择', () => {
    render(<CanvasWorkspace />);
    const board = screen.getByTestId('board-frame');
    fireEvent.pointerDown(screen.getByTestId('widget-r1'), { button: 0 });
    expect(state().selectedIds).toEqual(['r1']);
    fireEvent.pointerDown(screen.getByTestId('widget-r2'), { button: 0, shiftKey: true });
    expect(state().selectedIds).toEqual(['r1', 'r2']);

    act(() => state().setInspectorView('layers'));
    fireEvent.pointerDown(screen.getByTestId('widget-r1'), { button: 0 });
    expect(state().inspectorView).toBe('design');

    // 空白短按清除选择
    fireEvent.pointerDown(board, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(board, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    expect(state().selectedIds).toEqual([]);
    // 右键忽略
    fireEvent.pointerDown(board, { button: 2, clientX: 50, clientY: 50 });
  });

  it('空白拖拽框选相交的未锁定可见部件', () => {
    render(<CanvasWorkspace />);
    const board = screen.getByTestId('board-frame');
    fireEvent.pointerDown(board, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(board, { clientX: 350, clientY: 300, pointerId: 1 });
    expect(screen.getByTestId('marquee')).toBeInTheDocument();
    fireEvent.pointerUp(board, { clientX: 350, clientY: 300, pointerId: 1 });
    expect(state().selectedIds).toEqual(['r1']);
    expect(screen.queryByTestId('marquee')).not.toBeInTheDocument();

    // Shift 追加框选
    fireEvent.pointerDown(board, { button: 0, clientX: 550, clientY: 450, shiftKey: true, pointerId: 2 });
    fireEvent.pointerMove(board, { clientX: 850, clientY: 650, pointerId: 2 });
    fireEvent.pointerUp(board, { clientX: 850, clientY: 650, pointerId: 2 });
    expect(state().selectedIds).toEqual(['r1', 'r2']);

    // 指针取消隐藏框选框
    fireEvent.pointerDown(board, { button: 0, clientX: 10, clientY: 10, pointerId: 3 });
    fireEvent.pointerCancel(board, { pointerId: 3 });
    expect(screen.queryByTestId('marquee')).not.toBeInTheDocument();
  });

  it('拖拽组件库部件到画板创建新部件', () => {
    render(<CanvasWorkspace />);
    const board = screen.getByTestId('board-frame');
    const dataTransfer = {
      types: [WIDGET_DRAG_MIME],
      dropEffect: '',
      effectAllowed: '',
      getData: vi.fn(() => 'pie'),
      setData: vi.fn(),
    };
    fireEvent.dragOver(board, { dataTransfer, clientX: 960, clientY: 540 });
    expect(dataTransfer.dropEffect).toBe('copy');
    fireEvent.drop(board, { dataTransfer, clientX: 960, clientY: 540 });
    const added = state().project.widgets[state().project.widgets.length - 1];
    expect(added?.type).toBe('pie');
    // 非法 MIME 忽略
    const badTransfer = { ...dataTransfer, getData: vi.fn(() => 'not-a-widget') };
    fireEvent.drop(board, { dataTransfer: badTransfer, clientX: 100, clientY: 100 });
    expect(state().project.widgets).toHaveLength(4);
  });
});

describe('PreviewOverlay 预览层', () => {
  it('未打开时不渲染，打开后展示可见部件、缩放信息并支持退出', () => {
    const project = createBlankProject('预览测试');
    project.widgets = [
      { ...createWidget('text', { x: 20, y: 20, width: 300, height: 60 }), id: 'pv1' },
      { ...createWidget('text', { x: 20, y: 100, width: 300, height: 60 }), id: 'pv2', visible: false },
    ];
    resetEditorStore(project);
    const { rerender } = render(<PreviewOverlay />);
    expect(screen.queryByTestId('preview-overlay')).not.toBeInTheDocument();

    act(() => state().setPreviewOpen(true));
    rerender(<PreviewOverlay />);
    expect(screen.getByTestId('preview-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('preview-scale')).toHaveTextContent('全屏适应');
    expect(screen.getByTestId('preview-board')).toBeInTheDocument();
    expect(screen.getByTestId('widget-pv1')).toBeInTheDocument();
    expect(screen.queryByTestId('widget-pv2')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('preview-exit'));
    expect(state().previewOpen).toBe(false);
  });

  it('空画板预览与窗口尺寸变化', () => {
    resetEditorStore(createBlankProject('空预览'));
    act(() => state().setPreviewOpen(true));
    render(<PreviewOverlay />);
    expect(screen.getByText('画板为空，退出预览后添加部件')).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('preview-scale')).toHaveTextContent('全屏适应');
  });
});
