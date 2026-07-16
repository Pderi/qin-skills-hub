# L4 双维闭合（Geometry + Family Stack）

> **根本问题**：阶段 4 把「像素对齐」窄化成 **几何层（G）**  alone，而 React↔Vue 视觉等价需要 **几何层 ∧ 族层（F）** 同时成立。  
> **典型事故**：`check:parity` / 框体表 / build 均通过，肉眼仍「差很多」——几何碰巧接近，**UI 原语栈**（图标库、表格 DOM、图表引擎、动效、日期控件族）已换栈。

---

## 1. 两层模型（闭合公式）

| 层 | 回答的问题 | 契约维度 | 通过假象 |
|----|------------|----------|----------|
| **G 几何层** | 占位多大、多远、多高？ | TCP、SPP、BCP、CHC 尺寸、LCP 定高 | 填了几行 px、Tailwind→px 查表 |
| **F 族层** | 用的**哪一类** UI 原语？ | ICM、TDF、CEP、MOP、CHC 族、ILP | EP 替代 shadcn/lucide，`:deep` 压样式 |

**L4=✅ 当且仅当**（AND，非 OR）：

```text
G 闭合  ∧  F 闭合  ∧  ILP 闭合
```

- **G 闭合**：`*-l4-frame-table.md` 关键框体 **须含 React Computed 与 Vue Computed 列**（[`g_layer_computed_closure.md`](g_layer_computed_closure.md) v4.25）；Δ≤2px（或书面 ⏸）；**禁止**仅 Tailwind class→px 填表即标 G✅（**L4-17**）。须在 **layout 路由**下采样。
- **F 闭合**：`*-component-stack.md` 中本页 React **命中的每一信号** 均有对应分册验收行 ✅。
- **ILP 闭合**：`*-interaction-checklist.md` 无 🔧。

**禁止**：G✅ 且 F 未扫/未闭合 → 标 L4=✅（反模式 **L4-13**）。

---

## 2. 族层检测（每页必做 · 先于改码）

读 React **页面入口 + 全部 Section 全文** 后，对 blob 做信号扫描（智能体或 `rg`）：

| 信号（React import / JSX） | 族维度 | 必读分册 | Vue 族错误示例 |
|---------------------------|--------|----------|----------------|
| `lucide-react` | **ICM** | `icon_library_parity.md` | `@element-plus/icons-vue` 装饰图标 |
| `@/components/ui/table`、`<Table` | **TDF** | `table_dom_family_parity.md` | `<el-table` + 仅 `:deep` |
| `echarts-for-react`、`ReactECharts` | **CEP** | `chart_engine_parity.md` | 静态 div/SVG 假图 |
| `framer-motion`、`motion.` | **MOP** | `global_shell_parity.md` | 删除 motion 后纯静态 DOM |
| `Popover` + `Calendar` / `react-day-picker` | **CHC 族 / DTP** | `visual_contracts_parity.md` + [`visual_contracts_parity.md`](visual_contracts_parity.md) | 裸 `el-date-picker` 默认 220px + prefix icon |
| `Button` from `ui/button`（shadcn） | **BCP 族** | `visual_contracts_parity.md` + **GLU** | 未读 React 尺寸套全局 40px |
| `@/components/ui/pagination`、`<Pagination` | **PGN** | `pagination_parity.md` | `el-pagination` + **`background`** |
| 页内 `font-normal` on `Badge` | **GLU/SCP** | `global_local_utility_parity.md` | 全局 `.ksp-badge` 600 未覆盖 |

**未命中**某信号 → 该维度写 **N/A**（须有依据：已 grep 无匹配），**禁止**跳过整张族栈表。

落盘：[`templates.md`](templates.md) → `ui-parity/<Page>-component-stack.md`。

---

## 3. 与 AUTOPARITY / `check:parity` 的关系

| 项 | 约定 |
|----|------|
| **脚本职责** | 从 **React blob 自动派生** 族规则（见 `ksp-parity-gate.mts` `deriveFamilyChecks`），**不**依赖页级堆砌 `forbidVuePatterns` |
| **登记册职责** | `reactDirs` / `vueDirs` / 页专属 RST 禁止项；**族规则以 React 源为准自动触发** |
| **通过含义** | `check:parity` = **F 层可机检子集** + 登记册结构项；**不能**替代 G 层框体表与 ILP |
| **诚实边界** | 截图 diff、复杂 LCP 比例 → **仅**标 `visualUncertain` 的 **G 层** 附加留痕；**不**豁免 F 层 |

---

## 4. `visualUncertain` 正确定义（P0）

| 含义 | 不是 |
|------|------|
| 几何层中脚本**无法静态证明**的项（双列外框等高、图表 viewport、壳层叠加） | 「这页难」→ 跳过 ICM/TDF/MOP |
| 须 `*-layout-contract.md` 或 L4 表 LCP 行 | 仅 `check:parity` 通过即可 L4=✅ |

族层（ICM/TDF/CEP/MOP）**无论**是否在 `visualUncertain` 列表，闭合前都必须 F✅。

---

## 5. 与「阶段 4 重心：像素」的关系

总控 [`ui_parity_phase4_pixel_focus.md`](../references/orchestrator/automated_parity_gate.md) 的 TCP/SPP **仍是 G 层主交付**；本节要求：

- **像素重心** ≠ 只做 G、忽略 F；
- **SCP/ICM 从 P2「不得替代 TCP」** 升级为：**F 未闭合不得 L4=✅**（与 G 并列必要条件）。

---

## 6. 反模式（通用）

| ID | 反模式 |
|----|--------|
| L4-13 | **仅几何层闭合**（框体表/build/check 通过）即标 L4=✅，无 `component-stack` 或族维度 🔧 |
| L4-14 | **Tailwind→px 查表** 作为 TCP 唯一手段，未处理**无 text-\* 继承 base** |
| L4-15 | 用 **页级 registry 长 forbid 列表** 代替「读 React → 派生族规则」 |
| L4-16 | **`visualUncertain`** 被当作跳过 F 层（ICM/TDF/MOP）的借口 |
| L4-17 | **G 层纸面闭合**（见 [`g_layer_computed_closure.md`](g_layer_computed_closure.md)） |
| L4-18 | 无 layout 壳下采样即标 G✅ |
| L4-19 | **分册命中即改**（PGN/TDF 未跑 PFG）；见 **SFO-1** |
| L4-20 | **F 未闭合只改 G**（pagination/colgroup 抛光）；见 **SFO-1** / **LFO** |

---

## 7. 单页 OPS 闭合顺序（推荐）

1. RST 读 React 全文  
2. **族栈扫描** → `component-stack.md`  
3. 按命中维度读分册 → 改 Vue（F 优先于 :deep 压 G）  
4. G 层框体表 + ILP  
5. `build` + `type-check` + `check:parity`（自动族检 + 登记册）  
6. GAP **L4=✅** 仅当 G∧F∧ILP  

---

## 维护

- 新增可机检族信号 → 同步 `ksp-parity-gate.mts` `deriveFamilyChecks` + 上表 §2  
- 调整 L4 闭合定义 → 同步 `l4_dual_layer_closure.md`、`ui_parity_phase4_pixel_focus.md`、`automated_parity_gate.md`


---

## [l4_dual_layer_closure.md]

# L4 像素级对齐执行规程（强制）

> 单页闭合前**必须**完成本规程；`npm run build` **不能**替代 L4。

## 0. 真值顺序（冲突时）

0. **[`react_source_strict_truth.md`](react_source_strict_truth.md)（RST）** — 先 RST-PRE 摘录本页；**禁止**套他页映射 / `el-tag type` 猜色（SCP-9/10）
1. React 源 `.tsx` 全文（`Page` + 全部 `*Section` / `*Modal`）
2. 同视口 DevTools **Computed**（字号/行高/padding/gap/宽高）
3. `UI_PARITY_BASELINE.md` 辅助表（与 React 矛盾 → 以 React 为准）
4. **禁止**：仅凭 Tailwind→px 查表、SCP 全站 ProductLine 简表、批后自述、build 通过

## 0.1 阶段 4 入口（先于单页）

1. **TCP foundation**：存在 `convert-notes/T-FOUNDATION-parity.md` 或 `ui-parity/TCP_GLOBAL_PASS.md` — 否则 **停止**，回退 convert foundation 批。  
2. **推荐顺序**：**G.20 全局** → **F.18 集成壳** → **业务页** L4（避免只改内页、侧栏字号仍错）。

## 0.2 族栈扫描（F 层 · v4.24 · 先于框体表）

1. 读 [`l4_dual_layer_closure.md`](l4_dual_layer_closure.md)  
2. 填 `ui-parity/<Page>-component-stack.md`（[`templates.md`](templates.md)）  
3. **F 未闭合** → 禁止标 L4=✅（即使 G 层 px 已对齐）

## 1. 同屏对照（每页必做）

| 步骤 | 动作 |
|------|------|
| 1.1 | React `npm run dev` 打开对应路由（如 `/dashboard`） |
| 1.2 | Vue `npm run dev` 打开 `/main/dashboard`（经 layout） |
| 1.3 | 浏览器宽度固定 **≥1280px**（对照 `lg:` 断点） |
| 1.4 | 记录至少 **6 个关键框体** Computed 值（见 §2；**其中 ≥4 项为间距 SPP**，见 [`visual_contracts_parity.md`](visual_contracts_parity.md)） |

## 2. 关键框体表（写入 `ui-parity/<Page>-l4-frame-table.md`）

> **可复制模板**：[`templates.md`](templates.md)  
> **convert 对照**：必读 `proj-context/convert/convert-notes/{TaskId}-tcp-spp.md`；**「convert 留痕值」列**填该文件 Computed 表，ui-parity 只填 **Vue 复测** 与 Δ。

| 框体 | React 真值 | convert 留痕值 | Vue Computed | Δpx | 债务来源 | 状态 |
|------|------------|----------------|--------------|-----|----------|------|
| 页面根 gap（SPP L1） | `gap-6` → 24px | | | | convert/EP/⏸ | |
| 区块 grid gap（SPP L2） | e.g. `gap-6` → 24px | | | | | |
| 统计卡 padding（SPP L3） | `p-6` → 24px | | | | | |
| 卡内纵向栈（SPP L3） | `space-y-2` → gap 8px | | | | | |
| 工具栏行 gap（SPP L4） | `gap-4` → 16px | | | | | |
| 页标题 h1（TCP） | `text-2xl` → 24px / 600 | | | | | |
| … | | | | | | |

**债务来源**：`convert` = 阶段 3 已闭合，本阶段复测；`EP` = 本阶段 `:deep`/`--el-*`；`⏸` = 书面豁免。

**通过**：未解释偏差均 ≤2px；否则 🔧 改码或 ⏸ 写明原因。

**表单页**：含 toolbar+input/select 时须追加 CHC 行（主按钮与 input/select 的 height、圆角；select 文字可见）— 见模板 §表单页附加行。

## 3. 组件栈差异处理

| React | Vue 允许做法 |
|-------|-------------|
| shadcn `Card` | `.ksp-shadcn-card`（见 `ksp-global.css`）或 `:deep` 对齐 border/shadow/padding |
| shadcn `Tabs` | 自定义 tab 条（grid 均分 + `text-xs`），**禁止**默认 `el-tabs` 视觉代替 |
| `echarts-for-react` | **`vue-echarts` + 同源 `option`**（见 `chart_engine_parity.md`） |
| `Button variant=outline size=sm` | `h-9`（36px）+ border + `text-sm`，对照 `DashboardHeader` |

## 4. 反模式（命中则 L4 不得 ✅）

| ID | 反模式 |
|----|--------|
| L4-1 | 手写 SVG/CSS 假图表代替 React ECharts/Recharts |
| L4-2 | 仅改全局 `ksp-global.css` 不逐组件对照 |
| L4-3 | `el-card shadow=never` 未补偿 shadcn `border shadow-sm` |
| L4-4 | 批后标「待目视」即声称闭合 |
| L4-5 | 结构一致 + mock 数据一致即标像素对齐 |
| L4-6 | 仅 CPG 色清扫 / `#8b5cf6` 替换即标 L4 ✅ |
| L4-7 | Tab 页只验默认 Tab（如只开 `live_monitor`） |
| L4-8 | `INTERACTION_ANALYSIS` 写「无交互」未重读 React Section 全文 |
| L4-9 | 未读本页 React，套用他页 `productLineMap` / SCP 简表 / `el-tag type`（RST-2、SCP-9） |
| L4-10 | 仅 TCP/色值、**SPP 四行未填**或 gap/padding Computed 未对照（SPP-1） |
| L4-11 | shadcn 源仍 `el-table`，仅靠 `:deep` 压样式；L4 未填 **th 40px / td 8px**（TDF-3） |
| L4-12 | 用户已反馈「差很多」仍继续叠 deep、未 **换原生 table**（RST-8 / TDF §4） |
| L4-13 | **仅 G 几何层闭合**（框体表/build/check 通过），**F 族层**未扫或未 ✅（`l4_dual_layer_closure.md`） |
| L4-14 | TCP 仅 **Tailwind→px 查表**，未处理 **无 text-\* 继承 base**（`visual_contracts_parity.md` §2-A） |
| L4-15 | 用 **页级 registry 长 forbid 列表** 代替「读 React → 自动派生族规则」 |
| L4-16 | **`visualUncertain`** 被当作跳过 F 层（ICM/TDF/MOP）的借口 |
| L4-17 | **G 层纸面闭合**：框体表无 React/Vue **Computed** 实测，仅 class→px 标 Δ=0（[`g_layer_computed_closure.md`](g_layer_computed_closure.md)） |
| L4-18 | 无 **layout 壳**（/main/*）上下文采样却标整页 G✅ |
| L4-17 | **G 层纸面闭合**：框体表无 **React/Vue Computed** 实测，仅 class→px 标 Δ=0（[`g_layer_computed_closure.md`](g_layer_computed_closure.md)） |
| L4-18 | 无 **layout 壳**上下文采样却标整页 G✅ |

## 5. 单页闭合清单

- [ ] RST-PRE 或 `<Page>-rst-diff.md` 已填（[`react_source_strict_truth.md`](react_source_strict_truth.md)）
- [ ] `<Page>-component-stack.md` 已填，F 层命中项均为 ✅（[`l4_dual_layer_closure.md`](l4_dual_layer_closure.md)）
- [ ] `<Page>-l4-frame-table.md` 已填且 Δ≤2px 或 ⏸（含 **SPP 四行**；**含表则 TDF 两行**：th 40px、td 8px + DOM 族）
- [ ] 改间距前已读 [`visual_contracts_parity.md`](visual_contracts_parity.md)（与 TCP/LCP 同页）
- [ ] `<Page>-interaction-checklist.md` 已填且交互项无 🔧（见 [`interaction_logic_parity.md`](interaction_logic_parity.md)）
- [ ] Tab/多 Section 页：`<Page>-section-stack.md` 存在，**每个 Tab** 已单独验收（见 [`multi_section_page_parity.md`](multi_section_page_parity.md)）
- [ ] `UI_REACT_PARITY_GAP.md` 该页 **L4=✅**
- [ ] 图表页已对照 `chart_engine_parity.md`（`vue-echarts` + tooltip 可触发）
- [ ] `npm run build` 通过
