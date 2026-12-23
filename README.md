# Dashio

一套从零构建的产品级数据可视化面板设计器：像设计工具一样自由排版，用 GPT-Vis 将数据即时渲染为专业图表。

> **在线预览**：[https://dashio.3mo.me](https://dashio.3mo.me) · **开源仓库**：[GitHub](https://github.com/ehehaye/dashio)

<p align="center">
  <img src="docs/screenshot.png" alt="Dashio 系统效果截图" width="100%" />
</p>

支持 34 种部件（27 种 GPT-Vis 图表 + 7 种基础元素）、四套示例模板、画板级主题与属性/布局/样式检查器、图层管理、多选对齐与分布、拖拽缩放旋转与吸附、撤销重做、全屏预览、JSON 导入导出、本地自动保存、暗色模式与新手导览。

## 功能特性

### 画布与部件

- **组件库**：34 个部件按「趋势 / 占比 / 分布 / 层级 / 文本表格 / 基础元素」分类；支持关键词搜索、分类筛选、最近使用记录、点击添加到画布中心或直接拖拽到落点；侧栏可收起为窄轨以扩大画布。
- **选择与变换**：点击选中、Shift 追加/取消、空白处拖拽框选、Shift 框选追加；基于 `react-moveable` 拖拽移动、八向缩放、旋转，支持吸附对齐参考线与画板边界约束；多选整体拖拽；拖拽/缩放/旋转结束时一次性提交单条历史记录。
- **图层面板**：按 zIndex 降序展示，支持拖拽调整层级、显隐、锁定、删除（锁定部件禁止删除）、点击选中与多选；鼠标悬停图层项时在画布上以虚线框与名称标签标注对应部件。
- **多选面板**：6 种对齐方式（单选时相对画板，多选时相对选区包围盒）、水平/垂直等距分布（至少 3 个未锁定部件）、批量复制与删除（跳过锁定项）。
- **检查器**：
  - 画板：尺寸与 4 个常用预设、13 套 GPT-Vis 主题色卡、背景色/背景图/平铺方式/缩放方式、预览缩放模式。
  - 部件：可编辑名称、类型图标、复制/删除；「属性 / 布局 / 样式」三个标签页。属性页按 Schema 渲染结构化数据表格、JSON 编辑器或 T8 文本编辑器以及图表特性字段；布局页提供尺寸交换、坐标/旋转/层级、对齐、层级顺序、显示与锁定开关；样式页提供容器背景、不透明度、边框（类型/宽度/颜色/圆角）与四向内边距。
- **历史记录**：最多 60 步快照式撤销/重做，入口位于底部状态栏左侧（成对的左右回弯箭头图标，撤销/重做语义直观）；使用提交式输入框与滑块松手提交，避免历史栈被连续事件刷爆。

### 模板、导入导出与持久化

- **模板中心**：增长驾驶舱（1920×1080，13 部件）、运营周报（1440×900，6 部件）、夜航监控（1600×900，8 部件深色大屏）、空白画板；套用模板可撤销。
- **导入导出**：导出 `.dashio.json`（带 `app`、`version`、`exportedAt`、`project` 的包装结构）；导入时校验并归一化缺失/非法字段，给出可读错误提示。
- **自动保存**：工程变化 350ms 防抖写入 `localStorage`，`pagehide` / `visibilitychange` 时立即落盘；首次加载优先恢复本地工程。
- **全屏预览**：按画板缩放模式（全屏适应 / 适应宽度 / 适应高度 / 原始尺寸）自适应视口，支持浏览器全屏与 `Esc` 退出。
- **界面与帮助**：明暗主题切换（持久化）、顶栏右侧 GitHub 仓库入口、`?` 快捷键表与使用提示、5 步聚光灯新手导览（首次访问自动开启，完成标记持久化）、轻提示 Toast。

## 技术栈

| 领域         | 选型                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| 视图与语言   | React 19、TypeScript 5.9（strict + noUncheckedIndexedAccess）                                                                      |
| 图表引擎     | AntV GPT-Vis 1.6（统一 `GPTVis` 入口，开发环境动态 `import()` 懒加载，生产构建通过 npmmirror CDN 加载 UMD）                        |
| 交互变换     | react-moveable 0.56（Portal 到 body 的屏幕坐标控制框）                                                                             |
| 样式         | Tailwind CSS v4（`tw:` 前缀）、shadcn/ui 风格组件（Radix Primitives）                                                              |
| 图标         | @ant-design/icons                                                                                                                  |
| 状态与 Hooks | Zustand 5、reactuse（`useDarkMode`、`useEventListener`、`useDebounceFn`、`useResizeObserver`、`useLocalStorage`、`useFullscreen`） |
| 工具链       | Vite 7、vite-plugin-cdn-import、code-inspector-plugin、ESLint 9、Prettier、Vitest 4 + Testing Library、Playwright                  |
| 包管理       | pnpm                                                                                                                               |

## 快速开始

```bash
pnpm install        # 安装依赖
pnpm dev            # 启动开发服务器（默认 5180 端口；点击页面元素可跳转到编辑器源码）
pnpm build          # 类型检查并构建生产包
pnpm preview        # 本地预览生产构建
```

> 如需指定端口：`pnpm dev --host 127.0.0.1 --port 5180 --strictPort`。

### 质量校验脚本

```bash
pnpm typecheck      # tsc -b --noEmit
pnpm lint           # ESLint
pnpm format:check   # Prettier 检查
pnpm test           # Vitest 单元/组件测试
pnpm test:coverage  # 覆盖率报告（阈值：语句/行 60%，分支/函数 55%）
pnpm e2e            # Playwright 端到端测试（独立 5181 端口）
```

当前基线：**184 个单元/组件测试全部通过**（语句 85.65% / 分支 76.61% / 函数 86.16% / 行 86.58%），**11 个 E2E 场景全部通过**（含 34 种部件逐一添加渲染冒烟）。

## 目录结构

```
src/
├── App.tsx                     # 应用外壳：顶栏 / 组件库 / 画布 / 检查器 / 弹层 / 自动保存
├── charts/
│   └── config-builder.ts       # 部件属性 → GPT-Vis 配置（数据归一化、主题解析）
├── components/
│   ├── canvas/                 # BoardFrame、WidgetView、ChartWidget、BasicWidget、CanvasWorkspace、SelectionOverlay
│   ├── common/                 # Toaster
│   ├── inspector/              # InspectorPanel、BoardInspector、WidgetInspector、LayersPanel、MultiSelectionPanel
│   │                           # DataEditors、FieldControls、PropFieldControl
│   ├── layout/                 # TopBar、LibraryPanel、StatusBar、TemplateDialog、HelpDialog
│   ├── onboarding/             # OnboardingTour（聚光灯导览）
│   ├── preview/                # PreviewOverlay
│   └── ui/                     # shadcn 风格基础组件（button/input/select/dialog/dropdown/tabs/slider/switch/tooltip…）
├── data/
│   ├── themes.ts               # 13 套 GPT-Vis 内置主题元数据
│   ├── widget-registry.ts      # 34 个部件定义（默认尺寸、样例数据、数据 Schema、属性字段、图标、关键词）
│   └── templates.ts            # 4 套内置模板与默认工程
├── hooks/                      # useAppTheme、useKeyboardShortcuts、useNow
├── lib/
│   ├── constants.ts            # 常量与存储键
│   ├── factories.ts            # 部件/工程工厂、导入归一化、本地存储、历史栈工具
│   ├── project-io.ts           # 导出载荷、文件下载、文本/文件解析
│   ├── preview.ts              # 预览缩放纯函数
│   └── utils.ts                # 通用纯函数
├── store/
│   ├── editor-store.ts         # Zustand 编辑器状态机（历史快照、选择、对齐、层级、视图）
│   └── toast-store.ts          # 轻提示状态
├── test/setup.ts               # Vitest 环境与浏览器 API 桩
└── types/dashboard.ts          # 领域类型
e2e/app.spec.ts                 # Playwright 端到端用例
```

## 架构与数据流

- **单向数据流**：UI 事件 → Zustand action → 生成新工程快照并写入 `past` → React 订阅重渲染 → `buildChartConfig` 将部件 `type/props` 与画板主题编译为 GPT-Vis 配置 → `ChartWidget` 渲染。完整的分层链路、提交与历史机制、配置编译、渲染路径及持久化闭环见 [数据流详解](docs/data-flow.md)。
- **注册表驱动**：部件库、默认实例、属性表单、数据编辑器与配置构建全部由 `widget-registry.ts` 中的定义驱动；新增部件只需补充定义并在 `config-builder.ts` 添加配置映射，详见 [扩展一个新图表](docs/data-flow.md#十一扩展一个新图表)。
- **纯函数边界**：对齐/分布（`computeAlignment`）、导入解析（`parseImportedProject`）、配置构建（`buildChartConfig`）、预览缩放（`computePreviewScale`）均为纯函数，便于单测与复用。
- **画布坐标系**：画板按逻辑像素布局并通过 CSS `transform: scale(zoom)` 缩放；拖拽中的部件直接修改 DOM transform 保证跟手，结束时调用 `patchWidgetFrames` 一次性写回 store 并重排内联样式；Moveable 控制框挂载到 `document.body` 避免被缩放二次缩小。
- **草稿隔离**：表单控件（数字、颜色、文本、滑块）与表格/JSON/文本编辑器在本地维护草稿，失焦/回车/松手时提交；外部数据变化通过 `key` 重置内层组件而非 effect 同步，规避 React Hooks 反模式。

## 支持的部件（34）

| 分类     | 部件                                                                                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 趋势     | 折线图 `line`、面积图 `area`、柱状图 `column`、条形图 `bar`、双轴图 `dual-axes`                                                                                                                  |
| 占比     | 饼图/环形图 `pie`、漏斗图 `funnel`、瀑布图 `waterfall`、水波图 `liquid`                                                                                                                          |
| 分布     | 散点图 `scatter`、热力图 `heatmap`、直方图 `histogram`、箱线图 `boxplot`、小提琴图 `violin`、雷达图 `radar`、韦恩图 `venn`                                                                       |
| 层级     | 矩形树图 `treemap`、桑基图 `sankey`、流程图 `flow-diagram`、网络关系图 `network-graph`、思维导图 `mindmap`、缩进树图 `indented-tree`、组织架构图 `organization-chart`、鱼骨图 `fishbone-diagram` |
| 文本表格 | 词云 `word-cloud`、表格 `table`、摘要卡片 `summary`（T8 文本）                                                                                                                                   |
| 基础元素 | 文本 `text`、矩形 `rect`、圆形 `circle`、三角形 `triangle`、图片 `image`、时钟 `datetime`、图标 `icon`                                                                                           |

数据编辑器按 Schema 分为三类：`rows`（结构化表格：行拖拽排序、增删行、按字段类型输入/校验）、`json`（树/图/双轴等复杂结构：格式化、格式错误提示、`Cmd/Ctrl + Enter` 应用）与 `text`（摘要卡片的 T8 文本）。

## 性能与体验优化

- **图表引擎 CDN 化与按需加载**：生产构建通过 `vite-plugin-cdn-import` 将 `@antv/gpt-vis@1.6.0` 指向 npmmirror（`https://registry.npmmirror.com/@antv/gpt-vis/1.6.0/files/dist/umd/index.min.js`），以 `defer` 方式加载 UMD 脚本，不再把约 2.5MB 图表引擎打入产物（gzip 体积显著下降）；所有图表实例共享同一个加载 Promise，加载期间展示骨架屏，加载失败可重试。
- **构建分包**：`vendor-react` / `vendor-moveable` / `vendor-radix` 独立分包，业务代码与第三方依赖缓存互不影响；React 19、react-moveable 等暂无 UMD 产物，继续随包构建。
- **开发体验**：开发环境启用 `code-inspector-plugin`，按住快捷键点击页面元素即可跳转到对应源码文件与行号（仅 `serve` 阶段生效，不进入生产包）。
- **尺寸变化渐进渲染**：拖拽缩放时先以 CSS scale 平滑预览，停止变化 140ms 后再按最终尺寸重建 GPT-Vis 实例，避免每帧重绘；数据或配置变化时复用实例只调用 `render`。
- **渲染隔离与容错**：`WidgetView`、`BoardFrame`、`BasicWidget` 使用 `React.memo`；单个图表抛错时降级为错误占位，修正数据后自动重试，不影响其他部件。
- **历史栈保护**：拖拽/缩放/旋转仅结束时提交一条历史；滑块与数字/颜色/文本输入在完成时提交；历史栈上限 60 条。
- **持久化节流**：自动保存 350ms 防抖并在页面隐藏/离开时立即 flush。
- **无障碍与键盘**：完整键盘快捷键；焦点位于输入框、标签页、滑块、下拉等控件时让出方向键与 `Esc`；导览支持 `←` / `→` / `Esc` 与主按钮自动聚焦。

## 图层面板悬停标注

在右侧「图层」标签页中，将鼠标悬停在任意可见图层项上，画布会同步用主题色虚线框、淡色填充与名称标签标出该部件的位置和范围；移出图层列表或切换面板时标注自动消失。标注不拦截鼠标事件，不影响正常拖拽与选择。

## 快捷键

| 快捷键                        | 功能                       |
| ----------------------------- | -------------------------- |
| `⌘/Ctrl + Z`                  | 撤销                       |
| `⇧ + ⌘/Ctrl + Z` / `Ctrl + Y` | 重做                       |
| `⌘/Ctrl + D`                  | 复制所选部件               |
| `⌘/Ctrl + A`                  | 全选可见未锁定部件         |
| `Delete` / `Backspace`        | 删除所选部件（跳过锁定项） |
| 方向键 / `Shift + 方向键`     | 微移 1px / 10px            |
| `⌘/Ctrl + +` / `-`            | 放大 / 缩小画布            |
| `⌘/Ctrl + 0`                  | 缩放至 100%                |
| `Shift + 1`                   | 适应窗口                   |
| `Shift + G`                   | 切换画板网格               |
| `Esc`                         | 退出预览 / 取消选择        |

## 导入导出格式

```json
{
  "app": "dashio-studio",
  "version": 1,
  "exportedAt": "2026-12-22T02:00:00.000Z",
  "project": {
    "id": "p_xxx",
    "name": "增长驾驶舱",
    "updatedAt": 1797900000000,
    "board": {
      "width": 1920,
      "height": 1080,
      "theme": "gpt-vis",
      "backgroundColor": "#f5f6fb",
      "backgroundImage": "",
      "backgroundRepeat": "no-repeat",
      "backgroundSize": "cover",
      "scaleMode": "fullscreen"
    },
    "widgets": [
      {
        "id": "w_xxx",
        "type": "line",
        "name": "用户增长趋势",
        "x": 56,
        "y": 172,
        "width": 520,
        "height": 320,
        "rotation": 0,
        "zIndex": 3,
        "visible": true,
        "locked": false,
        "props": { "title": "用户增长趋势", "data": [{ "time": "2025", "value": 120 }] },
        "style": {
          "background": "#ffffff",
          "opacity": 1,
          "border": { "style": "solid", "width": 1, "color": "#e6e9f2", "radius": 18 },
          "padding": { "top": 16, "right": 16, "bottom": 16, "left": 16 }
        }
      }
    ]
  }
}
```

导入时兼容直接传入 `project` 对象或带包装的导出文件，未知部件类型回退为文本元素，越界尺寸与非法枚举值会被归一化。

## 设计取舍与已知限制

- GPT-Vis 图表引擎体积较大，因此生产环境改为从 npmmirror CDN 加载 UMD（带 `crossorigin="anonymous"` 与 `defer`），构建产物不再包含图表引擎；若需完全离线部署，可在 `vite.config.ts` 移除 CDN 配置并回退到本地打包。
- React 19 与 react-moveable 暂无 UMD 构建，故仅 GPT-Vis 走 CDN，其余依赖仍随产物发布。
- 暗色模式仅切换应用界面主题，画板及图表主题由画板「主题」独立控制，避免预览效果随编辑器外观变化。
- 对齐/分布为整像素计算；旋转部件仍按未旋转包围盒对齐。
- 预览中的图表复用编辑态部件渲染，拖拽控制框仅在编辑态挂载。
- 本地自动保存依赖浏览器 `localStorage`，跨设备迁移请使用导出/导入。

## 作者与协议

- 作者：hongxin.tang <hongxin.tang@hotmail.com>
- 开源协议：[GNU Lesser General Public License v3.0](LICENSE)（SPDX：`LGPL-3.0-only`）
