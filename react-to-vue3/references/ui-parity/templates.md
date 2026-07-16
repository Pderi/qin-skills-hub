# UI Parity Templates（落盘模板合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [templates.md]

# 组件族栈扫描表 — `<Page>-component-stack.md`

> 每页 ui-parity **闭合前必填**（与 `l4-frame-table`、`interaction-checklist` 并列）。权威说明：[`l4_dual_layer_closure.md`](l4_dual_layer_closure.md)。

## 元信息

| 字段 | 值 |
|------|-----|
| PageKey | |
| React 入口 | |
| Vue 目录 | |
| 扫描时间 | |

## 族判定（PFG · SFO 必填）

| 字段 | 值 |
|------|-----|
| 族 | A（antd 表内） / B（shadcn 底栏分页） / C（无表） |
| React 信号 | （粘贴 import 一行） |
| 本包 F 层目标 | |
| 本包 **禁止** | （如「仅改 pagination background」） |

## 族栈（F 层）

| 信号 | 命中？ | 必读分册 | Vue 现状（一句话） | F 状态 |
|------|:------:|----------|-------------------|:------:|
| `lucide-react` | ⬜ | ICM | | ⬜ |
| shadcn `ui/table` | ⬜ | TDF | | ⬜ |
| ECharts | ⬜ | CEP | | ⬜ |
| `framer-motion` | ⬜ | MOP | | ⬜ |
| Popover/Calendar 日期族 | ⬜ | CHC 族 | | ⬜ |
| shadcn `Button` 工具栏 | ⬜ | BCP + GLU | | ⬜ |
| shadcn `ui/pagination`（**仅族 B**） | ⬜ | PGN | | ⬜ |
| antd `Table` + `pagination`（**族 A**） | ⬜ | TDF + 表底集成 | | ⬜ |
| 页内 Badge `font-normal` 等 | ⬜ | GLU + SCP | | ⬜ |

**F 闭合**：上表所有「命中=是」的行均为 ✅；命中=否 须注明 grep 依据。

## 几何层（G 层摘要 · 指向框体表）

| 项 | 状态 |
|----|:----:|
| `*-l4-frame-table.md` TCP+SPP 已填 | ⬜ |
| 继承链：无 `text-*` 节点已测 Computed | ⬜ |
| LCP 行（若 ECharts/双列图） | ⬜ / N/A |

## 闭合判定

- [ ] **F ∧ G ∧ ILP** 均已 ✅ → 允许 GAP **L4=✅**
- [ ] `npm run check:parity -- --page <PageKey>` 通过（族规则由 React 自动派生 + 登记册）

---

## [templates.md]

# L4 框体表 — `{PageName}`

> **路径**：`{targetPath}/proj-context/ui-parity/{PageName}-l4-frame-table.md`  
> **规程**：[`l4_dual_layer_closure.md`](l4_dual_layer_closure.md)  
> **convert 对照**：`proj-context/convert/convert-notes/{TaskId}-tcp-spp.md`（P1 页批）

---

## 元数据

| 字段 | 值 |
|------|-----|
| Page | `{PageName}` |
| React 路由 | |
| Vue 路由（layout 下） | `/main/...` |
| convert taskId | |
| convert-notes | `.../{TaskId}-tcp-spp.md` |

**入口门禁**：无 `T-FOUNDATION-parity.md`（或 `TCP_GLOBAL_PASS.md`）→ **不得**标本页 L4=✅。

---

## 关键框体表（≥6 行：SPP 四行 + TCP ≥2 行）

| 框体 | React 真值（class） | React Computed | convert 留痕值 | Vue Computed | Δpx | 债务来源 | 状态 |
|------|---------------------|----------------|----------------|--------------|-----|----------|------|
| 页面根 gap（SPP L1） | e.g. `gap-6` | **必填 px** | | **必填 px** | | convert / EP / ⏸ | |
| 区块 grid gap（SPP L2） | | | | | | |
| 统计/卡片 padding（SPP L3） | e.g. `p-6` → 24px | | | | | |
| 卡内纵向栈（SPP L3） | e.g. `space-y-2` → 8px | | | | | |
| 工具栏行 gap（SPP L4） | e.g. `gap-4` → 16px | | | | | |
| 页标题 h1（TCP） | e.g. `text-2xl` | | | | | |
| 统计大数（TCP） | | | | | | |

**列表页（React 含 `ui/table` 时必填 · TDF）**：

| 框体 | React 真值 | convert 留痕 | Vue Computed | Δpx | 债务来源 | 状态 |
|------|------------|--------------|--------------|-----|----------|------|
| 表头 th 行高（TDF） | `TableHead h-10` → **40px** | | | | EP/native | |
| 表头 th 字重（TDF §2.2） | 裸 th 无 font-normal → **700**；TableHead → **500** | `data-table.css` / Computed | | | native | |
| 单元格 td padding（TDF） | `TableCell p-2` → **8px** | | | | EP `.cell` / native | |
| 表 DOM 族 | shadcn `<table>` | native / el-table | | | convert / ui-parity | |

见 [`table_dom_family_parity.md`](table_dom_family_parity.md)。**el-table 源且目视差 → 须换 native 后再标 ✅**。

**列表页（React 含 `ui/pagination` 时必填 · PGN · v4.27）**：

| 框体 | React Computed | Vue Computed | Δpx | 状态 |
|------|----------------|--------------|-----|------|
| 页码钮 32×32 | height/width **32px** | `.ksp-pagination-ghost` **32px** | | |
| 非激活 background | **transparent** | li **transparent** | | |

见 [`pagination_parity.md`](pagination_parity.md)。**禁止** `el-pagination background`。

**GLU 页（套 `.ksp-*` 前必填 · v4.27）**：

| 框体 | React Computed | Vue Computed | Δpx | 状态 |
|------|----------------|--------------|-----|------|
| 单钮 height | **36px**（default）或 **40px**（双钮） | `.ksp-btn-default-sm` / `.ksp-action-btns` | | |
| Badge font-weight | 页内 **400/600** | `.ksp-badge--normal` 或默认 | | |

见 [`global_local_utility_parity.md`](global_local_utility_parity.md)。

**v4.25**：**React Computed 列必填**（DevTools 实测，非 class→px 推导）；采样须在 **layout 路由**下。见 [`g_layer_computed_closure.md`](g_layer_computed_closure.md)。

**通过**：未解释偏差均 ≤2px；否则 🔧 改码或 ⏸ 写明原因。

**债务来源**：`convert` = 阶段 3 已闭合须复测；`EP` = 本阶段 `:deep`/`--el-*`；`⏸` = 书面豁免。

---

## 表单页附加行（含 toolbar + input/select 时必填 · CHC）

| 框体 | React 真值 | convert 留痕 | Vue Computed | Δpx | 状态 |
|------|------------|--------------|--------------|-----|------|
| 主按钮 height / border-radius | e.g. h-10 / 8px | | 40px / 8px | | |
| el-input height | | | | | |
| el-select height + 占位/选中文字可见 | | | | | |

**Popover+Button 日期触发（DTP · v4.26）** — React `Button w-[140px] h-9` 无框内 icon 时必填：

| 框体 | React Computed | Vue Computed | Δpx | 状态 |
|------|----------------|--------------|-----|------|
| 日期触发器 width | **140px** | `.ksp-date-trigger-sm` **140px** | | |
| 日期触发器 height | **36px** | wrapper **36px** | | |

见 [`visual_contracts_parity.md`](visual_contracts_parity.md)。

---

## 闭合勾

- [ ] convert-notes 已读；未改码项仅复测 Δ
- [ ] SPP 四行已填且 Computed 对照
- [ ] TCP 关键节点已对照
- [ ] `npm run build` 通过
- [ ] dev 目视（含 Tab 页逐 Tab）
- [ ] `UI_REACT_PARITY_GAP.md` 该页 **L4=✅**

---

## [templates.md]

# {PageKey} — 交互清单（RIP / ILP）

> **生成**：OPS 包开头 RST-ILP-PRE（`react_interaction_inventory_protocol.md` §3）  
> **自证**：OPS 包结尾 AV-ILP → 同步 `Agent验证` / `证据` + `ilp-verify-report.md`  
> **v1.9**：AUTOPARITY 下 **Agent 默认闭合 L-ILP**；`用户确认` 仅 T3 uncertain 或人工模式

- reactSource: `{react-code/client/src/pages/{PageDir}/}`
- vueTarget: `{vue-code/src/views/...}`
- generatedAt: {ISO8601}
- ripStatus: draft | ilp-agent-confirmed | shell-confirmed | ilp-confirmed | page-passed

## 主页面（layer: shell）

| ID | layer | React 触发 | React 源 | 预期行为 | Vue 路径 | tier | Agent验证 | 证据 | 用户确认 |
|----|-------|------------|----------|----------|----------|------|-----------|------|----------|
| ILP-S01 | shell | 搜索框 | | 过滤名称/代码/… | | T1+T2 | — | | — |
| ILP-S02 | shell | 筛选·{标签} | | 多选 popover | | T2 | — | | — |
| ILP-S03 | shell | 查询 / 重置 | | 重置分页与筛选 | | T2 | — | | — |
| ILP-S04 | shell | 主表分页 | | 共 N 条、换页、改 pageSize | | T2 | — | | — |
| ILP-S05 | shell | 新增 | | 打开 Modal add | | T1 | — | | — |
| ILP-S06 | shell | 导出 | | 下载/提示（源无 handler 则记「源无」） | | T1 | — | | — |

## 行操作 → 次级面（layer: modal / drawer）

| ID | layer | React 触发 | React 源 | 预期行为 | Vue 路径 | tier | Agent验证 | 证据 | 用户确认 |
|----|-------|------------|----------|----------|----------|------|-----------|------|----------|
| ILP-01 | modal | 操作列·详情 | | 打开 Detail | | T1 | — | | — |
| ILP-02 | modal | 操作列·关联 | | 打开 RelationModal + 内表 | | T1+T3 | — | | — |
| ILP-03 | drawer | 历史变动 | | 打开 VersionDrawer | | T1 | — | | — |

## 嵌套路径（layer: nested）

| ID | layer | React 触发 | React 源 | 预期行为 | Vue 路径 | tier | Agent验证 | 证据 | 用户确认 |
|----|-------|------------|----------|----------|----------|------|-----------|------|----------|
| ILP-N01 | nested | 关联弹窗·查看详情 | | TableStructDetail | | T1+T3 | — | | — |

## 确认记录

| 日期 | 闭合方 | 闭合层 | 备注 |
|------|--------|--------|------|
| | Agent AV-ILP / 用户 | L-ILP / L-Page | |

---

## [templates.md]

# {PageKey} — AV-ILP 验证报告

> Agent 在 OPS 改码后生成（`react_interaction_inventory_protocol.md` §2.4）  
> 与 `interaction-checklist.md` 同行 ID 对齐

- pageKey: `{PageKey}`
- generatedAt: {ISO8601}
- autoparity: true | false
- checkParity: pass | fail | skip
- summary: **{pass}/{total}** ☑ AV · **{uncertain}** ⏸ · **{fail}** ❌

## 逐行验证

| ID | tier | Agent验证 | 证据（摘要） |
|----|------|-----------|--------------|
| ILP-S01 | T1 | ☑ AV | react:… → vue:… |
| ILP-04 | T3 | ⏸ uncertain | HFSS：Modal 内表需目视 |

## uncertain 项（仅 k>0 时填）

| ID | 原因 | 建议抽检动作 |
|----|------|--------------|
| | | |

## 闭合判定

- [ ] 无 ❌
- [ ] uncertain = 0 **或** 用户已确认 uncertain 行
- [ ] `check:parity` 通过（AUTOPARITY）
- ripStatus 目标：`ilp-agent-confirmed` → `page-passed`（AUTOPARITY）

## 确认记录

| 日期 | 闭合方 | 备注 |
|------|--------|------|
| | Agent AV-ILP | |

