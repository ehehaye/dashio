import { AppstoreOutlined, CheckOutlined } from '@ant-design/icons';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PROJECT_TEMPLATES } from '@/data/templates';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/store/editor-store';
import { toast } from '@/store/toast-store';
import type { ProjectTemplate } from '@/types/dashboard';

/** 模板示意缩略图：用轻量色块还原各模板版式，避免在弹窗中挂载真实图表 */
function TemplateThumb({ template }: { template: ProjectTemplate }) {
  const dark = template.id === 'monitor';
  const bg = dark
    ? '#0b1226'
    : template.id === 'operations'
      ? '#eaf1fb'
      : template.id === 'blank'
        ? '#f8fafc'
        : '#f2f4f9';
  const card = dark ? 'rgba(124,150,220,0.16)' : '#ffffff';
  const line = dark ? 'rgba(160,185,255,0.35)' : '#dbe1ee';
  const accent = template.accent;

  if (template.id === 'blank') {
    return (
      <div
        className="tw:flex tw:aspect-[16/10] tw:w-full tw:items-center tw:justify-center tw:rounded-xl tw:border tw:border-border"
        style={{ background: bg }}
      >
        <div className="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-xl tw:border tw:border-dashed tw:border-slate-300 tw:text-lg tw:text-slate-400">
          +
        </div>
      </div>
    );
  }

  return (
    <div
      className="tw:relative tw:aspect-[16/10] tw:w-full tw:overflow-hidden tw:rounded-xl tw:border tw:border-border tw:p-2.5"
      style={{ background: bg }}
    >
      <div className="tw:mb-1 tw:h-1.5 tw:w-full tw:rounded-full" style={{ background: accent }} />
      <div className="tw:mb-2 tw:flex tw:items-center tw:justify-between">
        <div
          className="tw:h-2 tw:w-16 tw:rounded-full"
          style={{ background: dark ? '#dbe6ff' : '#1e293b', opacity: 0.8 }}
        />
        <div className="tw:h-1.5 tw:w-10 tw:rounded-full" style={{ background: line }} />
      </div>
      {template.id === 'growth' && (
        <>
          <div className="tw:grid tw:grid-cols-3 tw:gap-1.5">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="tw:flex tw:h-12 tw:flex-col tw:justify-end tw:gap-1 tw:rounded-lg tw:p-1.5"
                style={{ background: card }}
              >
                <div className="tw:h-1 tw:w-8 tw:rounded-full" style={{ background: line }} />
                {index === 0 && (
                  <svg viewBox="0 0 60 22" className="tw:w-full">
                    <polyline
                      points="2,18 14,12 26,15 38,6 58,3"
                      fill="none"
                      stroke={accent}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {index === 1 && (
                  <div className="tw:flex tw:h-4 tw:items-end tw:gap-1">
                    {[7, 12, 9, 15, 11, 16].map((height, i) => (
                      <span
                        key={i}
                        className="tw:flex-1 tw:rounded-sm"
                        style={{ height, background: i % 2 ? accent : `${accent}88` }}
                      />
                    ))}
                  </div>
                )}
                {index === 2 && (
                  <div
                    className="tw:mx-auto tw:h-7 tw:w-7 tw:rounded-full tw:border-[5px]"
                    style={{ borderColor: accent, borderRightColor: `${accent}44` }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="tw:mt-1.5 tw:grid tw:grid-cols-[0.8fr_0.8fr_1.8fr] tw:gap-1.5">
            {[0, 1, 2].map((index) => (
              <div key={index} className="tw:h-9 tw:rounded-lg tw:p-1.5" style={{ background: card }}>
                <div className="tw:h-1 tw:w-6 tw:rounded-full" style={{ background: line }} />
                <div
                  className="tw:mt-1.5 tw:h-3 tw:w-full tw:rounded-sm"
                  style={{ background: index === 1 ? `${accent}33` : line, opacity: 0.6 }}
                />
              </div>
            ))}
          </div>
        </>
      )}
      {template.id === 'operations' && (
        <>
          <div className="tw:grid tw:grid-cols-[1fr_2fr] tw:gap-1.5">
            <div className="tw:h-[54px] tw:rounded-lg tw:p-1.5" style={{ background: card }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="tw:mt-1 tw:flex tw:items-center tw:gap-1">
                  <span className="tw:h-1.5 tw:w-1.5 tw:rounded-full" style={{ background: accent }} />
                  <span
                    className="tw:h-1.5 tw:rounded-sm"
                    style={{ width: `${70 - i * 12}%`, background: `${accent}88` }}
                  />
                </div>
              ))}
            </div>
            <div className="tw:h-[54px] tw:rounded-lg tw:p-1.5" style={{ background: card }}>
              <svg viewBox="0 0 120 40" className="tw:h-full tw:w-full">
                <path d="M2 32 C20 28 28 18 44 22 S70 28 84 12 S104 8 118 4 V40 H2 Z" fill={`${accent}22`} />
                <path
                  d="M2 32 C20 28 28 18 44 22 S70 28 84 12 S104 8 118 4"
                  fill="none"
                  stroke={accent}
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
          <div className="tw:mt-1.5 tw:grid tw:grid-cols-2 tw:gap-1.5">
            {[0, 1].map((i) => (
              <div key={i} className="tw:h-8 tw:rounded-lg tw:p-1.5" style={{ background: card }}>
                <div className="tw:flex tw:gap-1">
                  {[0, 1, 2, 3].map((j) => (
                    <span key={j} className="tw:h-1.5 tw:flex-1 tw:rounded-sm" style={{ background: line }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {template.id === 'monitor' && (
        <>
          <div className="tw:grid tw:grid-cols-3 tw:gap-1.5">
            <div
              className="tw:flex tw:h-[52px] tw:items-center tw:justify-center tw:rounded-lg"
              style={{ background: card }}
            >
              <div
                className="tw:h-7 tw:w-7 tw:rounded-full tw:border-4"
                style={{ borderColor: accent, borderTopColor: 'transparent' }}
              />
            </div>
            <div className="tw:h-[52px] tw:rounded-lg tw:p-1.5" style={{ background: card }}>
              <svg viewBox="0 0 80 32" className="tw:h-full tw:w-full">
                <path d="M4 6 C20 8 26 20 40 18 S60 12 76 24" fill="none" stroke={accent} strokeWidth="2" />
                <path
                  d="M4 24 C20 20 30 10 42 14 S62 22 76 8"
                  fill="none"
                  stroke="#f472b6"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <div className="tw:relative tw:h-[52px] tw:rounded-lg" style={{ background: card }}>
              {[
                [24, 16],
                [44, 12],
                [36, 28],
                [56, 24],
                [20, 36],
              ].map(([x, y], i) => (
                <span
                  key={i}
                  className="tw:absolute tw:h-2 tw:w-2 tw:rounded-full"
                  style={{ left: x, top: y, background: i % 2 ? '#f472b6' : accent }}
                />
              ))}
            </div>
          </div>
          <div className="tw:mt-1.5 tw:grid tw:grid-cols-3 tw:gap-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="tw:h-9 tw:rounded-lg tw:p-1.5" style={{ background: card }}>
                <div className="tw:grid tw:h-full tw:grid-cols-4 tw:gap-0.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
                    <span
                      key={j}
                      className="tw:rounded-[2px]"
                      style={{ background: accent, opacity: 0.25 + ((j * 3 + i) % 5) * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** 模板中心弹窗 */
export function TemplateDialog() {
  const open = useEditorStore((state) => state.templateOpen);
  const setOpen = useEditorStore((state) => state.setTemplateOpen);
  const applyTemplate = useEditorStore((state) => state.applyTemplate);

  const handleApply = (template: ProjectTemplate) => {
    const project = template.create();
    applyTemplate(project);
    setOpen(false);
    toast.success(`已应用模板「${template.name}」`, '可使用撤销（⌘/Ctrl + Z）恢复之前的画板');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="tw:max-w-3xl tw:gap-5">
        <DialogHeader>
          <div className="tw:flex tw:items-center tw:gap-3">
            <div className="tw:flex tw:h-10 tw:w-10 tw:items-center tw:justify-center tw:rounded-xl tw:bg-accent tw:text-lg tw:text-accent-foreground">
              <AppstoreOutlined />
            </div>
            <div>
              <DialogTitle>模板中心</DialogTitle>
              <DialogDescription className="tw:mt-0.5">
                选择一套示例看板快速开始，套用后可随时撤销恢复当前画板。
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="tw:grid tw:grid-cols-1 tw:gap-3 tw:sm:grid-cols-2">
          {PROJECT_TEMPLATES.map((template) => {
            const sample = template.create();
            return (
              <button
                key={template.id}
                type="button"
                data-testid={`template-${template.id}`}
                onClick={() => handleApply(template)}
                className={cn(
                  'tw:group tw:relative tw:flex tw:flex-col tw:gap-3 tw:rounded-2xl tw:border tw:border-border tw:bg-card tw:p-3 tw:text-left tw:transition-all tw:outline-none tw:hover:-translate-y-0.5 tw:hover:border-primary/50 tw:hover:shadow-[0_14px_30px_-18px_rgba(59,91,255,0.5)] tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40',
                )}
              >
                <TemplateThumb template={template} />
                <div className="tw:flex tw:flex-col tw:gap-1 tw:px-0.5">
                  <div className="tw:flex tw:items-center tw:justify-between tw:gap-2">
                    <span className="tw:text-[14px] tw:font-semibold tw:text-foreground">
                      {template.name}
                    </span>
                    <span className="tw:flex tw:items-center tw:gap-1 tw:rounded-full tw:bg-muted tw:px-2 tw:py-0.5 tw:text-[10px] tw:font-medium tw:text-muted-foreground">
                      {sample.widgets.length} 个部件
                    </span>
                  </div>
                  <span className="tw:text-xs tw:leading-relaxed tw:text-muted-foreground">
                    {template.description}
                  </span>
                </div>
                <span className="tw:pointer-events-none tw:absolute tw:right-5 tw:top-5 tw:flex tw:h-7 tw:w-7 tw:items-center tw:justify-center tw:rounded-full tw:bg-primary tw:text-xs tw:text-primary-foreground tw:opacity-0 tw:shadow-md tw:transition-opacity tw:group-hover:opacity-100">
                  <CheckOutlined />
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
