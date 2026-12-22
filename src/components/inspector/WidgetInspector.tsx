import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  CopyOutlined,
  DeleteOutlined,
  UploadOutlined,
  VerticalAlignBottomOutlined,
  VerticalAlignMiddleOutlined,
  VerticalAlignTopOutlined,
} from '@ant-design/icons';
import { useMemo, useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { SimpleSelect } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { getThemeMeta } from '@/data/themes';
import { THEME_OPTIONS, getWidgetDefinition } from '@/data/widget-registry';
import { readFileAsDataUrl } from '@/lib/utils';
import { useEditorStore, type AlignMode } from '@/store/editor-store';
import { toast } from '@/store/toast-store';
import type { BoardTheme, Padding, Widget } from '@/types/dashboard';
import { DataEditor } from './DataEditors';
import {
  ColorField,
  CommitInput,
  FieldRow,
  NumberField,
  Section,
  SegmentedControl,
  SliderField,
} from './FieldControls';
import { PropFieldControl } from './PropFieldControl';

const PADDING_LABELS: { key: keyof Padding; label: string }[] = [
  { key: 'top', label: '上' },
  { key: 'right', label: '右' },
  { key: 'bottom', label: '下' },
  { key: 'left', label: '左' },
];

const SINGLE_ALIGN_ACTIONS: { mode: AlignMode; label: string; icon: ReactNode }[] = [
  { mode: 'left', label: '左对齐', icon: <AlignLeftOutlined /> },
  { mode: 'hcenter', label: '水平居中', icon: <AlignCenterOutlined /> },
  { mode: 'right', label: '右对齐', icon: <AlignRightOutlined /> },
  { mode: 'top', label: '顶对齐', icon: <VerticalAlignTopOutlined /> },
  { mode: 'vcenter', label: '垂直居中', icon: <VerticalAlignMiddleOutlined /> },
  { mode: 'bottom', label: '底对齐', icon: <VerticalAlignBottomOutlined /> },
];

const BORDER_OPTIONS: { label: string; value: Widget['style']['border']['style'] }[] = [
  { label: '无', value: 'none' },
  { label: '直线', value: 'solid' },
  { label: '虚线', value: 'dashed' },
  { label: '点线', value: 'dotted' },
];

/** 图片上传区 */
function ImageSourceSection({ widget }: { widget: Widget }) {
  const patchWidgetProps = useEditorStore((state) => state.patchWidgetProps);
  const inputRef = useRef<HTMLInputElement>(null);
  const src = typeof widget.props.src === 'string' ? widget.props.src : '';

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('请选择图片文件', '支持 PNG、JPG、SVG、WebP 等格式');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('图片过大', '请上传 2MB 以内的图片，或改用网络地址');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      patchWidgetProps(widget.id, { src: dataUrl });
      toast.success('图片已更新');
    } catch {
      toast.error('图片读取失败');
    }
  };

  return (
    <Section title="图片来源">
      <FieldRow label="图片地址" htmlFor="image-src">
        <CommitInput
          id="image-src"
          value={src.startsWith('data:') ? '（本地图片）' : src}
          placeholder="https://… 或上传本地图片"
          onCommit={(next) => {
            if (next !== '（本地图片）') patchWidgetProps(widget.id, { src: next.trim() });
          }}
        />
      </FieldRow>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="tw:hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          void handleFile(file);
        }}
      />
      {src && !src.startsWith('data:') && (
        <div className="tw:overflow-hidden tw:rounded-xl tw:border tw:border-border tw:bg-muted">
          <img src={src} alt="图片预览" className="tw:h-24 tw:w-full tw:object-cover" />
        </div>
      )}
      <Button variant="outline" size="sm" className="tw:w-full" onClick={() => inputRef.current?.click()}>
        <UploadOutlined />
        上传本地图片
      </Button>
      <p className="tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">
        图片以 Data URL 保存在工程中，建议不超过 2MB。
      </p>
    </Section>
  );
}

/** 单个选中部件的完整检查器 */
export function WidgetInspector({ widget }: { widget: Widget }) {
  const board = useEditorStore((state) => state.project.board);
  const widgets = useEditorStore((state) => state.project.widgets);
  const designTab = useEditorStore((state) => state.designTab);
  const setDesignTab = useEditorStore((state) => state.setDesignTab);
  const patchWidget = useEditorStore((state) => state.patchWidget);
  const patchWidgetProps = useEditorStore((state) => state.patchWidgetProps);
  const patchWidgetStyle = useEditorStore((state) => state.patchWidgetStyle);
  const patchWidgetFrames = useEditorStore((state) => state.patchWidgetFrames);
  const duplicateSelected = useEditorStore((state) => state.duplicateSelected);
  const removeSelected = useEditorStore((state) => state.removeSelected);
  const alignSelected = useEditorStore((state) => state.alignSelected);
  const bringToFront = useEditorStore((state) => state.bringToFront);
  const bringForward = useEditorStore((state) => state.bringForward);
  const sendBackward = useEditorStore((state) => state.sendBackward);
  const sendToBack = useEditorStore((state) => state.sendToBack);
  const setSelection = useEditorStore((state) => state.setSelection);
  const selectedIds = useEditorStore((state) => state.selectedIds);

  const definition = getWidgetDefinition(widget.type);
  const Icon = definition.icon;
  const locked = widget.locked;

  const ordered = useMemo(() => [...widgets].sort((a, b) => a.zIndex - b.zIndex), [widgets]);
  const orderIndex = ordered.findIndex((item) => item.id === widget.id);

  const themeOptions = useMemo(
    () =>
      THEME_OPTIONS.map((option) => {
        if (option.value === 'inherit') {
          return { value: option.value, label: `继承画板（${getThemeMeta(board.theme).label}）` };
        }
        const meta = getThemeMeta(option.value as BoardTheme);
        return {
          value: option.value,
          label: (
            <span className="tw:inline-flex tw:items-center tw:gap-2">
              <span className="tw:inline-flex tw:items-center tw:gap-0.5">
                {meta.swatches.slice(0, 3).map((color, index) => (
                  <span
                    key={`${option.value}-${index}`}
                    className="tw:inline-block tw:h-2 tw:w-2 tw:rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              {meta.label}
            </span>
          ),
        };
      }),
    [board.theme],
  );

  const extraFields = (definition.propFields ?? []).filter(
    (field) => !['title', 'subtitle', 'theme'].includes(field.key),
  );
  const themeValue = typeof widget.props.theme === 'string' ? widget.props.theme : 'inherit';

  const updateStyle = (style: Parameters<typeof patchWidgetStyle>[1]) => patchWidgetStyle(widget.id, style);

  const handleNameCommit = (next: string) => {
    const name = next.trim() || definition.label;
    if (name !== widget.name) patchWidget(widget.id, { name });
  };

  const handleVisibility = (visible: boolean) => {
    patchWidget(widget.id, { visible });
    if (!visible) setSelection(selectedIds.filter((id) => id !== widget.id));
  };

  return (
    <Tabs
      value={designTab}
      onValueChange={(value) => setDesignTab(value as 'props' | 'layout' | 'style')}
      className="tw:flex tw:min-h-0 tw:flex-1 tw:flex-col"
    >
      {/* 头部：类型图标、可编辑名称、快捷操作 */}
      <div className="tw:flex tw:items-start tw:gap-2.5 tw:px-4 tw:pt-4 tw:pb-2">
        <div className="tw:flex tw:h-9 tw:w-9 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-xl tw:bg-accent tw:text-[16px] tw:text-primary">
          <Icon />
        </div>
        <div className="tw:min-w-0 tw:flex-1">
          <CommitInput
            value={widget.name}
            onCommit={handleNameCommit}
            testId="widget-name-input"
            aria-label="部件名称"
            className="tw:-ml-2 tw:h-8 tw:border-transparent tw:bg-transparent tw:px-2 tw:text-[13px] tw:font-semibold tw:shadow-none tw:hover:border-border tw:focus-visible:border-primary"
          />
          <div className="tw:mt-0.5 tw:flex tw:flex-wrap tw:items-center tw:gap-x-1.5 tw:gap-y-0.5 tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">
            <span>{definition.label}</span>
            <span aria-hidden>·</span>
            <span className="tw:tabular-nums">
              {widget.width} × {widget.height}
            </span>
            {widget.rotation !== 0 && (
              <>
                <span aria-hidden>·</span>
                <span className="tw:tabular-nums">{widget.rotation}°</span>
              </>
            )}
            {locked && (
              <span className="tw:rounded tw:bg-amber-500/15 tw:px-1 tw:py-px tw:text-[10px] tw:font-medium tw:text-amber-700 tw:dark:text-amber-400">
                已锁定
              </span>
            )}
          </div>
        </div>
        <div className="tw:flex tw:shrink-0 tw:items-center">
          <SimpleTooltip content="复制部件（⌘/Ctrl + D）">
            <Button variant="ghost" size="iconSm" aria-label="复制部件" onClick={duplicateSelected}>
              <CopyOutlined />
            </Button>
          </SimpleTooltip>
          <SimpleTooltip content="删除部件（Delete）">
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="删除部件"
              disabled={locked}
              onClick={removeSelected}
              className="tw:hover:bg-destructive/10 tw:hover:text-destructive"
            >
              <DeleteOutlined />
            </Button>
          </SimpleTooltip>
        </div>
      </div>

      <TabsList className="tw:mx-4 tw:mb-1 tw:grid tw:w-[calc(100%-2rem)] tw:grid-cols-3">
        <TabsTrigger value="props">属性</TabsTrigger>
        <TabsTrigger value="layout">布局</TabsTrigger>
        <TabsTrigger value="style">样式</TabsTrigger>
      </TabsList>

      {/* ---------------- 属性 ---------------- */}
      <TabsContent value="props" className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto">
        {definition.isChart ? (
          <>
            {definition.dataSchema.mode !== 'none' ? (
              <Section
                title={`数据 · ${definition.label}`}
                description={
                  definition.dataSchema.mode === 'rows'
                    ? '直接编辑单元格，失去焦点后自动同步到画布。'
                    : definition.dataSchema.mode === 'json'
                      ? '复杂结构使用 JSON 编辑，确认后点击「应用更改」。'
                      : '使用 Markdown 与 T8 语义标注书写数据洞察。'
                }
              >
                <DataEditor widget={widget} schema={definition.dataSchema} />
              </Section>
            ) : (
              <div className="tw:mx-4 tw:mt-3 tw:rounded-xl tw:border tw:border-dashed tw:border-border tw:bg-muted/50 tw:px-3 tw:py-2.5 tw:text-xs tw:leading-relaxed tw:text-muted-foreground">
                该图表由下方「图表特性」中的参数直接驱动，无需编辑数据表。
              </div>
            )}

            <Section title="通用配置">
              {widget.type !== 'summary' && (
                <>
                  <FieldRow label="标题" htmlFor="prop-title">
                    <CommitInput
                      id="prop-title"
                      value={typeof widget.props.title === 'string' ? widget.props.title : ''}
                      placeholder="输入图表标题"
                      onCommit={(title) => patchWidgetProps(widget.id, { title })}
                    />
                  </FieldRow>
                  <FieldRow label="副标题" htmlFor="prop-subtitle">
                    <CommitInput
                      id="prop-subtitle"
                      value={typeof widget.props.subtitle === 'string' ? widget.props.subtitle : ''}
                      placeholder="可选的补充说明"
                      onCommit={(subtitle) => patchWidgetProps(widget.id, { subtitle })}
                    />
                  </FieldRow>
                </>
              )}
              <FieldRow label="主题">
                <SimpleSelect
                  ariaLabel="部件主题"
                  value={themeOptions.some((option) => option.value === themeValue) ? themeValue : 'inherit'}
                  options={themeOptions}
                  onValueChange={(theme) => patchWidgetProps(widget.id, { theme })}
                />
              </FieldRow>
            </Section>

            {extraFields.length > 0 && (
              <Section title={widget.type === 'summary' ? '摘要设置' : '图表特性'}>
                {extraFields.map((field) => (
                  <PropFieldControl
                    key={field.key}
                    field={field}
                    value={widget.props[field.key] ?? definition.defaultProps[field.key]}
                    onChange={(value) => patchWidgetProps(widget.id, { [field.key]: value })}
                  />
                ))}
              </Section>
            )}
          </>
        ) : (
          <>
            {widget.type === 'image' && <ImageSourceSection widget={widget} />}
            <Section title="元素属性">
              {(definition.propFields ?? [])
                .filter((field) => !(widget.type === 'image' && field.key === 'src'))
                .map((field) => (
                  <PropFieldControl
                    key={field.key}
                    field={field}
                    value={widget.props[field.key] ?? definition.defaultProps[field.key]}
                    onChange={(value) => patchWidgetProps(widget.id, { [field.key]: value })}
                  />
                ))}
            </Section>
          </>
        )}
      </TabsContent>

      {/* ---------------- 布局 ---------------- */}
      <TabsContent value="layout" className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto">
        {locked && (
          <div className="tw:mx-4 tw:mt-3 tw:rounded-xl tw:bg-amber-500/10 tw:px-3 tw:py-2 tw:text-xs tw:leading-relaxed tw:text-amber-700 tw:dark:text-amber-400">
            部件已锁定，解锁后可调整尺寸、位置与旋转角度。
          </div>
        )}
        <Section
          title="尺寸"
          action={
            <SimpleTooltip content="交换宽高">
              <Button
                variant="ghost"
                size="iconXs"
                disabled={locked}
                aria-label="交换宽高"
                onClick={() =>
                  patchWidgetFrames({ [widget.id]: { width: widget.height, height: widget.width } })
                }
              >
                <span className="tw:text-[11px]">⇄</span>
              </Button>
            </SimpleTooltip>
          }
        >
          <FieldRow label="宽度" htmlFor="layout-width">
            <NumberField
              id="layout-width"
              testId="layout-width"
              disabled={locked}
              value={widget.width}
              min={40}
              max={8000}
              suffix="px"
              onChange={(width) => patchWidgetFrames({ [widget.id]: { width } })}
            />
          </FieldRow>
          <FieldRow label="高度" htmlFor="layout-height">
            <NumberField
              id="layout-height"
              testId="layout-height"
              disabled={locked}
              value={widget.height}
              min={40}
              max={8000}
              suffix="px"
              onChange={(height) => patchWidgetFrames({ [widget.id]: { height } })}
            />
          </FieldRow>
        </Section>

        <Section title="位置与变换">
          <div className="tw:grid tw:grid-cols-2 tw:gap-2.5">
            <div className="tw:flex tw:flex-col tw:gap-1">
              <span className="tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">X 坐标</span>
              <NumberField
                testId="layout-x"
                ariaLabel="X 坐标"
                disabled={locked}
                value={widget.x}
                min={0}
                max={board.width}
                suffix="px"
                onChange={(x) => patchWidgetFrames({ [widget.id]: { x } })}
              />
            </div>
            <div className="tw:flex tw:flex-col tw:gap-1">
              <span className="tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">Y 坐标</span>
              <NumberField
                testId="layout-y"
                ariaLabel="Y 坐标"
                disabled={locked}
                value={widget.y}
                min={0}
                max={board.height}
                suffix="px"
                onChange={(y) => patchWidgetFrames({ [widget.id]: { y } })}
              />
            </div>
            <div className="tw:flex tw:flex-col tw:gap-1">
              <span className="tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">旋转角度</span>
              <NumberField
                testId="layout-rotation"
                ariaLabel="旋转角度"
                disabled={locked}
                value={widget.rotation}
                min={-360}
                max={360}
                precision={1}
                suffix="°"
                onChange={(rotation) => patchWidgetFrames({ [widget.id]: { rotation } })}
              />
            </div>
            <div className="tw:flex tw:flex-col tw:gap-1">
              <span className="tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">层级 z-index</span>
              <NumberField
                ariaLabel="层级"
                value={widget.zIndex}
                min={1}
                max={9999}
                onChange={(zIndex) => patchWidget(widget.id, { zIndex })}
              />
            </div>
          </div>
        </Section>

        <Section title="对齐到画板">
          <div className="tw:grid tw:grid-cols-6 tw:gap-1">
            {SINGLE_ALIGN_ACTIONS.map((action) => (
              <SimpleTooltip key={action.mode} content={action.label}>
                <button
                  type="button"
                  aria-label={action.label}
                  disabled={locked}
                  onClick={() => alignSelected(action.mode)}
                  className="tw:flex tw:h-8 tw:items-center tw:justify-center tw:rounded-lg tw:border tw:border-border tw:bg-card tw:text-[14px] tw:text-muted-foreground tw:transition-all tw:outline-none tw:hover:border-input tw:hover:bg-secondary/70 tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:pointer-events-none tw:disabled:opacity-40"
                >
                  {action.icon}
                </button>
              </SimpleTooltip>
            ))}
          </div>
        </Section>

        <Section title="层级顺序">
          <div className="tw:grid tw:grid-cols-4 tw:gap-1.5">
            {[
              {
                label: '置底',
                icon: <VerticalAlignBottomOutlined />,
                action: () => sendToBack(widget.id),
                disabled: orderIndex <= 0,
              },
              {
                label: '下移',
                icon: <ArrowDownOutlined />,
                action: () => sendBackward(widget.id),
                disabled: orderIndex <= 0,
              },
              {
                label: '上移',
                icon: <ArrowUpOutlined />,
                action: () => bringForward(widget.id),
                disabled: orderIndex >= ordered.length - 1,
              },
              {
                label: '置顶',
                icon: <VerticalAlignTopOutlined />,
                action: () => bringToFront(widget.id),
                disabled: orderIndex >= ordered.length - 1,
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={item.action}
                className="tw:flex tw:h-12 tw:flex-col tw:items-center tw:justify-center tw:gap-1 tw:rounded-lg tw:border tw:border-border tw:bg-card tw:text-[11px] tw:font-medium tw:text-muted-foreground tw:transition-all tw:outline-none tw:hover:border-input tw:hover:bg-secondary/60 tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:pointer-events-none tw:disabled:opacity-40"
              >
                <span className="tw:text-[13px]">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="状态">
          <div className="tw:flex tw:items-center tw:justify-between">
            <div>
              <div className="tw:text-xs tw:font-medium tw:text-muted-foreground">在画布中显示</div>
              <p className="tw:mt-0.5 tw:text-[11px] tw:text-muted-foreground/80">隐藏后仍保留在图层列表中</p>
            </div>
            <Switch aria-label="显示部件" checked={widget.visible} onCheckedChange={handleVisibility} />
          </div>
          <div className="tw:flex tw:items-center tw:justify-between">
            <div>
              <div className="tw:text-xs tw:font-medium tw:text-muted-foreground">锁定位置与尺寸</div>
              <p className="tw:mt-0.5 tw:text-[11px] tw:text-muted-foreground/80">
                防止误拖拽，仍可编辑属性与样式
              </p>
            </div>
            <Switch
              aria-label="锁定部件"
              checked={widget.locked}
              onCheckedChange={(lockedNext) => patchWidget(widget.id, { locked: lockedNext })}
            />
          </div>
        </Section>
      </TabsContent>

      {/* ---------------- 样式 ---------------- */}
      <TabsContent value="style" className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto">
        <Section title="容器">
          <FieldRow label="背景色" hint="支持 transparent 或任意 CSS 颜色">
            <ColorField
              value={widget.style.background}
              placeholder="transparent"
              onChange={(background) => updateStyle({ background })}
            />
          </FieldRow>
          <FieldRow label="不透明度">
            <SliderField
              value={widget.style.opacity}
              min={0}
              max={1}
              step={0.01}
              format={(value) => `${Math.round(value * 100)}%`}
              onChange={(opacity) => updateStyle({ opacity })}
            />
          </FieldRow>
        </Section>

        <Section title="边框">
          <FieldRow label="类型">
            <SegmentedControl
              ariaLabel="边框类型"
              value={widget.style.border.style}
              options={BORDER_OPTIONS}
              onChange={(style) =>
                updateStyle({
                  border: {
                    style,
                    width:
                      style !== 'none' && widget.style.border.width === 0 ? 1 : widget.style.border.width,
                  },
                })
              }
            />
          </FieldRow>
          <FieldRow label="宽度">
            <SliderField
              value={widget.style.border.width}
              min={0}
              max={20}
              step={1}
              disabled={widget.style.border.style === 'none'}
              format={(value) => `${value}px`}
              onChange={(width) => updateStyle({ border: { width } })}
            />
          </FieldRow>
          <FieldRow label="颜色">
            <ColorField
              value={widget.style.border.color}
              disabled={widget.style.border.style === 'none'}
              onChange={(color) => updateStyle({ border: { color } })}
            />
          </FieldRow>
          <FieldRow label="圆角">
            <NumberField
              value={widget.style.border.radius}
              min={0}
              max={400}
              suffix="px"
              onChange={(radius) => updateStyle({ border: { radius } })}
            />
          </FieldRow>
        </Section>

        <Section title="内边距">
          <div className="tw:grid tw:grid-cols-2 tw:gap-2.5">
            {PADDING_LABELS.map(({ key, label }) => (
              <div key={key} className="tw:flex tw:flex-col tw:gap-1">
                <span className="tw:pl-0.5 tw:text-[11px] tw:text-muted-foreground">{label}</span>
                <NumberField
                  ariaLabel={`内边距${label}`}
                  value={widget.style.padding[key]}
                  min={0}
                  max={300}
                  suffix="px"
                  onChange={(value) => updateStyle({ padding: { [key]: value } as Partial<Padding> })}
                />
              </div>
            ))}
          </div>
          <p className="tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">
            内边距作用于容器内容区，卡片式布局建议设置 14 ~ 20px。
          </p>
        </Section>
      </TabsContent>
    </Tabs>
  );
}
