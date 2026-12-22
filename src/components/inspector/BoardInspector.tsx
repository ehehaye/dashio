import { CheckOutlined } from '@ant-design/icons';
import { THEMES } from '@/data/themes';
import { useEditorStore } from '@/store/editor-store';
import type { BoardConfig } from '@/types/dashboard';
import { cn } from '@/lib/utils';
import { SimpleSelect } from '@/components/ui/select';
import { ColorField, CommitInput, FieldRow, NumberField, Section } from './FieldControls';

const BOARD_PRESETS = [
  { label: '全高清 1920 × 1080', width: 1920, height: 1080 },
  { label: '宽屏 1440 × 900', width: 1440, height: 900 },
  { label: '高清 1280 × 720', width: 1280, height: 720 },
  { label: '方形 1080 × 1080', width: 1080, height: 1080 },
];

const SCALE_MODES: { label: string; value: BoardConfig['scaleMode'] }[] = [
  { label: '全屏显示（完整适应）', value: 'fullscreen' },
  { label: '适应宽度', value: 'width' },
  { label: '适应高度', value: 'height' },
  { label: '原始尺寸', value: 'original' },
];

/** 画板属性检查器（未选中部件时展示） */
export function BoardInspector() {
  const board = useEditorStore((state) => state.project.board);
  const updateBoard = useEditorStore((state) => state.updateBoard);

  return (
    <div className="tw:flex tw:flex-col">
      <Section title="尺寸" description="画板采用固定逻辑像素，预览时按显示模式自动缩放。">
        <FieldRow label="宽度" htmlFor="board-width">
          <NumberField
            id="board-width"
            testId="board-width"
            value={board.width}
            min={320}
            max={8000}
            suffix="px"
            onChange={(width) => updateBoard({ width })}
          />
        </FieldRow>
        <FieldRow label="高度" htmlFor="board-height">
          <NumberField
            id="board-height"
            testId="board-height"
            value={board.height}
            min={240}
            max={8000}
            suffix="px"
            onChange={(height) => updateBoard({ height })}
          />
        </FieldRow>
        <div className="tw:grid tw:grid-cols-2 tw:gap-1.5 tw:pt-0.5">
          {BOARD_PRESETS.map((preset) => {
            const active = board.width === preset.width && board.height === preset.height;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateBoard({ width: preset.width, height: preset.height })}
                className={cn(
                  'tw:rounded-lg tw:border tw:px-2 tw:py-1.5 tw:text-[11px] tw:font-medium tw:transition-colors tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
                  active
                    ? 'tw:border-primary/50 tw:bg-accent tw:text-accent-foreground'
                    : 'tw:border-border tw:text-muted-foreground tw:hover:border-input tw:hover:bg-secondary/60 tw:hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="主题" description="部件的「主题」选择「继承画板」时，将跟随此处的可视化主题。">
        <div className="tw:grid tw:grid-cols-2 tw:gap-2" role="radiogroup" aria-label="画板主题">
          {THEMES.map((theme) => {
            const active = board.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={theme.description}
                onClick={() => updateBoard({ theme: theme.id })}
                className={cn(
                  'tw:group tw:relative tw:flex tw:flex-col tw:gap-2 tw:rounded-xl tw:border tw:p-2.5 tw:text-left tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
                  active
                    ? 'tw:border-primary tw:bg-accent/60 tw:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_12%,transparent)]'
                    : 'tw:border-border tw:bg-card tw:hover:border-input tw:hover:bg-secondary/40',
                )}
              >
                <div
                  className="tw:flex tw:h-10 tw:w-full tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-lg tw:ring-1 tw:ring-inset tw:ring-black/[0.04]"
                  style={{
                    background:
                      theme.tone === 'dark' ? '#0f172a' : theme.tone === 'warm' ? '#f7f1e6' : '#ffffff',
                  }}
                >
                  {theme.swatches.map((color, index) => (
                    <span
                      key={`${theme.id}-${index}`}
                      className="tw:block tw:rounded-full"
                      style={{
                        width: index === 0 ? 18 : 10,
                        height: index === 0 ? 18 : 10,
                        backgroundColor: color,
                      }}
                    />
                  ))}
                </div>
                <div className="tw:flex tw:items-center tw:justify-between tw:gap-1">
                  <span className="tw:truncate tw:text-xs tw:font-semibold tw:text-foreground">
                    {theme.label}
                  </span>
                  {active && (
                    <span className="tw:flex tw:h-4 tw:w-4 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-full tw:bg-primary tw:text-[9px] tw:text-primary-foreground">
                      <CheckOutlined />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="背景">
        <FieldRow label="背景色" htmlFor="board-bg">
          <ColorField
            id="board-bg"
            testId="board-bg"
            value={board.backgroundColor}
            onChange={(backgroundColor) => updateBoard({ backgroundColor })}
          />
        </FieldRow>
        <FieldRow label="背景图" htmlFor="board-bg-image" hint="支持网络图片或 /public 下的静态资源路径">
          <CommitInput
            id="board-bg-image"
            value={board.backgroundImage}
            placeholder="https://… 或 /sample-cover.svg"
            onCommit={(backgroundImage) => updateBoard({ backgroundImage })}
          />
        </FieldRow>
        <FieldRow label="平铺方式">
          <SimpleSelect
            ariaLabel="背景平铺方式"
            value={board.backgroundRepeat}
            options={[
              { label: '不平铺', value: 'no-repeat' },
              { label: '横向重复', value: 'repeat-x' },
              { label: '纵向重复', value: 'repeat-y' },
              { label: '双向平铺', value: 'repeat' },
            ]}
            onValueChange={(value) =>
              updateBoard({ backgroundRepeat: value as BoardConfig['backgroundRepeat'] })
            }
          />
        </FieldRow>
        <FieldRow label="缩放方式">
          <SimpleSelect
            ariaLabel="背景图缩放方式"
            value={board.backgroundSize}
            options={[
              { label: '覆盖画板', value: 'cover' },
              { label: '完整适应', value: 'contain' },
              { label: '原始大小', value: 'auto' },
            ]}
            onValueChange={(value) => updateBoard({ backgroundSize: value as BoardConfig['backgroundSize'] })}
          />
        </FieldRow>
      </Section>

      <Section title="显示" description="控制「预览」时的画板自适应策略。">
        <FieldRow label="缩放模式">
          <SimpleSelect
            ariaLabel="预览缩放模式"
            value={board.scaleMode}
            options={SCALE_MODES}
            onValueChange={(value) => updateBoard({ scaleMode: value as BoardConfig['scaleMode'] })}
          />
        </FieldRow>
      </Section>
    </div>
  );
}
