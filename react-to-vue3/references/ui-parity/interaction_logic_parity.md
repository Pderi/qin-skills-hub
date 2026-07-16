# 交互逻辑对齐（Interaction Logic Parity, ILP）

> **阶段 4 必做**：L4 像素级 ≠ 只改 CSS。凡 React 源中存在的**可感知交互**（切换、过滤、导出、图表 hover、loading/disabled），须在 Vue 侧**行为等价 + 视觉等价**。  
> **提取与自证（P0）**：必读 [`react_interaction_inventory_protocol.md`](react_interaction_inventory_protocol.md)（**RIP v1.9 AV-ILP**）— 从 React 生成清单 → Agent **AV-ILP 自证** + `ilp-verify-report`；AUTOPARITY 下默认 Agent 闭合 L-ILP；禁止「主表通过」即标页级 passed。

## 0. 真值顺序

1. React 页面入口 + **全部 `*Section.tsx` / Modal 全文**（含 `onClick`、`onChange`、`useState`）
2. `proj-context/analyze/INTERACTION_ANALYSIS.md` 对应页节（**辅助**；若写「无显著交互」仍须以 React 全文为准重扫）
3. Vue 目标 `views/*` + `components/*` 对照实现

**禁止**：仅对照 `UI_PARITY_BASELINE` 排版表而跳过事件处理器清单。

## 0.5 RIP / AV-ILP（与 §1 清单配合）

| 层 | 产物 | 谁闭合（默认） |
|----|------|----------------|
| L-Shell | checklist `layer=shell` | Agent AV-ILP + `check:parity` |
| L-ILP | 全部 ILP 行 ☑ AV + verify-report | **Agent**（AUTOPARITY）或用户 `交互清单确认` |
| L-Page | shell + ILP + IST | Agent 自动或用户 `单页通过 {PageKey}` |

细则：[`react_interaction_inventory_protocol.md`](react_interaction_inventory_protocol.md) v1.9。

## 1. 每页交互清单（闭合前必填）

在 `ui-parity/<Page>-interaction-checklist.md`（模板：[`templates.md`](templates.md)）列出：

| 交互项 | layer | React 行为 | Vue 当前 | 用户确认 |
|--------|-------|------------|----------|----------|
| … | shell/modal/nested | 处理器 / 状态 / 副作用 | 实现路径 | ☐/☑ |

**最少覆盖**（有则必写，无则写「源无」并附 React 文件名）：

- Tab / 分段切换（`activeTab`、`Tabs`、`onValueChange`）
- 搜索 / 筛选（`onChange`、过滤函数、是否重置分页）
- 按钮导出（`loading`、`disabled` 条件、文件格式/文件名）
- 图表（`tooltip`、`axisPointer`、`legend` 点击、dataZoom 若有）
- 表格分页（`pageSize`、`showTotal`、过滤后总数）
- 弹窗 / Drawer 开闭（`open`、`onOpenChange`）
- 路由 / 编程式导航（`navigate`、`Link`）

**通过**：AUTOPARITY 下 Agent AV-ILP 无 ❌ 且 uncertain=0；人工模式下表中 `用户确认` 无 ☐。**页级 passed**：Agent（AV-ILP 全绿 + `check:parity`）或用户 `单页通过 {PageKey}`。

## 2. 与 CEP / MOP 的关系

| 类型 | 规程 | 典型症状 |
|------|------|----------|
| `ReactECharts` + `tooltip` | [`chart_engine_parity.md`](chart_engine_parity.md) | 柱图无 hover、无坐标轴 |
| `framer-motion` hover/enter | [`global_shell_parity.md`](global_shell_parity.md) | 柱图完全静态 |
| Tab 切换内容区 | 本节 + [`multi_section_page_parity.md`](multi_section_page_parity.md) | 切 Tab 只见底部共用表 |
| 搜索 / 导出 | 本节 §3 | 能点但逻辑与 React 不一致 |

**阶段 4 必须修复**：convert 留下的 div/SVG 假图、EP 假交互，**不得**以「应 convert 修」为由留到 fix。

## 3. 常见交互对照要点

### 3.1 Tab 切换

- React：`Tabs` + `TabsTrigger` 或 `useState` + 条件渲染 **Section 组件**。
- Vue：`v-model` / `ref` + `v-if` 渲染**同名 Section 级组件**（非只改 class 隐藏）。
- **验收**：每个 Tab 在 dev 下切换，**中间区 DOM 根节点**须随 Tab 变化（Computed 或 Elements 面板可见）。

### 3.2 搜索过滤

- 对照 React `filter` / `includes` 字段（名称、手机、邮箱等）。
- 过滤后：表格 `dataSource` 长度变化；分页 `total` 与 React 一致（antd `showTotal` 文案可对齐）。

### 3.3 导出

- `loading` 态文案（如「导出中...」）、`disabled={filtered.length===0}`。
- 延迟 / mock 行为可对齐源（如 `setTimeout` 1500ms）。
- 文件名模式、CSV BOM（`\ufeff`）与源一致。

### 3.4 图表交互

- **必须**用 `vue-echarts` 复刻 `option` 中 `tooltip`、`axisPointer`（见 CEP）。
- **禁止**用 `title` 属性或静态 SVG 代替 tooltip。

## 4. 反模式（ILP，命中则 L4 不得 ✅）

| ID | 反模式 |
|----|--------|
| ILP-1 | `INTERACTION_ANALYSIS` 写「无交互」未重读 React 即跳过 |
| ILP-2 | Tab 切换仅改样式，中间区仍为空或仍是上一 Tab 占位 |
| ILP-3 | 图表区用 div/SVG 静态图，声称「结构已对齐」 |
| ILP-4 | 搜索/导出按钮存在但无 `loading`/`disabled` 与源不一致 |
| ILP-5 | 只测默认 Tab（如 `live_monitor`），未逐 Tab 验收 |
| ILP-6 | 用户仅确认主表，Agent 标整页 passed（**RIP-3**） |

## 5. 与 L4 框体表关系

- **视觉** → `<Page>-l4-frame-table.md`（Computed px）
- **交互** → `<Page>-interaction-checklist.md`（本节）
- 两表均 ✅ 后，方可在 `UI_REACT_PARITY_GAP.md` 标该页 **L4=✅**
