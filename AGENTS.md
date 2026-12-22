# AGENTS.md

本文件面向在此仓库工作的 AI 编程代理与人类协作者，约定项目结构、开发命令、编码规范与验证流程。修改代码前请先阅读本文件与 `README.md`。

## 项目概览

Dashio（dashboard + I/O）是一套基于 React + TypeScript + AntV GPT-Vis 的可视化面板设计器：用户通过拖拽排版、属性配置与数据编辑，设计并导出数据看板。

- 34 种部件：27 种 GPT-Vis 图表 + 7 种基础元素（text/rect/circle/triangle/image/datetime/icon）
- 画板：尺寸、13 套 GPT-Vis 主题、背景、预览缩放模式
- 编辑能力：选择/框选/多选、拖拽缩放旋转吸附、图层、对齐分布、撤销重做（60 步）、属性/布局/样式检查器
- 其他：4 套模板、全屏预览、JSON 导入导出、localStorage 自动保存、暗色模式、新手导览

## 常用命令

使用 **pnpm**（不要使用 npm，项目由 pnpm 管理，`pnpm-lock.yaml` 为唯一锁文件）。

```bash
pnpm dev            # 开发服务器（vite.config.ts 默认端口 5180）
pnpm build          # tsc -b && vite build
pnpm typecheck      # tsc -b --noEmit
pnpm lint           # eslint .
pnpm format         # prettier --write .
pnpm format:check   # prettier --check .
pnpm test           # vitest run（单元/组件测试）
pnpm test:coverage  # 覆盖率，阈值：statements/lines 60%，branches/functions 55%
pnpm e2e            # Playwright，自动在 5181 端口启动 dev server
```

提交前至少保证：`pnpm typecheck`、`pnpm lint`、`pnpm format:check`、`pnpm test` 全部通过；涉及交互/画布/导入导出等改动时同时运行 `pnpm e2e` 或手测验证。

## 目录与职责

```text
src/
├── App.tsx                 # 外壳布局、自动保存、全局快捷键、弹层挂载
├── charts/config-builder.ts # 部件 props -> GPT-Vis 配置（数据清洗、主题解析）
├── components/
│   ├── canvas/             # BoardFrame / WidgetView / ChartWidget / BasicWidget
│   │                       # CanvasWorkspace（框选、拖放）/ SelectionOverlay（Moveable）
│   ├── inspector/          # InspectorPanel / BoardInspector / WidgetInspector
│   │                       # LayersPanel / MultiSelectionPanel
│   │                       # DataEditors / FieldControls / PropFieldControl
│   ├── layout/             # TopBar / LibraryPanel / StatusBar / TemplateDialog / HelpDialog
│   ├── onboarding/         # OnboardingTour（聚光灯导览）
│   ├── preview/            # PreviewOverlay
│   ├── common/             # Toaster
│   └── ui/                 # shadcn 风格基础组件（Radix Primitives）
├── data/                   # themes.ts / widget-registry.ts / templates.ts
├── hooks/                  # useAppTheme / useKeyboardShortcuts / useNow
├── lib/                    # constants / factories / project-io / preview / utils
├── store/                  # editor-store.ts（Zustand 状态机）/ toast-store.ts
├── test/setup.ts           # Vitest 环境与浏览器 API 桩
└── types/dashboard.ts      # 领域类型
e2e/app.spec.ts             # Playwright 端到端用例
```

路径别名：`@/*` 指向 `src/*`（`tsconfig.app.json` 与 `vite.config.ts` 均已配置）。

## 架构约定

- **单向数据流**：UI 事件 → Zustand action（`useEditorStore`）→ 生成新工程快照写入 `past` → React 订阅重渲染 → `buildChartConfig` 生成配置 → `ChartWidget` 渲染。
- **注册表驱动**：新增部件类型时，在 `src/data/widget-registry.ts` 补充定义（默认尺寸、默认 props / 样例数据、`dataSchema`、`propFields`、图标、关键词），并在 `src/charts/config-builder.ts` 中实现对应的配置映射；未知类型统一回退为 `text`。
- **历史记录**：所有工程修改通过 store action 提交；避免在拖拽/滑动过程中逐帧 commit，应在交互结束时一次性调用 `patchWidgetFrames` 或滑块 `onValueCommit`。
- **纯函数优先**：`computeAlignment`、`parseImportedProject`、`buildChartConfig`、`computePreviewScale`、`formatDateTime` 等核心逻辑保持纯函数，便于测试与复用。
- **图表懒加载与 CDN**：`@antv/gpt-vis` 只能通过 `ChartWidget` 内的动态 `import()` 加载，不要在首屏模块中静态导入；生产构建由 `vite.config.ts` 的 `vite-plugin-cdn-import` 将 GPT-Vis 外置到 npmmirror CDN（`defer` 加载，产物不包含 `vendor-antv`）。开发环境通过 `code-inspector-plugin` 支持点击元素跳转源码（仅 `serve` 生效）。
- **可视化主题与界面主题解耦**：暗色模式仅切换应用外壳；画板/图表外观由 `board.theme` 与部件 `props.theme`（`inherit` 或具体主题）控制。

## 编码规范

- **注释与沟通**：代码注释使用中文；标识符使用英文。
- **TypeScript**：strict 模式并开启 `noUncheckedIndexedAccess`；禁止用 `any` 规避类型问题，优先使用 `unknown` + 收窄；仅类型导入使用 `import type`。
- **Tailwind CSS v4**：统一使用 `tw:` 前缀，且 variant 顺序为 `tw:变体:工具类`（如 `tw:hover:bg-secondary`、`tw:xl:inline`、`tw:focus-visible:ring-2`），不要写成 `hover:tw:...` 或漏掉前缀。`cn()` 负责合并类名。
- **组件**：`src/components/ui` 为 shadcn 风格基础组件；业务组件按功能就近放置。每个文件只导出一个 React 组件（避免 react-refresh 警告）；非组件工具函数放到 `lib/` 或独立文件。
- **表单状态**：输入框/滑块/数据编辑器采用「本地草稿 + 完成时提交」；外部数据变化时优先通过 `key` 重置内层组件，不要在 `useEffect` 中同步 `setState`（ESLint `react-hooks/set-state-in-effect` 会报错）。
- **样式**：颜色/圆角/阴影使用 `src/index.css` 中的 CSS 变量与 `@theme` token，避免散落硬编码；暗色样式通过 `dark:`（书写为 `tw:dark:`）或 CSS 变量实现。
- **数据校验**：来自用户编辑、导入文件或 localStorage 的数据一律经过归一化（`parseImportedProject`、`normalizeBoard`、`config-builder` 的数据清洗），非法值回退而非抛错崩溃。

## 测试约定

- 单元/组件测试与被测文件同目录或就近放置，命名 `*.test.ts(x)`；使用中文 `describe` / `it` 描述。
- 组件测试使用 `@testing-library/react`，需要 Radix Tooltip 的组件用 `TooltipProvider` 包裹；测试 store 前后调用 `resetEditorStore()`。
- jsdom 不含 canvas，图表组件测试通过 `vi.mock('@antv/gpt-vis', ...)` 桩实现，不依赖真实图表渲染。
- E2E 位于 `e2e/`，使用独立 5181 端口，基础路径 `http://127.0.0.1:5181`；新功能交互应尽量补充端到端用例。
- 不降低 `vite.config.ts` 中的覆盖率阈值来让 CI 通过；应通过补充测试提升覆盖率。

## 布局与性能注意事项

- 画板按逻辑像素布局（默认 1920×1080），外层通过 CSS `transform: scale(zoom)` 缩放；拖拽期间直接改 DOM transform，结束再写回 store。
- `react-moveable` 控制框通过 `createPortal` 挂载到 `document.body`（屏幕坐标）；修改 `SelectionOverlay` 时注意缩放/滚动/布局变化需重建控制框（`layoutVersion`）。
- 图表尺寸变化采用「CSS scale 预览 + 140ms 防抖后重建实例」；数据/配置变化复用实例只调用 `render()`。
- 可重交互控件（输入框、标签页、滑块、下拉等）聚焦时会消费方向键与 Esc，`useKeyboardShortcuts` 中已统一排除，新增快捷键时保持该行为。
