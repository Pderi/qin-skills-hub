# G 层 Computed 闭合（Geometry Computed Closure · GCC）

> **v4.25 权威分册** — 解决「F 层 ✅、`check:parity` ✅，肉眼仍觉边距不对」的**根本逻辑**。  
> **与 F 层关系**：F 管**原语栈**（Lucide/table/ECharts）；G 管**盒模型 computed**。**L4=✅ 须 G∧F∧ILP**，且 G 闭合**不能**仅用 Tailwind class→px 推导。

---

## 1. 三层真值（优先级）

| 优先级 | 真值 | 用途 | 禁止当作闭合 |
|:------:|------|------|--------------|
| **1** | 浏览器 **Computed**（React vs Vue 同视口） | G 层 L4 框体表 **React Computed / Vue Computed / Δ** | — |
| **2** | React 源码 `className` / `style` | 摘录、定位采样节点 | 单独填表即标 ✅ |
| **3** | `UI_PARITY_BASELINE` / convert-notes | 辅助、债务追溯 | 与 React 矛盾时以 React 为准 |

**闭合公式（G 层）**：

```text
G✅ ⇔ 每页 l4-frame-table 中 SPP 四行 + TCP≥2 行
      均含 React Computed 与 Vue Computed，且未解释 Δ≤2px
      且在 layout 路由（/main/*）下采样
```

---

## 2. 为何 class→px 会「纸面闭合」（根因矩阵）

| ID | 根因 | 现象 | 修复方向 |
|----|------|------|----------|
| **GCC-A** | **DOM 层级不同** | 同为 24px，加在 CardContent vs `el-card__body` vs 外层 wrapper，视觉留白不同 | 对照 React 节点路径，改**同一语义层** |
| **GCC-B** | **space-y vs gap** | 表写 8px，EP 子项自带 margin 叠加 | 父级 `display:flex; flex-direction:column; gap:Npx`，清零 EP 多余 margin |
| **GCC-C** | **EP 默认盒** | `el-card__body` 20px、`el-form-item` 18px bottom | `:deep` 或换 `ksp-shadcn-card`；父级 gap 替代 form-item margin |
| **GCC-D** | **壳层叠加** | 单页 SFC 正确，layout 主区 padding + 页根 padding 双计 | **必须在 /main/* 下采样** |
| **GCC-E** | **border-box** | 1px border 使 content box 比「padding 24」少 2px | 对照 **content-box padding**，不是仅 outer height |
| **GCC-F** | **TCP 未绑 SPP** | 字号/行高变了，同样 gap 看起来松紧不对 | 同批验收 TCP+SPP+CHC |
| **GCC-G** | **EP 日期编辑器默认宽** | React `Button w-[140px]`，Vue `el-date-picker` 仍 **220px**；L4 只写 140px 未 Computed | [`visual_contracts_parity.md`](visual_contracts_parity.md)：变量 + 选择器 + **width Computed** |
| **GCC-H** | **全局工具类 vs 页级覆盖（GLU）** | React 单钮 **36px** / Badge **font-normal**，Vue 套 `.ksp-action-btns` **40px** / `.ksp-badge` **600** | [`global_local_utility_parity.md`](global_local_utility_parity.md)；L4 测 **height + font-weight** |
| **GCC-I** | **EP 默认能力 React 无** | `clearable` 占宽、`el-pagination background` 灰底 | 去 prop；PGN **`.ksp-pagination-ghost`**；L4 测 **background-color** |

---

## 3. 强制采样点（每页 ≥4 · SPP-POST）

在 **layout 路由、视口 ≥1280px** 下，对下列节点各读一次 Computed（`gap` / `padding-*` / 必要时 `margin-*`）：

| # | 采样点 | SPP 层 | React 选择器提示 |
|---|--------|--------|------------------|
| 1 | 页面根纵向栈 | L1 | 页面最外层 `flex flex-col gap-*` |
| 2 | 首屏主卡 content padding | L3 | `CardContent` / `p-6` 区 |
| 3 | 首块内纵向栈 | L3 | `space-y-*` 或 `flex flex-col gap-*` |
| 4 | 工具栏/筛选行 或 第二区块 grid gap | L2/L4 | `gap-3`/`gap-4` 行 |

列表页 **另加 TDF 两行**（th height、td padding）。  
图表页 **另加 LCP 行**（chart 容器 height）— 可标 `visualUncertain` 但须留痕。

**落盘**：写入 `ui-parity/<Page>-l4-frame-table.md` 的 **React Computed | Vue Computed | Δpx** 列（见 [`templates.md`](templates.md) v4.25）。

---

## 4. 包装债务优先级（G 层返工顺序）

按 **EP 包装层数量** 排序，而非路由字母序：

| 优先级 | 页面特征 | 典型 GCC 根因 |
|:------:|----------|---------------|
| **P0** | 多 `el-card` / `el-dialog` 包 shadcn Card | GCC-A、GCC-C |
| **P1** | 工具栏 + 表单 + 表（TenantList、OperationLogs） | GCC-B、GCC-F |
| **P2** | 已 `ksp-shadcn-card` + 原生 table | 边际修正 |
| **P3** | 图表/dashboard（LCP 为主） | GCC-E + LCP 分册 |

---

## 5. 与 AUTOPARITY / `check:parity` 的分工

| 工具 | 管什么 | 不管什么 |
|------|--------|----------|
| `check:parity` | F 层可机检子集 + 登记册 RST | gap/padding computed |
| `l4-frame-table` + GCC | G 层 SPP/TCP computed | — |
| dev 目视 / 截图 diff | LCP 比例、主观松紧 | 不可替代 F 层 |

**禁止**：`check:parity` 通过 → 跳过 GCC 采样即标 G✅（反模式 **L4-17**）。

---

## 6. 反模式 L4-17（G 层纸面闭合）

| ID | 反模式 |
|----|--------|
| **L4-17** | L4 框体表 **无 React Computed / Vue Computed 列**，或列内仅写 `gap-6→24px` 却标 Δ=0 |
| **L4-18** | 在 **无 layout 壳** 或 iframe 孤立预览下采样，却声称整页 G✅ |
| **L4-19** | 只改 margin 单点「凑视觉」，未对照 React **三层节奏 L1/L2/L3** |
| **L4-20** | React `Popover+Button` 日期触发，Vue `el-date-picker` 未做 **DTP**（220px 默认宽 / 框内 prefix icon）仍标 G✅ |

---

## 7. 单页 GCC 工作流（ui-parity 内 · 推荐）

1. F 层：`component-stack` + `check:parity`（若未 ✅ 先修 F）  
2. **GCC-PRE**：读 React 全文，标 L1/L2/L3 容器与 class（SPP-PRE）  
3. **GCC-SAMPLE**：layout 路由下 DevTools 采 React + Vue 各 ≥4 点  
4. **GCC-FIX**：按 GCC-A～F 改 Vue（优先结构/包装，再 :deep）  
5. **GCC-POST**：更新 l4-frame-table Computed 列；Δ≤2px 或 ⏸ 书面原因  
6. ILP checklist；GAP L4=✅ 仅当 G∧F∧ILP  

---

## 8. 与 convert 阶段分工

| 阶段 | G 层职责 |
|------|----------|
| **convert** | 结构 + SPP/TCP **class 落盘** + `convert-notes/{TaskId}-tcp-spp.md` |
| **ui-parity GCC** | **Computed 复测** + EP 包装补偿 + 集成壳上下文 |

convert-notes 的「留痕值」≠ G 闭合；ui-parity 必须 **Vue Computed 复测**。

---

## 维护

- 调整 G 闭合定义 → 同步 `l4_dual_layer_closure.md` §1、`l4_dual_layer_closure.md`、`ksp-ui-react-parity/SKILL.md` v4.25+、`automated_parity_gate.md`
