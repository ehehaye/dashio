import { CheckCircleFilled, CloseCircleFilled, CloseOutlined, InfoCircleFilled } from '@ant-design/icons';
import { useToastStore } from '@/store/toast-store';
import { cn } from '@/lib/utils';

const ICONS = {
  success: <CheckCircleFilled className="tw:text-[15px] tw:text-emerald-500" />,
  error: <CloseCircleFilled className="tw:text-[15px] tw:text-rose-500" />,
  info: <InfoCircleFilled className="tw:text-[15px] tw:text-primary" />,
};

/** 全局轻提示容器（底部居中，自动消失） */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="tw:pointer-events-none tw:fixed tw:bottom-20 tw:left-1/2 tw:z-[150] tw:flex tw:w-max tw:max-w-[min(92vw,420px)] tw:-translate-x-1/2 tw:flex-col tw:items-center tw:gap-2"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            'tw:pointer-events-auto tw:flex tw:w-full tw:items-center tw:gap-2.5 tw:rounded-xl tw:border tw:border-border tw:bg-popover tw:py-2.5 tw:pl-3 tw:pr-2 tw:text-popover-foreground tw:shadow-[var(--shadow-float)] tw:animate-fade-up',
          )}
        >
          {ICONS[item.type]}
          <div className="tw:min-w-0 tw:flex-1">
            <div className="tw:text-[13px] tw:font-medium tw:leading-snug">{item.message}</div>
            {item.description && (
              <div className="tw:mt-0.5 tw:text-xs tw:leading-snug tw:text-muted-foreground">
                {item.description}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="关闭提示"
            onClick={() => dismiss(item.id)}
            className="tw:inline-flex tw:h-6 tw:w-6 tw:items-center tw:justify-center tw:rounded-md tw:text-muted-foreground tw:transition-colors tw:hover:bg-secondary tw:hover:text-foreground"
          >
            <CloseOutlined className="tw:text-[10px]" />
          </button>
        </div>
      ))}
    </div>
  );
}
