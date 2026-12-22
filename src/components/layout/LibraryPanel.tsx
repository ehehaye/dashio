import {
  ApartmentOutlined,
  AppstoreOutlined,
  BorderOutlined,
  CloseCircleFilled,
  DotChartOutlined,
  FileTextOutlined,
  HistoryOutlined,
  LineChartOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  PieChartOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useLocalStorage } from '@reactuses/core';
import { useMemo, useState, type DragEvent, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { CATEGORIES, WIDGET_REGISTRY, getWidgetDefinition, isWidgetType } from '@/data/widget-registry';
import { WIDGET_DRAG_MIME } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import type { WidgetCategory, WidgetDefinition } from '@/types/dashboard';

const CATEGORY_ICONS: Record<WidgetCategory, ReactNode> = {
  trend: <LineChartOutlined />,
  composition: <PieChartOutlined />,
  distribution: <DotChartOutlined />,
  hierarchy: <ApartmentOutlined />,
  textual: <FileTextOutlined />,
  basic: <BorderOutlined />,
};

const RECENT_STORAGE_KEY = 'dashio-studio:recent-widgets';

/** 组件库侧栏：搜索、分类浏览、最近使用、点击添加 / 拖拽落点 */
export function LibraryPanel() {
  const addWidget = useEditorStore((state) => state.addWidget);
  const [collapsed, setCollapsed] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<WidgetCategory | 'all'>('all');
  const [recentRaw, setRecent] = useLocalStorage<string[]>(RECENT_STORAGE_KEY, []);

  const recents = useMemo(
    () => (Array.isArray(recentRaw) ? recentRaw.filter((type) => isWidgetType(type)).slice(0, 6) : []),
    [recentRaw],
  );

  const query = keyword.trim().toLowerCase();
  const filtered = useMemo(() => {
    return WIDGET_REGISTRY.filter((definition) => {
      const matchesCategory = category === 'all' || definition.category === category;
      if (!matchesCategory) return false;
      if (!query) return true;
      return [definition.label, definition.description, definition.type, ...(definition.keywords ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [category, query]);

  /** 按分类分组（保持注册顺序） */
  const groups = useMemo(() => {
    return CATEGORIES.map((item) => ({
      ...item,
      items: filtered.filter((definition) => definition.category === item.id),
    })).filter((group) => group.items.length > 0);
  }, [filtered]);

  const recordRecent = (type: string) => {
    setRecent((prev) => {
      const list = Array.isArray(prev) ? prev.filter((item) => item !== type) : [];
      return [type, ...list].slice(0, 6);
    });
  };

  const handleAdd = (definition: WidgetDefinition) => {
    addWidget(definition.type);
    recordRecent(definition.type);
  };

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, definition: WidgetDefinition) => {
    event.dataTransfer.setData(WIDGET_DRAG_MIME, definition.type);
    event.dataTransfer.effectAllowed = 'copy';
    recordRecent(definition.type);
  };

  if (collapsed) {
    return (
      <aside
        data-tour="library"
        className="tw:relative tw:z-20 tw:flex tw:h-full tw:w-[52px] tw:shrink-0 tw:flex-col tw:items-center tw:gap-3 tw:border-r tw:border-border tw:bg-panel tw:py-3"
      >
        <SimpleTooltip content="展开组件库" side="right">
          <button
            type="button"
            aria-label="展开组件库"
            onClick={() => setCollapsed(false)}
            className="tw:flex tw:h-8 tw:w-8 tw:items-center tw:justify-center tw:rounded-lg tw:text-muted-foreground tw:transition-colors tw:hover:bg-secondary tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
          >
            <MenuUnfoldOutlined />
          </button>
        </SimpleTooltip>
        <div className="tw:flex tw:flex-col tw:items-center tw:gap-1 tw:text-muted-foreground">
          <AppstoreOutlined className="tw:text-[15px] tw:text-primary" />
          <span
            className="tw:mt-2 tw:text-[11px] tw:font-semibold tw:tracking-[0.2em]"
            style={{ writingMode: 'vertical-rl' }}
          >
            组件库
          </span>
        </div>
        <div className="tw:mt-auto tw:rounded-full tw:bg-muted tw:px-1.5 tw:py-0.5 tw:text-[10px] tw:font-semibold tw:text-muted-foreground">
          {WIDGET_REGISTRY.length}
        </div>
      </aside>
    );
  }

  return (
    <aside
      data-tour="library"
      data-testid="library-panel"
      className="tw:relative tw:z-20 tw:flex tw:h-full tw:w-[276px] tw:shrink-0 tw:flex-col tw:border-r tw:border-border tw:bg-panel"
    >
      {/* 标题栏 */}
      <div className="tw:flex tw:h-12 tw:shrink-0 tw:items-center tw:justify-between tw:border-b tw:border-border/70 tw:px-4">
        <div className="tw:flex tw:items-center tw:gap-2">
          <AppstoreOutlined className="tw:text-[15px] tw:text-primary" />
          <span className="tw:text-[13px] tw:font-semibold tw:text-foreground">组件库</span>
          <span className="tw:rounded-full tw:bg-muted tw:px-1.5 tw:py-0.5 tw:text-[10px] tw:font-semibold tw:text-muted-foreground">
            {WIDGET_REGISTRY.length}
          </span>
        </div>
        <SimpleTooltip content="收起组件库">
          <button
            type="button"
            aria-label="收起组件库"
            onClick={() => setCollapsed(true)}
            className="tw:flex tw:h-7 tw:w-7 tw:items-center tw:justify-center tw:rounded-lg tw:text-muted-foreground tw:transition-colors tw:hover:bg-secondary tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
          >
            <MenuFoldOutlined />
          </button>
        </SimpleTooltip>
      </div>

      {/* 搜索与分类筛选 */}
      <div className="tw:flex tw:shrink-0 tw:flex-col tw:gap-2.5 tw:px-3 tw:pb-3 tw:pt-3">
        <div className="tw:relative">
          <SearchOutlined className="tw:pointer-events-none tw:absolute tw:left-2.5 tw:top-1/2 tw:-translate-y-1/2 tw:text-xs tw:text-muted-foreground" />
          <Input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索图表或元素…"
            aria-label="搜索组件"
            data-testid="library-search"
            className="tw:h-8 tw:rounded-lg tw:border-transparent tw:bg-muted tw:pl-7 tw:pr-7 tw:shadow-none tw:focus-visible:border-primary tw:focus-visible:bg-card"
          />
          {keyword && (
            <button
              type="button"
              aria-label="清空搜索"
              onClick={() => setKeyword('')}
              className="tw:absolute tw:right-2 tw:top-1/2 tw:flex tw:h-5 tw:w-5 tw:-translate-y-1/2 tw:items-center tw:justify-center tw:text-muted-foreground tw:transition-colors tw:hover:text-foreground"
            >
              <CloseCircleFilled className="tw:text-xs" />
            </button>
          )}
        </div>
        <div className="tw:flex tw:flex-wrap tw:gap-1" role="tablist" aria-label="组件分类">
          <CategoryChip active={category === 'all'} onClick={() => setCategory('all')}>
            全部
          </CategoryChip>
          {CATEGORIES.map((item) => (
            <CategoryChip key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>
              {item.label}
            </CategoryChip>
          ))}
        </div>
      </div>

      {/* 组件列表 */}
      <div className="thin-scrollbar tw:min-h-0 tw:flex-1 tw:overflow-y-auto tw:px-3 tw:pb-4">
        {!query && category === 'all' && recents.length > 0 && (
          <div className="tw:mb-3 tw:rounded-xl tw:border tw:border-border/70 tw:bg-muted/50 tw:p-2.5">
            <div className="tw:mb-2 tw:flex tw:items-center tw:gap-1.5 tw:text-[11px] tw:font-semibold tw:text-muted-foreground">
              <HistoryOutlined />
              最近使用
            </div>
            <div className="tw:flex tw:flex-wrap tw:gap-1.5">
              {recents.map((type) => {
                const definition = getWidgetDefinition(type);
                const Icon = definition.icon;
                return (
                  <SimpleTooltip key={type} content={definition.description}>
                    <button
                      type="button"
                      onClick={() => handleAdd(definition)}
                      className="tw:inline-flex tw:h-7 tw:items-center tw:gap-1.5 tw:rounded-lg tw:border tw:border-border tw:bg-card tw:px-2 tw:text-[11px] tw:font-medium tw:text-foreground tw:transition-all tw:hover:border-primary/40 tw:hover:bg-accent tw:hover:text-accent-foreground tw:active:scale-[0.97] tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
                    >
                      <Icon className="tw:text-xs tw:text-primary" />
                      {definition.label}
                    </button>
                  </SimpleTooltip>
                );
              })}
            </div>
          </div>
        )}

        {groups.length === 0 ? (
          <div className="tw:flex tw:flex-col tw:items-center tw:justify-center tw:gap-2 tw:py-14 tw:text-center">
            <SearchOutlined className="tw:text-2xl tw:text-muted-foreground/50" />
            <div className="tw:text-[13px] tw:font-medium tw:text-foreground">没有找到匹配的组件</div>
            <div className="tw:text-xs tw:text-muted-foreground">试试「折线」「雷达」「文本」等关键词</div>
            <button
              type="button"
              onClick={() => {
                setKeyword('');
                setCategory('all');
              }}
              className="tw:mt-1 tw:text-xs tw:font-medium tw:text-primary tw:hover:underline"
            >
              清除筛选条件
            </button>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.id} className="tw:mb-4 tw:last:mb-0">
              <div className="tw:mb-2 tw:flex tw:items-center tw:justify-between tw:px-0.5">
                <div className="tw:flex tw:items-center tw:gap-1.5 tw:text-[11px] tw:font-semibold tw:tracking-wide tw:text-muted-foreground">
                  <span className="tw:text-[12px] tw:text-primary/80">{CATEGORY_ICONS[group.id]}</span>
                  {group.label}
                  {(query || category !== 'all') && (
                    <span className="tw:rounded-full tw:bg-muted tw:px-1.5 tw:py-px tw:text-[10px] tw:font-semibold">
                      {group.items.length}
                    </span>
                  )}
                </div>
                <span className="tw:text-[10px] tw:text-muted-foreground/60">{group.description}</span>
              </div>
              <div className="tw:grid tw:grid-cols-2 tw:gap-2">
                {group.items.map((definition) => {
                  const Icon = definition.icon;
                  return (
                    <SimpleTooltip key={definition.type} content={definition.description} side="right">
                      <button
                        type="button"
                        draggable
                        data-testid={`library-item-${definition.type}`}
                        aria-label={`添加${definition.label}`}
                        onClick={() => handleAdd(definition)}
                        onDragStart={(event) => handleDragStart(event, definition)}
                        className="tw:group tw:relative tw:flex tw:min-h-[78px] tw:cursor-grab tw:flex-col tw:items-start tw:gap-1.5 tw:rounded-xl tw:border tw:border-border/80 tw:bg-card tw:p-2.5 tw:text-left tw:transition-all tw:duration-150 tw:hover:-translate-y-0.5 tw:hover:border-primary/40 tw:hover:shadow-[0_6px_18px_-10px_rgba(59,91,255,0.45)] tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none tw:active:cursor-grabbing tw:active:scale-[0.98]"
                      >
                        <span className="tw:flex tw:w-full tw:items-center tw:justify-between">
                          <span className="tw:flex tw:h-7 tw:w-7 tw:items-center tw:justify-center tw:rounded-lg tw:bg-accent tw:text-[14px] tw:text-primary tw:transition-transform tw:duration-150 tw:group-hover:scale-105">
                            <Icon />
                          </span>
                          <span className="tw:flex tw:h-5 tw:w-5 tw:items-center tw:justify-center tw:rounded-full tw:bg-primary tw:text-[9px] tw:text-primary-foreground tw:opacity-0 tw:transition-opacity tw:group-hover:opacity-100">
                            <PlusOutlined />
                          </span>
                        </span>
                        <span className="tw:block tw:w-full">
                          <span className="tw:block tw:truncate tw:text-[13px] tw:font-semibold tw:leading-tight tw:text-foreground">
                            {definition.label}
                          </span>
                          <span className="tw:mt-1 tw:line-clamp-2 tw:block tw:text-[11px] tw:leading-snug tw:text-muted-foreground">
                            {definition.description}
                          </span>
                        </span>
                      </button>
                    </SimpleTooltip>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="tw:shrink-0 tw:border-t tw:border-border/70 tw:px-4 tw:py-2.5 tw:text-[11px] tw:leading-relaxed tw:text-muted-foreground">
        点击添加到画布中心，或直接拖拽到目标位置
      </div>
    </aside>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'tw:h-6 tw:rounded-md tw:px-2 tw:text-[11px] tw:font-medium tw:transition-colors tw:outline-none tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
        active
          ? 'tw:bg-primary tw:text-primary-foreground tw:shadow-sm'
          : 'tw:bg-muted tw:text-muted-foreground tw:hover:bg-secondary tw:hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}
