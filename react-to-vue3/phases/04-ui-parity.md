> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 04 — UI Parity（像素与交互对齐）

> **v4.36 变更摘要（UPG · 阶段 4 用户引导）**：解决「按页对齐时用户不知要不要回复、还剩几页」。**必读 [`ui_parity_user_guide.md`](../references/ui-parity/ui_parity_user_guide.md)（UPG）**：① 进入阶段 4 发 **开场白** + 生成 `UI_PARITY_PAGE_QUEUE.md`；② 每页 OPS **首屏** 贴 **👤 本轮你需要做什么**（N/Total、A/B/C、3 条目视项）；③ AUTOPARITY 默认 **A 无需回复**；④ 反模式 UPG-1～5。
>
> **v4.35 变更摘要（SSS · 间距壳层体系）**：固化「侧栏/页头留白宽↔紧摆动」根因对策。**必读 [`spacing_shell_system.md`](../references/shared/spacing_shell_system.md)（SSS）**：① analyze 产出 `SPACING_TOKEN_MAP.md`；② init 全局 `page-layout.css`；③ P1 页 **禁止** scoped 重复页壳 padding；④ **G.20-SHELL** 包：Layout + 页头 **Computed 框高** ±2px 后才可标 `spacing-page-ok`；⑤ 用户反馈偏宽时 **先 margin/lh 再 padding**，禁止无对账全局 16px。反模式 **SSS-1～6**。
>
> **v4.34 变更摘要（DSST · 双源样式真值）**：OPS **G 层改 CSS 前**须 Read [`dual_source_style_truth.md`](../references/shared/dual_source_style_truth.md) 并填 **§5 节点矩阵**（尤其 input/button 无 React text-sm → **16px/500**）；禁止 EP-default 启发式；convert 未留 DSST 矩阵的页 **ui-parity 须补矩阵再改样式**。  
> **v4.33 变更摘要（RIP v1.9 · AV-ILP）**：**Agent 默认自证 ILP**，用户确认降级为 T3 uncertain 抽检或 `KSP_AUTOPARITY=0` 全量确认。**必读 [`react_interaction_inventory_protocol.md`](../references/ui-parity/react_interaction_inventory_protocol.md) v1.9**：① OPS 后必跑 **AV-ILP**（T1 迹线 / T2 行为 / T3 HFSS）并写 **`ilp-verify-report.md`**；② AUTOPARITY 下 **无需**用户「交互清单确认」即可标页级 passed（uncertain=0）；③ 反模式 **RIP-5**（无证据标 ☑）；④ 与 [`automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md) 对齐。
>
> **v4.32 变更摘要（RIP · 交互分层确认）**：用户要求 **主表确认与交互逻辑确认分离**。新增 **必读 [`react_interaction_inventory_protocol.md`](../references/ui-parity/react_interaction_inventory_protocol.md)（RIP）**：① OPS 前从 React 全文提取 `interaction-checklist`（模板 [`templates.md`](../references/ui-parity/templates.md)）；② 对话门禁 **A 主表 / B 交互清单** 分项请用户确认；③ **`主表通过` ≠ 页级 passed**，须 **`交互清单确认`** 或 **`单页通过 {PageKey}`**；④ 反模式 RIP-1～4、ILP-6。OPS 模板已更新 [`ops_page_gate_template.md`](../references/orchestrator/ops_page_gate_template.md)。
>
> **v4.31 变更摘要（FieldType 关联弹窗 · HFSS）**：**根因深化** — 页级 PFG 不足以覆盖 **Dialog 壳 + AntdTable 内表** 等异构栈；`ist-ok` 被误当作「SFC 存在」而非「IST 节点 F 闭合」。**必读 [`heterogeneous_subtree_family_parity.md`](../references/ui-parity/heterogeneous_subtree_family_parity.md)（HFSS）**：① 含表 IST 节点须 **IST-PFG**（可与页级族不同）；② 节点级 **tdf-ok** 独立于主表；③ IST 冒烟须写表视觉（th/行高/分页），禁止仅「弹窗打开」；④ 主表 ✅ 而 Relation/Detail ⏸ → **禁止页级闭合**（SSG 强化）。事故 canonical：[`parity_incident_metadata_pages.md`](../references/shared/parity_incident_metadata_pages.md)。
>
> **v4.30 变更摘要（元数据三页 R1 事故复盘 · SFO）**：**最底层根因** — 完成定义绑定在产物勾选而非用户可感知的 React 同屏等价；分册（PGN/TDF）被误执行为「每页必改清单」且未跑 **族判定树**。**必读 [`structure_first_ops_parity.md`](../references/ui-parity/structure_first_ops_parity.md)（SFO）**：① **PFG** 写 component-stack「族判定」行后再改码；② **LFO** F 层（TDF/分页集成）未闭合 **禁止** 只改 G 层分页/colgroup；③ **单页一包** 禁止一轮多页浅改；④ TDF 债页本包目标须为整表替换；⑤ 无 `check:parity` 时 **禁止** AUTOPARITY 纸面标 ✅。反模式 **SFO-1～3**；PGN **仅族 B**（shadcn 底栏分页）。
>
> **v4.29 变更摘要（FieldTypePage 事故复盘 · SSG）**：禁止“主页面闭合、次级弹窗未闭合”导致假通过。列表页若存在 **Relation/Version/Detail/Review/DDL** 等二级面，页面闭合前必须完成 **主页面 + 次级面双清单**：①入口可达；②结构同构（区块数量/顺序）；③几何同链（标题/卡片/按钮/筛选器高度链）；④关键交互（筛选、卡片点击、导出/关闭）。任一缺项则 `L4`、`ILP` 均维持 `🔧`，不得标 ✅。
>
> **v4.27 变更摘要（全局工具类 vs 页级语义 · GLU + 分页族 PGN）**：全局 `.ksp-*` **不能**替代 React **页内 `className` 覆盖**（单钮 36px vs `ksp-action-btns` 40px；Badge `font-normal` vs `.ksp-badge` 600；`el-pagination background` vs shadcn ghost）。**必读 [`global_local_utility_parity.md`](../references/ui-parity/global_shell_parity.md)**、[`pagination_parity.md`](../references/ui-parity/pagination_parity.md)**；全局 **`.ksp-btn-default-sm`** / **`.ksp-badge--normal`** / **`.ksp-pagination-ghost`**；`check:parity` 增 **PGN** 自动检；GCC **GCC-H/I**；反模式 **GLU-A～E**、**PGN-1**。
>
> **v4.28 变更摘要（DomainRulePage 事故复盘 · DGP）**：禁止“文档先闭合、视觉后补救”。列表/表单混合页（如 DomainRulePage）**必须先过关键场景最小集**（工具栏、表格、操作列、新增/编辑弹窗）再标 `L4=✅`；出现用户反馈“没对齐”时，**同页状态强制回退 `🔧`**，并优先按 **TDF** 做结构返工（`el-table` → 原生 `<table>`）。新增硬门禁：**表单弹窗未核对不得闭合页面**。
>
> **v4.26 变更摘要（日期触发器 · DTP）**：React **`Popover`+outline `Button` `h-9 w-[140px]`**（框内无 icon）vs Vue **`el-date-picker` 默认 220px + prefix 日历** → **必读 [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)**；全局 **`.ksp-date-trigger-sm`**；GCC **GCC-G** / 反模式 **L4-20**；L4 必填 **width Computed 140px**。
>
> **v4.25 变更摘要（G 层 Computed 闭合 · GCC）**：G 层 L4 **禁止纸面闭合**——框体表须 **React Computed + Vue Computed + Δ**（非仅 class→px）；**必读 [`g_layer_computed_closure.md`](../references/ui-parity/g_layer_computed_closure.md)**；采样须在 **layout 路由 /main/** 下、视口 ≥1280px；返工顺序按 **包装债务 P0→P3**（el-card 页优先）。反模式 **L4-17～18**。
>
> **v4.24 变更摘要（L4 双维闭合 · 根本逻辑）**：L4 须 **几何层 G ∧ 族层 F ∧ ILP** 同时成立，禁止仅 TCP/SPP/build/`check:parity` 即标 ✅。**必读 [`l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md)**；每页增 **`*-component-stack.md`**（[`templates.md`](../references/ui-parity/templates.md)）；`check:parity` 从 **React 源自动派生** 族规则（非页级堆砌 forbid）；`visualUncertain` **只**加 G 层 LCP 留痕，**不**豁免 F 层。
>
> **v4.23 变更摘要（表格 DOM 族 · SubAccounts R7c）**：React shadcn `ui/table` vs Vue `el-table`+`:deep` 无法像素闭合 → **必读 [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)（TDF）**；CPG-J；L4 列表页必填 th **40px**/td **8px**；目视「差很多」→ 换原生 `<table>`。页内 **36px** 钮禁止套全局 **40px** `ksp-action-btns`（`visual_contracts_parity.md` §F）。
>
> **v4.22 变更摘要（配置模块运行时 · SubAccounts 事故）**：`*-data.ts` 裸写 `icon: Monitor` 无 import → 路由 `ReferenceError`、整页进不去。**OPS 每包**：`npm run build` **+** dev 打开该页路由；见 [`references/orchestrator/automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md) 与 `icon_library_parity.md` §配置模块。
>
> **v4.21 变更摘要（L4 与 convert 留痕对接）**：框体表用 [`templates.md`](../references/ui-parity/templates.md)（**convert 留痕值**列 + 债务来源）；入口须 TCP foundation；推荐 **G.20 → F.18 → 业务页**；表单页 L4 强制 CHC 行；OPS 最小 6 框体见 `ui_parity_one_page_pack.md`。
>
> **v4.20 变更摘要（单页一包 · OPS）**：团队启用加速时，按 [`ui_parity_one_page_pack.md`](../references/ui-parity/ui_parity_one_page_pack.md) — **一页内** 读完 React → 改 Vue → 落盘 L4+ILP（+MSP）→ build → **一次** dev 目视门禁；**不**削减 RST/L4/ILP/逐 Tab；阶段 4→fix 仍须总控全页闭合确认。
>
> **v4.19 变更摘要（禁止自由发挥）**：**[`react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)（RST）** — 与 convert 共用；每页 RST-PRE、禁止套用他页映射/SCP 简表/`el-tag type`；SCP-9/10；L4 禁止仅改全局色即标 ✅。子账号教训写入 SCP 与 convert-notes。
>
> **v4.18 变更摘要（阶段 4 严格执行）**：新增 **`interaction_logic_parity.md`（ILP）**、**`multi_section_page_parity.md`（MSP）**；闭合前每页须 **框体表 + 交互清单**；Tab 页 **逐 Tab** L4+ILP；阶段 4 **必须**修复 convert 遗留的假图/假交互（CEP/ILP），不得以「回 convert」甩锅；反模式 L4-6～8、ILP-1～5、MSP-1～4。
> **v4.17 变更摘要**：**`layout_shell_color_parity.md`（LSC）** 侧栏 active/Logo 用 `--ksp-primary` 蓝，非紫；**`global_shell_parity.md`（MOP）** 大盘柱图 framer-motion → CSS 动效，非 ECharts。
> **v4.16 变更摘要**：新增 **`icon_library_parity.md`（ICM）** — lucide `Eye` 禁止用 EP `View`；操作列用 `LucideEye.vue` + `.ksp-action-icon-btn`。SCP 增 SCP-6/7（特性目录 + scoped 紫）。
> **v4.15 变更摘要**：新增 **`semantic_color_parity.md`（SCP）** — React `--primary` 亮蓝 vs 侧栏紫 `#8b5cf6` 分离；Badge variant 禁止用 `el-tag type` 硬套。
> **v4.14 变更摘要**：新增 **`l4_dual_layer_closure.md`**（同屏 Computed + 关键框体表 + 反模式 L4-1～5）、**`chart_engine_parity.md`**（禁止 SVG 代 ECharts）；闭合前每页须 `ui-parity/<Page>-l4-frame-table.md`。

# UI React Parity — React 源码为真 · **阶段 4 重心：像素级对齐**

> **P0（与总控一致）**：本阶段首要交付 **G 几何层** 可度量 px（TCP/SPP/CHC/BCP/LCP/SNP），且 **F 族层**（ICM/TDF/CEP/MOP 等）须与 React **原语栈**一致——**禁止**只做 G 或只做配色/图标其一即标 L4=✅。双维模型：[`l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md)。总控分册：[`references/orchestrator/automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md)。

## AI 为主 · 脚本为辅（P0）

**智能体默认同屏读 React 源 + 改 Vue 样式；脚本（`check:parity`、`check-theme-integrity`）作硬门禁信号。** 改任何 `.vue` 前须已打开映射表中的 **React 源路径**。

### AUTOPARITY（默认 · P0）

> 分册：[`references/orchestrator/automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md)

| 项 | 要求 |
|----|------|
| 默认 | **开**（`.migration-state.json` → `uiParityOps.autoparity`，缺省 true） |
| 闭合依据 | **G∧F∧ILP** 闭合 + `check:parity` 通过（F 可机检子集） |
| 禁止 | 仅 G 层框体表 / 仅 `build` / 仅 `check:parity` 即标 L4=✅ |
| 登记册 | `{targetPath}/proj-context/ui-parity/PAGE_PARITY_REGISTRY.json`（路径映射 + RST；族规则由 React 自动派生） |
| 页间推进 | 自动下一页，无需「单页通过」口令（关闭 AUTOPARITY 时除外） |
| 例外 | `visualUncertain` **仅**追加 G 层 LCP 留痕；**F 层仍须** `component-stack` ✅ |

### 用户引导（UPG · P0 · 给用户看的）

> 分册：[`references/ui-parity/ui_parity_user_guide.md`](../references/ui-parity/ui_parity_user_guide.md)

| 时机 | Agent 须做 |
|------|------------|
| **进入 ui-parity** | 发 §6 **开场白**；从 GAP/路由生成 `proj-context/ui-parity/UI_PARITY_PAGE_QUEUE.md`（模板 [`UI_PARITY_PAGE_QUEUE.template.md`](../references/ui-parity/UI_PARITY_PAGE_QUEUE.template.md)） |
| **每页 OPS 结束** | 对话 **首屏** 贴 §4 **👤 本轮你需要做什么**（N/Total、dev 路由、A/B/C、3 条目视项）；更新队列该行 |
| **AUTOPARITY 默认** | A 档「无需操作」→ **不必**等用户回复即下一页 |
| **阶段 4→fix** | 全页 ✅ 后用总控门禁请用户 **`确认`**（非逐页 `单页通过`） |

对话模板：[`automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md) · [`ops_page_gate_template.md`](../references/orchestrator/ops_page_gate_template.md)

> **与 convert 分工（v4.18 澄清）**：**理想情况**下 CPG 在 convert 批后闭合（[`convert_parity_gates.md`](../references/convert/convert_parity_gates.md)）。**阶段 4 验收时**若目标树仍存在假图、Tab 内容缺失、图表无 tooltip、搜索/导出行为偏差 → **本阶段必须修到 React 等价**，写 gap/框体表留痕；仅当缺整段业务 DOM（按钮/列/Dialog 未迁移）才 **回退 convert**。

## React 源真值（P0）

**视觉与 DOM 度量真值** = React 源（Layout、`theme.css`、各 `pages/*.tsx`）。`UI_PARITY_BASELINE` 为辅助；**与 React 全文矛盾 → 以 React 为准**。

| 本阶段做 | 本阶段不做（回 convert） |
|----------|-------------------------|
| 字号/间距/壳层/全局 CSS/`:deep` 补偿 | 补按钮/表格列/Dialog/`localStorage` 等业务逻辑 |

遇样式争议：**以 React 源码 class/style 为准**，禁止凭感觉改数值。

## 禁止自由发挥（RST · P0 · 每页必守）

> **权威分册**：[`references/react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)（正文与 convert 同步）

| 禁止 | 必须 |
|------|------|
| 只读 `UI_PARITY_BASELINE` / SCP 简表、不读本页 React Section | **同屏** React 全文 + Vue + dev 本路由 |
| 套用租户列表 `productLineMap` 到子账号等页 | `rg Badge\|productConfig` **当前 Section** 摘录后落 Vue |
| 全局 `ksp-global` 色清扫即 L4 ✅ | 框体表 + 交互清单 + **本页目视** |
| 「差不多」「EP 默认更好看」 | 数值/ DOM 须在 React 源可追溯（RST-POST） |

## 定位

- **何时执行（默认）**：在 **`react-to-vue3`** 本包流水线中，**`convert`（阶段 3）完成之后、`fix`（自动修复）之前**；脚本 `PhaseType` 为 **`ui-parity`**。
- **前置条件（v4.0 加强）**：Stage 3 已闭合且 **TCP foundation（CPG-H）✅**（`--ksp-font-sans`、`ksp-global`、`main.ts` 顺序；见 `convert-notes/T-FOUNDATION-parity.md` 或 `TCP_GLOBAL_PASS.md`）。**无 foundation 留痕 → 不得开始业务页 L4**。P1 页须有 `convert-notes/{TaskId}-tcp-spp.md`（阶段 4 **复测** Computed，见 `templates.md`）。**执行顺序**：G.20 全局 → F.18 壳 → 业务页。禁止仅全局改色即标 L4=✅。
- **目标**：以 **React 源文件（Layout 壳 + 全局样式 + 页面入口）为唯一真值**，重点验证和收敛以下**跨组件维度**：
  - **集成壳层**：侧栏/顶栏/内容区的宽度、收起态、padding 与 React Layout 一致（F.18）
  - **全局样式**：`body`/`#app` 的字栈、根字号、Element Plus 全局覆盖与 React `theme.css`/`index.css` 对齐（G.20）
  - **Element Plus 跨栈视觉差**：`:deep()` 穿透、`--el-*` CSS 变量补偿（F.19）
  - **路由级布局**：是否有双壳、双滚动条、内容区溢出（F.18）
  - **响应式断点**：全局 `sm:`/`md:`/`lg:` 断点下布局行为一致（E.16）
  - 交互态样式丢失补漏（E.15）
- **验收标准**：与原 React **像素级对齐**（允许设备 DPR、字体亚像素、浏览器滚动条宽度等系统差异，须在 `UI_REACT_PARITY_GAP.md` 注明）。
- **原则**：**禁止**凭感觉调数值；一切可核对数值须在 React 源码中找到依据。单个组件的 Tailwind 类和 inline style 应在 Stage 3 就已对齐，Stage 4 仅做跨组件和全局维度的收敛。
- **边界**：不替代 Stage 3 的语义/逻辑迁移；发现单个组件内排版偏差 → **回退 Stage 3 修复**，不在本阶段打补丁。
- **边界（v4.1 强化）**：缺工具栏按钮、表格列、Dialog 挂载、`localStorage`、子分类等业务逻辑 → **一律回退 convert（Stage 3）**；ui-parity 仅处理版式/壳层/全局样式（参见 `ksp-atomic-converter` §典型缺陷根因）。
- **图表页（v4.2）**：图例 flex 嵌套、双列 `grid` 等高留白属于 **页面壳版式**，须在 ui-parity 对照 React 页面入口验收；清单见 `../references/convert/page_patterns.md`。
- **布局契约（P0，通用）**：改页面前必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；禁止只做色值/间距而跳过 **grid stretch、SVG 定高、三区壳** 清单（LCP）。
- **排版契约（P0，通用）**：改页面前必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；禁止只做 **Tailwind→px 查表** 而跳过 **继承 base、成对行高、按节点 TCP、字栈** 清单；**无 `text-*` 的节点 = `text-base`，禁止默认 14px**。
- **间距契约（P0，通用）**：改页面前必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；L4 框体表 **必填 SPP 四行**（根 gap、区块 gap、卡 padding、块内 space-y/工具栏 gap）；禁止只做 TCP/色值而跳过 **gap/padding** Computed（SPP-1）。
- **间距壳层（P0 · SSS）**：改 Layout / 页壳前必读 [`references/spacing_shell_system.md`](../references/shared/spacing_shell_system.md)；须 **`SPACING_TOKEN_MAP.md`** 与 `ksp-global.css` 一致；**G.20-SHELL** 框高报告 `layout-shell-sss-report.md` 闭合前禁止全站 `spacing-page-ok`；禁止 scoped 重复 `.page-wrap`（SSS-1）。
- **按钮契约（P0，通用）**：工具栏改前必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；**双钮工具栏**用 **`.ksp-action-btns`**；**须先读 React 该 Section** — 单钮 `min-h-9`（36px）用 **`.ksp-btn-default-sm`**，**禁止**硬套全局 40px（§F · **GLU-1**）。
- **全局 vs 页级（P0 · v4.27）**：套任何 `.ksp-*` 前必读 [`references/global_local_utility_parity.md`](../references/ui-parity/global_shell_parity.md)（**GLU**）；**须 grep 页内 `className`**（Badge `font-normal`、Button size）；**禁止** EP 独有能力（`clearable`/`background`）React 无对应。
- **结构优先（P0 · 每页最先）**：改任何样式前必读 [`references/structure_first_ops_parity.md`](../references/ui-parity/structure_first_ops_parity.md)（**SFO**）；跑 **PFG 族判定** 落盘 component-stack；**含 Modal 内表** 另跑 **IST-PFG**（[`heterogeneous_subtree_family_parity.md`](../references/ui-parity/heterogeneous_subtree_family_parity.md)）；**禁止** 一轮多页批量改分页/colgroup；TDF 债未清 **禁止** 仅 G 层抛光。
- **分页族（P0 · 仅族 B）**：React **shadcn 底栏** `ui/pagination` 时必读 [`references/pagination_parity.md`](../references/ui-parity/pagination_parity.md)（**PGN**）；**禁止** `el-pagination` **`background`**；用 **`.ksp-pagination-ghost`**。**族 A（antd 表内集成）** 不适用 PGN — 对照 React 表底 footer 集成方式，禁止盲目去 background。
- **表格 DOM 族（P0，列表页）**：含 `ui/table` 必读 [`references/table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)；shadcn 源 **优先原生 `<table>`**；**禁止**仅靠 `el-table`+`:deep` 标 L4 ✅（CPG-J / L4-11～12）。
- **控件高度链（P0，通用）**：含 `el-input`/`el-select` 与按钮同一行时必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；行容器 **`.ksp-toolbar-row`**；**禁止** 仅 BCP 不 CHC。
- **日期触发器（P0 · v4.26）**：React **`Popover`+`Button` `w-[140px]`** 无框内 icon 时必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)（**DTP**）；用 **`.ksp-date-trigger-sm`**；**禁止**裸 `el-date-picker` 默认 220px 即标 L4 ✅。
- **侧栏导航排版（P0，Layout 专用）**：改 `views/layout/index.vue` 前必读 [`references/sidebar_nav_typography_parity.md`](../references/ui-parity/global_shell_parity.md)（SNP）；**禁止** 一级/二级菜单共用 14px。
- **仪表盘图表（P0）**：闭合 ui-parity / 进入 verify 前，**必须**打开 `/main/dashboard` 目视：双列白卡 **外框等高**、饼图下图例 5 行可见、折线绘图区 **高度约 400px**；见 `page_patterns.md` + `global_shell_parity.md` **反模式 3**（**禁止**用 `items-start` 规避留白；**禁止**用 `aspect-ratio` 替代折线定高）。
- **双维闭合（P0 · v4.24）**：改码前必读 [`references/l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md)；每页 **`component-stack.md`** + **`l4-frame-table.md`** 缺一不可。
- **G 层 Computed（P0 · v4.25）**：闭合 G 前必读 [`references/g_layer_computed_closure.md`](../references/ui-parity/g_layer_computed_closure.md)；L4 表 **必填 Computed 列**；**禁止** class→px 标 Δ=0（L4-17）；须在 **layout 路由**下采样 ≥4 SPP 点。

## Mandatory Pre-load（强制）

智能体在修改目标工程任意源码前须已加载并遵循：

1. **`ksp-spec`** — Code Generation Guardrails、易错点、Vue SFC 约定。  
2. **`ksp-utils`** — 落盘前 **`formatWithKspSpec`** / **`KspValidator.validateKspCode`**（与本包各 `phases/` 一致）。  
3. **[`phases/00-orchestrator.md`](../phases/00-orchestrator.md)** — 读本阶段在总控表中的位置与产物路径约定。

## 分析产物强制输入（P0）

进入本阶段前须已读取（路径均相对 `contextPath` = `{targetPath}/proj-context/`；**本阶段新产物**写入 `proj-context/ui-parity/`，分析输入优先 `proj-context/analyze/`，读取规则见 `references/orchestrator/proj_context_layout.md`）：

| 文件 | 用途 |
|------|------|
| `UI_PARITY_BASELINE.md` | **排版表**（字号/字重/行高）、**间距表**（p/m/gap）、尺寸表、颜色/圆角/阴影；对齐目标 |
| `UI_PARITY_TASKS.md` | L1–L4 分层任务清单（执行 checklist） |
| `UI_PARITY_RISKS.md` | 阻断项与视觉风险（须在 `UI_REACT_PARITY_GAP.md` 闭环） |
| `migrate-task.md` | 页面/组件与源路径映射，避免重复造表 |
| `INTERACTION_ANALYSIS.md` | 交互辅助；**不得**因某页写「无显著交互」跳过 React 全文重扫（见 ILP） |

另须：`validation-report-analyze.md` 已通过且用户已确认进入 ui-parity（总控门禁）。

## 输入

| 参数 | 说明 |
|------|------|
| `sourcePath` | 源 React 项目根（与总控一致） |
| `targetPath` | 目标 Vue 项目根 |
| `contextPath` | 默认 `{targetPath}/proj-context/` |

## 路由 / 文件映射（必须先有）

在 **`{contextPath}/ui-parity/`** 维护 **`UI_REACT_ROUTE_MAP.md`**（推荐）或等价表，至少包含：

| 菜单 / 路由 | React 源路径 | Vue 目标路径 | 布局壳（如 Layout） |
|---------------|--------------|--------------|---------------------|

**优先复用**分析阶段已有 **`migrate-task.md`**、目标工程内 **`VISUAL_ROUTE_MAP`** / **`UI_PARITY_TASKS.md`** 等，仅增量补全，避免重复造表。

## 集成壳验收（进入 assemble 前强制，P0）

单文件对照 **无法** 发现「双布局壳、路由未走 layout、全局样式覆盖」等问题。本阶段结束前须完成：

1. **`npm run dev`** 启动目标工程（或团队约定命令）。  
2. 经 **layout 路由**（非仅直接挂载业务页）打开 `UI_REACT_ROUTE_MAP.md` 中 **≥1** 条业务路由。  
3. 对照 React 同源路由截图或同屏：侧栏宽、顶栏高、内容区 `padding`、`#app` 高度链、是否 **双滚动条/双顶栏**。  
4. 将结论写入 **`proj-context/UI_SHELL_INTEGRATION_CHECK.md`**（模板见下表）。

| 检查项 | React 真值 | Vue 当前 | 状态 |
|--------|------------|----------|------|
| 布局壳来源 | `src/.../Layout.tsx` 路径 | `src/views/layout/index.vue` | ✅/🔧/⏸ |
| 业务页是否含重复壳 | 页面是否仅内容区 | `views/*/index.vue` 是否仍含 Layout/Sider/Header | ✅/🔧 |
| 默认菜单/首屏路由 | — | `public/config.js` defaultMenu 与路由表一致 | ✅/🔧 |
| 全局样式 | `index.css`/`theme` 入口 | `main.ts` 导入顺序 + `base.css` | ✅/🔧 |

存在 **双壳** 或 **F.18 未闭合** 时：**不得** 建议用户进入 assemble；应回退 **convert** 去掉页面内壳，或在本阶段改写 `views/layout` 与 React 对齐。

## 单页一包加速（OPS · 可选，用户显式启用时）

> **权威分册**：[`references/ui_parity_one_page_pack.md`](../references/ui-parity/ui_parity_one_page_pack.md)  
> **与 convert P1 区别**：convert 按 batch 写 `.vue`；ui-parity 按 **业务页** 闭合 L4+ILP，**禁止**把一页拆成多轮「先改样式再问、再改交互再问」。

| 模式 | 页内门禁 | 页间门禁 | 阶段 4→fix |
|------|----------|----------|------------|
| **默认** | 可按团队习惯拆分核对 | 每页可单独确认 | 全页 L4=✅ + 总控模板 |
| **OPS 单页一包** | **一轮**完成 0–6 步后 **仅一次** dev 目视 | `单页通过，继续 #N+1` | 仍须全页 L4=✅ + `@react-to-vue3` 阶段门禁确认 |

**OPS 下工作流程 0–6 不得跳过**；仅合并**对话轮次**，不合并**产物**（框体表、交互清单、section-stack 仍每页必备）。

## 工作流程（执行本 Skill 时必须遵守）

0. **加载分析 UI 产物**：通读 `UI_PARITY_TASKS.md` 与 **`UI_PARITY_BASELINE.md` 逐页排版/间距表**（不得跳过）；按页勾选 L1→L4；将 `UI_PARITY_RISKS.md` 阻断项写入 gap 表待闭环。BASELINE 表为空则 **停止** 并回退分析阶段补全。  
0s. **SFO（P0 · 先于一切改码）**：读 [`structure_first_ops_parity.md`](../references/ui-parity/structure_first_ops_parity.md)；**SFO-PRE** 勾选单页/族判定/F 层目标；**PFG** 写入 `component-stack`「族判定」行；**禁止** 分册命中即改、未读 React 族信号即套 PGN/colgroup。  
0a. **RST（P0 · 先于一切改码）**：读 [`react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)；对本页填 RST-PRE 或 `ui-parity/<Page>-rst-diff.md`；**禁止**未摘录 React 就套用 SCP ProductLine 表或他页 `*-data.ts`。  
0b. **L4 规程（P0）**：每页执行前读 [`l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md) 并复制 [`templates.md`](../references/ui-parity/templates.md)；对照 `convert-notes/{TaskId}-tcp-spp.md` 填 **convert 留痕值** 列；含图表页再读 [`chart_engine_parity.md`](../references/ui-parity/chart_engine_parity.md)。  
0c. **语义色（P0）**：在 **RST 摘录本页 Badge/productConfig 之后** 再读 [`semantic_color_parity.md`](../references/ui-parity/global_shell_parity.md) + `tailwind-theme.css`；**ProductLine 简表仅适用于 React 确用 Badge variant 的页**；**禁止** SCP-9/10（跨页套表、`el-tag type` 猜色）。convert 见 [`semantic_color_convert.md`](../references/convert/semantic_color_convert.md)。
0d. **图标（P0）**：读 [`icon_library_parity.md`](../references/ui-parity/global_shell_parity.md)；lucide `Eye`/`MoreHorizontal` 禁止 EP `View`/`MoreFilled` 同名替代。convert 见 [`icon_library_convert.md`](../references/convert/icon_library_convert.md)。
0e. **侧栏壳层色（P0）**：读 [`layout_shell_color_parity.md`](../references/ui-parity/global_shell_parity.md) — active/Logo 对齐 `bg-primary/20`，禁止 `#8b5cf6` 导航高亮。
0f. **动效（P0）**：源含 `framer-motion` 时读 [`global_shell_parity.md`](../references/ui-parity/global_shell_parity.md)；柱图交互≠缺 ECharts。  
0i. **族栈扫描（P0 · v4.24）**：读 [`l4_dual_layer_closure.md`](../references/ui-parity/l4_dual_layer_closure.md)；填 **`ui-parity/<Page>-component-stack.md`**（模板 [`templates.md`](../references/ui-parity/templates.md)）；**F 未闭合不得改 GAP L4=✅**。  
0j. **G 层 Computed（P0 · v4.25）**：读 [`g_layer_computed_closure.md`](../references/ui-parity/g_layer_computed_closure.md)；**GCC-PRE** 标 L1/L2/L3 容器 → **GCC-SAMPLE**（layout 路由 DevTools ≥4 点）→ 改码 → **GCC-POST** 更新 l4 表 Computed 列；**禁止 L4-17 纸面闭合**。  
0g. **交互逻辑（P0）**：每页读 [`interaction_logic_parity.md`](../references/ui-parity/interaction_logic_parity.md) + **[`react_interaction_inventory_protocol.md`](../references/ui-parity/react_interaction_inventory_protocol.md)（RIP v1.9 AV-ILP）**；OPS **改码前**生成 **`interaction-checklist.md`**；**改码后**跑 **AV-ILP** 并写 **`ilp-verify-report.md`**；AUTOPARITY 下 Agent 闭合 L-ILP；**禁止**「主表通过」即标页级 passed；**禁止**无证据标 ☑ AV（RIP-5）。  
0h. **多 Section / Tab 页（P0）**：入口含 `useState` Tab 或 `Tabs` + 多个 `*Section` 时读 [`multi_section_page_parity.md`](../references/ui-parity/multi_section_page_parity.md)；写 **`ui-parity/<Page>-section-stack.md`**；**每个 Tab 值**单独 L4+ILP，禁止只验默认 Tab。  
0k. **关键场景最小集（P0 · DGP）**：列表/表单混合页闭合前，必须逐项过：①工具栏（输入/筛选/查询/重置）；②列表主区（含表头/行高/状态 pill/操作列几何）；③新增/编辑弹窗（字段排版、必填标识、按钮尺寸、描述/状态区）；④详情弹窗（若存在）。任一未核对 → 该页仅能标 `🔧`。  
0l. **次级弹窗闭合（P0 · SSG）**：若本页存在 `Relation/Version/Detail/Review/DDL` 等次级面，闭合前必须为每个次级面完成：入口可达、主区块顺序、筛选/按钮高度链、关闭路径；至少写入该页 `interaction-checklist` 与 `l4-frame-table` 各 1 行证据。  
1. **同屏打开**：对映射表每一行，**同时**打开 React **页面入口 + 全部 Section/Modal 源文件全文**与 Vue 目标 SFC；**并**在 dev 下同宽度对照路由（经 layout）。  
2. **自顶向下**：先 **Layout / 页面壳**，再 **页面区块顺序**，再 **卡片 / 表格 / 图表** 子树；顺序与 DOM 层级与 React 一致或可解释（gap 留痕）。  
3. **类名与数值逐条搬运**：React 上的 `className`（Tailwind）、`style={{...}}`、子组件 props 中的尺寸，在 Vue 侧用等价 **Tailwind / 内联 style / CSS 变量** 复现；**不得**无故合并 wrapper 导致 padding 折叠或双倍 margin。  
4. **全局与主题**：对 `body`、`#app`、根字号、`font-family`、按钮/链接被全局覆盖的字号（如 `theme.css` 中 `button { font-size }`），须与 React 工程入口样式对照并在 gap 或代码注释中说明覆盖策略。  
5. **全局 CSS 反模式（P0）**：编写或修改 `ksp-global.css` 前**必读** [`references/global_shell_parity.md`](../references/ui-parity/global_shell_parity.md)（含反模式 7：**下拉无字**）。**禁止** `[class^='page-']` 施加页级 padding；**禁止**裸 `.panel` 全局阴影；统计条须按 React **DOM 行结构**（`icon+label` 一行、数字下一行）验收，不得仅对齐色值。  
5b. **布局契约（P0）**：含 **双列图表 / 统计条 / 复杂 grid** 的页面，改样式前**必读** [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md) 并填写 **LCP 清单**（可写入 `ui-parity/<Page>-layout-contract.md`）。  
5c. **排版契约（P0）**：每一映射页改样式前**必读** [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md) 并填写 **TCP 清单**（可写入 `ui-parity/<Page>-typography-contract.md`）；**逐 DOM 节点**核对 React `className`（含「无 text-\* → base」）；关键节点 **DevTools Computed** 与 React 并排。Layout 侧栏另必读 [**SNP**](../references/ui-parity/global_shell_parity.md)。  
5c-1. **间距契约（P0）**：同页必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；`l4-frame-table` 含 **SPP 四行** + Computed（gap/padding，≤2px）；与 TCP/LCP 同页闭合，禁止「间距移交 fix」。  
5d. **按钮契约（P0）**：含 **筛选区 + 主操作按钮行** 的页面，改前**必读** [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；实心按钮须包 **`.ksp-action-btns`**；DevTools 抽 **成对按钮 height/padding/border-radius** 差为 0。  
5e. **控件高度链（P0）**：含 **input/select + 按钮同一行** 时必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；行加 **`.ksp-toolbar-row`**；input/select/button **Computed height、border-radius** 须一致（40px / 8px）。  
5f. **控件内排版（P0）**：工具栏 **input/select/button 内文** 必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；`--ksp-control-font-size: var(--text-base)`；**禁止** CHC/BCP 误用 `text-sm` 压控件内字号；**禁止** `.el-select__wrapper` 用 `inline-flex` 导致下拉无字（须 `flex` + `width: 100%` + placeholder 字色/z-index，见 `global_css_and_dom_parity` 反模式 7）。  
5g. **带标签工具栏（P0）**：行内 **`field-label` + 下拉 + 按钮** 时必读 [`references/visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)；用 **`.ksp-ltp-row` + `.ksp-ltp-actions`**（`padding-top: --ksp-ltp-offset`）；**禁止** scoped `align-items: flex-end` 代替 React `pt-7`。  
6. **落盘与验证（双表闭合）**：  
   - **`ui-parity/<Page>-l4-frame-table.md`** — 按 [`templates.md`](../references/ui-parity/templates.md)（SPP 四行 + TCP + convert 留痕对照 + 表单页 CHC）  
   - **`ui-parity/<Page>-interaction-checklist.md`** — 交互清单（见 `interaction_logic_parity.md`）；Tab 页另附 **`ui-parity/<Page>-section-stack.md`**（见 `multi_section_page_parity.md`）  
   - **`formatWithKspSpec`**、**`npm run build`**  
   - 仅当 **框体表 + 交互清单** 均通过且 dev **逐 Tab/逐交互** 目视后，gap 该页 **L4=✅**  
6b. **禁止**：build 通过即标 L4 ✅；禁止批后仅写「待目视」即闭合阶段；禁止全局色清扫（CPG-A）替代 L4/ILP；禁止「结构+mock 一致」即标像素对齐（L4-5、ILP-3）；**禁止 RST-1～7**（未读 React、套他页映射、自由发挥 EP 默认样式）。

## 全面性检查维度（按页逐项勾选，缺一不可）

> **v4.0 分工约定**：维度 A-D（单个组件的排版/间距/视觉）应在 Stage 3 就已对齐。
> Stage 4 重点检查：A.4（跨组件对齐）、E（交互态+响应式）、F（跨栈与壳）、G（全局）。
> 若发现单个组件的 Tailwind 类丢失或 inline style 未转换 → **回退 Stage 3 修复**。

对映射表中**每一行**，须覆盖下列维度；**不得以「整体看起来差不多」跳过任一类**。在 **`UI_REACT_PARITY_GAP.md`** 记录「✅ 一致 / 🔧 已修正 / ⏸ 保留差异（原因 + 真值引用）」：

### A. 结构与盒模型

1. **块级结构与顺序**：主 `flex` / `grid` 子项顺序、嵌套层级与 React 一致。  
2. **盒模型**：`padding` / `margin` / `gap`（含 `space-x/y`、`divide-*`）、`box-border` 与源一致；注意 **margin 折叠** 与 Vue 额外根节点导致的差异并修正。  
3. **尺寸**：`w-*` / `h-*` / `min-*` / `max-*`、`flex` / `basis`、`grid-cols-*`、`fixed` 定位宽高与源一致；**卡片、按钮、输入框、图标容器**等「组件级」外框尺寸须与 React 同源。  
4. **对齐与分布**：`items-*`、`justify-*`、`self-*`、`text-*`（对齐）、多列 `grid` 的列宽与 React 一致。

### B. 排版与字色

5. **字号（TCP）**：**每个文本节点**单独对照 React；有 `text-*` 用 `css-vars` 令牌（`var(--text-sm)` 等），**无 `text-*` 视为 `text-base`**；禁止整块统一 14px。见 [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)。注意 **Element Plus** 默认 14px 时须 `:deep` / `--el-*` 并在 gap 表单列。  
6. **字重与行高**：`font-*`、`leading-*` 与源一致；**禁止**只写 `font-size` 不写 `line-height`（须 `var(--leading-*)`）。  
7. **字栈**：`body` 中文栈与 React 默认 sans 并存时，统计大数/排名金额等须在块级对齐 **ui-sans-serif**（若 React 未指定 PingFang）。  
8. **字色与渐变字**：`text-*`、内联 `color`、`linear-gradient` + `background-clip: text` 等与源一致。  
9. **文案与乱码**：页面不得残留 `????`；以 React 文案或 `proj-context` / `*Copy.ts` 为准。

### C. 视觉与层次

10. **圆角与描边**：`rounded-*`、`border-*`、内联 `borderRadius` / `border` 与源一致。  
11. **阴影与滤镜**：`shadow-*`、多层 `boxShadow`、`filter`、`backdropFilter`、`opacity` 与源一致。  
12. **背景**：实色、渐变、`backgroundImage`（含纹理 `repeating-linear-gradient`）、`backgroundSize`/`Position` 与源一致。  
13. **层级**：`relative`/`absolute`、`z-*`、装饰层（水印大图标、光晕圆）与源一致。

### D. 图标、媒体与图表

14. **图标（ICM · F 层）**：React `lucide-react` → Vue 同族 Lucide 组件；禁止 EP 形似替代（见 `icon_library_parity.md` + `component-stack`）。  
15. **图片 / SVG**：`width`/`height`/`viewBox`、图表 padding、图例字号与间距与 React 组件内常量一致。

### E. 交互态与响应式

16. **交互态（样式）**：`hover`/`active`/`focus` 与 React（含内联 `onMouseEnter` 改 style）行为与视觉一致。  
17. **响应式**：`sm:` / `md:` / `lg:` 等断点与源一致。

### H. 交互逻辑（ILP · L4 必选，v4.18）

18. **状态与切换**：Tab、`activeTab`、条件 Section 与 React 渲染栈一致（MSP）；切换后中间区 DOM 须变化。  
19. **数据驱动 UI**：搜索过滤字段、分页 `total`、空态 `disabled` 与源一致。  
20. **异步反馈**：导出 `loading` 文案、按钮 `disabled` 条件、mock 延迟与源一致。  
21. **图表交互**：`tooltip` / `axisPointer` / `legend` 与 React `option` 一致（CEP）；禁止静态 SVG/div 柱图冒充闭合。  
22. **分析文档**：`INTERACTION_ANALYSIS` 与 React 矛盾时 **以 React 为准** 并更新 checklist。

### F. 跨栈与壳

23. **Tailwind / 原子类**：`text-*`、`font-*`、`leading-*`、`p-*`、`m-*`、`gap-*`、`rounded-*`、`shadow-*`、`border-*` 与源对齐；**禁止无理由删减** React 上已有的密度类。  
24. **侧栏 / 顶栏 / 内容区**：宽度、收起态、`active` 样式、`padding`、图标尺寸、字重与 React `Layout` / shell 同源。  
25. **Element Plus 与原生差异**：Vue 使用 `el-*` 而 React 为原生时，用 `:deep()`、外层 wrapper class 或 **`--el-*` CSS 变量**统一**视觉占位**（不强行 API 一一对应），并在 gap 表记录量化的视觉差（若无法消除）。

### G. 全局

26. **全局**：`base.css` / `#app` / `body` 的字栈、根字号、行高与 React 全局样式对照。  
    - **P0（v4.9）**：确认 `main.ts` 已 **非 scoped** 引入 `base.css` + `ksp-global.css`（含 `PingFang SC` / `Microsoft YaHei`、`html{font-size:16px}`、`--el-font-family`）。**禁止**仅写在 `App.vue` scoped。  
    - **P0（TCP）**：`src/assets/css-vars.css` 含 `--text-xs`～`--text-4xl` 与 `--leading-*`（与 React `theme.css` / Tailwind v4 一致）；业务 scoped **优先 var 令牌**，禁止仅裸 px 表。  
    - **P0 原生表**：列表页 `<table>` 须有 `<colgroup>` + `.ksp-native-table`（`table-layout:fixed`），备注列禁止逐字竖排（见 `convert_business_page_styles.md` §10）。  
    - **P0 弹窗 grid**：字段容器 `min-width:0; max-width:100%`；全局 `box-sizing:border-box` 已生效（§9）。  
    - **P0 页面根选择器**：仅枚举 `.page-dashboard` 等**页面根**或 `.ksp-page-root`；见 `global_shell_parity.md` 反模式 1。

## 像素级验收（推荐标准）

- **默认做法**：每页在 gap 表增加 **「关键框体」对照表**（至少含：页面容器 `p-*`、标题区 `mb-*`、统计卡片区 `gap-*`、单卡 `p-*`/`rounded-*`、主数字 `text-*`、图标容器 `padding`+`borderRadius`），列名：**React 真值（类名或 px）** | **Vue 当前** | **状态**。  
- **推荐增强**：对关键页附 **同视口宽度** 下 React 与 Vue 截图路径，或团队允许的 **像素 diff** 工具输出路径（若有）。  
- **通过口径**：无未解释的 **>2px** 级布局偏差（边距/字号/圆角/阴影扩散）；若有，须标 ⏸ 并写原因（浏览器/OS 限制或产品决策）。

## 产出物（均在 `{contextPath}/ui-parity/`，禁止写入 `proj-context` 根目录）

| 文件 | 说明 |
|------|------|
| `UI_REACT_PARITY_RUN.md` | 可由编排壳预置；智能体补充执行时间、对照范围。 |
| `UI_REACT_PARITY_GAP.md` | **必选**：按页的 gap 矩阵 + **全面性维度 A–H** 勾选 + L4/ILP 状态；可附截图路径（可选）。 |
| `ui-parity/<Page>-component-stack.md` | **必选（每页 · v4.24）**：React 族信号 → F 层闭合 |
| `ui-parity/<Page>-l4-frame-table.md` | **必选（每页）**：G 层像素框体 Computed |
| `ui-parity/<Page>-interaction-checklist.md` | **必选（每页）**：交互逻辑对照 |
| `ui-parity/<Page>-section-stack.md` | **Tab/多 Section 页必选**：React 渲染栈 ↔ Vue 映射 |
| `UI_SHELL_INTEGRATION_CHECK.md` | **必选（assemble 前置）**：dev 下经 layout 路由的壳层集成验收 |
| `validation-report-ui-parity.md` | 与其它 `validation-report-*.md` 同级；脚本在跑 `runMigration` 时会合并写入基于 checks 的报告，**智能体应确保本阶段验证内容在对话中向用户展示**。 |

## 阶段闭合硬门禁（L4 必选 · P0）

**禁止**在下列任一条件未满足时，将 `validation-report-ui-parity.md` 标为通过或建议用户进入 **fix**：

| # | 条件 |
|---|------|
| 1 | `UI_REACT_ROUTE_MAP.md` 中**每一行**业务页（含 Layout）均在 `UI_REACT_PARITY_GAP.md` 有 **L4 列 = ✅**（非 ⏸、非 ⬜） |
| 2 | 每页均有 **`ui-parity/<Page>-component-stack.md`**（F 层族栈，见 `l4_dual_layer_closure.md`） |
| 3 | 每页均有 **`ui-parity/<Page>-l4-frame-table.md`**（G 层 **Computed** 列已填，见 `g_layer_computed_closure.md` §3），残余 ≤2px 或 ⏸ |
| 4 | 每页均有 **`ui-parity/<Page>-interaction-checklist.md`**（见 `interaction_logic_parity.md`），交互项无 🔧 |
| 5 | **Tab / 多 Section 页**：有 **`section-stack.md`**，且 **每个 Tab** 在框体表/交互清单中有独立行或子文档，均已验收（MSP） |
| 6 | 含 **ECharts** 的 Section 已按 `chart_engine_parity.md` 接 `vue-echarts` 且 tooltip 可触发 |
| 7 | 含双列图表页已目视：外框等高、图例可见、折线区定高（`visual_contracts_parity.md` / `page_patterns.md`） |
| 8 | `UI_SHELL_INTEGRATION_CHECK.md` 无 🔴 |
| 9 | `npm run build` 通过 |
| 10 | **列表/表单混合页**：新增/编辑弹窗已按 React 同屏核对并在 `interaction-checklist` 留痕；未核对不得标 `L4=✅` |
| 11 | **存在次级弹窗页**：Relation/Version/Detail/Review/DDL 等次级面均有 L4+ILP 留痕（入口/结构/几何/交互）；缺任一则整页不得闭合 |

**仅 L3 ✅、L4 全部 ⏸** → 视为 **ui-parity 未闭合**（流程违规），须继续本阶段或回退 convert 补业务 DOM 后再做 L4。

**与 convert 分工**：缺按钮/列/Dialog 等**未迁移 DOM** → convert 返工后重做 L4；已迁移但假图/假交互/Tab 内容不全 → **本阶段必须修完** 再标 L4=✅。

## 验证与门禁

- 修改后：目标工程 **`npm run build`**（或团队约定命令）须通过。  
- **人工**：展示 `UI_REACT_PARITY_GAP.md` 摘要（含**关键框体**表与 **L4 全页勾选**）；存在未关闭的 blocking 项或 **任一业务页 L4 ≠ ✅** 时，须在对话说明并**留在 ui-parity**（不得进入 fix），除非团队书面豁免并留痕。

## 与脚本的关系

`scripts/pipeline/ksp-migrate-manager.ts` 中 **`ui-parity`** 阶段会写入占位 `UI_REACT_PARITY_RUN.md` 并生成 `validation-report-ui-parity.md` 骨架；**实质改码与 gap 表**必须由执行本包 `phases/04-ui-parity.md` 的智能体完成。

## 智能体执行自检（阶段 4 结束前必答，P0）

对当前正在闭合的每一页，在对话或 `UI_REACT_PARITY_RUN.md` 中显式回答：

1. 是否已跑 **SFO-PRE / PFG** 且 component-stack 含「族判定」行？  
2. 是否已读 React **页面入口 + 全部 Section 全文**？  
3. 是否已填 **`component-stack`** 且 F 层命中项均为 ✅？  
4. 是否已填 **`l4-frame-table`** 且 **React/Vue Computed 列**已填、G 层关键框体 Δ≤2px（非仅 class→px）？  
5. 是否已填 **`interaction-checklist`** 且逐条 ✅？  
6. 若为 Tab 页：是否 **每个 Tab** 都在 dev 切换并验收（非仅默认 Tab）？  
7. 是否避免用「色清扫 / build / 仅 check:parity / 仅 G 层 px 表」代替 **G∧F∧ILP**？  
8. 是否 **未** 在 F 层未闭合时只改分页/colgroup（**SFO-1**）？  
9. 本对话是否 **仅闭合一页** OPS（**SFO-2**）？  
10. 若为列表/表单混合页：是否已核对新增/编辑弹窗（字段、按钮、状态区）并留痕？未核对不得闭合该页。  
11. 若有次级弹窗（Relation/Version/Detail/Review/DDL）：是否每个次级面都完成入口+结构+几何+交互四项留痕？

任一为否 → **不得** 标该页 L4=✅，不得建议进入 fix。

## 维护

若调整阶段名、报告文件名或与 `ksp-verifier` 的衔接，须同步：

- `phases/00-orchestrator.md`  
- `scripts/pipeline/ksp-migrate-manager.ts` 内 `PIPELINE_PHASES` 与 `validateUiParityPhase`  
- `.cursor/skills/README.md` / `.codebuddy/skills/README.md` 流程图与阶段表  
- 本目录 `references/l4_dual_layer_closure.md`、`interaction_logic_parity.md`、`multi_section_page_parity.md`  
