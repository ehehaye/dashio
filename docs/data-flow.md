# Dashio 数据流详解

本文展开说明 Dashio 从「用户交互」到「图表渲染」再到「持久化」的完整数据链路，配合源码位置说明每一层的职责与边界。

## 一、总览

Dashio 采用**单向数据流 + 快照式历史**架构：所有对工程内容的修改都必须经由 Zustand store 的 action 提交，UI 层只订阅状态并渲染，不直接改写工程数据。

```mermaid
flowchart LR
  subgraph sources["事件源"]
    A["组件库 / 拖放"]
    B["画布选择 / 框选 / 变换"]
    C["检查器表单"]
    D["图层与多选面板"]
    E["快捷键"]
    F["模板 / 导入 / 本地恢复"]
  end

  S["EditorStore<br/>project + past + future + 瞬态 UI 状态"]

  A -->|"addWidget"| S
  B -->|"select / patchWidgetFrames"| S
  C -->|"patchWidgetProps / patchWidgetStyle / updateBoard"| S
  D -->|"moveLayer / alignSelected / removeWidgets"| S
  E -->|"undo / redo / removeSelected / moveWidgetsBy"| S
  F -->|"applyTemplate / importProject"| S

  S -->|"commit：深克隆旧快照入 past，清空 future"| H["历史栈<br/>上限 60 步"]
  S -->|"订阅 project"| R["CanvasWorkspace / PreviewOverlay"]
  S -->|"订阅 project"| P["App 自动保存<br/>350ms 防抖 + 页面离开 flush"]
  P --> LS[("localStorage")]

  R --> BV["BoardFrame + WidgetView"]
  BV -->|"isChart = false"| BW["BasicWidget"]
  BV -->|"isChart = true"| CW["ChartWidget"]
  REG["widget-registry.ts<br/>定义 / 默认值 / Schema"] -.-> A
  REG -.-> C
  REG -.-> CFG
  CW --> CFG["buildChartConfig<br/>数据清洗 + 主题解析"]
  CFG --> GV["GPTVis 实例<br/>render / 重建"]
```

一句话概括：

> UI 事件 → Zustand action → `commit` 生成新工程快照并写入 `past` → React 订阅重渲染 → `buildChartConfig` 将部件 `type/props` 与画板主题编译为 GPT-Vis 配置 → `ChartWidget` 渲染。

## 二、领域模型与状态分层

### 2.1 工程数据结构

`src/types/dashboard.ts` 定义了整条链路流转的基本单元：

```text
Project
├── id / name / updatedAt
├── board: BoardConfig          # 尺寸、主题、背景、预览缩放模式
└── widgets: Widget[]
    ├── id / type / name
    ├── x / y / width / height / rotation / zIndex   # 逻辑像素坐标与层级
    ├── visible / locked                              # 显隐与锁定
    ├── props: Record<string, unknown>                # 图表数据与业务属性（弱类型边界）
    └── style: WidgetStyle { background, opacity, border, padding }
```

其中 `props` 是各处数据形态最丰富的一层：表格行数组、树/图 JSON、T8 文本、标题、轴标题、主题覆盖等都存放于此。它故意采用 `Record<string, unknown>`，把「类型收敛与非法值过滤」集中到下游的 `buildChartConfig`（见第五节），而不是在入口处要求每个表单都产出严格类型。

### 2.2 Store 中的两类状态

`src/store/editor-store.ts` 的 `EditorState` 可分为两组：

| 分组     | 字段                                                         | 是否进入历史 / 持久化                                    |
| -------- | ------------------------------------------------------------ | -------------------------------------------------------- |
| 工程状态 | `project`                                                    | 是。`project` 是撤销重做与 `localStorage` 保存的唯一对象 |
| 历史栈   | `past`、`future`                                             | 内存中的 `Project[]` 快照，不落盘                        |
| 选择态   | `selectedIds`、`hoveredWidgetId`                             | 否；`undo`/`redo` 时按有效 id 过滤                       |
| 视图态   | `zoom`、`zoomMode`、`showGrid`、`inspectorView`、`designTab` | 否                                                       |
| 弹层态   | `previewOpen`、`templateOpen`、`helpOpen`                    | 否                                                       |

这条边界很关键：**只有 `project` 的变化会触发历史提交与自动保存**。切换标签、缩放画布、悬停图层标注等高频交互不会污染撤销栈，也不会触发落盘。

## 三、入口层：事件如何抵达 Store

### 3.1 组件库与拖放

- `LibraryPanel` 点击部件或拖拽释放（MIME 为 `WIDGET_DRAG_MIME`，见 `src/lib/constants.ts`）。
- `CanvasWorkspace.handleDrop` 通过 `toBoardPoint` 把客户端坐标换算为画板逻辑坐标，再调用 `addWidget(type, point)`。
- `addWidget` 读取 `getWidgetDefinition(type)`，用 `createWidget` 生成实例（`defaultProps` 深克隆、默认尺寸、唯一名称 `uniqueName`、`nextZIndex`），`commit` 后自动选中该部件并切回属性标签。

### 3.2 画布选择与变换

- **点选 / 框选**：`CanvasWorkspace.handlePointerDown` 从 `event.target.closest('[data-widget-id]')` 取部件 id，调用 `select` / `toggleSelection`；空白处拖拽由 `Marquee` 计算与矩形相交的可见未锁定部件，调用 `setSelection`。坐标换算统一走 `toBoardPoint`（基于 `boardRef.getBoundingClientRect()` 反算缩放后的逻辑坐标）。
- **拖拽 / 缩放 / 旋转**：`SelectionOverlay` 在 `onDragStart` 等回调里通过 `captureStart` 记录起始 `Widget` 快照；`onDrag` / `onResize` / `onRotate` 期间**直接改写目标 DOM 的 `style.transform` / `width` / `height`**，不触发 React 重渲染；仅在 `onDragEnd` / `onResizeEnd` / `onRotateEnd` 调用一次 `patchWidgetFrames`，再由下一帧 `requestAnimationFrame` 用 store 中的规范值覆盖临时内联样式。
- `patchWidgetFrames` 对几何值做统一归一化：`MIN_WIDGET_SIZE` 下限、画板边界 `clamp`、旋转保留 1 位小数，并比较是否真的变化；无变化则直接返回，避免产生空历史。

> 控制框由 `react-moveable` 通过 `createPortal` 挂载到 `document.body`（屏幕坐标），避免被 `.dashio-editor` 的 `transform: scale(zoom)` 二次缩小。缩放、滚动或视口布局变化时通过 `layoutVersion` 与 `updateRect()` 重建/刷新控制框。

### 3.3 检查器表单（草稿隔离）

检查器的数字、颜色、文本、滑块与数据编辑器遵循「本地草稿 + 完成时提交」：

- `FieldControls.tsx` 的 `NumberField` 等组件在聚焦期间维护 `draft`，失焦或回车时校验并调用 `onCommit`，避免逐字符写入历史栈。
- `DataEditors.tsx` 的 `DataTableEditor` 在外层用 `key={JSON.stringify(externalRows)}` 挂载内层组件：当外部数据因撤销、模板、JSON 编辑而变化时通过 `key` 重置本地草稿，而不是在 `useEffect` 中同步 `setState`；单元格失焦或 `Enter` 时调用 `patchWidgetProps(widgetId, { data: rows })`，`Esc` 回滚草稿。
- 最终收敛到 store 的 `patchWidgetProps`、`patchWidgetStyle`、`patchWidget`、`updateBoard` 等 action，其中 `WidgetPatch` 约定 `props` 浅合并、`style`（含 `border` / `padding`）深合并，由 `mergeWidget` 实现。

### 3.4 图层、多选与快捷键

- `LayersPanel` 的显隐/锁定/删除/拖拽排序分别调用 `patchWidget`、`removeWidgets`、`moveLayer`；`MultiSelectionPanel` 调用 `alignSelected`（纯函数 `computeAlignment`）、`duplicateSelected`、`removeSelected`。
- `src/hooks/useKeyboardShortcuts.ts` 统一监听 `keydown`，直接调用 `useEditorStore.getState()` 上的 action；当焦点位于输入框、滑块、标签页、下拉等可交互控件时（`isEditableTarget`）让出方向键与 `Esc`，避免与表单冲突。

### 3.5 模板、导入与初始恢复

- `applyTemplate` / `importProject` 接收已归一化或内置的 `Project`，`deepClone` 后 `commit`，并重置选择与视图态。
- 导入文件经 `src/lib/project-io.ts` 的 `parseProjectText` / `parseProjectFile` 解析 JSON，再走 `parseImportedProject` 归一化（见第七节），失败时抛出可读错误交给 Toast。
- 首次加载在 `editor-store.ts` 模块初始化时执行 `loadStoredProject() ?? createDefaultProject()`，即**本地工程优先于默认模板**。

## 四、提交层：Commit、历史与撤销重做

### 4.1 `commit` 是唯一的工程写入口

```ts
const commit = (updater: (project: Project) => Project): boolean => {
  const state = get();
  const next = updater(state.project);
  if (next === state.project) return false;
  set({
    project: { ...next, updatedAt: Date.now() },
    past: pushHistory(state.past, deepClone(state.project)),
    future: [],
  });
  return true;
};
```

要点：

1. **引用相等短路**：`updater` 返回原对象表示无变化，不产生历史、不触发订阅通知。
2. **先克隆旧快照再替换**：`past` 存的是变更前的 `deepClone`，保证后续 `updater` 的局部修改不会穿透污染历史。
3. **清空 `future`**：在历史中点产生新编辑即废弃重做分支。
4. **60 步上限**：`pushHistory`（`src/lib/factories.ts`）在超过 `HISTORY_LIMIT` 时截断最早快照。

辅助封装：`updateWidget` 定位单个部件后 `commit`；`applyOrder` / `moveInOrder` 先按 `zIndex` 升序排序、重排再重新分配 `1..n`，保证层级连续无重复。

### 4.2 撤销与重做

`undo` / `redo` 互为镜像：从 `past` / `future` 栈顶取出快照并 `deepClone` 恢复为 `project`，把当前 `project` 压入对侧栈，同时把 `selectedIds` 过滤为恢复后仍存在的部件 id，避免悬空选择。整个操作同样是单次 `set`，React 订阅一次即完成重渲染。

### 4.3 历史栈保护策略

为避免连续事件刷爆 60 步历史，只有「语义上完整的一次编辑」才调用 `commit`：

- 拖拽、缩放、旋转：结束时一次性 `patchWidgetFrames`；
- 数字/颜色/文本输入：失焦或回车提交；滑块：`onValueCommit`；
- 表格单元格：失焦或 `Enter` 提交；JSON 编辑器：`Cmd/Ctrl + Enter` 应用。

## 五、编译层：注册表与 `buildChartConfig`

### 5.1 注册表驱动

`src/data/widget-registry.ts` 是 34 种部件的唯一元数据来源，每个 `WidgetDefinition` 包含：

- `type` / `label` / `category` / `description` / `icon` / `keywords`：驱动组件库展示与搜索；
- `defaultSize` / `defaultProps`：驱动 `createWidget` 创建默认实例；
- `dataSchema`（`rows` / `json` / `text` / `none` 与列定义）：驱动检查器的数据编辑器类型；
- `propFields`：驱动图表特性字段表单；
- `isChart`：决定 `WidgetView` 走 `ChartWidget` 还是 `BasicWidget`。

因此新增部件只需两步：在注册表补充定义，并在 `src/charts/config-builder.ts` 补充 `case` 映射；未知类型在 `parseImportedProject` 中统一回退为 `text`，在 `buildChartConfig` 中返回 `null`。

### 5.2 纯函数配置编译

`buildChartConfig(widget, boardTheme)` 是纯函数，输入仅为 `Pick<Widget, 'type' | 'props'>` 与 `boardTheme`，输出 `Record<string, unknown> | null`：

1. **主题解析**：`resolveChartTheme` 判断 `props.theme`，为 `inherit` 或非法值时回退到 `boardTheme`（即「可视化主题与界面主题解耦」）。
2. **通用字段**：`base = { type, ...titleFields(props), theme }`。
3. **数据归一化**：按 `type` 分支调用 `normalizeSeriesRows`、`normalizeCategoryRows`、`normalizeDistributionRows`、`normalizeGraphData`、`normalizeTree` 等，把用户编辑的松散数据收敛为 GPT-Vis 期望的结构；底层工具 `records` / `num` / `text` / `bool` 过滤非法值，`compact` 剔除 `undefined` / `null`。典型清洗包括：
   - 图数据丢弃引用不存在节点的边；
   - 双轴图丢弃 `series.data.length !== categories.length` 的序列；
   - 饼图 `innerRadius` 限制在 `0..0.95`，水波图 `percent` 限制在 `0..1`；
   - 枚举字段（如 `layout`、`shape`、`direction`、`nodeAlign`）仅接受白名单值。
4. **兜底**：`summary` 输出 T8 文本配置；不支持的图表类型返回 `null`，由 `ChartWidget` 渲染「暂不支持该图表类型」占位。

这条边界保证图表层永远拿到干净配置，也便于对 `buildChartConfig` 做纯函数单测。

## 六、渲染层：从 Store 到画布与预览

### 6.1 订阅与布局

`CanvasWorkspace` 订阅 `project.board`、`project.widgets`、`zoom`、`zoomMode`、`showGrid`，过滤出 `visibleWidgets` 后逐个渲染 `WidgetView`。画板外层 `.dashio-editor` 保持逻辑像素尺寸（`board.width × board.height`）并施加 `transform: scale(zoom)`；`BoardFrame` 负责背景色、背景图与平铺/缩放方式。

`WidgetView`（`React.memo`）把渲染分成两层：

- `.dashio-widget`：`position: absolute` + `transform: translate(x, y) rotate(rotation)` + `zIndex`，几何坐标直接来自 store，供 `react-moveable` 操作 DOM；
- `.dashio-widget__frame`：`padding`、背景、不透明度、边框、圆角，来自 `widget.style`；
- 内层根据 `definition.isChart` 分流到 `ChartWidget` 或 `BasicWidget`（7 种基础元素为纯 React/CSS/SVG 渲染，不经过 GPT-Vis）。

### 6.2 `ChartWidget` 的三条渲染路径

`src/components/canvas/ChartWidget.tsx` 是配置编译与图表引擎之间的宿主，处理三件不同的事：

| 触发条件                             | 处理路径                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type` / `props` / `boardTheme` 变化 | `useMemo` 重新调用 `buildChartConfig`，得到新 `config`                                                                                                               |
| 尺寸变化（拖拽缩放中）               | `ResizeObserver` 得到 `contentRect`（不受画布 CSS 缩放影响）；先用 CSS `scale(liveSize / renderSize)` 平滑预览，停止变化 **140ms** 后 `settleSize` 更新 `renderSize` |
| 稳定尺寸 / 主题 / 类型 / 重试变化    | `useEffect` 调用 `loadVisModule()` 加载引擎，创建 `new GPTVis({ container, width, height, theme, locale: 'zh-CN' })` 并执行 `instance.render(config)`                |

其中两个关键优化：

- **引擎共享加载**：`loadVisModule` 缓存同一个 `import('@antv/gpt-vis')` Promise；加载失败时清空缓存以便重试。开发态动态 `import()` 懒加载，生产态由 CDN 提供 UMD 全局变量（见 `vite.config.ts`）。
- **实例复用**：独立的 `useEffect` 监听 `config`，若已有 `chartRef.current` 则仅调用 `instance.render(config)`，不销毁重建；`lastConfigRef` 避免重复渲染。若此前渲染失败，则通过 `retryKey` 触发重建。

加载期间显示骨架屏，抛错时降级为错误占位并销毁实例、清空容器，修正数据后自动重试，单个图表故障不影响其他部件。

### 6.3 预览复用同一渲染链

`PreviewOverlay` 订阅同一份 `project`，由纯函数 `computePreviewScale(board, viewport)` 按 `scaleMode`（`fullscreen` / `width` / `height` / `original`）计算缩放，内部同样使用 `BoardFrame` + `WidgetView`，只是不挂载 `SelectionOverlay`。因此编辑态与预览态的图表表现完全一致。

## 七、持久化与 I/O 闭环

```mermaid
flowchart LR
  LS[("localStorage<br/>dashio-studio:project:v1")] -->|"模块初始化 loadStoredProject"| ST["EditorStore.project"]
  ST -->|"App useEffect 350ms 防抖"| SAVE["saveStoredProject"]
  SAVE --> LS
  ST -->|"pagehide / visibilitychange hidden，flushSave 立即落盘"| LS
  ST -->|"buildExportPayload"| FILE[".dashio.json 文件"]
  FILE -->|"parseProjectText / parseProjectFile"| NORM["parseImportedProject<br/>+ normalizeBoard"]
  NORM -->|"importProject commit"| ST
```

- **自动保存**：`App.tsx` 订阅 `project`，每次变化经 `useDebounceFn(..., 350)` 调度 `saveStoredProject(useEditorStore.getState().project)`；`pagehide` 与 `visibilitychange`（`hidden`）时调用 `flush` 立即落盘，避免关闭页面丢失最后一次编辑。存储配额不足或隐私模式下静默失败。
- **导出**：`buildExportPayload` 包裹为 `{ app: 'dashio-studio', version: 1, exportedAt, project }`，`exportProjectFile` 生成安全文件名并下载。
- **导入归一化**：`parseImportedProject` 兼容包装结构与裸 `project` 对象；逐部件通过 `createWidget(definition.type, ...)` 重建，未知 `type` 回退 `text`，尺寸 `clamp` 到 `20..8000`，`visible` / `locked` / 枚举按白名单收敛；`normalizeBoard` 处理画板尺寸与背景/缩放枚举。归一化后的工程再通过 `importProject` 回到 store，形成一个闭环。

> 导入/导出与自动保存都只处理 `Project`，不包含 `past` / `future` 与瞬态 UI 状态；跨设备迁移请使用导出/导入。

## 八、纯函数边界

核心计算保持为纯函数，便于单测与复用，不直接读写 store 或 DOM：

| 函数                                                                       | 位置                           | 职责                                  |
| -------------------------------------------------------------------------- | ------------------------------ | ------------------------------------- |
| `computeAlignment`                                                         | `src/store/editor-store.ts`    | 6 种对齐 + 2 种等距分布，跳过锁定部件 |
| `buildChartConfig` / `resolveChartTheme`                                   | `src/charts/config-builder.ts` | 部件属性 → GPT-Vis 配置               |
| `parseImportedProject` / `normalizeBoard` / `mergeWidget` / `createWidget` | `src/lib/factories.ts`         | 导入归一化、实例创建与补丁合并        |
| `computePreviewScale`                                                      | `src/lib/preview.ts`           | 预览缩放比例                          |
| `buildExportPayload` / `parseProjectText`                                  | `src/lib/project-io.ts`        | 导入导出载荷转换                      |
| `formatDateTime` / `clamp` / `deepClone` 等                                | `src/lib/utils.ts`             | 通用工具                              |

## 九、典型场景走查

### 场景 A：修改折线图中的一个数据单元格

1. `DataTableEditor` 单元格失焦（或按 `Enter`）→ `commitDraft`。
2. 与 `externalKey` 比较，确有变化 → `patchWidgetProps(widgetId, { data: rows })`。
3. `updateWidget` → `commit`：旧 `project` 深克隆入 `past`，新 `project` 中该部件 `props.data` 被浅合并替换。
4. React 订阅重渲染 → `CanvasWorkspace` 将新 `widget` 传给 `WidgetView` → `ChartWidget`。
5. `useMemo` 调用 `buildChartConfig`，`normalizeSeriesRows` 清洗数据生成 `{ time, value, group? }[]`。
6. 数据更新 `useEffect` 发现新 `config`，复用已有 `GPTVis` 实例调用 `instance.render(config)`。
7. `App.tsx` 的 `useEffect` 检测到 `project` 变化，350ms 后写入 `localStorage`。

### 场景 B：拖拽缩放一个部件

1. `SelectionOverlay.handleResize` 逐帧改 DOM 的 `width` / `height` / `transform`，`ChartWidget` 的 `ResizeObserver` 收到新尺寸，以 CSS `scale` 预览；此时 store 与历史栈均未变化。
2. 松手触发 `handleResizeEnd` → `patchWidgetFrames({ [id]: { x, y, width, height, rotation } })`，只提交一条历史。
3. `WidgetView` 按新几何值重渲染；下一帧 `requestAnimationFrame` 用 store 规范值清理临时内联样式。
4. 若尺寸变化超过 140ms，`ChartWidget` 以最终 `renderSize` 销毁并重建 `GPTVis` 实例；若仅数据变化则不会重建。

### 场景 C：导入 `.dashio.json`

1. `parseProjectFile` → `parseProjectText`（JSON 解析）→ `parseImportedProject`（结构校验、未知类型回退、字段归一化）→ `normalizeBoard`。
2. `importProject` 以 `deepClone` 提交新 `project`，清空 `future` 并重置选择/视图态。
3. 后续渲染与自动保存按常规链路进行，如同场景 A 的第 4、7 步。

## 十、设计约束速查

- **坐标系**：画板按逻辑像素布局（默认 `1920×1080`），外层 `transform: scale(zoom)`；拖拽期间改 DOM transform，结束才写回 store。
- **缩放与控制框**：Moveable 控制框 Portal 到 `document.body`，依赖 `layoutVersion` 在缩放/滚动/布局变化时重建或 `updateRect()`。
- **表单反模式规避**：草稿隔离 + `key` 重置，不在 `useEffect` 中同步 `setState`。
- **主题解耦**：暗色模式仅切换应用外壳；画板与图表外观由 `board.theme` 和 `props.theme` 控制。
- **类型安全**：`strict` + `noUncheckedIndexedAccess`，禁用 `any`；弱类型 `props` 在 `config-builder` 中通过 `unknown` 收窄完成清洗。

## 十一、扩展一个新图表

得益于「注册表驱动 + 配置编译」的分层，接入一个新图表通常**只需改两个文件**：在注册表补充定义，在 `config-builder.ts` 补充 `case`。其余组件库、默认实例、数据编辑器、属性表单、选择变换、撤销重做、预览、导入导出与自动保存全部自动生效。

### 11.1 先确认类型来源

`src/types/dashboard.ts` 中的 `WidgetType` 直接复用 GPT-Vis 的图表类型联合：

```ts
import type { BuiltinThemeName, ChartType } from '@antv/gpt-vis';
export type { BuiltinThemeName, ChartType };

export type BasicWidgetType = 'text' | 'rect' | 'circle' | 'triangle' | 'image' | 'datetime' | 'icon';
export type WidgetType = ChartType | BasicWidgetType;
```

`@antv/gpt-vis@1.6.0` 的 `ChartType` 是 27 个字面量的封闭联合，恰好对应当前已接入的 27 种图表；也就是说 **GPT-Vis 1.6 支持的图表已全部接入 Dashio**。因此扩展分两种情形：

| 情形                                   | 类型层处理                                      | 渲染层处理                                                                                  |
| -------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 升级 GPT-Vis 后新增了 `ChartType` 成员 | 无需改动，`WidgetType` 自动扩展                 | 走 `ChartWidget` + `buildChartConfig`                                                       |
| 需要 GPT-Vis 引擎不支持的自定义绘制    | 需扩展 `WidgetType`（或新增 `BasicWidgetType`） | `GPTVis.render()` 只认内置 `ChartType`，自定义绘制应走 `BasicWidget` 分支或新增独立宿主组件 |

> 生产构建由 `vite-plugin-cdn-import` 从 `package.json` 读取 `@antv/gpt-vis` 版本并从 npmmirror 加载对应 UMD（`dist/umd/index.min.js`）。若升级引擎版本，需确认新版本提供 UMD 产物且其 `ChartType` 与本地类型一致，否则会出现「开发环境可用、生产环境无法渲染」。

### 11.2 改动清单

```mermaid
flowchart TD
  T["① 类型层 types/dashboard.ts<br/>升级引擎时通常无需改"] --> R["② 注册表 widget-registry.ts<br/>chart 定义 + 样例数据 + Schema"]
  R --> C["③ 配置编译 config-builder.ts<br/>新增 case + 数据归一化"]
  C --> V["自动生效<br/>组件库 / 检查器 / 画布 / 预览 / 历史 / 持久化"]
  R --> TEST["④ 同步测试与文档中的数量断言"]
  C --> TEST
```

| 步骤 | 文件                           | 必须 / 可选 | 动作                                                                            |
| ---- | ------------------------------ | ----------- | ------------------------------------------------------------------------------- |
| ①    | `src/types/dashboard.ts`       | 通常无需    | 仅当引入引擎外的自定义类型时修改 `WidgetType`                                   |
| ②    | `src/data/widget-registry.ts`  | 必须        | 在 `WIDGET_REGISTRY` 对应分类下追加一个 `chart({...})` 定义                     |
| ③    | `src/charts/config-builder.ts` | 必须        | 在 `buildChartConfig` 的 `switch (type)` 中新增 `case`，并按需补充归一化 helper |
| ④    | 测试与文档                     | 必须        | 更新散落的 `34` / `27` 数量断言，补充归一化单测与 E2E 用例                      |
| ⑤    | `src/data/templates.ts`        | 可选        | 若希望内置模板包含该图表，在模板 `widgets` 中新增实例                           |

### 11.3 步骤 ②：编写注册表定义

`chart()` 辅助函数（`widget-registry.ts:331`）会自动注入 `isChart: true`、`COMMON_CHART_PROPS`（`title` / `subtitle` / `theme: 'inherit'`）以及 `COMMON_CHART_FIELDS`（标题、副标题、主题下拉），因此定义中只写该图表特有的内容：

```ts
// src/data/widget-registry.ts —— 示例：假设引擎新增了 'radial-bar' 类型
chart({
  type: 'radial-bar',
  label: '环形柱状图',
  category: 'composition',
  description: '以环形坐标展示分类数值对比',
  icon: PieChartOutlined,             // 从 @ant-design/icons 引入
  defaultSize: { width: 520, height: 340 },
  defaultProps: {
    data: [
      { category: '华北', value: 420 },
      { category: '华东', value: 560 },
      { category: '华南', value: 380 },
    ],
    innerRadius: 0.3,
    label: true,
  },
  dataSchema: {
    mode: 'rows',                     // rows / json / text / none
    rowLabel: '扇区',
    fields: [
      { key: 'category', label: '分类', type: 'text', width: 1.3 },
      { key: 'value', label: '数值', type: 'number', width: 1 },
    ],
  },
  propFields: [
    {
      key: 'innerRadius',
      label: '内半径',
      type: 'slider',                 // text / textarea / number / switch / select / slider
      min: 0,
      max: 0.9,
      step: 0.05,
    },
    { key: 'label', label: '显示标签', type: 'switch' },
  ],
  keywords: ['radial', '环形', '柱状'],
}),
```

字段约定：

- `type` 必须与 GPT-Vis 的 `ChartType` 字面量完全一致，否则编译期报错；它同时是 `buildChartConfig` 的 `switch` 分支和传给 `GPTVis.render()` 的 `config.type`。
- `defaultProps.data` 是首次添加到画布时的样例数据，其字段名必须与 `dataSchema.fields[].key` 一一对应，用户才能直接编辑。
- `dataSchema.mode` 决定检查器使用哪个编辑器（`src/components/inspector/DataEditors.tsx`）：`rows` 为结构化表格，`json` 需额外提供 `jsonHint` 说明期望结构，`text` 为多行文本。
- `propFields` 的 `key` 就是 `widget.props` 上的键，必须与 `config-builder.ts` 读取的键一致；`PropFieldControl.tsx` 对键名属于 `color` / `fill` / `borderColor` / `backgroundColor` 的文本或下拉字段自动渲染取色器。
- `keywords` 参与 `searchWidgets` 的中英文检索。

### 11.4 步骤 ③：编写配置编译分支

在 `buildChartConfig` 的 `switch (type)` 中新增分支，复用已有工具函数完成类型收敛与清洗：

```ts
// src/charts/config-builder.ts
case 'radial-bar': {
  const data = normalizeCategoryRows(props.data, 'category').map((row) => ({
    category: row.key,
    value: row.value,
  }));
  return compact({
    ...base,                                       // { type, title?, subtitle?, theme }
    data,
    innerRadius: clamp(num(props.innerRadius, 0.3), 0, 0.95),
    label: props.label === false ? false : true,
  });
}
```

编写 `case` 时遵循以下约定：

1. **始终以 `...base` 打底**，自动继承 `type`、标题字段与解析后的 `theme`。
2. **数据经过归一化**：优先复用 `normalizeSeriesRows` / `normalizeCategoryRows` / `normalizeDistributionRows` / `normalizeGraphData` / `normalizeTree`；新数据结构则在 `buildChartConfig` 上方新增纯函数 helper，并用 `records`（过滤非对象数组项）、`text`（去空白）、`num`（回退有限数字）、`bool` 收窄 `unknown`。
3. **枚举与数值做白名单/范围约束**：如 `layout && ['force', 'circular'].includes(layout) ? layout : undefined`，或用 `clamp` 限制数值区间，避免非法值传入引擎导致抛错。
4. **用 `compact` 丢弃 `undefined` / `null` 字段**，返回 `Record<string, unknown>`；未知类型返回 `null`，由 `ChartWidget` 渲染「暂不支持该图表类型」占位。
5. **保持纯函数**：不要在此读写 store 或 DOM，以便 `config-builder.test.ts` 直接传参单测。

### 11.5 为何其他层无需改动

| 层                             | 自动生效的原因                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------- |
| 组件库与搜索                   | `LibraryPanel` 遍历 `WIDGET_REGISTRY`，按 `category` 与 `searchWidgets` 过滤                       |
| 创建默认实例                   | `addWidget` → `createWidget` 从注册表取 `defaultSize` / `defaultProps`                             |
| 属性与数据编辑器               | `WidgetInspector` 按 `dataSchema` 与 `propFields` 动态渲染控件                                     |
| 画布渲染                       | `WidgetView` 依据 `definition.isChart` 分流到 `ChartWidget`，`ChartWidget` 调用 `buildChartConfig` |
| 选择与变换                     | `SelectionOverlay` 基于 `[data-widget-id]` 与几何字段工作，与图表类型无关                          |
| 预览、历史、导入导出、自动保存 | 全部操作 `Project` 与 `WidgetView`，不感知具体图表类型                                             |
| 主题                           | `resolveChartTheme` 对全部 `ChartType` 生效，无需为图表单独配置主题                                |

### 11.6 步骤 ④：测试与文档同步

仓库中有多处硬编码的部件数量（`34` 总数 / `27` 图表数），新增图表后必须一并更新，否则 CI 会失败：

| 文件                                    | 需要更新                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/data/data.test.ts`                 | `WIDGET_REGISTRY` 长度 `34 → 35`、图表数 `27 → 28`、`searchWidgets('').length` 断言                     |
| `src/charts/config-builder.test.ts`     | 注册表默认配置用例会自动遍历新类型；另补充该类型的数据归一化单测（非法值过滤、枚举/范围约束、特性开关） |
| `src/components/layout/layout.test.tsx` | 组件库用例标题与数量相关断言（如有）                                                                    |
| `e2e/app.spec.ts`                       | `ALL_WIDGET_TYPES` 追加新 `type`；冒烟用例标题与 `toBe(34)` 改为 `35`                                   |
| `README.md`、`AGENTS.md`                | 部件总数、图表数、部件分类表与测试基线数量                                                              |

随后执行完整校验：

```bash
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm e2e
```

### 11.7 常见坑

- **只加注册表、漏了 `buildChartConfig` 的 `case`**：`buildChartConfig` 返回 `null`，画布显示「暂不支持该图表类型」，且 `config-builder.test.ts` 的「每个图表类型都能生成合法配置」用例会失败。
- **三处键名不一致**：`defaultProps.data` 字段名、`dataSchema.fields[].key` 与 `config-builder` 读取的字段名必须一致，否则表格可编辑但图表不更新。
- **介绍属性表单与编译读取脱节**：`propFields[].key` 与 `props.xxx` 不一致会导致「表单改了、图表没反应」。
- **未做非法值清洗**：把用户输入的原始 `props.data` 直接塞进 `config`，一旦出现空字符串或 `NaN` 就会让 `GPTVis.render()` 抛错并显示错误占位。
- **遗漏数量断言**：`data.test.ts`、`layout.test.tsx`、`e2e/app.spec.ts` 以及文档中的 `34` / `27` 需同步更新。
- **引擎版本不同步**：升级 `@antv/gpt-vis` 时确认新版本提供 UMD 产物且 CDN 可访问，否则开发态正常、生产态缺少新类型。
