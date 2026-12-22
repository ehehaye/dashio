import {
  AppstoreOutlined,
  CheckCircleFilled,
  ClearOutlined,
  DownOutlined,
  DownloadOutlined,
  MoonOutlined,
  PlayCircleOutlined,
  QuestionCircleOutlined,
  RedoOutlined,
  SunOutlined,
  UndoOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { CommitInput } from '@/components/inspector/FieldControls';
import { exportProjectFile, parseProjectFile } from '@/lib/project-io';
import { useEditorStore } from '@/store/editor-store';
import { toast } from '@/store/toast-store';

interface TopBarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onStartTour: () => void;
}

/** 顶部工具栏：品牌、工程名、撤销重做、模板、导入导出、预览与帮助 */
export function TopBar({ isDark, onToggleTheme, onStartTour }: TopBarProps) {
  const projectName = useEditorStore((state) => state.project.name);
  const widgetsCount = useEditorStore((state) => state.project.widgets.length);
  const canUndo = useEditorStore((state) => state.past.length > 0);
  const canRedo = useEditorStore((state) => state.future.length > 0);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);
  const renameProject = useEditorStore((state) => state.renameProject);
  const clearBoard = useEditorStore((state) => state.clearBoard);
  const importProject = useEditorStore((state) => state.importProject);
  const setTemplateOpen = useEditorStore((state) => state.setTemplateOpen);
  const setHelpOpen = useEditorStore((state) => state.setHelpOpen);
  const setPreviewOpen = useEditorStore((state) => state.setPreviewOpen);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const project = await parseProjectFile(file);
      importProject(project);
      toast.success('配置导入成功', `已载入「${project.name}」，共 ${project.widgets.length} 个部件`);
    } catch (err) {
      toast.error('导入失败', err instanceof Error ? err.message : '无法解析该文件');
    }
  };

  const handleExport = () => {
    try {
      const filename = exportProjectFile(useEditorStore.getState().project);
      toast.success('配置已导出', filename);
    } catch {
      toast.error('导出失败', '请检查浏览器是否允许下载文件');
    }
  };

  const handleClear = () => {
    if (widgetsCount === 0) {
      toast.info('画板已经是空的');
      return;
    }
    clearBoard();
    toast.success('画板已清空', '可使用撤销（⌘/Ctrl + Z）恢复');
  };

  return (
    <header
      data-testid="topbar"
      className="tw:relative tw:z-30 tw:flex tw:h-14 tw:shrink-0 tw:items-center tw:gap-2 tw:border-b tw:border-border tw:bg-panel tw:px-3"
    >
      {/* 品牌 */}
      <div className="tw:flex tw:shrink-0 tw:items-center tw:gap-2.5 tw:pl-1 tw:pr-1">
        <div className="tw:flex tw:h-8 tw:w-8 tw:items-center tw:justify-center tw:rounded-[10px] tw:bg-gradient-to-br tw:from-[#3b5bff] tw:to-[#7c5cff] tw:shadow-[0_4px_12px_-3px_rgba(59,91,255,0.55)]">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <rect x="2" y="9" width="3.2" height="7" rx="1.2" fill="white" fillOpacity="0.85" />
            <rect x="7.4" y="5.5" width="3.2" height="10.5" rx="1.2" fill="white" />
            <rect x="12.8" y="2" width="3.2" height="14" rx="1.2" fill="white" fillOpacity="0.78" />
          </svg>
        </div>
        <div className="tw:hidden tw:items-baseline tw:gap-1.5 tw:sm:flex">
          <span className="tw:text-[15px] tw:font-bold tw:tracking-tight tw:text-foreground">Dashio</span>
          <span className="tw:text-[13px] tw:font-medium tw:text-muted-foreground">Studio</span>
        </div>
      </div>

      <div className="tw:mx-1 tw:h-5 tw:w-px tw:shrink-0 tw:bg-border" />

      {/* 工程名（可编辑） */}
      <CommitInput
        value={projectName}
        onCommit={(next) => renameProject(next)}
        testId="project-name-input"
        aria-label="画板名称"
        className="tw:h-8 tw:w-[150px] tw:border-transparent tw:bg-transparent tw:px-2 tw:text-[13px] tw:font-semibold tw:shadow-none tw:hover:border-border tw:hover:bg-card tw:focus-visible:border-primary tw:focus-visible:bg-card tw:xl:w-[190px]"
      />

      {/* 撤销 / 重做 */}
      <div className="tw:flex tw:shrink-0 tw:items-center tw:gap-0.5">
        <SimpleTooltip content="撤销（⌘/Ctrl + Z）">
          <Button variant="ghost" size="iconSm" aria-label="撤销" disabled={!canUndo} onClick={undo}>
            <UndoOutlined />
          </Button>
        </SimpleTooltip>
        <SimpleTooltip content="重做（⇧ + ⌘/Ctrl + Z）">
          <Button variant="ghost" size="iconSm" aria-label="重做" disabled={!canRedo} onClick={redo}>
            <RedoOutlined />
          </Button>
        </SimpleTooltip>
      </div>

      <div className="tw:flex-1" />

      {/* 自动保存状态 */}
      <div
        className="tw:mr-1 tw:hidden tw:items-center tw:gap-1.5 tw:rounded-full tw:bg-emerald-500/[0.08] tw:px-2.5 tw:py-1 tw:text-[11px] tw:font-medium tw:text-emerald-700 tw:dark:text-emerald-400 tw:lg:flex"
        title="修改会自动保存到本地浏览器"
      >
        <CheckCircleFilled className="tw:text-[11px]" />
        自动保存
      </div>

      <div className="tw:flex tw:shrink-0 tw:items-center tw:gap-1.5">
        <SimpleTooltip content="模板中心">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTemplateOpen(true)}
            aria-label="模板中心"
            data-tour="templates"
          >
            <AppstoreOutlined />
            <span className="tw:hidden tw:xl:inline">模板</span>
          </Button>
        </SimpleTooltip>

        <SimpleTooltip content="导出为 JSON 配置文件">
          <Button variant="outline" size="sm" onClick={handleExport} aria-label="导出配置">
            <DownloadOutlined />
            <span className="tw:hidden tw:xl:inline">导出</span>
          </Button>
        </SimpleTooltip>

        <SimpleTooltip content="预览画板（Esc 退出）">
          <Button
            size="sm"
            onClick={() => setPreviewOpen(true)}
            aria-label="预览画板"
            data-testid="preview-button"
          >
            <PlayCircleOutlined />
            <span className="tw:hidden tw:md:inline">预览</span>
          </Button>
        </SimpleTooltip>

        {/* 帮助菜单 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label="帮助菜单">
              <QuestionCircleOutlined />
              <span className="tw:hidden tw:xl:inline">帮助</span>
              <DownOutlined className="tw:text-[9px] tw:opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="tw:w-56">
            <DropdownMenuLabel>帮助与资源</DropdownMenuLabel>
            <DropdownMenuItem onSelect={onStartTour}>
              <PlayCircleOutlined className="tw:text-primary" />
              使用导览
              <DropdownMenuShortcut>5 步</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setHelpOpen(true)}>
              <QuestionCircleOutlined />
              快捷键与关于
              <DropdownMenuShortcut>?</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTemplateOpen(true)}>
              <AppstoreOutlined />
              模板中心
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>画布操作</DropdownMenuLabel>
            <DropdownMenuItem onSelect={handleImportClick}>
              <UploadOutlined />
              导入配置
              <DropdownMenuShortcut>.json</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleExport}>
              <DownloadOutlined />
              导出配置
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={handleClear}
              className="tw:text-destructive tw:focus:bg-destructive/10 tw:focus:text-destructive"
            >
              <ClearOutlined />
              清空画板
              <DropdownMenuShortcut>{widgetsCount} 个部件</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <SimpleTooltip content={isDark ? '切换到浅色界面' : '切换到深色界面'}>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={isDark ? '切换到浅色界面' : '切换到深色界面'}
            onClick={onToggleTheme}
            data-testid="theme-toggle"
          >
            {isDark ? (
              <SunOutlined className="tw:text-[15px]" />
            ) : (
              <MoonOutlined className="tw:text-[15px]" />
            )}
          </Button>
        </SimpleTooltip>
      </div>

      {/* 隐藏的导入文件选择器 */}
      <input
        ref={fileInputRef}
        data-testid="import-file-input"
        type="file"
        accept=".json,application/json"
        className="tw:hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          void handleFileChange(file);
        }}
      />
    </header>
  );
}
