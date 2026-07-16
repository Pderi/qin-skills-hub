# 表格 DOM 族对齐（Table DOM Family Parity, TDF）

> **P0 · convert 与 ui-parity 共用**  
> **教训来源**：子账号 `SubAccounts` — React shadcn `<Table>` vs Vue `el-table` + `:deep` 压样式，多轮目视仍「差很多」；**R7c** 改为原生 `<table>` 后闭合。  
> **与 TCP/SPP**：TDF 管 **盒模型与 DOM 层级**；TCP/SPP 管字号与 gap。**禁止** 只改 `font-size` 不判 DOM 族。

---

## 1. 决策树（写码前 30 秒）

```
React 当前 Section 的表格
├─ import { Table, TableHead, TableCell, ... } from '@/components/ui/table'
│   └─ **DOM 族 = shadcn 原生 table**（见 §2）
│       ├─ convert：优先原生 `<table>` + scoped Less（对齐 `table.tsx`）
│       └─ ui-parity：若已是 `el-table` 且目视差 → **结构返工**（换原生 table），禁止第三轮仅 `:deep`
├─ import { Table } from '@lark-apaas/client-toolkit/antd-table' 或 antd Table
│   └─ **DOM 族 = antd 表格**（见 §2.1）
│       ├─ convert：**优先原生 `<table>`** + `colgroup`/`min-width` 撑满；**禁止**默认 `el-table` + `fixed="right"`
│       └─ 列宽以 React `columns[].width` 为真值；容器须 `width:100%`
├─ Ant Design Table / MUI DataGrid / 自定义 div+grid 表
│   └─ 按该库 DOM 族对照，**禁止** 默认 `el-table` 顶替
└─ 无表格（卡片列表等）
    └─ 不适用 TDF
```

**rg 摘录（RST-PRE 必填）**：

```bash
rg "from '@/components/ui/table'|<Table|antd-table|client-toolkit/antd-table" <Section.tsx>
```

### 2.1 antd Table 真值（元数据页常见）

| 机制 | React antd | Vue 错误默认 | 正确 |
|------|------------|--------------|------|
| 列宽 | `columns[].width` 固定 + 表撑满容器 | 全 `width` 列相加 < 容器 → 右侧留白 | `table-layout:fixed` + `width:100%` + 一列 `min-width` 吸收余量 |
| 固定列 | `fixed:'right'` 贴容器右缘 | EP `fixed` 在窄表时右侧留空 | 宽屏优先 **不用** `fixed`；或 native table + 右对齐列 |
| 表头/行高 | antd 紧凑默认 | EP 双层 `.cell` padding | 原生 `th/td` 单 padding |

---

## 2. shadcn Table 真值（`components/ui/table.tsx`）

| 节点 | React class | 度量 px | Vue 落盘要点 |
|------|-------------|---------|--------------|
| 外层 | `rounded-md border bg-card` | 8px 圆角、1px 边、白底 | `.xxx-table-wrap` 单壳 |
| `Table` | `w-full caption-bottom text-sm` | 14px 表体 | `<table class="...">` |
| `TableHead` | `h-10` + 继承 `px-2` | **th 高 40px**、水平 **8px** | `th { height:40px; padding:0 8px }` |
| `TableCell` | `p-2` | **td padding 8px** | `td { padding:8px }`，**无** EP `.cell` 双层 |
| `TableRow`（头） | `bg-muted/50` | 灰底 ~ `hsl(220,14%,96%)` | `thead tr` 背景 |
| `TableRow`（体） | `border-b` + `hover:bg-muted/30` | 1px 底边 + hover 浅灰 | `tbody tr` border + `:hover` |

**列宽**：React 常写 `TableHead className="w-[180px]"` → Vue `th`/`td` **同宽** 或 `colgroup`，勿仅靠 `el-table-column width` 猜。

### 2.2 裸 `<table>` + utility（无 `ui/table` 组件 · P0）

> **教训**：合规绩效考核 — React 业务页直接用 `<th className="text-sm text-gray-700">`，**未** import `TableHead`；肉眼表头加粗来自 **UA `<th>` 默认 bold**，非 className。

| 判定 | React 证据 | 有效字重 | Vue 落盘 |
|------|------------|----------|----------|
| 裸 th | `text-sm` **无** `font-normal`/`font-medium` | **700** | 全局 `data-table.css`：`thead th { font-weight:700 }` |
| 显式 normal | `font-normal` 或 `font-medium` | 400 / 500 | 按 utility 写 |
| shadcn TableHead | `font-medium` in `table.tsx` | **500** | 勿与裸 th 700 混用 |

**CPG-J / init**：

- init 生成 `src/assets/data-table.css` + `main.ts` 引入
- P1 页 `.data-table` **禁止** scoped `thead th { font-weight:400 }`
- `tdf-ok` / `typography-page-ok` 须 DevTools：**th Computed font-weight = 700**（裸 th 源）

**TDF-PRE 追加行**（裸 table 时）：

```
- [ ] React 表为裸 <th> 还是 <TableHead>？____
- [ ] 源 th 是否含 font-normal？是→400 / 否→700
```

---

## 3. 为何 `el-table` + `:deep` 上限低（机制）

| EP 结构 | React shadcn | 后果 |
|---------|--------------|------|
| `th.el-table__cell` → 内层 `.cell` | 直接 `th`/`td` | 双层 padding，行高 **松散** |
| 默认竖线网格、`border` 模式 | 仅 `border-b` 横线 | 双线感、观感「粗一档」 |
| `fixed` 操作列 | 普通 `td text-right` | 列宽、对齐与 React 不一致 |
| 表头/表体分离滚动容器 | 单表 `overflow-x:auto` 外壳 | 阴影、圆角裁切异常 |

**结论**：TCP（14px）与 SPP（8px）写在 `:deep(.el-table__cell)` 上，**仍可能** 与用户目视「差很多」——根因是 **DOM 族错误**，不是数值抄错。

---

## 4. 升级路径（ui-parity / OPS 强制）

| 轮次 | 允许 | 禁止 |
|------|------|------|
| 第 1 轮 | 原生 table 或 EP + 记录 TDF-PRE「族=shadcn→选 native」 | 未读 `table.tsx` 即 `el-table` |
| 第 2 轮 | 调整 th/td px、hover、列宽 | 再加 20 条 `:deep` 仍标 L4 ✅ |
| **用户反馈「差很多」或第 2 轮无效** | **整表换原生 `<table>`**（SubAccounts R7c） | 第三轮继续 deep 堆叠 |
| 闭合 L4 | 框体表含 **表头 40px + td 8px** 行且用户目视 | 仅 `structure-ok` |

---

## 5. TDF-PRE / TDF-POST（每表一节）

```
TDF-PRE:
- React 表格族：shadcn ui/table | 其他：____
- Vue 计划：native <table> | el-table（须写明豁免原因）
- 表头行高目标：40px（h-10）  单元格 padding：8px（p-2）

TDF-POST:
- [ ] 无仅靠 :deep 闭合（若 shadcn 源且 el-table → 须已换 native 或书面豁免）
- [ ] L4 框体表含「表头 th 40px」「td padding 8px」两行（shadcn）；**裸 th 源**另含「th font-weight 700 vs td 400」
- [ ] dev 本路由目视：行松紧与 React 同屏可接受
- [ ] 裸 th 源：DevTools th Computed font-weight = 700（禁止 scoped 400 覆盖）
```

---

## 6. 与 BCP 联动（页内主按钮）

React 该页 `Button` **default** 常为 `min-h-9`（**36px**）+ `rounded-md`（**6px**），与全站 `.ksp-action-btns`（40px/8px）**可不同**。

| 场景 | 做法 |
|------|------|
| 子账号「新建子账号」 | 页内 **原生 `<button>`** 或 scoped 覆盖 **36×6**，勿套全局 40px |
| 租户列表工具栏双钮 | `.ksp-action-btns` 40px 若 React 两钮同为 `py-2 rounded-lg` |

见 [`visual_contracts_parity.md`](visual_contracts_parity.md) §页级几何例外。

---

## 7. 反模式（TDF-x）

| ID | 反模式 | 后果 |
|----|--------|------|
| TDF-1 | shadcn 源用 `el-table` 且未 TDF-PRE | 行高/网格长期偏差 |
| TDF-2 | 只改表内 `font-size:14px` 即标 spacing-page-ok | SPP 假闭合 |
| TDF-3 | L4 未填 th 40px / td 8px 即 ✅ | 与用户目视矛盾 |
| TDF-4 | 用租户列表 40px 钮对比子账号 36px 钮 | 误判「按钮仍差」 |
| TDF-5 | Vue 整页截图 vs React 白卡裁切未说明 F.18 | 误判「表格仍差」 |
| TDF-6 | 页级已 tdf-ok，Modal 内 `AntdTable` 用通用 table 样式 | **IST-PFG**（见 HFSS） |
| TDF-7 | 裸 `<th>` text-sm → Vue `thead th { font-weight:400 }` | 全站表头不加黑；与 td 无法区分 | §2.2；`data-table.css`；DSST-7 |

---

## 7.1 Modal / Drawer 内表格（HFSS · P0）

React 常在 **shadcn Dialog 壳** 内嵌 **AntdTable**（如 `FieldTypeRelationModal`）。**禁止**因「弹窗是壳」而跳过 TDF。

| 步骤 | 要求 |
|------|------|
| 1 | 打开 **Modal 源文件**，非仅 page 入口 |
| 2 | 对 Modal 内 `Table` import 单独跑 TDF 决策树 → **IST-PFG** |
| 3 | Vue 内表须用该族令牌（antd：`#fafafa` th、52px、`共 N 条` 分页） |
| 4 | `ist-ok` 须含本节点 **tdf-ok** |

分册：[`heterogeneous_subtree_family_parity.md`](heterogeneous_subtree_family_parity.md)。

---

## 8. 关联文档

| 阶段 | 文档 |
|------|------|
| RST | [`react_source_strict_truth.md`](react_source_strict_truth.md) RST-4、RST-8 |
| convert | [`convert_parity_gates.md`](../../references/convert/convert_parity_gates.md) **CPG-J** |
| L4 | [`templates.md`](templates.md) §列表页表格附加行 |
| OPS | [`ui_parity_one_page_pack.md`](ui_parity_one_page_pack.md) §TDF 升级 |
| 全局 | [`global_shell_parity.md`](global_shell_parity.md) 反模式 8 |
| 留痕样例 | `proj-context/ui-parity/SubAccount-l4-frame-table.md`（R7c） |
