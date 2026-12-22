import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  ColumnHeightOutlined,
  ColumnWidthOutlined,
  CopyOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  VerticalAlignBottomOutlined,
  VerticalAlignMiddleOutlined,
  VerticalAlignTopOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { useEditorStore, type AlignMode } from '@/store/editor-store';
import type { Widget } from '@/types/dashboard';

const ALIGN_ACTIONS: { mode: AlignMode; label: string; icon: ReactNode }[] = [
  { mode: 'left', label: '左对齐', icon: <AlignLeftOutlined /> },
  { mode: 'hcenter', label: '水平居中', icon: <AlignCenterOutlined /> },
  { mode: 'right', label: '右对齐', icon: <AlignRightOutlined /> },
  { mode: 'top', label: '顶对齐', icon: <VerticalAlignTopOutlined /> },
  { mode: 'vcenter', label: '垂直居中', icon: <VerticalAlignMiddleOutlined /> },
  { mode: 'bottom', label: '底对齐', icon: <VerticalAlignBottomOutlined /> },
  { mode: 'hdistribute', label: '水平等距', icon: <ColumnWidthOutlined /> },
  { mode: 'vdistribute', label: '垂直等距', icon: <ColumnHeightOutlined /> },
];

/** 多选批量操作面板 */
export function MultiSelectionPanel({ widgets }: { widgets: Widget[] }) {
  const alignSelected = useEditorStore((state) => state.alignSelected);
  const duplicateSelected = useEditorStore((state) => state.duplicateSelected);
  const removeSelected = useEditorStore((state) => state.removeSelected);
  const unlockedCount = widgets.filter((widget) => !widget.locked).length;

  return (
    <div className="tw:flex tw:flex-col">
      <div className="tw:flex tw:flex-col tw:gap-1 tw:border-b tw:border-border/70 tw:px-4 tw:py-4">
        <div className="tw:text-sm tw:font-semibold">已选择 {widgets.length} 个部件</div>
        <div className="tw:text-xs tw:text-muted-foreground">
          {unlockedCount < widgets.length
            ? `其中 ${widgets.length - unlockedCount} 个已锁定，对齐与拖拽仅对未锁定部件生效。`
            : '拖拽任一选中部件可整体移动，方向键可微调位置。'}
        </div>
      </div>

      <div className="tw:border-b tw:border-border/70 tw:px-4 tw:py-4">
        <div className="tw:mb-3 tw:text-[13px] tw:font-semibold">对齐与分布</div>
        <div className="tw:grid tw:grid-cols-4 tw:gap-1.5">
          {ALIGN_ACTIONS.map((action) => {
            const disabled =
              unlockedCount === 0 ||
              ((action.mode === 'hdistribute' || action.mode === 'vdistribute') && unlockedCount < 3);
            return (
              <SimpleTooltip
                key={action.mode}
                content={
                  (action.mode === 'hdistribute' || action.mode === 'vdistribute') && unlockedCount < 3
                    ? '至少需要 3 个未锁定部件'
                    : action.label
                }
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => alignSelected(action.mode)}
                  className="tw:flex tw:h-[58px] tw:flex-col tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-xl tw:border tw:border-border tw:bg-card tw:text-[11px] tw:font-medium tw:text-muted-foreground tw:transition-all tw:outline-none tw:hover:border-input tw:hover:bg-secondary/60 tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:disabled:pointer-events-none tw:disabled:opacity-40"
                >
                  <span className="tw:text-[15px]">{action.icon}</span>
                  {action.label}
                </button>
              </SimpleTooltip>
            );
          })}
        </div>
      </div>

      <div className="tw:flex tw:flex-col tw:gap-2 tw:px-4 tw:py-4">
        <div className="tw:mb-1 tw:text-[13px] tw:font-semibold">批量操作</div>
        <Button variant="outline" onClick={duplicateSelected} className="tw:w-full tw:justify-start">
          <CopyOutlined />
          复制所选部件
        </Button>
        <Button variant="destructive" onClick={removeSelected} className="tw:w-full tw:justify-start">
          <DeleteOutlined />
          删除所选部件（跳过锁定项）
        </Button>
        <div className="tw:mt-1 tw:flex tw:items-start tw:gap-2 tw:rounded-xl tw:bg-muted/70 tw:px-3 tw:py-2.5 tw:text-xs tw:leading-relaxed tw:text-muted-foreground">
          <InfoCircleOutlined className="tw:mt-0.5 tw:text-sm tw:shrink-0" />
          <span>按住 Shift 点击部件可追加或取消选择；在画板空白处拖拽可框选多个部件。</span>
        </div>
      </div>
    </div>
  );
}
