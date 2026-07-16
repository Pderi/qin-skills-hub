# Analyze Templates（分析阶段模板合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [migrate_task_approved_template.md]

# 迁移任务列表（AI 审定 · convert 主源）

> v3.4 | 脚本全量稿: [`migrate-task.md`](./migrate-task.md)  
> **阶段 3 只执行本文件** + [`KSP_PATH_MATRIX.md`](./KSP_PATH_MATRIX.md)

## 统计

| suggestedBatchTier | 数量 |
|------------------|------|
| P2-layout | 2（**T-LAYOUT** + **T-FOUNDATION-STYLE**） |
| P1 page | 8～11 |
| P0 component | convert 按 **batchWeight≤5** 动态装箱 |
| P2-tail | route/api 等（**非** 全局 theme） |
| assemble | 路由聚合等 |

---

## T-FOUNDATION-STYLE: 全局主题与 css-vars（P0 · 与 Layout 同批）

- **type**: style | **kspRouteKey**: — | **suggestedBatchTier**: P2-layout | **parityLevelTarget**: high
- **sourceFile**: `client/src/tailwind-theme.css`（+ `index.css` 以 SOURCE 为准）
- **targetFile**: `src/assets/css-vars.css` + `src/assets/ksp-global.css` + `src/main.ts` 样式导入顺序
- **dependencies**: `["T-LAYOUT"]`

#### acceptanceCriteria

- [ ] `--ksp-font-sans` 与 React `--font-sans` 一致（见 `UI_PARITY_BASELINE` 全局表）
- [ ] `css-vars` 含 `--text-xs`～`--text-4xl` 与 `--leading-*`（对照 theme）
- [ ] `main.ts` 导入顺序：base → ksp-global → element-plus（见 ksp-spec G11）
- [ ] convert-notes `T-FOUNDATION-parity.md` 或 batch-01-foundation 留痕

**禁止**：本 task 仅出现在 assemble（导致阶段 3 无 TCP foundation）。

---

## T-LAYOUT: Layout

- **type**: layout | **kspRouteKey**: — | **suggestedBatchTier**: P2-layout | **parityLevelTarget**: high
- **dependencies**: `[]`（T-FOUNDATION-STYLE 可依赖本项，或同批并行）
- **sourceFile**: `src/app/components/Layout.tsx`
- **targetFile**: `src/views/layout/index.vue`
- **dependencies**: `[]`

#### acceptanceCriteria

- [ ] 侧栏菜单文案与 React `menuItems` 一致
- [ ] 二级菜单 `pl-14` 缩进与激活态灰底一致
- [ ] 点击菜单 URL 变化、主区非空
- [ ] 业务页无重复 Layout 壳（单壳）
- [ ] dev 连点 ≥3 菜单仅一项激活

---

## T-{PAGE}: {PageName}

（为每个业务页复制此块并填满）

- **type**: page | **kspRouteKey**: `{PascalCase}` | **suggestedBatchTier**: P1 | **parityLevelTarget**: high|medium
- **sourceFile**: `src/app/pages/{File}.tsx`
- **targetFile**: `src/views/{feature}/index.vue`
- **dependencies**: `["T-LAYOUT", ...]`

#### 子组件与弹窗清单

| 子组件/弹窗 | 源路径 | 同批挂载 | 触发（行号/按钮文案） |
|-------------|--------|----------|------------------------|

#### 工具栏与主操作

| 文案 | 行为 | 目标 |

#### acceptanceCriteria（≥4 条）

- [ ] 路由 `{path}` 菜单可达，主区非空
- [ ] …
- [ ] …
- [ ] …

---

## P0 组件（表或分节）

| taskId | sourceFile | targetFile | dependencies |

---

## assemble（非 convert 批）

| taskId | 说明 |
|--------|------|
| T-R-ROUTES | `routes.tsx` → 路由表对象；P1 增量注册 |
| T-R-APP | `App.tsx` → main 入口 |

## Skip

`src/app/components/ui/**` → Element Plus 替代，见矩阵 T-SKIP-UI-*

---

## [ksp_path_matrix_template.md]

# Path Matrix（AI 审定）

> 生成阶段: analyze | 规范: `VUE3_CODING_GUIDELINES_ksp.md` §2 + `ksp-spec` DIRECTORY_SPEC  
> 脚本 `suggestedTarget` 仅填「建议」列；**审定 targetFile** 由 AI 填写并同步至 `migrate-task.md`。

- project: {projectName}
- sourcePath: {sourcePath}
- targetPath: {targetPath}
- generatedAt: {ISO8601}
- pathPolicy: greenfield-ksp | legacy-coexist（是否允许本批沿用存量非 目标路径）

## 决策表

| taskId | React 源路径 | 角色 (page/layout/component/api/…) | suggestedTarget (脚本，可空) | **targetFile (审定)** | pathRationale | legacyPath (仅存量) |
|--------|--------------|-------------------------------------|------------------------------|------------------------|---------------|---------------------|
| T001 | src/app/pages/Dashboard.tsx | page | src/views/dashboard/index.vue | src/views/dashboard/index.vue | 与 routes `/dashboard` 一致 | — |
| T002 | src/app/components/Foo.tsx | component | src/components/Foo.vue | src/components/Foo.vue | 被多页 import | — |

## 例外与存量

（列出：不搬迁的旧路径、本批仍写入 legacy 的 task、路由尚未切换的说明）

## 路由键（P1 页批 convert 必读）

| 路由 path | 路由键 (PascalCase) | 组件 (审定 targetFile) |
|-----------|---------------------|-------------------------|
| `/dashboard` | `Dashboard` | `views/dashboard/index.vue` |
| … | … | … |

> **P1 convert 批**：每完成一页须 **同时** 在 `src/router/index.ts` 增量注册上表对应行（不可仅写 views 等 assemble）。通用根因见 `references/orchestrator/automated_parity_gate.md`。

## 不迁入清单（建议必填）

| 路径模式 | 处理 | 理由 |
|----------|------|------|
| `src/app/components/ui/*` | skip / EP 替代 | shadcn 基座，不逐文件迁 Vue |
| `App.tsx` / `routes.tsx` | 非 page task | 壳→layout；路由键→矩阵表，assemble 聚合 |

## 闭合检查

- [ ] 审定列无 `src/app/**`（greenfield 策略下）
- [ ] 页面均为 `src/views/<feature>/index.vue`
- [ ] layout 在 `src/views/layout/`
- [ ] 已与 `TARGET_PROJECT_CONTEXT.md` §4/§5 对齐
- [ ] 「路由键」表已填全，供 P1 批闭合导航三角（菜单 / 路由 / 视图）
- [ ] 已与 `migrate-task.md` 逐 task 对照（见 `README.md` §5）

---

## [page_reading_notes_template.md]

# Page Reading Notes — {PageKey}

> **阶段 B 单页精读留痕** · 路径：`proj-context/analyze/page-notes/{PageKey}.md`  
> **PageKey**：与 `migrate-task-approved` 一致（如 `GlobalDashboard`、`ContractArchive`）

---

## 元数据

| 字段 | 值 |
|------|-----|
| pageEntry | `{relative path to *Page.tsx}` |
| routePath | `/...` |
| kspRouteKey | `{PascalCase}` |
| parityLevelTarget | high \| medium |
| readingStatus | draft \| done |
| readAt | {ISO8601} |

---

## §1 阅读闭包（B1）

| # | 文件（相对 sourcePath） | 行数 | 已读全文 |
|---|-------------------------|------|:--------:|
| 1 | | | ☐ |
| 2 | *Section / *Modal … | | ☐ |

---

## §2 结构栈（B2）

```
根: [flex-col gap-?]
  ├─ section: ...
  └─ ...
```

| 区块 | React 容器 class | 备注 |
|------|------------------|------|
| 页面根 | e.g. `flex flex-col gap-6` | L1 |
| 双列图表 | e.g. `grid grid-cols-2 gap-6` | L2 |

---

## §3 交互摘录（B3）

### useState / 可见性

| 变量 | 初值 | 控制 UI | 行号 |
|------|------|---------|------|
| | | | |

### 弹窗 / 抽屉

| 组件 | 源文件 | 打开触发（文案/行号） | 关闭 |
|------|--------|----------------------|------|
| | | | |

### Tab（若有）

| Tab value | 渲染 Section | 默认 |
|-----------|--------------|------|
| | | |

### 工具栏与主操作

| 文案 | 行为 | 目标 | 行号 |
|------|------|------|------|
| | | | |

---

## §4 排版表（B4 · TCP）

| 节点/区块 | React 证据 | 继承? | font-size | line-height | font-weight | 字栈 | 源:行号 |
|-----------|------------|:-----:|-----------|-------------|-------------|------|---------|
| 页标题 h1 | `text-2xl` | 否 | 1.5rem | leading-2xl | | 继承 | |
| 统计大数 | `text-3xl` | 否 | | | 700 | sans? | |
| 金额 | **无 text-*** | **base** | 1rem | leading-base | 600 | | |
| 副标题 | `text-sm` | 否 | 0.875rem | leading-sm | | | |

---

## §5 间距表（B5 · SPP）

| 层 | 容器/选择器 | React class | px | 源:行号 |
|----|-------------|-------------|-----|---------|
| L1 页面栈 | 根 | `gap-6` | 24 | |
| L2 区块 | | `gap-6` | 24 | |
| L3 卡片 | CardContent | `p-6` | 24 | |
| L3 块内栈 | | `space-y-2` | 8 | |
| L4 工具栏 | | `gap-4` | 16 | |

---

## §6 关键框体（B6 · 供 L4 · 须有框体 id）

| 框体 id | React 真值（class → px） | ui-parity 验收字段 | 源:行号 |
|---------|--------------------------|-------------------|---------|
| `page-root-gap` | gap-6 → 24px | gap Computed | |
| `page-title` | text-2xl → 24px | font-size, line-height | |
| `stat-value` | text-2xl / 3xl | font-size | |

high **≥6** 行。

---

## §7 尺寸 / 栅格 / LCP（B4+ · 供 BASELINE B.4）

| 节点/框体 | w/h/grid/min-max | px 或比例 | 源:行号 |
|-----------|------------------|-----------|---------|
| 图表区定高 | e.g. `h-48` / `h-[400px]` | | |
| 工具栏控件 | e.g. `h-9` | 36 | |

high **≥4** 行。

---

## §8 语义色 / EP（B5 · 供 BASELINE B.5）

| 用途 | React class | 语义 token | 源:行号 |
|------|-------------|------------|---------|
| | `text-muted-foreground` | | |

---

## §9 阶段 C0 合并勾选（v3.7）

- [ ] 已按 [`templates.md`](templates.md) **内联**写入 `UI_PARITY_BASELINE.md` 本页 **全文**（high ≥80 行/节）
- [ ] **未**使用「详见 page-notes」作为本页唯一排版/间距
- [ ] 已按 C0c 写入 `INTERACTION_ANALYSIS.md` §2.x（或链至已审 v3.7 业务稿）
- [ ] 已同步 `migrate-task-approved` 子组件/验收条

---

## [page_reading_ledger_template.md]

# PAGE_READING_LEDGER — 阶段 B 精读台账

> **路径**：`{targetPath}/proj-context/analyze/PAGE_READING_LEDGER.md`  
> **规则**：全部业务页 + Layout 为 `done` 后，才允许进入阶段 C。

---

## 全局样式（先于业务页）

| 项 | 源文件 | status | notes 路径 |
|----|--------|--------|------------|
| theme / tailwind | `client/src/tailwind-theme.css`（以 SOURCE 为准） | pending \| done | `page-notes/_GLOBAL_THEME.md` |
| global css | `index.css` / `globals.css` | pending \| done | 同上 |

---

## 业务页

| PageKey | 入口文件 | route | parity | page-notes | status | 阅读人/时间 |
|---------|----------|-------|--------|------------|--------|-------------|
| GlobalDashboard | `.../GlobalDashboardPage.tsx` | /dashboard | high | `page-notes/GlobalDashboard.md` | pending | |
| … | | | | | | |

---

## Layout

| 项 | 源文件 | page-notes | status |
|----|--------|------------|--------|
| Layout | `components/Layout.tsx` | `page-notes/_Layout.md` | pending |

---

## 闭合

- [ ] 上表无 `pending`（允许个别 `skip` 须书面理由）
- [ ] 每个 `done` 行对应 `page-notes/*.md` 含 §4～§6
- [ ] `_GLOBAL_THEME.md` 已合并进 `UI_PARITY_BASELINE` 全局节

---

## [interaction_analysis_page_template.md]

# INTERACTION §2.x 单页模板（业务页）

> 粘贴到 `INTERACTION_ANALYSIS.md`，标题：`## 2.{N} {PageKey}（{parity} · {sourceFile}）`

```markdown
## 2.{N} {PageKey}（high · `client/src/pages/.../XxxPage.tsx`）

| 字段 | 值 |
|------|-----|
| routePath | `/...` |
| kspRouteKey | `{PascalCase}` |
| pageEntry | `{相对 sourcePath 路径}` |
| 阅读闭包 | 见 `page-notes/{PageKey}.md` §1 |

### 关键交互路径

1. [{类型}] {步骤} → {handler} → {副作用} — `{File}.tsx:Lxx`
2. ...

### 事件处理器

| 元素/区块 | 事件 | handler | 触发 state | 副作用 | 源:行号 |
|-----------|------|---------|------------|--------|---------|

### 条件渲染

| 条件 | 真分支 | 假分支 | 依赖 state | 源:行号 |
|------|--------|--------|------------|---------|

（无则写「无」）

### UI 状态机

| 状态变量 | 初值 | 转移 | 源:行号 |
|----------|------|------|---------|

（Modal：`hidden → visible (setX(true))` / `visible → hidden`）

### 副作用（useEffect 等）

| deps | 操作 | 清理 | 源:行号 |
|------|------|------|---------|

### 表单交互

| 字段 | 校验 | 提交 | 源:行号 |
|------|------|------|---------|

（无表单：写「无」）

### 数据流

| 来源 | → state/props | → UI | 源:行号 |
|------|---------------|------|---------|

### 组件通信（去重）

| 子组件 | props/callback | 用途 | 源:行号 |
|--------|----------------|------|---------|

### 导航交互

| 触发 | 目标 path / 行为 | 源:行号 |
|------|------------------|---------|

### 动画 / 过渡

| 区域 | 库/class | 备注 | 源:行号 |
|------|----------|------|---------|

（无：写「无」）
```

**high 页**：九个小节均须出现（无内容写「无」）。  
**medium**：至少 关键路径 + 事件 + 状态机或表单 + 导航。

---

## [global_theme_extract_template.md]

# 全局主题摘录 — 粘贴到 UI_PARITY_BASELINE.md Part A

> 阶段 B 精读 `tailwind-theme.css` 后，C0 **内联**至主文件 Part A（**≥60 行**）。  
> 同步：`page-notes/_GLOBAL_THEME.md` 存底稿。  
> **完整版式**：[`templates.md`](templates.md) Part A（含 A.5 EP 基线）。

---

## 全局样式入口

| 文件（相对 sourcePath） | 作用 |
|-------------------------|------|
| `client/src/tailwind-theme.css` | `@theme` / `--font-sans` / 色板 |
| `client/src/index.css` | 入口 @import、@layer base |

---

## 全局 CSS 变量（业务迁移相关）

| 变量名 | 值（摘录原文） | 用途 | 源:行号 |
|--------|----------------|------|---------|
| `--font-sans` | **（完整字栈字符串，禁止省略为「见 page-notes」）** | `--ksp-font-sans` | |
| `--primary` | | `--ksp-primary` | |
| `--text-base` | | css-vars | |
| `--leading-base` | | 与 text-base 成对 | |

（按 theme 文件实际行继续填表，**禁止**留空表）

---

## 全局排版规则

| 选择器 / token | font-size | line-height | font-family | 源:行号 |
|----------------|-----------|-------------|-------------|---------|
| `body` / `html` | | | | |
| `button`（若有全局） | | | | |

---

## 全局间距规则

| 选择器 | padding / margin / gap | 源:行号 |
|--------|------------------------|---------|
| Layout 主区 content | e.g. `p-8` → 32px | Layout.tsx |

---

## convert foundation 勾连

- [ ] `migrate-task-approved` 已含 **T-FOUNDATION-STYLE**（`type: style`，**P2-layout**，依赖 T-LAYOUT）
- [ ] `acceptanceCriteria` 含：`--ksp-font-sans` 对齐上表 `--font-sans`；`css-vars` 含 `--text-*`/`--leading-*`

---

## [templates.md]

# UI_PARITY_BASELINE.md — 结构模板（v3.8 · C0 必遵）

> **用途**：阶段 C0 合并 `page-notes/*` 时的**唯一版式**；智能体按节**内联全文**，禁止 high 页写「详见 page-notes」。  
> **禁止偷懒**：[`analyze_execution_constraints.md`](analyze_execution_constraints.md) — 未达 **≥80 行/节**、全文 **≥1000 行** 不得标 analyze 完成。  
> **原则**：**语义节点表**（供 convert TCP / ui-parity L4）为主；脚本 AST **频次附录**为辅（可保留在附录，不可替代 §排版）。  
> **规程**：[`ui_baseline.md`](ui_baseline.md)

---

## 文档头（必填）

```markdown
# UI 一致性基线 — UI_PARITY_BASELINE

> **版本**：v3.7 C0 语义合并版  
> **权威**：convert / ui-parity 像素真值主源（优先于口头结论）  
> **来源**：`page-notes/*` 阶段 B 精读 + `tailwind-theme.css`；脚本稿仅作附录  
> **page-notes 角色**：B 阶段底稿；**high 页不得在 BASELINE 仅留外链**
```

---

## Part A — 全局（≥60 行有效内容）

使用 [`global_theme_extract_template.md`](global_theme_extract_template.md)，并**扩展**为：

### A.1 全局样式入口

| 文件 | 作用 | 源:行号 |
|------|------|---------|

### A.2 全局 CSS 变量（≥8 行实值）

| 变量名 | 值（原文摘录） | Vue/css-vars 落点 | 源:行号 |
|--------|----------------|-------------------|---------|

须含：`--font-sans`（**完整字栈字符串**）、`--primary`、`--background`、`--foreground`、`--muted-foreground`、`--sidebar`、`--radius`、`--text-base`（若有）

### A.3 全局排版规则（≥4 行）

| 选择器 / 场景 | font-size | line-height | font-family | 源:行号 |
|---------------|-----------|-------------|-------------|---------|

### A.4 全局间距规则（≥3 行）

| 场景 | class / 值 | px | convert 落点 |
|------|------------|-----|--------------|

### A.5 全局 EP / 控件基线（≥5 行）

| 控件 | 典型 class | 高×圆角 px | 源 |
|------|------------|------------|-----|
| Button default | `h-9` / `rounded-md` | 36×8 | shadcn Button |
| Input | `h-9` | 36 | |
| Card | `rounded-lg` + `p-6` body | 24 padding | |

### A.6 foundation 勾连

- `T-FOUNDATION-STYLE`（P2-layout）+ 验收条列表

---

## Part B — 逐页（每个业务页 / Layout 一节）

### 页节标题格式

```markdown
## {PageKey}（{parityLevelTarget}）

| 字段 | 值 |
|------|-----|
| 源入口 | `{relative path}` |
| routePath | `/...` |
| kspRouteKey | `{PascalCase}` |
| layoutPattern | e.g. `flex-col`, `sidebar-layout`, `card-grid` |
| chartTypes | e.g. `bar-css`, `echarts-line`, `无` |
| interactionHotspots | e.g. `modal`, `tab`, `table-pagination` |
```

---

### B.1 结构栈（ASCII + 表，≥1 段 ASCII）

```
根: flex flex-col gap-6
  ├─ PageHeader
  ├─ StatsGrid
  └─ ...
```

| 区块 | 容器 class | SPP 层 | 源:行号 |
|------|------------|--------|---------|

---

### B.2 排版表 — 语义节点（TCP · **主表**）

**表头（固定，禁止删减列）**：

| 节点/区块 | React 证据 | 继承? | font-size | line-height | font-weight | 字栈 | 源:行号 |
|-----------|------------|:-----:|-----------|-------------|-------------|------|---------|

**行数底线**：

| parity | 语义行数 | 必须包含的节点类型 |
|--------|----------|-------------------|
| **high** | **≥12** | 页标题、副标题、区块标题、表格/列表正文、按钮/标签、至少 1 行 **继承 base**、统计/金额若有 |
| **medium** | **≥8** | 页标题 + 主内容区 + 表单/表格其一 |
| **low** | **≥3** | 主文案即可 |

**禁止**：仅粘贴 `text-sm` 频次统计而无「节点/区块」列。

---

### B.3 间距表 — SPP 分层（**主表**）

| 层 | 容器/选择器 | React class | px | 源:行号 |
|----|-------------|-------------|-----|---------|

| parity | 行数 |
|--------|------|
| high | **≥6**（L1～L4 至少各 1 行，L3 可 2 行） |
| medium | **≥5** |
| low | **≥3** |

---

### B.4 尺寸 / 栅格 / LCP（CHC + layout）

| 节点/框体 | w/h/min/max/grid | px 或比例 | 源:行号 |
|-----------|------------------|-----------|---------|

high 页 **≥4 行**：页根、主卡片、图表区定高、工具栏控件同高（h-9 等）。

---

### B.5 颜色 / 圆角 / 阴影（语义）

**颜色（语义 token，非仅 hex 频次）**

| 用途 | React class / CSS var | 语义 | 源:行号 |
|------|----------------------|------|---------|
| 主色按钮 | `bg-primary` | `--primary` | |
| 弱化文案 | `text-muted-foreground` | | |
| 侧栏 active | `bg-primary/20 text-primary` | LSC | |

**圆角** | **阴影** — 各 ≥2 行或写「无自定义，用 EP 默认 + `--radius`」

---

### B.6 关键框体清单（L4 种子 · **主表**）

| 框体 id | React 真值（class → px） | ui-parity 验收字段 | 源:行号 |
|---------|--------------------------|-------------------|---------|
| `page-root-gap` | gap-6 → 24px | `gap` Computed | |
| `page-title` | text-2xl → 24px | `font-size`, `line-height` | |

high **≥6 行**；须可逐条勾选，禁止「整体一致」。

---

### B.7 图表 / 动效（MOP / CEP）

| 区块 | 实现类型 | 库/实现 | 验收要点 | 源:行号 |
|------|----------|---------|----------|---------|
| | css-bar / echarts / framer | | hover、定高 | |

无图表写「无」。

---

### B.8 弹窗 / Tab / 工具栏（与 INTERACTION 交叉）

| 类型 | 名称 | 触发（文案） | 关键排版/间距 | 源:行号 |
|------|------|--------------|---------------|---------|

无则写「无弹窗」。

---

### B.9 convert / ui-parity 勾连

| 产物 | 路径 |
|------|------|
| page-notes | `page-notes/{PageKey}.md` |
| convert tcp-spp | `{TaskId}-tcp-spp.md` |
| ui-parity | `l4_frame_table` 引用 §B.6 框体 id |

---

### B.10 脚本 token 附录（可选 · **不得替代 B.2～B.6**）

若保留脚本扫描频次表，放在 **§B.10 附录**，标题须写「AST 频次 · 仅供参考」。

---

## Part C — 文档级行数门禁（阶段 D）

| 指标 | 底线 |
|------|------|
| 全文有效行（非空、非 `---`） | **≥ max(脚本基线×90%, 1000)**；11+ 业务页建议 **≥1200** |
| 全局 Part A | **≥60** 行 |
| 每个 **high** 页节 | **≥80** 行（含表头与元数据） |
| 每个 **medium** 页节 | **≥45** 行 |
| high 页出现「详见 page-notes」作为**唯一**排版/间距内容 | **❌ 阻断** |

---

## 反模式（v3.7）

| ID | 反模式 |
|----|--------|
| BL-1 | high 页仅 4 行摘要表（Tenants 式一行列表） |
| BL-2 | 全局 `--font-sans` 写「见 _GLOBAL_THEME」而不内联完整栈 |
| BL-3 | 排版表只有 Token/出现次数，无节点/区块 |
| BL-4 | 无 B.4 尺寸/栅格导致 LCP/CHC 阶段 4 无据 |
| BL-5 | 删除脚本 3600 行全文且 C0 不足 1000 行（误删） |
| BL-6 | 另存 `*_V36.md` 作执行源而不回写 `UI_PARITY_BASELINE.md` |
| LAZY-* | 见 `analyze_execution_constraints.md` §2（偷懒行为总表） |

**正确**：C0 **更新** `UI_PARITY_BASELINE.md` 主文件（按页替换脚本「未检测到」块）；可保留 `page-notes` 作审计底稿。

