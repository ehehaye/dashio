import { memo, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { BoardConfig } from '@/types/dashboard';

type BoardFrameProps = Omit<ComponentProps<'div'>, 'children' | 'style'> & {
  board: BoardConfig;
  children?: ReactNode;
  style?: CSSProperties;
  testId?: string;
};

/** 画板容器：负责尺寸、主题背景色与背景图 */
export const BoardFrame = memo(function BoardFrame({
  board,
  children,
  className,
  style,
  testId = 'board-frame',
  ...rest
}: BoardFrameProps) {
  const backgroundImage = board.backgroundImage.trim()
    ? `url(${JSON.stringify(board.backgroundImage.trim())})`
    : undefined;

  return (
    <div
      data-testid={testId}
      className={cn('tw:relative tw:overflow-hidden tw:select-none', className)}
      style={{
        width: board.width,
        height: board.height,
        backgroundColor: board.backgroundColor,
        backgroundImage,
        backgroundRepeat: board.backgroundRepeat,
        backgroundSize: board.backgroundSize,
        backgroundPosition: 'center',
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
});
