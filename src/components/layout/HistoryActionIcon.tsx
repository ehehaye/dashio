import type { SVGProps } from 'react';

type HistoryAction = 'undo' | 'redo';

interface HistoryActionIconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  /** undo：向左回弯箭头；redo：向右回弯箭头 */
  action: HistoryAction;
}

/** 撤销 / 重做图标：采用成对的回弯箭头，语义比圆形刷新箭头更直观 */
const HISTORY_ACTION_PATHS: Record<HistoryAction, string> = {
  undo: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
  redo: 'M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z',
};

export function HistoryActionIcon({ action, ...props }: HistoryActionIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      data-icon={action}
      {...props}
    >
      <path d={HISTORY_ACTION_PATHS[action]} />
    </svg>
  );
}
