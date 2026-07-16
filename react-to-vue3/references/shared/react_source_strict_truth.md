# React 严格真值 — 禁止自由发挥（RST）

> **P0 · convert 与 ui-parity 共用**  
> 真值 = **当前页面对应的全部 React 源文件**（`Page.tsx` + 各 `*Section.tsx` / `*Modal.tsx`）+ 同路由运行效果。  
> **不是** analyze 摘要、**不是** 其他 Vue 页、**不是** 全局映射表、**不是** 模型「常见做法」。

---

## 铁律（违反即流程失败）

| # | 规则 |
|---|------|
| 1 | **先读 React 全文，再写/改 Vue**；未读不得落盘 |
| 2 | **冲突一律以 React 为准**（含颜色、Badge 形态、表格 border、图标、列数） |
| 3 | **禁止跨页套用** 他页 `productConfig` / `productLineMap` / `statusMap` / `.ksp-badge--*` 表 |
| 4 | **禁止** 用 `el-tag type="primary|success|warning"` **猜** React `Badge variant` 或 `className` 语义 |
| 5 | **禁止** 仅改 `ksp-global.css` 色值或间距就当该页 ui-parity 完成 |
| 6 | **禁止** 「结构差不多」「行业惯例」「Element 默认更好看」等理由偏离 React |

---

## 写码前强制步骤（每 task / 每页）

在改 **任何** 目标 `.vue` 之前，须在对话或 `proj-context` 留痕（推荐 `convert-notes/<Page>-RST.md` 或 `ui-parity/<Page>-rst-diff.md`）：

```
RST-PRE:
1. 源文件清单：<Page>.tsx + 全部 Section/Modal 路径（与 migrate-task 一致）
2. 已全文读完：是（禁止只读 analyze / 只读 grep 片段）
3. **DSST 双源样式**（必读 [`dual_source_style_truth.md`](dual_source_style_truth.md)）：
   - 已 Read `@layer base`（button/input/label 默认字号字重）
   - 已填节点样式矩阵 mandatory 行（input/button 无 text-sm → 16px；button → 500）
   - lucide import 全表 → 非 EP 同名
4. 本页专有配置摘录：
   - 页头：React className / 图标盒 / 标题 text-* 
   - 表格：**DOM 族**（shadcn `ui/table` → 原生 `<table>`？）+ `table.tsx` th **40px** / td **8px** — 见 [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md) TDF-PRE
   - 标签：Badge variant / 内联 style / productConfig 字面量（逐条）
   - 状态：Badge variant 或 class（非 EP type 名）
5. 禁止套用：已确认未引用其他页的 *-data.ts 映射表
```

**未填 RST-PRE → 不得开始 template/script/style。**

---

## 页级配置 ≠ 全站映射（子账号教训）

| 场景 | React 真值位置 | 错误「自由发挥」 |
|------|----------------|------------------|
| 租户列表产品线 | `TenantList` 等：`Badge variant` default/secondary/outline | — |
| **子账号**产品线 | `SubAccountTableSection.tsx`：`productConfig` + **Lucide 图标** + `bg-primary/10` / `bg-success/10` / `bg-warning/10` | 套用租户列表 `productLineMap` → 仅一蓝两灰 |
| **子账号**状态「正常」 | `Badge variant="default"`（蓝底白字） | `el-tag type="success"` → 绿药丸 |
| 场景配置产品线 | `Badge variant="outline"` + **inline borderColor/color** | 套用租户列表 variant 表 |

**规程**：对当前 React Section 执行：

```bash
rg "productConfig|productLine|Badge|variant" <当前 Section.tsx>
```

摘录结果 **逐字** 落到 Vue；不得用「同项目别页」替代。

---

## convert 阶段（Stage 3）额外要求

- JSX → template：**DOM 子树顺序与嵌套** 与 React 一致（允许多一层 layout wrapper，须在 RST 留痕说明）。
- 无 Tailwind 时：**禁止** 保留无 CSS 的 utility class；须按 React **Computed 意图** 写 scoped Less（见 `convert_business_page_styles.md`）。
- mock 数据、列定义、工具栏按钮：**数量与文案** 与 React 源 **一致**。
- 批后：CPG-POST + **本页 RST 对照**（dev 打开**本路由**目视）。

---

## ui-parity 阶段（Stage 4）额外要求

- **同屏**打开 React 源 + Vue SFC + dev 本路由；改前先填 `*-l4-frame-table.md` 的「React 真值」列（类名 → px）。
- `UI_PARITY_BASELINE` / `semantic_color_parity.md` 的 **ProductLine 表仅为租户列表示例**；**每页**仍以该页 React Section 为准。
- 闭合 L4=✅ 前：框体表 + 交互清单 + **用户或 dev 目视本页**（禁止「待目视」即标 ✅）。

---

## 反模式（RST-x）

| ID | 自由发挥 | 后果 |
|----|----------|------|
| RST-1 | 未读 React 全文，凭 migrate-task 摘要写 Vue | 缺列/缺弹窗/布局塌 |
| RST-2 | 套用他页 `productLineMap` / SCP 简表 | 子账号标签色/图标全错 |
| RST-3 | `el-tag type` 代替 React Badge | 色相、药丸形态错误 |
| RST-4 | shadcn 源用 `el-table` + `:deep` 压字号，未对齐 `table.tsx` 盒模型 | 行高松散、双线感；**须 TDF**（换原生 table） |
| RST-5 | ui-parity 只扫 `ksp-global` 主色 | L3 ✅、L4 仍与 React 截图不符 |
| RST-8 | 两轮 `:deep(.el-table)` 后用户仍「差很多」却继续叠 CSS | 应 **结构返工**（TDF §4）；禁止第三轮假闭合 |
| RST-6 | 用 analyze 写的「无显著交互」跳过 ILP | Tab/导出/搜索未验 |
| RST-7 | 「build 通过」代替 React 对照 | 交付后用户一眼穿帮 |
| RST-9 | 只扫 className、忽略 `@layer base` 隐式继承；整页 14px 启发式 | 表单/按钮肉眼偏小（**DSST-1**）；见 [`dual_source_style_truth.md`](dual_source_style_truth.md) |

---

## 批后自检（RST-POST）

```
- [ ] 本页改动每处可在 RST-PRE 摘录或 React 行号追溯到依据
- [ ] 未引入他页独有映射（除非 React 该页也 import 同一常量）
- [ ] dev 打开本页路由与 React 截图同屏：页头/表/标签/状态至少目检通过
```

---

## 关联文档

| 阶段 | 文档 |
|------|------|
| convert | [`convert_parity_gates.md`](convert_parity_gates.md) CPG-PRE/POST + 本 RST |
| convert | [`dual_source_style_truth.md`](dual_source_style_truth.md) — **双源样式 / ITL 盲区** |
| convert | [`semantic_color_convert.md`](semantic_color_convert.md) — **页级**色须先 RST 摘录 |
| ui-parity | [`semantic_color_parity.md`](../references/ui-parity/global_shell_parity.md) SCP-9 |
| ui-parity | [`l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md) |
| 表格 DOM 族 | [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)（TDF / SubAccounts R7c） |
| 留痕样例 | `proj-context/convert/convert-notes/SubAccount-product-badge-page-diff.md` |
