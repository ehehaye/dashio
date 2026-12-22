import { ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { useEventListener } from '@reactuses/core';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TourStep {
  target: string;
  title: string;
  description: string;
}

const STEPS: TourStep[] = [
  {
    target: '[data-tour="library"]',
    title: '组件库',
    description:
      '27 种 GPT-Vis 图表与 7 种基础元素，按趋势、占比、分布、层级、文本表格与基础元素分类。支持搜索与最近使用，点击添加到画布中心，或直接拖到想要的位置。',
  },
  {
    target: '[data-tour="canvas"]',
    title: '画布与画板',
    description:
      '点击部件即可选中，拖拽移动、拉伸缩放、旋转并自动吸附对齐参考线；在空白处拖拽可框选多个部件，按住 Shift 追加选择。',
  },
  {
    target: '[data-tour="inspector"]',
    title: '设计面板',
    description:
      '选中部件后，在「属性 / 布局 / 样式」中配置数据、主题、尺寸位置与外观；未选中部件时，这里用于配置画板尺寸、主题、背景和缩放模式。',
  },
  {
    target: '[data-tour="statusbar"]',
    title: '缩放与状态栏',
    description:
      '随时切换适应窗口、100% 或 50% 缩放，开关画板网格，查看部件与选中数量；快捷键与帮助也在这里。',
  },
  {
    target: '[data-tour="templates"]',
    title: '模板、导入导出与预览',
    description:
      '模板中心内置增长驾驶舱、运营周报与深色监控大屏；支持 JSON 导入导出与本地自动保存。完成设计后点击「预览」全屏展示，按 Esc 退出。',
  },
];

interface HighlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const CARD_WIDTH = 348;
const CARD_ESTIMATED_HEIGHT = 232;

function computeCardPosition(rect: HighlightRect | null, viewport: { width: number; height: number }) {
  const margin = 16;
  if (!rect) {
    return {
      left: Math.max(margin, (viewport.width - CARD_WIDTH) / 2),
      top: Math.max(margin, (viewport.height - CARD_ESTIMATED_HEIGHT) / 2),
    };
  }
  const clampTop = (top: number) =>
    Math.min(Math.max(margin, top), Math.max(margin, viewport.height - CARD_ESTIMATED_HEIGHT - margin));

  const spaceRight = viewport.width - rect.left - rect.width;
  if (spaceRight >= CARD_WIDTH + margin + 8) {
    return { left: rect.left + rect.width + margin, top: clampTop(rect.top + 32) };
  }
  if (rect.left >= CARD_WIDTH + margin + 8) {
    return { left: rect.left - CARD_WIDTH - margin, top: clampTop(rect.top + 32) };
  }
  if (viewport.height - (rect.top + rect.height) >= CARD_ESTIMATED_HEIGHT + margin) {
    return {
      left: Math.min(
        Math.max(margin, rect.left + rect.width / 2 - CARD_WIDTH / 2),
        viewport.width - CARD_WIDTH - margin,
      ),
      top: rect.top + rect.height + margin,
    };
  }
  if (rect.top >= CARD_ESTIMATED_HEIGHT + margin) {
    return {
      left: Math.min(
        Math.max(margin, rect.left + rect.width / 2 - CARD_WIDTH / 2),
        viewport.width - CARD_WIDTH - margin,
      ),
      top: rect.top - CARD_ESTIMATED_HEIGHT - margin,
    };
  }
  return {
    left: Math.max(margin, (viewport.width - CARD_WIDTH) / 2),
    top: Math.max(margin, (viewport.height - CARD_ESTIMATED_HEIGHT) / 2),
  };
}

/** 首次使用引导（5 步聚光灯导览）：仅在打开时挂载会话组件，关闭即重置步骤 */
export function OnboardingTour({ open, onFinish }: { open: boolean; onFinish: () => void }) {
  if (!open) return null;
  return <TourSession onFinish={onFinish} />;
}

function TourSession({ onFinish }: { onFinish: () => void }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<HighlightRect | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const current = STEPS[step] ?? (STEPS[0] as TourStep);

  const measure = useCallback(() => {
    const element = document.querySelector<HTMLElement>(current.target);
    if (!element) {
      setRect(null);
      return;
    }
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) {
      setRect(null);
      return;
    }
    const pad = 6;
    setRect({
      left: Math.max(4, box.left - pad),
      top: Math.max(4, box.top - pad),
      width: Math.min(window.innerWidth - 8, box.width + pad * 2),
      height: Math.min(window.innerHeight - 8, box.height + pad * 2),
    });
  }, [current]);

  useLayoutEffect(() => {
    // 通过 rAF 在布局绘制后测量目标元素，避免在 effect 中同步 setState
    const raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [measure, step]);

  useEventListener('resize', measure);
  useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onFinish();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (step < STEPS.length - 1) setStep((value) => value + 1);
      else onFinish();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setStep((value) => Math.max(0, value - 1));
    }
  });

  // 切换步骤后聚焦主按钮，便于键盘操作
  useEffect(() => {
    const timer = window.setTimeout(() => nextButtonRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [step]);

  const position = computeCardPosition(rect, { width: window.innerWidth, height: window.innerHeight });
  const isLast = step === STEPS.length - 1;

  return (
    <>
      {/* 阻断底层交互的透明遮罩：变暗效果由聚光灯的巨型阴影完成 */}
      <div className="tw:fixed tw:inset-0 tw:z-[75]" aria-hidden data-testid="tour-backdrop" />

      {rect && (
        <div
          className="tour-highlight"
          data-testid="tour-highlight"
          style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
        />
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`使用导览：${current.title}`}
        data-testid="onboarding-tour"
        className="tw:fixed tw:z-[85] tw:w-[348px] tw:animate-pop tw:rounded-2xl tw:border tw:border-border tw:bg-card tw:p-4 tw:text-card-foreground tw:shadow-[var(--shadow-float)]"
        style={{ left: position.left, top: position.top }}
      >
        <div className="tw:flex tw:items-start tw:justify-between tw:gap-2">
          <div className="tw:flex tw:items-center tw:gap-2">
            <span className="tw:inline-flex tw:h-5 tw:items-center tw:rounded-full tw:bg-primary tw:px-2 tw:text-[10px] tw:font-semibold tw:text-primary-foreground">
              {step + 1} / {STEPS.length}
            </span>
            <h3 className="tw:text-[15px] tw:font-semibold tw:text-foreground">{current.title}</h3>
          </div>
          <button
            type="button"
            aria-label="跳过导览"
            onClick={onFinish}
            className="tw:-mr-1 tw:-mt-1 tw:flex tw:h-7 tw:w-7 tw:items-center tw:justify-center tw:rounded-lg tw:text-muted-foreground tw:transition-colors tw:hover:bg-secondary tw:hover:text-foreground tw:focus-visible:ring-2 tw:focus-visible:ring-ring/40 tw:outline-none"
          >
            <CloseOutlined className="tw:text-[11px]" />
          </button>
        </div>

        <p className="tw:mt-2.5 tw:text-[13px] tw:leading-relaxed tw:text-muted-foreground">
          {current.description}
        </p>

        <div className="tw:mt-4 tw:flex tw:items-center tw:justify-between tw:gap-2">
          <div className="tw:flex tw:items-center tw:gap-1.5" aria-hidden>
            {STEPS.map((item, index) => (
              <button
                key={item.title}
                type="button"
                tabIndex={-1}
                onClick={() => setStep(index)}
                className={cn(
                  'tw:h-1.5 tw:rounded-full tw:transition-all tw:duration-200',
                  index === step
                    ? 'tw:w-5 tw:bg-primary'
                    : 'tw:w-1.5 tw:bg-border tw:hover:bg-muted-foreground/50',
                )}
              />
            ))}
          </div>
          <div className="tw:flex tw:items-center tw:gap-1.5">
            {step > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setStep((value) => Math.max(0, value - 1))}>
                <ArrowLeftOutlined className="tw:text-[10px]" />
                上一步
              </Button>
            )}
            <Button
              ref={nextButtonRef}
              size="sm"
              data-testid="tour-next"
              onClick={() => (isLast ? onFinish() : setStep((value) => value + 1))}
            >
              {isLast ? (
                <>
                  完成
                  <CheckOutlined className="tw:text-[11px]" />
                </>
              ) : (
                <>
                  下一步
                  <ArrowRightOutlined className="tw:text-[10px]" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
