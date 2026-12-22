import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlankProject, createWidget } from '@/lib/factories';
import { resetEditorStore, useEditorStore } from '@/store/editor-store';
import { useToastStore } from '@/store/toast-store';
import type { Project, Widget } from '@/types/dashboard';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/common/Toaster';
import { BoardInspector } from './BoardInspector';
import { DataEditor } from './DataEditors';
import {
  ColorField,
  CommitInput,
  CommitTextarea,
  NumberField,
  Section,
  SegmentedControl,
  SliderField,
} from './FieldControls';
import { InspectorPanel } from './InspectorPanel';
import { LayersPanel } from './LayersPanel';
import { MultiSelectionPanel } from './MultiSelectionPanel';
import { PropFieldControl } from './PropFieldControl';
import { WidgetInspector } from './WidgetInspector';

const state = () => useEditorStore.getState();

/** 模拟完整点击（Radix Tabs 依赖 mouseDown 激活） */
function clickTab(name: RegExp | string) {
  const tab = screen.getByRole('tab', { name });
  fireEvent.mouseDown(tab, { button: 0, ctrlKey: false });
  fireEvent.click(tab);
}

/** 统一包裹 TooltipProvider，模拟应用根节点 */
function renderUI(ui: React.ReactElement) {
  const view = render(
    <TooltipProvider>
      {ui}
      <Toaster />
    </TooltipProvider>,
  );
  // rerender 时同样保留 Provider，避免整棵树卸载重建
  const rerender = (next: React.ReactElement) =>
    view.rerender(
      <TooltipProvider>
        {next}
        <Toaster />
      </TooltipProvider>,
    );
  return { ...view, rerender };
}

function makeWidget(id: string, type: Widget['type'] = 'rect', extra: Partial<Widget> = {}): Widget {
  const base = createWidget(type, { x: 20, y: 30, zIndex: 1 });
  return { ...base, id, zIndex: extra.zIndex ?? 1, ...extra };
}

function seed(widgets: Widget[], patch: Partial<Project> = {}) {
  const project = { ...createBlankProject('检查器测试'), ...patch, widgets };
  resetEditorStore(project);
}

beforeEach(() => {
  seed([makeWidget('a', 'line'), makeWidget('b', 'rect', { zIndex: 2, x: 200, y: 100 })]);
  useToastStore.setState({ toasts: [] });
});

describe('FieldControls 表单控件', () => {
  it('NumberField 失焦提交、Enter 提交、Escape 还原、方向键步进', () => {
    const onChange = vi.fn();
    const { rerender } = renderUI(
      <NumberField value={10} onChange={onChange} min={0} max={100} testId="num" />,
    );
    const input = screen.getByTestId('num') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '25' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(25);

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '999' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(100);

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'abc' } });
    fireEvent.blur(input);
    expect(input.value).toBe('10');

    rerender(<NumberField value={10} onChange={onChange} min={0} max={100} testId="num" step={2} />);
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(12);
    fireEvent.keyDown(input, { key: 'ArrowDown', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(input, { key: 'Escape' });
  });

  it('ColorField 支持文本提交与原生取色器', () => {
    const onChange = vi.fn();
    renderUI(<ColorField value="#112233" onChange={onChange} testId="color" />);
    const input = screen.getByTestId('color') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: ' #445566 ' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith('#445566');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.blur(input);
    expect(input.value).toBe('#112233');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '#778899' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith('#778899');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '#000000' } });
    fireEvent.keyDown(input, { key: 'Escape' });

    const picker = screen.getByLabelText('选择颜色') as HTMLInputElement;
    fireEvent.change(picker, { target: { value: '#aabbcc' } });
    expect(onChange).toHaveBeenLastCalledWith('#AABBCC');
  });

  it('CommitInput 失焦 / Enter 提交，值未变不触发回调', () => {
    const onCommit = vi.fn();
    const { rerender } = renderUI(<CommitInput value="初始" onCommit={onCommit} testId="ci" />);
    const input = screen.getByTestId('ci') as HTMLInputElement;
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '更新' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenLastCalledWith('更新');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '取消' } });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input.value).toBe('初始');
    fireEvent.blur(input);
    rerender(<CommitInput value="外部" onCommit={onCommit} testId="ci" />);
    expect((screen.getByTestId('ci') as HTMLInputElement).value).toBe('外部');
  });

  it('CommitTextarea 支持 Cmd+Enter 提交与外部值同步', () => {
    const onCommit = vi.fn();
    const { rerender } = renderUI(<CommitTextarea value="a" onCommit={onCommit} testId="ct" />);
    const textarea = screen.getByTestId('ct') as HTMLTextAreaElement;
    fireEvent.focus(textarea);
    fireEvent.change(textarea, { target: { value: 'b' } });
    fireEvent.keyDown(textarea, { key: 'Enter', metaKey: true });
    expect(onCommit).toHaveBeenLastCalledWith('b');
    fireEvent.focus(textarea);
    fireEvent.change(textarea, { target: { value: 'c' } });
    fireEvent.keyDown(textarea, { key: 'Escape' });
    fireEvent.blur(textarea);
    rerender(<CommitTextarea value="x" onCommit={onCommit} testId="ct" />);
    expect((screen.getByTestId('ct') as HTMLTextAreaElement).value).toBe('x');
  });

  it('SegmentedControl 点击切换，Section 可折叠', () => {
    const onChange = vi.fn();
    render(
      <Section title="分组">
        <SegmentedControl
          value="a"
          ariaLabel="切换"
          options={[
            { label: '甲', value: 'a' },
            { label: '乙', value: 'b' },
          ]}
          onChange={onChange}
        />
      </Section>,
    );
    fireEvent.click(screen.getByRole('radio', { name: '乙' }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByText('甲')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /分组/ }));
    expect(screen.queryByText('甲')).not.toBeInTheDocument();
  });

  it('SliderField 渲染格式化数值', () => {
    render(
      <SliderField
        value={0.5}
        min={0}
        max={1}
        step={0.01}
        format={(v) => `${Math.round(v * 100)}%`}
        onChange={() => {}}
      />,
    );
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByRole('slider')).toBeInTheDocument();
  });
});

describe('DataEditors 数据编辑器', () => {
  it('表格编辑器修改单元格、添加行、删除行并同步到 store', () => {
    const widget = state().project.widgets[0] as Widget;
    renderUI(
      <DataEditor
        widget={widget}
        schema={{
          mode: 'rows',
          fields: [
            { key: 'category', label: '分类', type: 'text' },
            { key: 'value', label: '数值', type: 'number' },
          ],
        }}
      />,
    );
    // 注意：props.data 为 line 的默认数据行
    const firstCategory = screen.getAllByLabelText('分类')[0] as HTMLInputElement;
    fireEvent.focus(firstCategory);
    fireEvent.change(firstCategory, { target: { value: '新分类' } });
    fireEvent.blur(firstCategory);
    const data = state().project.widgets[0]?.props.data as Record<string, unknown>[];
    expect(data[0]?.category).toBe('新分类');

    const before = data.length;
    fireEvent.click(screen.getByRole('button', { name: /添加一行/ }));
    expect((state().project.widgets[0]?.props.data as unknown[]).length).toBe(before + 1);
    const deleteButtons = screen.getAllByRole('button', { name: /删除第/ });
    fireEvent.click(deleteButtons[0] as HTMLElement);
    expect((state().project.widgets[0]?.props.data as unknown[]).length).toBe(before);
    // 撤销可恢复
    act(() => state().undo());
    expect((state().project.widgets[0]?.props.data as unknown[]).length).toBe(before + 1);
  });

  it('表格编辑器支持数字输入过滤、Escape 还原与 Enter 失焦提交', () => {
    seed([makeWidget('t', 'boxplot')]);
    const widget = state().project.widgets[0] as Widget;
    render(
      <DataEditor
        widget={widget}
        schema={{
          mode: 'rows',
          fields: [
            { key: 'category', label: '分组', type: 'text' },
            { key: 'value', label: '数值', type: 'number' },
          ],
        }}
      />,
    );
    const valueInput = screen.getAllByLabelText('数值')[0] as HTMLInputElement;
    fireEvent.focus(valueInput);
    fireEvent.change(valueInput, { target: { value: '12.5' } });
    fireEvent.keyDown(valueInput, { key: 'Enter' });
    fireEvent.blur(valueInput);
    expect((state().project.widgets[0]?.props.data as Record<string, unknown>[])[0]?.value).toBe(12.5);

    const textInput = screen.getAllByLabelText('分组')[0] as HTMLInputElement;
    fireEvent.focus(textInput);
    fireEvent.change(textInput, { target: { value: '临时' } });
    fireEvent.keyDown(textInput, { key: 'Escape' });
    expect((state().project.widgets[0]?.props.data as Record<string, unknown>[])[0]?.category).not.toBe(
      '临时',
    );
  });

  it('表格编辑器支持布尔列与行拖拽排序', () => {
    seed([makeWidget('w', 'word-cloud')]);
    const widget = {
      ...(state().project.widgets[0] as Widget),
      props: {
        data: [
          { text: 'A', value: 1, flag: false },
          { text: 'B', value: 2, flag: true },
        ],
      },
    };
    render(
      <DataEditor
        widget={widget}
        schema={{
          mode: 'rows',
          fields: [
            { key: 'text', label: '文本', type: 'text' },
            { key: 'flag', label: '启用', type: 'boolean' },
          ],
        }}
      />,
    );
    const checkbox = screen.getAllByRole('checkbox')[0] as HTMLInputElement;
    fireEvent.click(checkbox);
    expect((state().project.widgets[0]?.props.data as Record<string, unknown>[])[0]?.flag).toBe(true);

    const rows = screen.getByTestId('data-table').querySelectorAll('tbody tr');
    const handles = screen.getAllByTitle('拖拽调整行顺序');
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(() => '0'), effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(handles[0] as HTMLElement, { dataTransfer });
    fireEvent.dragOver(rows[1] as HTMLElement, { dataTransfer });
    fireEvent.drop(rows[1] as HTMLElement, { dataTransfer });
    expect((state().project.widgets[0]?.props.data as Record<string, unknown>[])[0]?.text).toBe('B');
  });

  it('JSON 编辑器校验错误、格式化并应用更改', () => {
    seed([makeWidget('j', 'sankey')]);
    const widget = state().project.widgets[0] as Widget;
    render(<DataEditor widget={widget} schema={{ mode: 'json', jsonHint: '请输入数组' }} />);
    const editor = screen.getByTestId('json-editor') as HTMLTextAreaElement;
    expect(screen.getByText('请输入数组')).toBeInTheDocument();
    fireEvent.change(editor, { target: { value: '{invalid' } });
    fireEvent.click(screen.getByRole('button', { name: '应用更改' }));
    expect(screen.getByRole('alert')).toHaveTextContent('JSON 格式错误');
    fireEvent.click(screen.getByRole('button', { name: '格式化' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.change(editor, { target: { value: '[{"source":"A","target":"B","value":1}]' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '格式化' }));
    expect(editor.value).toContain('\n');
    fireEvent.keyDown(editor, { key: 'Enter', metaKey: true });
    expect(state().project.widgets[0]?.props.data).toEqual([{ source: 'A', target: 'B', value: 1 }]);
  });

  it('文本编辑器脏检查并应用（按钮 / 失焦 / Cmd+Enter）', () => {
    seed([makeWidget('s', 'summary')]);
    const widget = state().project.widgets[0] as Widget;
    renderUI(<DataEditor widget={widget} schema={{ mode: 'text', jsonHint: 'T8 提示' }} />);
    expect(screen.getByText('T8 提示')).toBeInTheDocument();
    const editor = screen.getByTestId('text-editor') as HTMLTextAreaElement;
    expect(screen.getByRole('button', { name: '已同步' })).toBeDisabled();
    fireEvent.change(editor, { target: { value: '新摘要' } });
    fireEvent.click(screen.getByRole('button', { name: '应用文本' }));
    expect(state().project.widgets[0]?.props.text).toBe('新摘要');
    fireEvent.change(editor, { target: { value: '再来一次' } });
    fireEvent.blur(editor);
    expect(state().project.widgets[0]?.props.text).toBe('再来一次');
    fireEvent.change(editor, { target: { value: '第三版' } });
    fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true });
    expect(state().project.widgets[0]?.props.text).toBe('第三版');
  });

  it('DataEditor 对 none 模式返回空', () => {
    const widget = state().project.widgets[0] as Widget;
    const { container } = renderUI(<DataEditor widget={widget} schema={{ mode: 'none' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('PropFieldControl 属性字段渲染', () => {
  it('渲染颜色、开关、下拉、数字、滑块、文本域与文本字段', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <PropFieldControl
        field={{ key: 'fill', label: '填充色', type: 'text' }}
        value="#123456"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('填充色')).toBeInTheDocument();

    rerender(
      <PropFieldControl
        field={{ key: 'stack', label: '堆叠', type: 'switch' }}
        value={false}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole('switch', { name: '堆叠' }));
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(
      <PropFieldControl
        field={{
          key: 'shape',
          label: '形状',
          type: 'select',
          options: [
            { label: '矩形', value: 'rect' },
            { label: '圆', value: 'circle' },
          ],
        }}
        value="rect"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('形状')).toBeInTheDocument();

    rerender(
      <PropFieldControl
        field={{ key: 'percent', label: '比例', type: 'number', min: 0, max: 1, step: 0.1 }}
        value={0.5}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('比例')).toBeInTheDocument();

    rerender(
      <PropFieldControl
        field={{ key: 'percent2', label: '比例滑块', type: 'slider', min: 0, max: 1, step: 0.01 }}
        value={0.3}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('30%')).toBeInTheDocument();

    rerender(
      <PropFieldControl
        field={{ key: 'desc', label: '说明', type: 'textarea' }}
        value="文本"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('说明')).toBeInTheDocument();

    rerender(
      <PropFieldControl
        field={{ key: 'title2', label: '标题', type: 'text' }}
        value="标题值"
        onChange={onChange}
      />,
    );
    expect(screen.getByText('标题')).toBeInTheDocument();
  });
});

describe('BoardInspector 画板配置', () => {
  it('修改宽高、套用预设并切换主题', () => {
    renderUI(<BoardInspector />);
    const widthInput = screen.getByTestId('board-width') as HTMLInputElement;
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '1440' } });
    fireEvent.blur(widthInput);
    expect(state().project.board.width).toBe(1440);

    fireEvent.click(screen.getByRole('button', { name: '高清 1280 × 720' }));
    expect(state().project.board).toMatchObject({ width: 1280, height: 720 });

    const themeGroup = screen.getByRole('radiogroup', { name: '画板主题' });
    fireEvent.click(within(themeGroup).getByRole('radio', { name: '纸感' }));
    expect(state().project.board.theme).toBe('paper');
  });

  it('提交背景色与背景图', () => {
    renderUI(<BoardInspector />);
    const bg = screen.getByTestId('board-bg') as HTMLInputElement;
    fireEvent.focus(bg);
    fireEvent.change(bg, { target: { value: '#fafafa' } });
    fireEvent.blur(bg);
    expect(state().project.board.backgroundColor).toBe('#fafafa');

    const bgImage = screen.getByPlaceholderText('https://… 或 /sample-cover.svg') as HTMLInputElement;
    fireEvent.focus(bgImage);
    fireEvent.change(bgImage, { target: { value: '/sample-cover.svg' } });
    fireEvent.keyDown(bgImage, { key: 'Enter' });
    expect(state().project.board.backgroundImage).toBe('/sample-cover.svg');
  });
});

describe('WidgetInspector 部件检查器', () => {
  it('修改名称、标题、切换标签、交换宽高、对齐与层级操作', () => {
    act(() => state().select('a'));
    const { rerender } = renderUI(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    const nameInput = screen.getByTestId('widget-name-input') as HTMLInputElement;
    fireEvent.focus(nameInput);
    fireEvent.change(nameInput, { target: { value: '我的趋势' } });
    fireEvent.blur(nameInput);
    expect(state().project.widgets[0]?.name).toBe('我的趋势');

    const titleInput = screen.getByPlaceholderText('输入图表标题');
    fireEvent.focus(titleInput);
    fireEvent.change(titleInput, { target: { value: '新标题' } });
    fireEvent.blur(titleInput);
    expect(state().project.widgets[0]?.props.title).toBe('新标题');

    clickTab('布局');
    expect(state().designTab).toBe('layout');
    const width = screen.getByTestId('layout-width') as HTMLInputElement;
    fireEvent.focus(width);
    fireEvent.change(width, { target: { value: '600' } });
    fireEvent.blur(width);
    expect(state().project.widgets[0]?.width).toBe(600);

    rerender(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    const original = state().project.widgets[0] as Widget;
    fireEvent.click(screen.getByRole('button', { name: '交换宽高' }));
    expect(state().project.widgets[0]?.width).toBe(original.height);
    expect(state().project.widgets[0]?.height).toBe(600);

    fireEvent.click(screen.getByRole('button', { name: '左对齐' }));
    expect(state().project.widgets[0]?.x).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: /置底/ }));
    expect(state().project.widgets[0]?.zIndex).toBe(1);

    clickTab('样式');
    fireEvent.click(screen.getByRole('radio', { name: '虚线' }));
    expect(state().project.widgets[0]?.style.border.style).toBe('dashed');
    expect(state().project.widgets[0]?.style.border.width).toBe(1);
  });

  it('触发复制与删除，隐藏部件后取消选中', () => {
    act(() => state().select('a'));
    const { rerender } = renderUI(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    fireEvent.click(screen.getByRole('button', { name: '复制部件' }));
    expect(state().project.widgets).toHaveLength(3);

    clickTab('布局');
    const widget = state().project.widgets[0] as Widget;
    fireEvent.click(screen.getByRole('switch', { name: '显示部件' }));
    expect(state().project.widgets[0]?.visible).toBe(false);
    expect(state().selectedIds).not.toContain(widget.id);

    rerender(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    fireEvent.click(screen.getByRole('switch', { name: '锁定部件' }));
    expect(state().project.widgets[0]?.locked).toBe(true);
    rerender(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    clickTab('布局');
    expect(screen.getByRole('button', { name: '删除部件' })).toBeDisabled();
  });

  it('基础元素元素属性与图片上传校验', async () => {
    seed([makeWidget('img', 'image')]);
    const onPatch = vi.spyOn(state(), 'patchWidgetProps');
    const { container } = renderUI(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    expect(screen.getByText('图片来源')).toBeInTheDocument();
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    // 非图片文件
    const badFile = new File(['x'], 'a.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await screen.findByText('请选择图片文件');

    // 合法图片
    const imageFile = new File(['png'], 'a.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [imageFile] } });
    await screen.findByText('图片已更新');
    expect(onPatch).toHaveBeenCalled();
  });

  it('摘要与无数据 Schema 图表显示对应提示', () => {
    seed([makeWidget('sum', 'summary'), makeWidget('net', 'liquid')]);
    const { rerender } = renderUI(<WidgetInspector widget={state().project.widgets[0] as Widget} />);
    expect(screen.getByTestId('text-editor')).toBeInTheDocument();
    expect(screen.getByText('通用配置')).toBeInTheDocument();
    rerender(<WidgetInspector widget={state().project.widgets[1] as Widget} />);
    expect(screen.getByText(/无需编辑数据表/)).toBeInTheDocument();
  });
});

describe('LayersPanel 图层面板', () => {
  it('展示统计与顺序，支持点击选择、Shift 多选与返回画板', () => {
    renderUI(<LayersPanel />);
    expect(screen.getByText(/共 2 个 · 已隐藏 0 个/)).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    // 图层按 zIndex 降序：b 在上，a 在下
    expect(items[0]).toHaveAttribute('data-testid', 'layer-item-b');

    fireEvent.click(items[0] as HTMLElement);
    expect(state().selectedIds).toEqual(['b']);

    fireEvent.click(items[1] as HTMLElement, { shiftKey: true });
    expect(state().selectedIds).toEqual(['b', 'a']);

    fireEvent.click(screen.getByRole('button', { name: /取消选择，返回画板配置/ }));
    expect(state().selectedIds).toEqual([]);
    expect(state().inspectorView).toBe('design');
  });

  it('切换显隐与锁定，锁定后禁用删除', () => {
    renderUI(<LayersPanel />);
    fireEvent.click(screen.getByRole('button', { name: '隐藏 折线图' }));
    expect(state().project.widgets[0]?.visible).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '显示 折线图' }));
    expect(state().project.widgets[0]?.visible).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '锁定 折线图' }));
    expect(state().project.widgets[0]?.locked).toBe(true);
    expect(screen.getByRole('button', { name: '删除 折线图' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '解锁 折线图' }));
    expect(state().project.widgets[0]?.locked).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '删除 折线图' }));
    expect(state().project.widgets).toHaveLength(1);
  });

  it('拖拽图层调整顺序，画板节点清空选择', () => {
    renderUI(<LayersPanel />);
    const items = screen.getAllByRole('listitem');
    const dataTransfer = { setData: vi.fn(), getData: vi.fn(), effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(items[0] as HTMLElement, { dataTransfer });
    fireEvent.dragOver(items[1] as HTMLElement, { dataTransfer });
    fireEvent.drop(items[1] as HTMLElement, { dataTransfer });
    const ordered = [...state().project.widgets].sort((x, y) => x.zIndex - y.zIndex).map((w) => w.id);
    expect(ordered).toEqual(['b', 'a']);
    fireEvent.dragEnd(items[1] as HTMLElement);

    act(() => state().select('a'));
    fireEvent.click(screen.getByText('检查器测试'));
    expect(state().selectedIds).toEqual([]);
  });

  it('空画板展示空状态', () => {
    resetEditorStore(createBlankProject('空'));
    renderUI(<LayersPanel />);
    expect(screen.getByText(/画布中还没有部件/)).toBeInTheDocument();
  });

  it('鼠标悬停图层项时设置画布悬停标注，移出或卸载后清除', () => {
    const { unmount } = renderUI(<LayersPanel />);
    const item = screen.getByTestId('layer-item-b');
    fireEvent.mouseEnter(item);
    expect(state().hoveredWidgetId).toBe('b');
    fireEvent.mouseLeave(item);
    expect(state().hoveredWidgetId).toBeNull();

    fireEvent.mouseEnter(item);
    expect(state().hoveredWidgetId).toBe('b');
    unmount();
    expect(state().hoveredWidgetId).toBeNull();
  });
});

describe('MultiSelectionPanel 多选面板', () => {
  it('展示数量与锁定提示，执行对齐、复制与删除', () => {
    const widgets = [makeWidget('a', 'rect'), makeWidget('b', 'rect', { zIndex: 2, locked: true })];
    seed(widgets);
    act(() => state().setSelection(['a', 'b']));
    const { rerender } = renderUI(<MultiSelectionPanel widgets={widgets} />);
    expect(screen.getByText('已选择 2 个部件')).toBeInTheDocument();
    expect(screen.getByText(/其中 1 个已锁定/)).toBeInTheDocument();
    // 分配按钮在未锁定数量 < 3 时禁用
    expect(screen.getByRole('button', { name: /水平等距/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /左对齐/ }));
    expect(state().project.widgets[0]?.x).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /复制所选部件/ }));
    expect(state().project.widgets).toHaveLength(4);
    rerender(<MultiSelectionPanel widgets={widgets} />);
    fireEvent.click(screen.getByRole('button', { name: /删除所选部件/ }));
    // 副本继承了锁定状态：锁定副本被跳过，仅删除未锁定的副本
    expect(state().project.widgets).toHaveLength(3);
    expect(state().project.widgets.some((widget) => widget.locked)).toBe(true);
  });
});

describe('InspectorPanel 面板分发', () => {
  it('在画板、单选、多选与图层视图间切换', () => {
    renderUI(<InspectorPanel />);
    expect(screen.getByText('画板')).toBeInTheDocument();
    expect(screen.getByTestId('board-width')).toBeInTheDocument();

    act(() => state().select('a'));
    expect(screen.getByTestId('widget-name-input')).toBeInTheDocument();

    act(() => state().setSelection(['a', 'b']));
    expect(screen.getByText('已选择 2 个部件')).toBeInTheDocument();

    clickTab(/图层/);
    expect(state().inspectorView).toBe('layers');
    expect(screen.getByTestId('layers-panel')).toBeInTheDocument();

    clickTab(/配置/);
    expect(state().inspectorView).toBe('design');
  });
});
