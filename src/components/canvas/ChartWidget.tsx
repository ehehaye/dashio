import { WarningOutlined } from '@ant-design/icons';
import { useDebounceFn, useResizeObserver } from '@reactuses/core';
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { buildChartConfig, resolveChartTheme } from '@/charts/config-builder';
import type { BoardTheme, ChartType } from '@/types/dashboard';
import type { GPTVis as GPTVisInstance } from '@antv/gpt-vis';

interface ChartWidgetProps {
  type: ChartType;
  props: Record<string, unknown>;
  boardTheme: BoardTheme;
}

interface Size {
  width: number;
  height: number;
}

type GPTVisModule = typeof import('@antv/gpt-vis');
let visModulePromise: Promise<GPTVisModule> | null = null;

/** 按需加载 GPT-Vis 引擎（体积较大），所有图表实例共享同一个加载 Promise */
function loadVisModule(): Promise<GPTVisModule> {
  if (!visModulePromise) {
    visModulePromise = import('@antv/gpt-vis').catch((err: unknown) => {
      visModulePromise = null;
      throw err;
    });
  }
  return visModulePromise;
}

/**
 * GPT-Vis 图表宿主：
 * - 首屏按需加载图表引擎并展示骨架占位，缩短首屏可交互时间
 * - 尺寸变化时先用 CSS scale 平滑预览，停止变化 140ms 后再按新尺寸重建图表实例（避免拖拽时频繁重绘）
 * - 数据 / 主题 / 标题变化时复用已有实例，仅调用 render
 * - 渲染异常时降级为错误占位，修正数据后自动重试，不影响其他部件
 */
export const ChartWidget = memo(function ChartWidget({ type, props, boardTheme }: ChartWidgetProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<GPTVisInstance | null>(null);
  const lastConfigRef = useRef<Record<string, unknown> | null>(null);
  const settledSizeRef = useRef<Size | null>(null);
  const loadingRef = useRef(false);

  const [renderSize, setRenderSize] = useState<Size | null>(null);
  const [liveSize, setLiveSize] = useState<Size>({ width: 0, height: 0 });
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const config = useMemo(() => buildChartConfig({ type, props }, boardTheme), [type, props, boardTheme]);
  const theme = useMemo(() => resolveChartTheme(props, boardTheme), [props, boardTheme]);

  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  /** 防抖提交稳定尺寸：拖拽结束后再重建 GPT-Vis 实例 */
  const { run: settleSize } = useDebounceFn((width: number, height: number) => {
    settledSizeRef.current = { width, height };
    setRenderSize({ width, height });
  }, 140);

  const handleSize = useCallback(
    (rawWidth: number, rawHeight: number) => {
      const width = Math.max(1, Math.round(rawWidth));
      const height = Math.max(1, Math.round(rawHeight));
      if (!Number.isFinite(width) || !Number.isFinite(height)) return;
      setLiveSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      if (!settledSizeRef.current) {
        settledSizeRef.current = { width, height };
        setRenderSize({ width, height });
        return;
      }
      if (settledSizeRef.current.width !== width || settledSizeRef.current.height !== height) {
        settleSize(width, height);
      }
    },
    [settleSize],
  );

  // 布局尺寸由 ResizeObserver 提供（contentRect 不受画布 CSS 缩放影响）
  useResizeObserver(hostRef as RefObject<HTMLElement>, (entries) => {
    const entry = entries[0];
    if (!entry) return;
    handleSize(entry.contentRect.width, entry.contentRect.height);
  });

  // 首帧同步测量，避免闪烁；clientWidth/Height 为未缩放布局尺寸
  useLayoutEffect(() => {
    const element = hostRef.current;
    if (!element) return;
    handleSize(element.clientWidth, element.clientHeight);
  }, [handleSize]);

  // 在稳定尺寸 / 主题 / 类型变化或重试时重建实例
  const width = renderSize?.width ?? 0;
  const height = renderSize?.height ?? 0;
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || width <= 0 || height <= 0) return undefined;

    let cancelled = false;
    let instance: GPTVisInstance | null = null;
    loadingRef.current = true;
    setReady(false);

    loadVisModule()
      .then(({ GPTVis }) => {
        if (cancelled) return;
        loadingRef.current = false;
        const currentConfig = configRef.current;
        if (!currentConfig) return;
        try {
          instance = new GPTVis({ container, width, height, theme, locale: 'zh-CN' });
          chartRef.current = instance;
          lastConfigRef.current = currentConfig;
          instance.render(currentConfig);
          setError(null);
          setReady(true);
        } catch (err) {
          console.error('[ChartWidget] 图表初始化失败', type, err);
          setError(err instanceof Error ? err.message : '图表渲染失败');
          try {
            instance?.destroy();
          } catch {
            // 忽略销毁异常
          }
          chartRef.current = null;
          container.innerHTML = '';
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        loadingRef.current = false;
        console.error('[ChartWidget] 图表引擎加载失败', err);
        setError('图表引擎加载失败');
      });

    return () => {
      cancelled = true;
      loadingRef.current = false;
      try {
        instance?.destroy();
      } catch {
        // 忽略销毁异常
      }
      if (chartRef.current === instance) chartRef.current = null;
      lastConfigRef.current = null;
      container.innerHTML = '';
    };
  }, [width, height, theme, type, retryKey]);

  // 数据或配置变化：复用实例，仅重新 render；若此前渲染失败则触发重试
  useEffect(() => {
    if (!config || lastConfigRef.current === config) return;
    const instance = chartRef.current;
    if (!instance) {
      if (!loadingRef.current && width > 0 && height > 0) {
        setError(null);
        setRetryKey((key) => key + 1);
      }
      return;
    }
    try {
      instance.render(config);
      lastConfigRef.current = config;
      setError(null);
    } catch (err) {
      console.error('[ChartWidget] 图表更新失败', type, err);
      setError(err instanceof Error ? err.message : '图表渲染失败');
    }
  }, [config, type, width, height]);

  if (!config) {
    return (
      <div className="tw:flex tw:h-full tw:w-full tw:flex-col tw:items-center tw:justify-center tw:gap-1.5 tw:rounded-lg tw:bg-secondary/60 tw:text-center tw:text-muted-foreground">
        <WarningOutlined className="tw:text-lg" />
        <span className="tw:text-xs">暂不支持该图表类型</span>
      </div>
    );
  }

  const scaleX = renderSize && liveSize.width > 0 ? liveSize.width / renderSize.width : 1;
  const scaleY = renderSize && liveSize.height > 0 ? liveSize.height / renderSize.height : 1;
  const scaled = Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001;
  const showSkeleton = !ready && !error;

  return (
    <div ref={hostRef} className="gptvis-host tw:relative tw:h-full tw:w-full" data-chart-type={type}>
      {/* 图表挂载节点始终保持存在，便于失败后重试 */}
      <div
        ref={chartContainerRef}
        data-testid="chart-canvas"
        aria-hidden={showSkeleton || Boolean(error)}
        style={{
          width: renderSize?.width ?? 0,
          height: renderSize?.height ?? 0,
          transform: scaled ? `scale(${scaleX}, ${scaleY})` : undefined,
          transformOrigin: 'top left',
          position: 'absolute',
          left: 0,
          top: 0,
          visibility: ready && !error ? 'visible' : 'hidden',
        }}
      />

      {showSkeleton && (
        <div className="chart-skeleton" aria-hidden data-testid="chart-skeleton">
          <div className="chart-skeleton__bar tw:h-2.5 tw:w-2/5" />
          <div className="chart-skeleton__bar tw:min-h-0 tw:flex-1 tw:w-full" />
          <div className="chart-skeleton__bar tw:h-2 tw:w-4/5" />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="tw:absolute tw:inset-0 tw:flex tw:h-full tw:w-full tw:flex-col tw:items-center tw:justify-center tw:gap-2 tw:rounded-lg tw:bg-rose-500/[0.06] tw:px-4 tw:text-center tw:text-muted-foreground"
        >
          <WarningOutlined className="tw:text-xl tw:text-rose-500" />
          <div className="tw:text-[13px] tw:font-medium tw:text-foreground">图表渲染失败</div>
          <div className="tw:max-w-full tw:truncate tw:text-xs tw:opacity-80" title={error}>
            请检查数据格式后重试
          </div>
        </div>
      )}
    </div>
  );
});
