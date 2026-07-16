# 阶段 B：源码精读（P0 · analyze 核心）

> **定位**：阶段 B 决定后续 `INTERACTION`、`migrate-task-approved`、`UI_PARITY_*` 的**可信度**。脚本阶段 A 只能给骨架；**禁止**跳过 B 直接做阶段 C。  
> **禁止偷懒（v3.8）**：[`analyze_execution_constraints.md`](analyze_execution_constraints.md) — page-notes 几条 bullet **不算** B 完成（LAZY-8）。  
> **原则**：React **全文**为真；摘录须带 **相对路径 + 行号**；与脚本表矛盾时 **以精读为准改文档**。

---

## 1. 阶段 B 出口（未完成不得进阶段 C）

| 产物 | 路径 | 完成标准 |
|------|------|----------|
| **精读台账** | `proj-context/analyze/PAGE_READING_LEDGER.md` | 每个业务页 + Layout 一行 `status=done` |
| **逐页摘录**（推荐） | `proj-context/analyze/page-notes/{PageKey}.md` | 含 §2～§6 必填表（模板见 [`page_reading_notes_template.md`](page_reading_notes_template.md)） |
| **全局主题摘录** | 写入 `UI_PARITY_BASELINE.md` 全局节 + `page-notes/_GLOBAL_THEME.md` | `--font-sans`、`--text-*` 来源文件已打开核对 |

**耗时参考**：单业务页（含 3～8 个 Section）约 **25～45 分钟**；全项目 8～12 页约 **0.5～1 天**。不可压缩为「扫一眼 AST」。

---

## 2. 必读文件范围（按页闭合）

### 2.1 业务页「阅读闭包」

对每个 **page task**（`migrate-task-approved` 中的 `type: page`）：

```
1. 页面入口 *.tsx（*Page.tsx / index.tsx）
2. 同目录全部 *Section.tsx、*Modal.tsx、*Drawer.tsx、*Form.tsx、*Chart.tsx、*Header.tsx、*Filter.tsx、*Table.tsx
3. 页面专属 components/ 子目录（若 routes 或 import 指向）
4. 只读引用：routes.tsx 中该页 path；Layout 中 menu label → path 映射
```

**禁止**：只读入口文件就在 `UI_PARITY_BASELINE` 写「未检测到 text-*」。

### 2.2 Layout（单独一轮）

| 文件 | 摘录重点 |
|------|----------|
| `Layout.tsx` | `menuItems` / nav 结构、一级/二级 class（**无 text-sm = base 16px**）、侧栏宽、`bg-primary/20` active、滚动容器 |
| `App.tsx` | 是否双壳、Outlet 位置（仅拓扑，不当 page task） |

### 2.3 全局样式（与 UI Parity 绑定）

| 文件 | 用途 |
|------|------|
| `tailwind-theme.css` / `@theme` | `--font-sans`、`--text-*`、`--leading-*`、`--primary` |
| `index.css` / `globals.css` | `@layer base`、`body` 字号、box-sizing |
| `package.json` | 是否 Tailwind v4、UI 库 |

详见 [`ui_baseline.md`](ui_baseline.md) §1 全局节。

---

## 3. 单页精读六步（智能体逐步执行）

对 `page-notes/{PageKey}.md`（或台账内嵌）按序填写：

| 步 | 动作 | 写入章节 |
|:--:|------|----------|
| **B1** | 列出阅读闭包内**全部文件路径** + 行数 | §1 文件清单 |
| **B2** | 画 **DOM 栈**：根 `flex/grid` → section → card → 工具栏（与 React 嵌套一致） | §2 结构栈 |
| **B3** | **交互**：`useState` 字段、Dialog 显隐、主按钮文案与 `onClick` 行号、Tab 的 `value` 枚举 | §3 交互摘录 → 供 INTERACTION §2.x |
| **B4** | **排版 TCP**：**每个可见文本节点** 一行（含**无 class 继承 base**）；`text-*` + `leading-*` + 金额/排名等特殊节点 | §4 排版表 → 供 UI_PARITY 排版表 |
| **B5** | **间距 SPP**：L1 根 gap、L2 区块 grid gap、L3 卡 `p-*`、L4 `space-y` / 工具栏 `gap-*` | §5 间距表 → 供 UI_PARITY 间距表 |
| **B6** | **关键框体**：页标题、统计大数、首屏卡 padding、图表区 grid（供阶段 4 L4 框体表「React 真值」列） | §6 关键框体 |

### B4 排版摘录规则（P0 · 像素上游）

| React 情况 | 摘录写法 |
|------------|----------|
| `className="text-sm"` | 写 `text-sm` → 0.875rem / leading-sm（查 theme 或 Tailwind 表） |
| **无 `text-*`** | 写 `继承 text-base` → 1rem / leading-base，**禁止**默认 14px |
| 金额块无 sm、同行名称有 sm | **分两行**，禁止合并「整块 14px」 |
| `font-semibold` 无 `text-*` | 字号行写 base，字重 600 |
| 统计卡 `text-3xl` / `text-4xl` | 分别摘录，禁止统一 30px |

### B5 间距摘录规则（P0 · 与 SPP 对齐）

| Tailwind | 默认 px | 摘录到 |
|----------|---------|--------|
| `gap-6` / `p-6` | 24 | L1/L2/L3 注明选择器 |
| `gap-4` | 16 | 工具栏行 |
| `space-y-2` | 子项间距 8 | 写「列 gap 8」，非笼统 margin |
| `mt-1` 等于页头副标题 | 4 | 单独一行 |

---

## 4. 从阶段 B 到阶段 C 的映射

| 阶段 B 产出 | 阶段 C 写入目标 |
|-------------|-----------------|
| §3 交互 + 弹窗表 | `INTERACTION_ANALYSIS.md` §2.x + 核对 §1.4 弹窗总表 |
| §4～§9 | `UI_PARITY_BASELINE.md` 对应页 **十节内联**（[`templates.md`](templates.md)；high ≥80 行/节） |
| §4 全局 theme | `UI_PARITY_BASELINE.md` 全局节 + `UI_PARITY_RISKS` 若无 theme 则 🔴 |
| 子组件路径表 | `migrate-task-approved`「子组件与弹窗清单」+ `dependencies` |
| 工具栏按钮表 | `approved` acceptanceCriteria + INTERACTION 关键路径 |
| 阅读闭包 | `KSP_PATH_MATRIX` 补全 `*Section` 行（component tier P0） |

**阶段 C 顺序建议**（在 workflow 原顺序上前置）：

1. 完成 `PAGE_READING_LEDGER.md` 全 `done`  
2. 从 `page-notes/*` **按 template 内联合并** 到 `UI_PARITY_BASELINE.md` 主文件（见 `ui_baseline.md` v3.7）  
3. 再写矩阵 / approved / SOURCE·TARGET / INTERACTION 增补  

---

## 5. 反模式（命中则阶段 B 未通过）

| ID | 反模式 |
|----|--------|
| B-1 | 只读 `*Page.tsx`，未读 `*Section.tsx` |
| B-2 | `UI_PARITY` 保留脚本「未检测到 text-*」且 high 页 |
| B-3 | 业务页 INTERACTION 写「无显著交互」但存在 Dialog/useState/onClick |
| B-4 | 菜单 path 来自猜测，未对照 `routes.tsx` + Layout |
| B-5 | 全局 `tailwind-theme.css` 未打开，BASELINE 全局写「无 CSS 变量」 |
| B-6 | 排版表少于 **8 行**（high 页）或缺少「继承 base」节点 |
| B-7 | 间距表缺少 **L1 根 gap** 行 |
| B-8 | 无 `PAGE_READING_LEDGER` 即进入阶段 C |

---

## 6. 与 convert / ui-parity 的衔接

| 下游 | 消费阶段 B 的哪一列 |
|------|---------------------|
| convert CPG-H/I | BASELINE 全局 `--font-sans` + 页级 gap/`text-*` |
| convert `{TaskId}-tcp-spp.md` | 可直接复制 §4～§6 的「React 证据」列 |
| ui-parity L4 框体表 | §6 关键框体 = 「React 真值」列初始值 |

---

## 7. 分册索引

| 文件 | 用途 |
|------|------|
| [`page_reading_notes_template.md`](page_reading_notes_template.md) | 单页 `page-notes/{PageKey}.md` |
| [`page_reading_ledger_template.md`](page_reading_ledger_template.md) | `PAGE_READING_LEDGER.md` |
| [`ui_baseline.md`](ui_baseline.md) | 合并进 `UI_PARITY_BASELINE` + TASKS/RISKS |
| [`global_theme_extract_template.md`](global_theme_extract_template.md) | 全局 theme 摘录块 |
