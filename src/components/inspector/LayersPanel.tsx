import {
  DeleteOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  HolderOutlined,
  LayoutOutlined,
  LockOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { getWidgetDefinition } from '@/data/widget-registry';
import { cn } from '@/lib/utils';
import { sortByZIndex, useEditorStore } from '@/store/editor-store';

/** 图层管理面板：拖拽调整叠加顺序，支持显隐、锁定与删除 */
export function LayersPanel() {
  const widgets = useEditorStore((state) => state.project.widgets);
  const projectName = useEditorStore((state) => state.project.name);
  const board = useEditorStore((state) => state.project.board);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const select = useEditorStore((state) => state.select);
  const clearSelection = useEditorStore((state) => state.clearSelection);
  const patchWidget = useEditorStore((state) => state.patchWidget);
  const removeWidgets = useEditorStore((state) => state.removeWidgets);
  const moveLayer = useEditorStore((state) => state.moveLayer);
  const setInspectorView = useEditorStore((state) => state.setInspectorView);
  const setSelection = useEditorStore((state) => state.setSelection);
  const setHoveredWidgetId = useEditorStore((state) => state.setHoveredWidgetId);

  // 面板卸载时清除画布上的悬停标注
  useEffect(
    () => () => {
      useEditorStore.getState().setHoveredWidgetId(null);
    },
    [],
  );

  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // 图层面板从上到下 = zIndex 从高到低
  const ordered = useMemo(() => sortByZIndex(widgets).reverse(), [widgets]);
  const hiddenCount = widgets.filter((widget) => !widget.visible).length;

  const handleDrop = (targetIndex: number) => {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from === null || from === targetIndex) return;
    const dragged = ordered[from];
    if (!dragged) return;
    // 面板下标（降序）换算为 store 中升序数组的目标下标
    const targetAscIndex = ordered.length - 1 - targetIndex;
    moveLayer(dragged.id, targetAscIndex);
  };

  return (
    <div className="tw:flex tw:min-h-0 tw:flex-1 tw:flex-col" data-testid="layers-panel">
      <div className="tw:flex tw:items-center tw:justify-between tw:border-b tw:border-border/70 tw:px-4 tw:py-2.5 tw:text-xs tw:text-muted-foreground">
        <span>
          共 {widgets.length} 个 · 已隐藏 {hiddenCount} 个
        </span>
        <span className="tw:text-[11px] tw:text-muted-foreground/70">拖拽调整层级</span>
      </div>

      <div className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto tw:p-2">
        {/* 画板节点 */}
        <button
          type="button"
          onClick={() => {
            clearSelection();
            setInspectorView('design');
          }}
          className={cn(
            'tw:mb-1 tw:flex tw:w-full tw:items-center tw:gap-2.5 tw:rounded-xl tw-px-2.5 tw:py-2.5 tw:text-left tw:transition-colors tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
            selectedIds.length === 0 ? 'tw:bg-accent/70' : 'tw:hover:bg-secondary/70',
          )}
        >
          <span className="tw:flex tw:h-8 tw:w-8 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-lg tw:bg-card tw:text-sm tw:text-primary tw:shadow-[0_1px_2px_rgba(16,24,40,0.08)] tw:ring-1 tw:ring-border">
            <LayoutOutlined />
          </span>
          <span className="tw:min-w-0 tw:flex-1">
            <span className="tw:flex tw:items-center tw:gap-1.5">
              <span className="tw:truncate tw:text-[13px] tw:font-semibold tw:text-foreground">
                {projectName}
              </span>
              <span className="tw:rounded tw:bg-secondary tw:px-1 tw:py-px tw:text-[10px] tw:font-medium tw:text-muted-foreground">
                画板
              </span>
            </span>
            <span className="tw:mt-0.5 tw:block tw:text-[11px] tw:text-muted-foreground">
              尺寸 {board.width} × {board.height}
            </span>
          </span>
        </button>

        <div className="tw:my-1.5 tw:h-px tw:bg-border/70" />

        {ordered.length === 0 ? (
          <div className="tw:px-3 tw:py-10 tw:text-center tw:text-xs tw:leading-relaxed tw:text-muted-foreground">
            画布中还没有部件
            <br />
            从左侧组件库点击或拖拽即可添加
          </div>
        ) : (
          <div role="list" aria-label="图层列表">
            {ordered.map((widget, index) => {
              const definition = getWidgetDefinition(widget.type);
              const Icon = definition.icon;
              const active = selectedIds.includes(widget.id);
              const isDragOver = dragOverIndex === index;
              return (
                <div
                  key={widget.id}
                  role="listitem"
                  data-testid={`layer-item-${widget.id}`}
                  draggable
                  onDragStart={(event) => {
                    dragIndexRef.current = index;
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', widget.id);
                  }}
                  onDragEnd={() => {
                    dragIndexRef.current = null;
                    setDragOverIndex(null);
                  }}
                  onDragOver={(event) => {
                    if (dragIndexRef.current === null) return;
                    event.preventDefault();
                    if (dragOverIndex !== index) setDragOverIndex(index);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleDrop(index);
                  }}
                  onMouseEnter={() => setHoveredWidgetId(widget.id)}
                  onMouseLeave={() => setHoveredWidgetId(null)}
                  onClick={(event) => {
                    if (event.shiftKey) select(widget.id, true);
                    else {
                      select(widget.id);
                      setInspectorView('design');
                    }
                  }}
                  className={cn(
                    'tw:group tw:relative tw:mb-0.5 tw:flex tw:cursor-pointer tw:items-center tw:gap-2 tw:rounded-xl tw-py-2 tw:pl-1 tw:pr-1.5 tw:transition-colors',
                    active ? 'tw:bg-accent tw:text-accent-foreground' : 'tw:hover:bg-secondary/60',
                    !widget.visible && 'tw:opacity-60',
                    isDragOver &&
                      'tw:before:absolute tw:before:inset-x-2 tw:before:top-0 tw:before:h-0.5 tw:before:rounded-full tw:before:bg-primary',
                  )}
                >
                  <span
                    title="拖拽调整层级"
                    className="tw:flex tw:h-7 tw:w-5 tw:shrink-0 tw:cursor-grab tw-items-center tw:justify-center tw-text-[11px] tw:text-muted-foreground/50 tw:transition-colors tw:group-hover:text-muted-foreground tw:active:cursor-grabbing"
                  >
                    <HolderOutlined />
                  </span>
                  <span
                    className={cn(
                      'tw:flex tw:h-8 tw:w-8 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-lg tw:text-sm tw:transition-colors',
                      active
                        ? 'tw:bg-primary tw:text-primary-foreground tw:shadow-sm'
                        : 'tw:bg-secondary tw:text-foreground',
                    )}
                  >
                    <Icon />
                  </span>
                  <span className="tw:min-w-0 tw:flex-1">
                    <span className="tw:block tw:truncate tw:text-[13px] tw:font-medium tw:leading-tight">
                      {widget.name}
                    </span>
                    <span className="tw:mt-1 tw:flex tw:items-center tw:gap-1.5 tw:text-[11px] tw:leading-none tw:text-muted-foreground">
                      <span>{definition.label}</span>
                      <span aria-hidden>·</span>
                      <span className="tw:tabular-nums">
                        {widget.width}×{widget.height}
                      </span>
                      {!widget.visible && (
                        <span className="tw:text-amber-600 tw:dark:text-amber-400">已隐藏</span>
                      )}
                      {widget.locked && (
                        <span className="tw:text-amber-600 tw:dark:text-amber-400">已锁定</span>
                      )}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'tw:flex tw:shrink-0 tw:items-center tw:transition-opacity',
                      active || !widget.visible || widget.locked
                        ? 'tw:opacity-100'
                        : 'tw:opacity-0 tw:group-hover:opacity-100 tw:focus-within:opacity-100',
                    )}
                  >
                    <SimpleTooltip content={widget.visible ? '隐藏部件' : '显示部件'}>
                      <button
                        type="button"
                        aria-label={widget.visible ? `隐藏 ${widget.name}` : `显示 ${widget.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          const nextVisible = !widget.visible;
                          patchWidget(widget.id, { visible: nextVisible });
                          if (!nextVisible) {
                            setSelection(
                              useEditorStore.getState().selectedIds.filter((id) => id !== widget.id),
                            );
                          }
                        }}
                        className="tw:flex tw:h-6 tw:w-6 tw:items-center tw:justify-center tw:rounded-md tw:text-xs tw:text-muted-foreground tw:transition-colors tw:hover:bg-card tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
                      >
                        {widget.visible ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                      </button>
                    </SimpleTooltip>
                    <SimpleTooltip content={widget.locked ? '解锁部件' : '锁定部件'}>
                      <button
                        type="button"
                        aria-label={widget.locked ? `解锁 ${widget.name}` : `锁定 ${widget.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          patchWidget(widget.id, { locked: !widget.locked });
                        }}
                        className="tw:flex tw:h-6 tw:w-6 tw:items-center tw:justify-center tw:rounded-md tw:text-xs tw:text-muted-foreground tw:transition-colors tw:hover:bg-card tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
                      >
                        {widget.locked ? <LockOutlined /> : <UnlockOutlined />}
                      </button>
                    </SimpleTooltip>
                    <SimpleTooltip content={widget.locked ? '已锁定，无法删除' : '删除部件'}>
                      <span>
                        <button
                          type="button"
                          aria-label={`删除 ${widget.name}`}
                          disabled={widget.locked}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeWidgets([widget.id]);
                          }}
                          className="tw:flex tw:h-6 tw:w-6 tw:items-center tw:justify-center tw:rounded-md tw:text-xs tw:text-muted-foreground tw:transition-colors tw:hover:bg-destructive/10 tw:hover:text-destructive tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none tw:disabled:cursor-not-allowed tw:disabled:opacity-35"
                        >
                          <DeleteOutlined />
                        </button>
                      </span>
                    </SimpleTooltip>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="tw:border-t tw:border-border/70 tw:px-4 tw:py-3">
        <Button
          variant="outline"
          size="sm"
          className="tw:w-full"
          disabled={selectedIds.length === 0}
          onClick={() => {
            clearSelection();
            setInspectorView('design');
          }}
        >
          取消选择，返回画板配置
        </Button>
      </div>
    </div>
  );
}
