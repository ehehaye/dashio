import { PlayCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { APP_NAME } from '@/lib/constants';
import { useEditorStore } from '@/store/editor-store';

interface ShortcutItem {
  keys: string[];
  label: string;
  hint?: string;
}

const SHORTCUT_GROUPS: { title: string; items: ShortcutItem[] }[] = [
  {
    title: '编辑',
    items: [
      { keys: ['⌘/Ctrl', 'Z'], label: '撤销' },
      { keys: ['⇧', '⌘/Ctrl', 'Z'], label: '重做' },
      { keys: ['⌘/Ctrl', 'D'], label: '复制所选部件' },
      { keys: ['⌘/Ctrl', 'A'], label: '全选未锁定部件' },
      { keys: ['Delete'], label: '删除所选部件' },
    ],
  },
  {
    title: '画布与视图',
    items: [
      { keys: ['↑', '↓', '←', '→'], label: '微移所选部件 1px' },
      { keys: ['Shift', '方向键'], label: '微移所选部件 10px' },
      { keys: ['⌘/Ctrl', '+', '−'], label: '放大 / 缩小画布' },
      { keys: ['⌘/Ctrl', '0'], label: '恢复 100% 缩放' },
      { keys: ['Shift', '1'], label: '适应窗口' },
      { keys: ['Shift', 'G'], label: '切换画板网格' },
      { keys: ['Esc'], label: '取消选择 / 退出预览' },
      { keys: ['?'], label: '打开快捷键与帮助' },
    ],
  },
];

const TIPS = [
  '在画板空白处按住拖拽可框选多个部件，按住 Shift 点击可追加或取消选择。',
  '拖拽部件时会自动吸附到画板边缘与其他部件的对齐参考线。',
  '组件库支持点击添加到画布中心，也支持直接拖拽到画板的任意位置。',
  '右侧「图层」视图可拖拽调整叠加顺序，悬停图层即可快速显隐、锁定或删除。',
  '所有修改都会自动保存在本地浏览器中；也可通过「导出」备份为 JSON 文件。',
];

/** 快捷键与产品信息弹窗 */
export function HelpDialog({ onStartTour }: { onStartTour: () => void }) {
  const open = useEditorStore((state) => state.helpOpen);
  const setOpen = useEditorStore((state) => state.setHelpOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="tw:max-h-[88vh] tw:max-w-2xl tw:gap-5 tw:overflow-y-auto">
        <DialogHeader>
          <div className="tw:flex tw:items-center tw:gap-3">
            <div className="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-xl tw:bg-accent tw:text-lg tw:text-accent-foreground">
              <QuestionCircleOutlined />
            </div>
            <div>
              <DialogTitle>快捷键与帮助</DialogTitle>
              <DialogDescription className="tw:mt-0.5">
                {APP_NAME} · 基于 GPT-Vis 的可视化面板设计器
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="tw:grid tw:grid-cols-1 tw:gap-5 tw:sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="tw:flex tw:flex-col tw:gap-2">
              <div className="tw:text-[11px] tw:font-semibold tw:uppercase tw:tracking-wider tw:text-muted-foreground">
                {group.title}
              </div>
              <div className="tw:flex tw:flex-col tw:divide-y tw:divide-border/60 tw:rounded-xl tw:border tw:border-border tw:bg-muted/30">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:px-3 tw:py-2"
                  >
                    <span className="tw:text-xs tw:text-foreground">{item.label}</span>
                    <span className="tw:flex tw:shrink-0 tw:items-center tw:gap-1">
                      {item.keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="tw:flex tw:flex-col tw:gap-2">
          <div className="tw:text-[11px] tw:font-semibold tw:uppercase tw:tracking-wider tw:text-muted-foreground">
            使用技巧
          </div>
          <ul className="tw:grid tw:grid-cols-1 tw:gap-1.5 tw:sm:grid-cols-2">
            {TIPS.map((tip) => (
              <li
                key={tip}
                className="tw:flex tw:items-start tw:gap-2 tw:rounded-lg tw:bg-muted/40 tw:px-2.5 tw:py-2 tw:text-xs tw:leading-relaxed tw:text-muted-foreground"
              >
                <span className="tw:mt-[5px] tw:h-1.5 tw:w-1.5 tw:shrink-0 tw:rounded-full tw:bg-primary" />
                {tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:border-t tw:border-border/70 tw:pt-4">
          <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-1.5">
            <Badge variant="secondary">React 19</Badge>
            <Badge variant="secondary">TypeScript</Badge>
            <Badge variant="secondary">GPT-Vis 1.6</Badge>
            <Badge variant="secondary">Tailwind CSS 4</Badge>
            <Badge variant="secondary">shadcn/ui</Badge>
          </div>
          <div className="tw:flex tw:items-center tw:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOpen(false);
                onStartTour();
              }}
            >
              <PlayCircleOutlined />
              重新观看导览
            </Button>
            <Button size="sm" onClick={() => setOpen(false)}>
              我知道了
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
