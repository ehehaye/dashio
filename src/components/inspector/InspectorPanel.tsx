import { BarsOutlined, LayoutOutlined, SettingOutlined } from '@ant-design/icons';
import { useEditorStore } from '@/store/editor-store';
import { cn } from '@/lib/utils';
import { BoardInspector } from './BoardInspector';
import { LayersPanel } from './LayersPanel';
import { MultiSelectionPanel } from './MultiSelectionPanel';
import { WidgetInspector } from './WidgetInspector';

/** 右侧检查器容器：配置 / 图层两个顶层视图 */
export function InspectorPanel() {
  const view = useEditorStore((state) => state.inspectorView);
  const setView = useEditorStore((state) => state.setInspectorView);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const widgets = useEditorStore((state) => state.project.widgets);

  const selectedSet = new Set(selectedIds);
  const selected = widgets.filter((widget) => selectedSet.has(widget.id));

  return (
    <aside
      data-tour="inspector"
      data-testid="inspector-panel"
      className="tw:relative tw:z-20 tw:flex tw:h-full tw:w-[336px] tw:shrink-0 tw:flex-col tw:border-l tw:border-border tw:bg-panel tw:shadow-[-8px_0_24px_-20px_rgba(16,24,40,0.25)]"
    >
      {/* 顶层视图切换 */}
      <div
        data-tour="inspector-switch"
        className="tw:flex tw:h-12 tw:shrink-0 tw:items-center tw:border-b tw:border-border/70 tw:px-3"
      >
        <div
          className="tw:grid tw:w-full tw:grid-cols-2 tw:gap-0.5 tw:rounded-lg tw:bg-muted tw:p-0.5"
          role="tablist"
          aria-label="右侧面板视图"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'design'}
            onClick={() => setView('design')}
            className={cn(
              'tw:inline-flex tw:h-7 tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-md tw:text-xs tw:font-medium tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
              view === 'design'
                ? 'tw:bg-card tw:text-foreground tw:shadow-[0_1px_3px_rgba(16,24,40,0.12)]'
                : 'tw:text-muted-foreground tw:hover:text-foreground',
            )}
          >
            <SettingOutlined className="tw:text-[13px]" />
            配置
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'layers'}
            onClick={() => setView('layers')}
            className={cn(
              'tw:inline-flex tw:h-7 tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-md tw:text-xs tw:font-medium tw:transition-all tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
              view === 'layers'
                ? 'tw:bg-card tw:text-foreground tw:shadow-[0_1px_3px_rgba(16,24,40,0.12)]'
                : 'tw:text-muted-foreground tw:hover:text-foreground',
            )}
          >
            <BarsOutlined className="tw:text-[13px]" />
            图层
            {widgets.length > 0 && (
              <span className="tw:rounded-full tw:bg-secondary tw:px-1.5 tw:py-px tw:text-[10px] tw:font-semibold tw:text-muted-foreground">
                {widgets.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {view === 'layers' ? (
        <LayersPanel />
      ) : selected.length === 0 ? (
        <>
          <div className="tw:flex tw:items-center tw:gap-2.5 tw:px-4 tw:pb-3 tw:pt-4">
            <div className="tw:flex tw:h-9 tw:w-9 tw:items-center tw:justify-center tw:rounded-xl tw:bg-accent tw:text-[16px] tw:text-primary">
              <LayoutOutlined />
            </div>
            <div>
              <div className="tw:text-[13px] tw:font-semibold tw:text-foreground">画板</div>
              <div className="tw:mt-0.5 tw:text-[11px] tw:text-muted-foreground">
                配置尺寸、主题、背景与显示模式
              </div>
            </div>
          </div>
          <div className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto">
            <BoardInspector />
          </div>
        </>
      ) : selected.length === 1 && selected[0] ? (
        <WidgetInspector widget={selected[0]} />
      ) : (
        <div className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto">
          <MultiSelectionPanel widgets={selected} />
        </div>
      )}
    </aside>
  );
}
