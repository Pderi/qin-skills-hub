> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 03 — Convert（组件转换）

# Atomic Converter v4.30 — AI 手写 · 脚本辅助

> **v4.30**：**TDF §2.2 / DSST-7 · 裸 th 表头字重** — React 裸 `<th text-sm>` 无 `font-normal` → 有效 **700**（UA bold）；**禁止** Vue `thead th { font-weight:400 }`；init `data-table.css`；`tdf-ok` 须 th Computed font-weight 对账。  
> **v4.29**：**SSS / 间距壳层体系** — 固化侧栏/页头留白宽↔紧摆动。**必读 [`spacing_shell_system.md`](../references/shared/spacing_shell_system.md)**：analyze `SPACING_TOKEN_MAP.md`；init `page-layout.css`；P1 页 **禁止** scoped 重复页壳；`spacing-page-ok` 须 **SSS-POST** + 框高 ±2px。CPG-S。  
> **v4.28**：**DSST / 双源样式真值** — 最底层根因：只扫 className、忽略 `@layer base`、误用 EP 14px 默认。P1 批须 Read [`dual_source_style_truth.md`](../references/shared/dual_source_style_truth.md)；`{TaskId}-tcp-spp.md` 含 DSST §5 mandatory 行；无矩阵禁止 `typography-page-ok`。  
> **v4.27**：**CPG-L / RNR** — foundation 批 Layout 菜单引用的 **每个** route `name` 须在 router 注册（未迁页 → stub）；P1 批替换 stub；禁止「P2-tail 再写路由」。分册 [`runnable_navigation_triangle.md`](../references/orchestrator/runnable_navigation_triangle.md)。  
> **v4.26**：**CPG-K / IST** — P1 页批 parity 基本单位为 **交互子树**（入口→叶子）；须 `{batchId}-ist-inventory.md` + `ist-ok` + `tdf-ok`；禁止带债递增 batch。分册 [`interaction_subtree_parity.md`](../references/convert/interaction_subtree_parity.md)。

## AI 为主 · 脚本为辅（P0 · 本 Skill 为写码主战场）

**智能体默认亲自读写源码做语义工作；脚本只负责加速和守门。** 不必先跑完整 `ksp-atomic-converter.ts` 才能 convert。

| **AI（主）** | **脚本（辅，按需）** |
|-------------|---------------------|
| 读 React 全文、手写 SFC、功能对等、接线、批后 dev 目视 | `parseReactComponent`、`validateKspPath`、`formatWithKspSpec`、`generateBatchPlan`、build/乱码检查 |
| 报错/难映射 → 回读 React 同段，手写等价 Vue | **禁止** 脚本自动出码；**禁止** suggested 路径覆盖审定列 |

## React 源真值（P0 · 写任何 Vue 前必读）

| 规则 | 要求 |
|------|------|
| **读源** | 每个 task 必须先读 `sourceFile` **全文**（大文件分段至尾部），再写 template/script/style |
| **优先级** | React 行为 > `migrate-task-approved` / `INTERACTION` > ksp-spec **形式** > 模型推断 |
| **冲突** | **一律以 React 为准**；禁止为省事删按钮/列/弹窗/持久化 |
| **验收** | 工具栏/表头/弹窗数量与 React **一致**；文案 UTF-8 逐字一致 |
| **视觉语义** | 每批 **CPG 批前+批后** 全勾（色/图标/壳层/动效/scoped），见下节 |

**ksp-spec** 管目标工程 **写法**（路由表、`request`、SFC 顺序），**不授权**改写 React 已实现业务。

## Convert 分册库（`references/convert/` · P0 · 写码前必读）

> **权威索引**：[`references/convert/README.md`](../references/convert/README.md)  
> 本目录下 **每一份分册都重要**——来自真实返工教训，不是「有空再看」的附录。

### 纪律（违反即返工）

| 禁止 | 必须 |
|------|------|
| 未读适用分册就写 `.vue` / 改路由 / 写全局样式 | **先 Read 分册，再写 template**（顺序见下） |
| 只扫一眼 CPG 表格、不打开分册正文 | 命中特征 → **Read 该分册全文**（或分册标明的强制章，如 `convert_business_page_styles.md` §7） |
| 「convert 先跑通，ui-parity 再读这些」 | **CPG 根因（色/图标/壳层/表格 DOM/业务页 Less）在 Stage 3 闭合** |
| 凭模型常识套 Ant Design / 配色 / lucide→EP | 以 **分册 + 当前 React 源** 为准 |

### 写码前固定顺序（每个 task）

```text
① migrate-task + KSP_PATH_MATRIX + validateKspPath（见 §目录）
② Read React sourceFile 全文 + RST-PRE（shared/react_source_strict_truth.md）
③ 按 references/convert/README.md §3「分册必读表」Read 本 task 命中的所有分册
④ 填 convert_parity_gates.md 的 CPG-PRE（写 template 之前）
⑤ 手写 Vue SFC → CPG-POST → build /（P1）dev 目视
```

### 三层必读（摘要）

| 层级 | 何时 | 做什么 |
|------|------|--------|
| **L1 阶段** | 进入 convert、第一批计划确认前 | Read **`references/convert/README.md`** + **`convert_parity_gates.md`** + **`ksp_path_mapping.md`** + `convert_batch_workflow.md` |
| **L2 每批** | `currentBatchId` 开写第一个文件前 | CPG 批前清单 + README §4「按批次类型的最低阅读包」 |
| **L3 每 task** | 读完 React 全文后、写 template 前 | README §3 按源文件特征 **逐条 Read**（Badge→`semantic_color_convert`；lucide→`icon_library_convert`；P1 页→`convert_business_page_styles`；Layout→`convert_layout_shell_checklist` + `scroll_containment_parity`；…） |

**全目录清单与触发条件** → 只维护在 [`references/convert/README.md`](../references/convert/README.md) §3，本阶段文档 **不复制** 长表以免双源漂移。

## 禁止自由发挥（RST · P0 · 每 task 必守）

> **权威分册**：[`references/react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)

| 禁止 | 必须 |
|------|------|
| 未读 React 全文就写 Vue | 先 **RST-PRE**（源文件清单 + 本页 Badge/productConfig 摘录） |
| 套用他页 `productLineMap` / analyze 摘要 / 「常见 UI」 | **仅**当前 `sourceFile` + 各 `*Section.tsx` 为准 |
| `el-tag type` 猜颜色；shadcn 源默认 `el-table` | Badge variant；**TDF**：`ui/table` → 原生 `<table>`（见 CPG-J） |
| build 通过即批过 | CPG-POST + **本路由 dev 目视** |

子账号页教训：React `SubAccountTableSection` ≠ 租户列表 Badge variant → **不得**跨页套 SCP 简表（见 `convert-notes/SubAccount-product-badge-page-diff.md`）。

## Convert 视觉语义门禁（CPG · P0 · 每批必跑）

> **总册**：[`references/convert_parity_gates.md`](../references/convert/convert_parity_gates.md)（十一类根因 **CPG-A～K**，非单页补丁清单）

| 类 | 根因一句话 | 分册 |
|----|------------|------|
| **A 色令牌** | 未读 `tailwind-theme --primary`，业务/壳层误用 `#8b5cf6` 或 `el-tag type` | [`semantic_color_convert.md`](../references/convert/semantic_color_convert.md) |
| **B 图标栈** | lucide 与 EP **同名不同形** | [`icon_library_convert.md`](../references/convert/icon_library_convert.md) |
| **C 壳层** | 侧栏 active/logo 未 `bg-primary/20`；滚动归属 | [`convert_layout_shell_checklist.md`](../references/convert/convert_layout_shell_checklist.md)、[`scroll_containment_parity.md`](../references/convert/scroll_containment_parity.md) |
| **D 动效** | 删 `framer-motion` 无 CSS 等价；柱图误接 ECharts | ui-parity [`global_shell_parity.md`](../references/ui-parity/global_shell_parity.md)、[`chart_engine_parity.md`](../references/ui-parity/chart_engine_parity.md) |
| **E 作用域** | 主色只写全局 class，**scoped 同元素覆盖** (SCP-8) | CPG 批后项 + ui-parity SCP-8 |
| **F 响应式 Tab** | `grid-cols-3` + `sm:inline-flex` 误译 → 条满宽、钮缩左（用量页 ProductTab） | [`page_patterns.md`](../references/convert/page_patterns.md) |
| **G 指标卡行** | icon+label 未包 `flex gap-3` 组，`justify-between` 拆散（LiveUsage 五卡） | [`page_patterns.md`](../references/convert/page_patterns.md) |
| **H 排版/字栈** | 未对齐 React `--font-sans`；分叉 `font-family`；`line-height:1.2` 代替令牌 | [`convert_business_page_styles.md`](../references/convert/convert_business_page_styles.md) §9、ui-parity TCP |
| **I 间距节奏** | 丢 `gap`/`space-y`/`p-6`；EP 卡体默认 padding | [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)、CPG-I |
| **S 间距壳层** | 各页 scoped 重复页壳；只抄 padding 忽略 margin+lh；无 token 表 | [`spacing_shell_system.md`](../references/shared/spacing_shell_system.md)、CPG-S |
| **J 表格 DOM 族** | antd/shadcn 表默认 `el-table` → 留白/行高差 | [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)、CPG-J |
| **K 交互子树** | 主表 done、关联/详情 stub；`structure-ok` 过批 | [`interaction_subtree_parity.md`](../references/convert/interaction_subtree_parity.md)、CPG-K |
| **L 路由名注册** | Layout 菜单引用全集 routeKey，foundation 未注册 router → 展开菜单 `No match for` | [`runnable_navigation_triangle.md`](../references/orchestrator/runnable_navigation_triangle.md)、CPG-L |

> **v4.27 变更摘要（RNR / 导航三角）**：新增 **CPG-L** — foundation 批须 **RNR stub 注册**（`rnr-ok`）；P1 批 **替换** stub；纠正「P2-tail 才写路由」表述；补全 [`runnable_navigation_triangle.md`](../references/orchestrator/runnable_navigation_triangle.md)。

> **v4.26 变更摘要（元数据页返工 · IST）**：新增 **CPG-K** — P1 页批须 `convert-notes/{batchId}-ist-inventory.md`；`fidelityOverall` 强制 **`ist-ok` + `tdf-ok`**；禁止 `*RelationModal` 内第二套简化详情；**blockingDebt** 禁止带债递增 batch。见 [`interaction_subtree_parity.md`](../references/convert/interaction_subtree_parity.md)、[`convert_batch_workflow.md`](../references/orchestrator/convert_batch_workflow.md) §5.2。

> **v4.24 变更摘要（像素门禁可执行化）**：P1 页批强制 `convert-notes/{TaskId}-tcp-spp.md`（[`convert_parity_gates.md`](../references/convert/convert_parity_gates.md)）；`fidelityOverall` 禁止仅 `structure-ok`；阶段闭合报告用 [`report_templates.md`](../references/orchestrator/report_templates.md)；`PIXEL_DEBT_TO_STAGE4.md` 禁止推 TCP/SPP。

**纪律**：`npm run build` 通过 **≠** CPG 通过；P1 页须 dev 目视 **色 + 图标 +（源有则）动效 +（有 TabsList）三等分 Tab +（有指标卡）icon 与文案紧挨**。

> **v4.23 变更摘要（CPG-I · 间距节奏）**：**CPG-I** = 三层 gap/p/space-y（见 `visual_contracts_parity.md`）；convert 批后 spot-check 根 gap + 卡 padding；ui-parity L4 必填 SPP 四行。  
> **v4.22 变更摘要（CPG-H · 像素级 foundation）**：**CPG-H** = React `tailwind-theme.css` `--font-sans` → `--ksp-font-sans`；首批 foundation 批须 §9 + `T-FOUNDATION-parity.md`；禁止「字号全部移交 ui-parity」。
>
> **v4.21 变更摘要**（子账号返工 · **禁止自由发挥**）：新增 **[`react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)（RST）** — 每 task 先读 React 全文、RST-PRE/POST；**禁止**跨页套用 `productLineMap` / `el-tag type` 猜色；CPG-PRE 首项 RST；`semantic_color_convert` 页级摘录优先于全站简表。
>
> **v4.20 变更摘要**（用量页 LiveUsage 五卡 vs React 图1）：convert 误将 icon 与 text 作为 `justify-between` 两子节点 → 卡内左右顶格。**必须** `metric-leading` 包 `icon+text`（`gap:12px`）。见 **CPG-G** / [`page_patterns.md`](../references/convert/page_patterns.md)。全局 `.ksp-shadcn-card` **禁止**默认 `height:100%`（改 `--fill`）。

> **v4.19 变更摘要**（ProductTab）：无 Tailwind 时禁止桌面 `inline-flex` 误译；Tab 恒 grid 三等分。见 **CPG-F**。

> **v4.9 变更摘要**（ui-parity 三连修复盘 · **通用根因**）：① **`base.css` 不得放在 `App.vue` scoped** → 须在 **`main.ts` 非 scoped** 引入，并补中文栈 `ksp-global.css`（§9）；② 表单 grid 控件重叠 = 全局 `box-sizing` 未生效 + 字段缺 `min-width:0`（§8）；③ 列表备注竖排 = 原生 table 缺 **`colgroup` + `table-layout:fixed`**（§10）。init/convert 首批即做，勿留 ui-parity 才发现。
>
> **v4.8 变更摘要**（`DynamicContractForm` 栅格）：单 grid + `minmax(0,1fr)` + 子项 `min-width:0`（§8）。批后弹窗目视无重叠、末行 2 格与首行同宽。
>
> **v4.7 变更摘要**（vue_v3 固定汇率/合同登记「新增表单没有」教训）：表单已在 **batch-19/20** 转换并接线，**不是**后续批次；根因是 **弹窗子组件仍含 Tailwind utility**（无 CSS → 遮罩/居中失效）。P1 页 batch **必须**：① 列出源 JSX 全部 Dialog/Form；② 对本页 `import` 的 `.vue` **同批** Less 化或复检无 utility；③ 批后 **点击「新增/新建」** 目视弹窗。详见 **`convert_business_page_styles.md` §7**。
>
> **v4.6 变更摘要**（vue_v3 batch-20 ContractArchive 教训）：目标 **无 Tailwind** 时，P1 业务页 **禁止** `className`→`class` 逐字保留 utility（`flex`/`grid`/`p-8` 等无 CSS 规则 → 整页竖排错乱）；**必须** `page-<feature>` + **scoped Less**（样例 `views/dashboard/index.vue`）；批前读 `package.json`、批后 grep + **dev 目视**；详见 **`references/convert_business_page_styles.md`**。  
> **v4.5 变更摘要**（vue_v3 batch-19 Dashboard 教训）：批后除 `npm run build` 外 **建议 `npm run dev` 冒烟**（经 layout 路由打开本批页面）；**禁止**将 `motion`/`framer-motion` 组件名误作 Vue 模板标签；**禁止**用 PowerShell `Set-Content`/`echo >` 写含中文的 `.vue`（须 `writeFileSafe`/编辑器 UTF-8）；`build` 通过 ≠ `dev` 可预览（CDN prod + HMR 冲突见 initializer **Vue dev CDN** 行）。  
> **v4.18 变更摘要**：新增 **`references/convert_parity_gates.md`（CPG）** — Stage 3 总门禁：根因 A～E、批前 CPG-PRE / 批后 CPG-POST、特性目录 grep、motion vs echarts 决策树；**禁止**只修单页不留 convert 规程。  
> **v4.19**：**CPG-F** 响应式 TabsList — [`page_patterns.md`](../references/convert/page_patterns.md)（禁止无 Tailwind 时误译 `sm:inline-flex`）。
> **v4.17 变更摘要**：**`icon_library_convert.md`（ICM）** — lucide≠EP 同名；**`semantic_color_convert.md`（SCP）** — 并入 CPG-A/E。
> **v4.13 变更摘要**（侧栏随页面滚动）：新增 **`references/scroll_containment_parity.md`（SCC）** — 通用根因是 **滚动归属** 未迁移（React shadcn `Sidebar`=`fixed`+`h-svh`，Vue 仅 `min-height:100vh` 致 document 滚动）；Layout 批强制 `height:100vh`+`overflow:hidden` 链 + 主区 `scrollTo`。
> **v4.4 变更摘要**（vue_v3 batch-01 教训）：新增 **`references/convert_layout_shell_checklist.md`** — P2-layout 批强制：React `lucide-react` → `@lucide/vue`、无 Tailwind 时按 baseline 换算 px、一级菜单 `flex-start`+`gap`、整文件替换 layout 禁双壳、批后只评侧栏。  
> **v4.3 变更摘要**：目录落盘以 **analyze 阶段 AI 审定的 `KSP_PATH_MATRIX.md` + `migrate-task.targetFile`** 为准；写码前用 **`KspValidator.validateKspPath`** 做门禁。**禁止**用脚本启发式覆盖已审定路径。规范对齐 **`VUE3_CODING_GUIDELINES_ksp.md` §2**。
>
> **v4.2**（已并入 v4.3）：Stage 3 即遵守 目标目录，不指望 assemble 搬目录。
>
> **v4.1 变更摘要**（由 `FieldMaintenance` 等页面返工归纳）：Stage 3 验收从「区块像、能 build」升级为 **功能对等 + 子组件接线 + 数据/副作用完整**；新增 §页面完整性、§跨组件集成、§副作用与共享数据；质量清单与禁止项同步加强。

## 架构原则（v4.0 核心变更）

```
v3.x（错误）:  脚本正则 → 自动生成Vue代码 → 门禁失败 → 降低阈值 → "通过"
v4.0（正确）:  脚本AST提取结构化数据 → AI理解语义 → AI手写Vue代码 → 严格门禁验证
```

| 职责 | 脚本（确定性工具） | AI智能体（理解力） |
|------|:-----------:|:-----------:|
| 文件IO（UTF-8安全读写） | ✅ | — |
| AST解析（Props/State/Hooks结构提取） | ✅ | — |
| 映射常量表（Antd→Element等） | ✅ | — |
| **理解React源码语义** | ❌ | ✅ **核心职责** |
| **JSX→Vue Template手写** | ❌ | ✅ **核心职责** |
| **CSS-in-JS→Less手写** | ❌ | ✅ **核心职责** |
| **Hook逻辑→Composition API手写** | ❌ | ✅ **核心职责** |
| 代码格式化（Prettier） | ✅ | — |
| 规范合规检查 | ✅ | — |
| 乱码扫描（`\uFFFD` / `????`） | ✅ | — |
| 构建验证（npm run build） | ✅ | — |
| 开发冒烟（npm run dev，P1 页批推荐） | — | ✅ 经 layout 路由打开本批页，无 HMR/白屏 |
| 分批计划与进度跟踪 | ✅ | — |
| 文案逐字保真检查 | — | ✅ |
| 版面结构对齐检查 | — | ✅ |
| **功能对等**（按钮/表格列/弹窗/持久化） | 脚本可扫 JSX 按钮文案清单 | ✅ **P0** |
| **跨组件接线**（父页挂载子 SFC、props 传递） | — | ✅ **P0** |
| **共享种子数据**（initialData、类型导出） | 可辅助提取到 `data/*Seed.ts` | ✅ |

## 典型缺陷根因（返工教训 · 必读）

以下归纳自 **合同登记字段维护（`FieldMaintenance`）** 等页面的实际返工，用于避免「看起来能跑、与 React 不对齐」。

| 现象 | 根因 | 应在 Stage 3 做到 |
|------|------|-------------------|
| 缺「字典管理」「确认配置」等按钮 | 只迁移了部分 JSX（工具栏未逐控件对照）；或「先搭骨架」时未回填 | 工具栏/表头 **逐按钮、逐列** 与源文件一致 |
| 表格列数不对（7 列 vs 9 列） | 将复杂表当成「示例表」重写，未对照 `thead`/`th` 文案 | 表头文案清单与 React **一一对应** |
| 子分类无法配置/选择 | ① 父页未传 `subCategoryMap`；② `FieldConfigDialog` 未实现子分类 `<select>`；③ `CategoryManager` 未 `watch(isOpen)` 同步 | 见 §跨组件集成契约 |
| **子账号等「简单页」标签/状态全错** | **RST-2/SCP-9**：未读该页 Section，套用租户列表 `productLineMap` 或 `el-tag success` | **RST-PRE** + 本页 `productConfig`/`Badge` 摘录 |
| **业务/壳层发紫、标签色相错** | **CPG-A**：未读 theme token；`#8b5cf6`；`el-tag type` 硬套 Badge；只改单文件 | **CPG** + 特性目录 grep；`--ksp-primary`；scoped `is-active` |
| **侧栏当前项紫块、Logo 紫** | **CPG-C**：Layout 误用侧栏品牌紫代替 `bg-primary/20` | **LSC** + `convert_layout_shell_checklist` |
| **操作列图标错位/像没按钮** | **CPG-B**：EP `View` 等冒充 lucide | **ICM** + `Lucide*.vue` |
| **柱图/列表无 hover、无入场** | **CPG-D**：删 motion 未做 MOP；误当缺 ECharts | **MOP** 决策树；CSS transition/keyframes |
| **写了 --ksp-primary 仍紫** | **CPG-E**：scoped 压过全局 class | 主色写在 **组件 scoped** 的 `.is-active` |
| 分类管理弹窗「加了子分类看不见」 | 新增子分类后未 `expand` 父分类；或 Chevron 组件 **import 名与模板不一致** | 交互逻辑与 React 子组件 **逐步对照** |
| 仅 5 条字段数据 | 手写 demo 数据，未使用分析阶段提取的 `*Seed.ts` / 源文件 `initialXxx` | **禁止**用极简 mock 替代源 `useState(initial…)` |
| `localStorage` 不生效 | `useEffect` 加载/自动保存草稿链未迁；`watch` 深度与键名不一致 | 副作用键名与 React **字面量一致** |
| 子组件已 convert、页面仍缺功能 | 子 SFC 单独过关，**父页面未挂载**或未传 `onSave`/`subCategoryMap`（留 `TODO`） | 父页 template 底部 **清单式挂载** 所有源 JSX 中的 Modal/Dialog |
| ui-parity 阶段仍大面积改业务 | Stage 3 把「逻辑/接线」丢给 Stage 4；ui-parity 边界是版式/壳层 | **功能与接线必须在 Stage 3 闭合** |
| 产物在 `src/app/**`、与规范不一致 | analyze 未产出 AI 审定矩阵；convert 未校验 | **analyze 写 `KSP_PATH_MATRIX`**；**2.0 validateKspPath** |
| **侧栏样式差、结构文案对** | EP 图标代 Lucide；无 Tailwind 却删 class；一级菜单误 `justify-between`；init 顶栏双壳 | **`convert_layout_shell_checklist.md`** |
| 用户用整页评判 layout batch | 未说明主区仍为占位；批后未要求「只评侧栏」 | 批后 §7 + 总控 `convert_batch_workflow` §5.1 |
| **`npm run dev` 白屏**，控制台 `__VUE_HMR_RUNTIME__ is not defined` | dev 仍加载 CDN `vue.global.prod` + `vite-plugin-external` 外置 vue，与 Vite HMR 注入的 SFC 代码冲突；**非**本批 SFC 业务逻辑错误 | 不改业务页；检查 `vite.config.ts` 是否 `useCdn = command === 'build'`；批后用 dev 冒烟 |
| 模板含 `<motion>` / 未知自定义标签 | 将 framer-motion 组件名当 HTML 标签落盘 | 用 `div`+CSS transition 或注册真实 Vue 组件；批前 grep `<motion` |
| 中文乱码、标签未闭合 | Windows shell 非 UTF-8 写大文件 | **仅** `writeFileSafe` / Node `fs.writeFileSync(..., 'utf8')` |
| 饼图图例名称「漂」在中间 | 圆点 / 名称 / 数值作为 **3 个** flex 子项 + `justify-content: space-between` | React 为 **左组** `flex gap-2`（圆点+名称）+ **右侧** 数值；见 `references/page_patterns.md` |
| 双列图表外框不等高 / 折线区偏矮留白 | **布局契约未读**；症状对立法（`start`↔`flex:1`↔`aspect-ratio`）；只迁子组件不迁 index 壳 | 先写 **LCP**（`visual_contracts_parity.md`）；`stretch`+三区壳+折线定高 400；见 `page_patterns.md` §2 |
| **整页竖排、工具栏/统计卡/表格全乱** | 无 Tailwind 却保留 React utility class；未写 scoped Less 布局 | **`convert_business_page_styles.md`**；对照 `dashboard/index.vue`；批后 dev 目视 |
| **列表正常，点「新增」像没表单** | 页已 Less 化，**弹窗/Form** 在更早 batch 仍保留 `fixed`/`flex`/`inset-0` 等 utility；P1 batch 只验列表未验弹窗 | **`convert_business_page_styles.md` §7**；P1 批 grep **views + 本页 import 的 components**；批后点新增目视 |
| **菜单能点、主区空白** | **可运行导航三角**缺顶点 B：只写了 `views/*.vue`（C），未在 `router/index.ts` 注册子路由；layout 菜单（A）已指向 `/main/*` | P1 批按 `KSP_PATH_MATRIX` **增量写路由** + dev 点击菜单目视；见 **`references/orchestrator/automated_parity_gate.md`**；`build` 通过不能证明可打开 |
| **侧栏点击后花屏：灰底+白字、多项像选中** | layout 用 JS 写 `style.background`，路由切换后 hover 残留，与 `.is-active` 白字叠加 | **`convert_layout_shell_checklist.md` §6.1**：CSS `:hover:not(.is-active)`；禁止 mouseenter 改 style |
| **侧栏完全点不动** | 误用 `router-link custom` + `href="#"` + `@click.prevent="navigate"`，`navigate` 未触发 | **标准 `router-link`** + `isLinkActive(to)`；批后 dev 连点 3 项；见 **`runnable_navigation_triangle.md` §6.2** |
| **滚动时侧栏跟着动** | 只迁 flex 外观，未迁 **滚动归属**（`fixed`/`h-svh`→视口锁定+主区滚动） | **`scroll_containment_parity.md`**；Layout 批闭合 SCC，批后主区滚、侧栏不动 |
| 合同登记表单与源不一致 | Vue 接 `ContractForm`(T015)，React 用 `DynamicContractForm`(T019) | 留痕写明选型；若要对等须 T019 或 batch-26 |

**核心结论**：返工主因 = **语义集成不完整**（CPG 未跑）+ **视觉语义根因**（CPG-A～K），不是 ui-parity 少调 2px。convert 阶段必须闭合 CPG，勿推给 Stage 4。

## Mandatory Pre-load（强制前置加载）

执行流程：
1. **【强制】Read [`references/convert/README.md`](../references/convert/README.md)** — convert 分册库索引与 **写码前必读** 纪律（§1～§6）
2. **【强制】Read [`references/convert/convert_parity_gates.md`](../references/convert/convert_parity_gates.md)** — CPG 总门禁；每批批前/批后全勾
3. **【强制】Read [`references/convert/ksp_path_mapping.md`](../references/convert/ksp_path_mapping.md)** — 落盘路径硬边界（每个 task 步骤 2.0）
4. **【强制】** 规范与工具：`references/spec/README.md`（ksp-spec）、`ksp-utils`（`validateKspPath` / `writeFileSafe`）
5. **【强制·每 task 写码前】** 按 README §3 对 **命中特征** Read 对应分册（**禁止** 只读本节 1～3 就开始写 Vue）
6. **【按需】** [`references/convert/conversion_rules.md`](../references/convert/conversion_rules.md) — Ant Design / Redux / Router 等映射细节
7. **【按需】** `scripts/convert/ksp-atomic-converter.ts` — 查 AST/映射常量；**非**必须先跑脚本才能 convert

## 分析产物强制输入（进入本阶段前必读，P0）

开始转换**任意组件前**须已读取（路径优先 **`proj-context/analyze/`**，无则回退根目录；布局见 `references/orchestrator/proj_context_layout.md`）：
           - `{targetPath}/proj-context/analyze/migrate-task-approved.md` — **convert 主源**（任务 id、源/目标路径、验收条；全量 `migrate-task.md` 仅检索）
- `{targetPath}/proj-context/analyze/INTERACTION_ANALYSIS.md` — 交互链、数据流、状态机
- `{targetPath}/proj-context/analyze/SOURCE_PROJECT_CONTEXT.md` — 源侧架构
- `{targetPath}/proj-context/analyze/TARGET_PROJECT_CONTEXT.md` — 目标侧映射与目标约束
- `{targetPath}/proj-context/analyze/UI_PARITY_BASELINE.md` — 排版/间距真值表
- **【v4.3 强制】** `{targetPath}/proj-context/analyze/KSP_PATH_MATRIX.md` — AI 审定路径矩阵
- **【P0】** [`references/convert/README.md`](../references/convert/README.md) — 分册库索引；**写码前按表 Read，不可跳过**
- **【v4.3 强制】** [`references/convert/ksp_path_mapping.md`](../references/convert/ksp_path_mapping.md) — 决策流程 + 硬边界（非脚本算路径）
- **【v4.18 强制·每批】** [`references/convert/convert_parity_gates.md`](../references/convert/convert_parity_gates.md) — CPG 总门禁（含 A～J 与 grep）
- **【v4.4 强制·P2-layout】** [`references/convert/convert_layout_shell_checklist.md`](../references/convert/convert_layout_shell_checklist.md) — Layout/侧栏壳样式与批后验收（CPG-C）
- **【P1 强制·每页 task】** [`references/convert/convert_business_page_styles.md`](../references/convert/convert_business_page_styles.md) — 无 Tailwind 时 scoped Less + §7 弹窗闭合
- React 源 **`client/src/tailwind-theme.css`**（或等价）— CPG-A 色令牌真值
- **【规范】** 仓库根 `VUE3_CODING_GUIDELINES_ksp.md` §2 — 目录树与分层职责
- `{targetPath}/proj-context/analyze/TARGET_PROJECT_CONTEXT.md` §4/§5 — 与矩阵一致

## 目录与落盘路径（P0 — 写码前，不可跳过）

> **结论**：目录在 **Stage 3 写码时即遵守** `VUE3_CODING_GUIDELINES_ksp.md` §2；路径 **由 analyze 阶段 AI 审定**，convert **信任任务表 + 矩阵**，脚本 **只校验不覆盖**。

### 分析 → 转换 契约

| 阶段 | 职责 |
|------|------|
| **2 analyze** | AI 产出 `KSP_PATH_MATRIX.md`，审定 `migrate-task.targetFile`（脚本 suggested 仅供参考） |
| **3 convert** | **2.0** 读审定路径 → `validateKspPath` 门禁 → 落盘；import `@/views`、`@/components` |
| **4+** | 不批量搬目录；route/assemble 对齐审定路径 |

### 单任务路径门禁（步骤 2.0）

每个 task 在 **读取 React 源之后、写 template 之前**：

1. 读 `migrate-task`：`sourceFile`、`targetFile`（及 `pathRationale` 若有）。
2. 读 `KSP_PATH_MATRIX.md` 对应行，确认与任务表一致。
3. 调用 **`KspValidator.validateKspPath(targetFile)`**（或对照 `ksp_path_mapping.md` §2.2）；不通过 → **先改矩阵/任务表**，禁止带病落盘。
4. **落盘路径 = 审定 `targetFile`**；勿用脚本 `getPageTargetPath` 覆盖（除非任务表标注 `pathSource: script-suggested` 且 analyze 未闭合）。
5. batch 摘要记录：`taskId | targetFile | validated`。

### 禁止与存量

- ❌ **自由发挥**（RST-1～7）：未读 React 全文、套他页映射、`el-tag type` 猜色、凭感觉改 UI → 见 [`react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md)
- ❌ 新建 `src/app/**`（greenfield）
- ❌ 扁平 `src/views/Foo.vue`（缺 feature 目录）
- ✅ 矩阵标注 `legacy-coexist` 时，可沿用存量路径；新文件仍按审定 目标路径

细则 → **`references/ksp_path_mapping.md` v2**；分层职责 → **`VUE3_CODING_GUIDELINES_ksp.md` §2**。

## 分批转换流程（固定，不可跳步）

> **P0 动态批量（v4.12）**：按 `batchWeight` 预算 **≤5/批** 装箱（light=1、medium=2、heavy=5）；轻量公共组件一批最多约 **5 个**；复杂组件常单独成批。**P1 仍 1 页/批**。算法与通用示例见 `references/orchestrator/convert_batch_workflow.md` §4.3.1、§4.5。

### 步骤 0：前置检查
- 确认 `migrate-task-approved.md`（或回退 `migrate-task.md`）可解析
- 确认分析产物完整
- 若 `proj-context/convert/CONVERT_BATCH_PLAN.md` 不存在 → 可调用 `generateBatchPlan()` 生成**初稿**（AI **须复核** taskWeights）

### 步骤 1：生成并确认分批计划
- 生成 `CONVERT_BATCH_PLAN.md`（含 `batchWeight`、`taskWeights`、`p0Profile`）
- 向用户展示计划要点（每批权重与档位，非仅 task 个数）
- 等待用户确认（口令：`确认 batch 计划`）

### 步骤 2：逐批执行（AI智能体核心工作）

对当前批的每个 taskId，执行以下 **AI手动转换流程**：

```
┌─ 2.0 路径门禁（P0，先于 2.1） ───────────────
│  ├── 读 migrate-task + KSP_PATH_MATRIX 审定 targetFile
│  ├── validateKspPath(targetFile) 门禁（对照指南 §2）
│  ├── 不通过 → 修正矩阵/任务表，禁止先写码
│  └── 禁止用脚本 suggested 覆盖已审定路径
│
├─ 2.1 准备阶段 — 逐行对照（P0 强制，违反即返工） ──
│  ├── 【强制】写码前：读 React `sourceFile` 全文（见上文 React 源真值 P0）
│  ├── 【强制】按 `references/convert/README.md` §3 Read 本 task 命中的所有分册（写 template 之前）
│  ├── 【强制·CPG-PRE】填 convert_parity_gates 批前项（A～J）；列 lucide import；rg framer-motion/echarts
│  ├── 【强制】读取 React 源文件**完整内容**（不能只看开头）！
│  │   ├── 若文件 >200 行 → 分段读取，偏移量递增直到覆盖所有行
│  │   ├── 页面类组件（通常 500-1500 行）→ 必须确认读到尾部
│  │   └── 译码规则：读取后先在脑中列出所有 UI 区块
│  ├── 【强制】逐区块识别，不得遗漏：
│  │   ├── 头部区域（标题 + 按钮）
│  │   ├── 统计卡片区（每个卡片的图标/颜色/数据）
│  │   ├── 图表区（SVG图表名称和参数）
│  │   ├── 表格/列表区（表头列名和数据源）
│  │   ├── 弹窗/抽屉区（对话框的内容和触发条件）
│  │   ├── **工具栏动作区**（每个 button 文案 + 背景色/style）
│  │   └── 底部/分页区
│  ├── 【强制】生成 **页面功能对照表**（落盘或写入 batch 摘要），至少包含：
│  │   ├── 工具栏按钮清单（文案 → 点击行为 → 打开的组件）
│  │   ├── 表格列名清单
│  │   ├── 弹窗/子组件清单（组件名 → 源路径 → 关键 props）
│  │   └── 持久化键名清单（localStorage / session 等）
│  ├── 调用 parseReactComponent() 获取AST结构化数据
│  ├── 阅读 INTERACTION_ANALYSIS 对应节
│  └── 理解组件：它做什么、有哪些状态、如何处理交互
│
├─ 2.2 模板转换（template） ───────────────────────
│  ├── 读懂 React JSX 的 DOM 结构
│  ├── 手写 Vue template（不是正则转换！）
│  ├── 条件渲染: {cond && <X/>} → v-if / v-else
│  ├── 列表渲染: {list.map(...)} → v-for
│  ├── 事件绑定: onClick={} → @click=""
│  ├── 动态属性: className={expr} → :class="expr"
│  ├── Antd组件: 参考 ANTD_API_PROP_MAP 做属性映射
│  └── 文案: 从React JSX逐字复制，禁止臆造
│
├─ 2.3 脚本转换（script setup） ───────────────────
│  ├── useState → ref() 或 reactive()
│  ├── useEffect(..., []) → onMounted()
│  ├── useEffect(..., [deps]) → watch(deps, ...)
│  ├── useMemo → computed()
│  ├── useCallback → 普通函数（Vue3无需手动缓存）
│  ├── Props 接口 → defineProps<T>()
│  ├── 事件回调 → defineEmits<T>()
│  ├── import React/antd 等 → 删除
│  └── import axios → import request from '@/utils/request'
│
├─ 2.4 样式转换（style） ──────────────────────────
│  ├── CSS-in-JS: 读JS对象 → 手写 Less
│  │   borderColor: '#2563EB' → border-color: #2563EB;
│  │   borderRadius: '8px' → border-radius: 8px;
│  ├── styled-components: 提取模板字符串 → Less类
│  ├── 动态样式: props.color → CSS变量 var(--color)
│  ├── className Tailwind → 转为 scoped Less 或保留
│  └── 添加 <style lang="less" scoped>
│
├─ 2.4b 跨组件集成（页面级 task 强制） ───────────
│  ├── 源文件中每个 `<XxxDialog` / `<CategoryManager` 在 Vue 父 template **均有 v-if + 挂载**
│  ├── 子组件 convert 产物已 import，**禁止** `onSave` / `onOpenXxx` 留 `TODO`
│  ├── 父子 props 与 React 同名语义：如 `subCategoryMap`、`manageableCategories`、`onOpenDictionaryManager`
│  ├── 子表单字段：源里有「子分类」等二级字段 → Vue 子 SFC 内必须有对应控件，且父级传入其依赖数据
│  └── 弹窗重开：子组件内对 `isOpen` + props 做 `watch` 同步内部列表（见 CategoryManager 模式）
│
├─ 2.4c 数据与副作用（页面级 task 强制） ─────────
│  ├── `useState(initialFieldConfigs)` → 使用 `data/*Seed.ts` 或从源文件 **完整复制** initial 数组，禁止 3～5 条 demo
│  ├── 提供 `buildXxxFromFields()` 等纯函数时，与源业务规则一致（如从字段反推 `subCategoryMap`）
│  ├── 所有 `useEffect` / 自动保存 → `onMounted` + `watch(..., { deep: true })`；**键名字面量**与 React 一致
│  └── 首次无 localStorage 时的默认写入逻辑与 React 一致（含 `categoryConfig` 等）
│
├─ 2.5 质量检查 ──────────────────────────────────
│  ├── 文案逐字对比（React源 vs Vue产物）
│  ├── **功能对照表逐项勾选**（按钮/列/弹窗/持久化）
│  ├── 调用 scanForGarbledText() 乱码扫描
│  ├── 调用 validateVueSfc() 编码规范检查
│  ├── 模板中无残留 React JSX ({cond && <.../>})
│  ├── 样式中无 JS 对象属性名 (borderColor:)
│  ├── 所有变量已定义、所有括号已闭合
│  └── 导入顺序: vue → third-party → @/ → 相对路径
│
└─ 2.6 落盘与记录 ────────────────────────────────
   ├── 调用 writeFileSafe() 写入 **2.0 确定的 目标路径**（非 React 镜像路径）
   ├── 更新 CONVERT_BATCH_PROGRESS.md（含 kspTargetPath）
   └── 展示本组件转换摘要（源路径 → 目标路径）
```

### 步骤 3：批后确认
- 展示本批所有组件转换结果
- **【强制·CPG-POST】** 对照 [`convert_parity_gates.md`](../references/convert/convert_parity_gates.md) 批后清单 **全勾**（A～E）；未勾不得 `继续下一批 convert`
- **批后验证（硬）**：`npm run build` 通过；**P1 页面批**另须 `npm run dev` 经 **layout 路由**打开本页，确认无 `__VUE_HMR_RUNTIME__` 白屏（仅 build 不足以发现 dev CDN 配置错误）
- **CPG grep（硬）**：本批目录无 `#8b5cf6`；无 `:icon="View"` 冒充查看；无残留 `<motion`；特性目录已扫全
- **P2-layout 批**：必须先完成 **`references/convert_layout_shell_checklist.md` §7** + CPG-C/LSC，并说明「本批仅侧栏壳、主区是否为占位」
- 落盘前 grep：`<motion`、`</motion>`、`????`、`\uFFFD`
- **含图例/双列图表的页面**：先填 **LCP 布局契约清单**（`../references/ui-parity/visual_contracts_parity.md`）；对照 React **页面入口** + 子组件；见 **`references/page_patterns.md`**
- 等待用户确认（口令：`继续下一批 convert`）

### 步骤 4：阶段闭合
- 所有批次完成 → 生成 `validation-report-convert.md`
- 展示报告 → 等待用户确认进入 ui-parity

## AI智能体转换详细指南

### 模板转换规则（必读）

#### 条件渲染
```
React: {visible && <Modal .../>}
Vue:   <ElDialog v-if="visible" v-model="visible" .../>

React: {status === 'ok' ? <SuccessIcon/> : <ErrorIcon/>}
Vue:   <SuccessIcon v-if="status === 'ok'"/>
       <ErrorIcon v-else/>
```

#### 列表渲染
```
React: {items.map(item => <ItemCard key={item.id} data={item}/>)}
Vue:   <ItemCard v-for="item in items" :key="item.id" :data="item"/>
```

#### 事件绑定
```
React: <button onClick={() => handleClick(id)}>删除</button>
Vue:   <ElButton @click="handleClick(id)">删除</ElButton>

React: <form onSubmit={handleSubmit}>
Vue:   <ElForm @submit.prevent="handleSubmit">
```

#### Ant Design → Element Plus 关键映射

| React (Antd) | Vue (Element Plus) | 注意事项 |
|---|---|---|
| `<Table columns={cols} dataSource={data}/>` | `<ElTable :data="data"><ElTableColumn v-for="col in columns" .../></ElTable>` | **结构重组**：columns 变为子元素 |
| `<Form form={form}>` | `<ElForm :model="form">` | form→:model |
| `<Form.Item name="xxx">` | `<ElFormItem prop="xxx">` | name→prop |
| `<Modal visible={show}>` | `<ElDialog v-model="show">` | visible→v-model |
| `<Input value={v} onChange={fn}/>` | `<ElInput v-model="v"/>` | value+onChange→v-model |
| `<Button danger>` | `<ElButton type="danger">` | danger→type |
| `<Input allowClear/>` | `<ElInput clearable/>` | allowClear→clearable |
| `<Select showSearch/>` | `<ElSelect filterable/>` | showSearch→filterable |
| `<Pagination current={p}/>` | `<ElPagination v-model:current-page="p"/>` | current→v-model:current-page |

> 完整43组件映射表见 `scripts/ksp-atomic-converter.ts` 中 `ANTD_API_PROP_MAP`

### 像素级对齐指南（P0 — 阶段 3 就做到，不要等阶段 4 补救）

> **核心原则**: Stage 3 产出的每个组件，在模板结构和样式精度上应已接近像素级对齐。Stage 4 只做壳层收敛和全局样式微调，不应重做单个组件。

#### Tailwind 类名保留（仅当目标工程已配置 Tailwind 时）

> **⚠️ 初始化骨架默认无 Tailwind**（如 `vue_v3`：`package.json` 无 `tailwindcss`）。此时**禁止**假设「`className`→`class` 逐字保留即可生效」——utility class **不产生任何 CSS**；须按 `UI_PARITY_BASELINE.md` 换算为 **scoped Less（BEM）** 或 inline style。  
> - **Layout 批**：`references/convert_layout_shell_checklist.md` §3  
> - **P1 业务页批**：`references/convert_business_page_styles.md`（**强制**；样例 `views/dashboard/index.vue`）

React 源码中的 Tailwind 类名在 Vue 中**完全通用**（仅当目标 `package.json` 已含 Tailwind 且 `main.ts`/PostCSS 已接入时），转换时**必须逐字保留**：

```
✅ 正确做法:
React: <div className="flex items-center gap-4 p-6 bg-white rounded-lg shadow-sm">
Vue:   <div class="flex items-center gap-4 p-6 bg-white rounded-lg shadow-sm">
       （只改 className → class，其他不变）

❌ 错误做法:
React: <div className="flex items-center gap-4 p-6 bg-white rounded-lg shadow-sm">
Vue:   <div>   ← 删掉了所有 Tailwind 类！
```

| React | Vue | 规则 |
|-------|-----|------|
| `className="text-sm font-medium text-gray-700"` | `class="text-sm font-medium text-gray-700"` | 逐字复制 |
| `className={clsx('px-4', active && 'bg-blue-50')}` | `:class="['px-4', { 'bg-blue-50': active }]"` | 动态类转:class数组/对象 |
| `className={`text-lg ${isBold ? 'font-bold' : ''}`}` | `:class="['text-lg', { 'font-bold': isBold }]"` | 模板字面量→数组+对象 |
| Tailwind 响应式: `md:flex-col` `lg:grid-cols-3` | **仅当**目标已装 Tailwind 时逐字保留 | 无 Tailwind 时须换算为 Less + **按语义选断点**（见下） |
| `grid grid-cols-3` + `sm:inline-flex` 同节点（TabsList） | **禁止**桌面误用 `inline-flex` | 无 Tailwind：**满宽 grid 三等分** — [`page_patterns.md`](../references/convert/page_patterns.md) **CPG-F** |
| Tailwind 状态: `hover:bg-gray-50` `focus:ring-2` | 完全保留 | 伪类在Vue中同样生效 |

**⚠️ 每条 Tailwind 类都有精确的像素含义，不能随意增删。** `p-6` = padding 24px，`gap-4` = gap 16px——删掉一个类就会产生像素偏差。

#### Inline Style 精确转换

React inline style 对象中的每个值都必须保留，只做 camelCase→kebab-case 和数值单位补充：

```
React: style={{ padding: '16px 24px', fontSize: 14, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
Vue:   :style="{ padding: '16px 24px', fontSize: '14px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }"

React: style={{ width: 200, height: 48 }}
Vue:   :style="{ width: '200px', height: '48px' }"

React: style={{ color: '#1E3A8A', fontWeight: 600 }}
Vue:   :style="{ color: '#1E3A8A', fontWeight: '600' }"
```

### 全局样式对齐（P0 — 避免全局CSS冲突）

> **核心原则**：Vue 项目的全局 CSS 必须与 React 源项目的全局样式**完全对齐**，不要添加 React 源没有的全局样式。

| 规则 | 说明 |
|------|------|
| **React 源有什么，Vue 就有什么** | 对照 React 的 `index.css`/`globals.css`/`theme.css`，一行不差地同步 |
| **React 源没有什么，Vue 就不加** | 不要在 Vue 项目中额外添加 `margin:0; padding:0;` 等全局硬重置，除非 React 源也有 |
| **CSS 变量必须一致** | `:root` 和 `.dark` 中的 CSS 变量值与 React 源完全一致 |
| **`@layer base` 必须一致** | `* { @apply border-border... }` 和 `body { @apply bg-background... }` 等 base 层规则逐行对齐 |
| **导入顺序一致** | CSS 文件导入顺序（fonts → tailwind → theme）与 React 源 `index.css` 一致 |

**⚠️ 常见坑：目标项目的 `base.css` 可能比 React 源多了全局重置样式，需要清理到与 React 源一致。**

| 规则 | 说明 |
|------|------|
| 无单位数值 → 加 `px` | `14` → `'14px'`, `200` → `'200px'` |
| 字符串值 → 原样保留 | `'16px 24px'` → `'16px 24px'` |
| 颜色值 → 原样保留 | `'#1E3A8A'`, `'rgba(0,0,0,0.1)'` |
| 变量引用 → 保留 | `theme.colors.primary` → `theme.colors.primary`（先在script中定义） |

#### 关键尺寸速查（Tailwind → px 对照）

| Tailwind | px | 常见用途 |
|----------|----|---------|
| `p-1` / `m-1` | 4px | 紧凑内边距 |
| `p-2` / `m-2` / `gap-2` | 8px | 小间距 |
| `p-3` / `m-3` / `gap-3` | 12px | 常规间距 |
| `p-4` / `m-4` / `gap-4` | 16px | 卡片内边距 |
| `p-6` / `m-6` / `gap-6` | 24px | 页面区块间距 |
| `text-xs` | 12px / line-height 16px | 辅助文字 |
| `text-sm` | 14px / line-height 20px | 小号正文（**仅当节点有 `text-sm` class**） |
| `text-base` | 16px / line-height 24px | **无 `text-*` 时的继承默认**（勿把兄弟节点的 sm 套到金额等） |
| `text-lg` | 18px / line-height 28px | 小标题 |
| `text-xl` | 20px / line-height 28px | 标题 |
| `text-2xl` | 24px / line-height 32px | 大标题 |
| `text-3xl` | 30px / line-height 36px | 统计大数（仪表盘等） |
| `text-4xl` | 36px / line-height 40px | 统计大数（统计分析等，**勿与 3xl 混用**） |

> **TCP（P0）**：逐节点对照 React；成对写 `font-size`+`line-height`；优先 `css-vars` 的 `var(--text-*)`。详见 `../references/ui-parity/visual_contracts_parity.md`。
| `rounded` | 4px | 默认圆角 |
| `rounded-md` | 6px | 中圆角 |
| `rounded-lg` | 8px | 卡片圆角 |
| `rounded-xl` | 12px | 大圆角 |
| `shadow-sm` | 0 1px 2px rgba(0,0,0,0.05) | 轻微阴影 |
| `shadow` | 0 1px 3px rgba(0,0,0,0.1)... | 默认阴影 |
| `shadow-md` | 0 4px 6px rgba(0,0,0,0.1)... | 中等阴影 |

### 样式转换规则

**CSS-in-JS 内联样式 → Vue :style**
```
React: <div style={{color: 'red', fontSize: 14}}>
Vue:   <div :style="{color: 'red', fontSize: '14px'}">
```

**CSS-in-JS styled → scoped Less**
```
React (styled-components):
  const Card = styled.div`
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 16px;
    &:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
  `

Vue (scoped Less):
  .card {
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 16px;
    &:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
  }
```

**⚠️ 重点：camelCase → kebab-case**
```
React JS对象:  { borderColor: '#2563EB', borderWidth: '1px' }
正确CSS:       border-color: #2563EB; border-width: 1px;
错误（旧版bug）: borderColor: '#2563EB'; borderWidth: '1px';  ← 这在CSS中无效！
```

### 脚本转换规则

#### 状态管理
```
React: const [name, setName] = useState<string>('')
Vue:   const name = ref<string>('')

React: const [form, setForm] = useState({name: '', age: 0})
Vue:   const form = reactive({name: '', age: 0})
       或 const form = ref({name: '', age: 0})
```

#### 副作用
```
React: useEffect(() => { fetchData() }, [])
Vue:   onMounted(() => { fetchData() })

React: useEffect(() => { doSomething() }, [query])
Vue:   watch(query, () => { doSomething() })

React: useEffect(() => { 
         const timer = setInterval(...)
         return () => clearInterval(timer)
       }, [])
Vue:   onMounted(() => { const timer = setInterval(...) })
       onUnmounted(() => { clearInterval(timer) })
```

#### 计算属性
```
React: const fullName = useMemo(() => `${first} ${last}`, [first, last])
Vue:   const fullName = computed(() => `${first} ${last}`)
```

#### Props
```
React: interface Props { title: string; count?: number }
       function Card({title, count = 0}: Props) { ... }

Vue:   interface Props { title: string; count?: number }
       const props = withDefaults(defineProps<Props>(), { count: 0 })
```

#### API调用
```
React: import axios from 'axios'
       axios.get('/api/data')

Vue:   import request from '@/utils/request'
       request.get('/api/data')
```

### 页面级功能对照表（模板 · 页面 task 必填）

转换 **页面 SFC**（`pages/*.tsx`）前填写，落盘建议路径：`proj-context/convert/convert-notes/{TaskId}-parity.md` 或写入 `proj-context/convert/CONVERT_BATCH_PROGRESS.md` 摘要。

| 类别 | React 真值（行号/片段） | Vue 目标 | 状态 |
|------|-------------------------|----------|------|
| 工具栏按钮 | 如：分类管理 / 字典管理 / 确认配置 | `FieldMaintenance.vue` 同文案同 style | ☐ |
| 表格列 | 列名列表 | `<th>` 一致 | ☐ |
| 弹窗挂载 | `<CategoryManager isOpen=…>` | `v-if` + import + props | ☐ |
| **弹窗可视（无 Tailwind 工程）** | 点「新增/新建」见居中模态、可关可提交 | 本页 import 的 Dialog/Form **scoped Less**；grep 无裸 utility | ☐ |
| 子表单字段 | `subCategory` select | `FieldConfigDialog` 内控件 + `subCategoryMap` | ☐ |
| localStorage | `fieldConfigsDraft` 等 | 同名键 + 加载/保存逻辑 | ☐ |
| 初始数据 | `initialFieldConfigs` 条数 | 与源条数一致或引用 Seed | ☐ |

**通过口径**：上表无未勾选项；`npm run build` 通过；父页能走通「打开分类管理 → 增子分类 → 保存 → 编辑字段选子分类」类主路径（以 `INTERACTION_ANALYSIS` 为准）。

### 跨组件集成契约（父页面 + 子 SFC）

1. **先 convert 子组件，再 convert 父页面**（batch 计划应体现依赖顺序，如 `FilterToolbar` → `DataFormPanel` → `ListPage`）。
2. 父页面 template 末尾对照 React `return (` 内 **所有** 条件渲染的 Dialog/Manager 组件。
3. **Callback props 模式**（`onClose` / `onSave` / `onOpenDictionaryManager`）：Vue 与 React 一致用函数 prop 时，父级必须传 **具名函数**，禁止空实现或 `/* TODO */`。
4. **共享只读数据**（`subCategoryMap`、`categories`）：父 `ref` + 子 `props`；子组件改数据通过 `onSave` 回写父级并 `localStorage`。
5. **子组件内部状态重置**：`watch(() => props.isOpen, …)` 在打开时从 props 重建列表（React `useEffect([isOpen, categories, subCategoryMap])` 同等）。
6. **Lucide / 图标**：`import { ChevronDown as X }` 时 template 必须用 `X` 或改回 `ChevronDown`，禁止未注册组件名。
7. **Layout / 壳层（P2-layout batch）**：执行前必读 **`convert_layout_shell_checklist.md`**；React `lucide-react` → `@lucide/vue`；一级菜单 `flex-start`+`gap:12px`；仅父级折叠项 `space-between`。

### 质量检查清单（每个组件落盘前必过）

**结构 + 语义（Stage 3 核心）**
- [ ] **文案保真**: 模板中所有中文/标点与React源逐字一致（不是意译！）
- [ ] **无乱码**: `scanForGarbledText()` 返回 `clean: true`
- [ ] **无JSX残留**: 模板中不存在 `{...}` 插值含JSX元素
- [ ] **无CSS-in-JS残留**: 样式中不存在JS对象属性名
- [ ] **UI区块不遗漏**: 在 React 源中列出的每个 UI 区块（标题、按钮、卡片、图表、表格、弹窗、分页）都在 Vue 模板中有对应
- [ ] **工具栏按钮不遗漏**: React 工具栏每个 `<button>` 文案在 Vue 中存在，且 `style`/`class` 可核对
- [ ] **表格列不遗漏**: React `<thead>` 每个 `<th>` 在 Vue 表头存在（列顺序一致）
- [ ] **子组件已挂载**: 源文件中出现的 Dialog/Manager 在父 Vue 中 `import` + 条件渲染，无 TODO 回调
- [ ] **二级表单字段**: 源 `FieldConfigDialog` 等中的 `subCategory`、字典来源等字段已迁移，非仅父表
- [ ] **初始数据完整**: 未用少量 hardcode 代替源 `initial*` 或 `proj-context`/`data/*Seed.ts`
- [ ] **副作用键名一致**: `localStorage`/`sessionStorage` 键与 React 字面量相同，含 mount 加载与变更保存
- [ ] **逐行对照完成**: React 源最后一行也已被读取和理解（不是只看了前 80 行就总结）
- [ ] **结构完整**: template → script setup → style scoped lang="less" 三块齐全
- [ ] **类型安全**: 无 `any`，Props/Emits有明确类型
- [ ] **导入正确**: 无 `import React`、无 `import axios`、正确用 `@/` 别名
- [ ] **代码闭合**: 所有 `{}` `()` `<>` 括号配对，函数体完整
- [ ] **变量定义**: 模板中引用的所有变量在 script 中已定义
- [ ] **编码规范**: 单引号、无分号、2空格缩进、kebab-case类名
- [ ] **目标路径**: 页面在 `src/views/<feature>/index.vue`；组件在 `src/components/**`；无 `src/app/**` 新文件
- [ ] **import 别名**: 使用 `@/components`、`@/views`，与落盘路径一致

**像素级对齐（Stage 3 就要做到，不留给 Stage 4）**
- [ ] **Tailwind策略已选对**: 目标有 Tailwind → class 逐字保留；**无 Tailwind** → P1 页用 `page-*`+scoped Less（**禁止**模板裸留 `flex`/`grid`/`p-*` utility）；**本页 import 的 Dialog/Form** 同策略（§7）；Layout 见 layout 清单 §3、业务页见 **`convert_business_page_styles.md`**
- [ ] **P1 弹窗冒烟**: 无 Tailwind 时批后已点「新增/新建」，模态可见可关（§7.3）
- [ ] **P1 页 Less 布局**: `views/*/index.vue` 的 style 含 toolbar `display:flex`、stats `grid`（或等价），非仅 `padding` 占位
- [ ] **壳层图标**: Layout/侧栏使用 `@lucide/vue`（若源为 lucide-react），未误换 EP 实心图标
- [ ] **Layout批flex**: 一级链接/菜单项非误用 `justify-between`（仅带 Chevron 父级两端对齐）
- [ ] **Tailwind类逐字保留**（仅 Tailwind 已接入时）: React `className` → Vue `class`，所有类名原封不动
- [ ] **动态类正确转换**: `className={clsx(...)}` / `className={`...`}` → `:class` 数组/对象语法
- [ ] **Inline style值不丢失**: 每个 `style={{...}}` 中的属性都在Vue `:style` 中有对应
- [ ] **数值单位补全**: 无单位数值已添加 `px`（`14` → `'14px'`）
- [ ] **颜色/阴影原样保留**: `#xxx`、`rgba(...)` 等精确复制
- [ ] **flex/grid布局结构一致**: 与React源的容器方向和子元素排列方式相同
- [ ] **间距一致**: `padding`/`margin`/`gap` 值与React源相同（Tailwind类名或inline style）
- [ ] **全局CSS对齐**: `base.css` 与 React 源一致，不额外添加全局重置；CSS 变量和 `@layer base` 逐行对照
- [ ] **CPG-H（TCP）**: `--ksp-font-sans` 对齐 React；本批文本 `font-size`+`line-height` 成对；禁页头/大数仅 `line-height:1.2`；foundation 后 grep 无分叉 `ui-sans-serif`
- [ ] **CPG-I（SPP）**: 根/区块/卡片/块内 gap·padding 与 React 一致（`gap-6`→24、`space-y-2`→8 等）
- [ ] **CPG-S（SSS）**: 页壳仅用全局 `.page-wrap` 等；scoped **无** `.page-wrap`/`.page-header` padding；tcp-spp 含 §6 壳层行；`spacing-page-ok` 前 **SSS-POST**
- [ ] **CPG-J（TDF-7）**: 裸 `<th>` 源 → **禁止** scoped `thead th { font-weight:400 }`；用 init `data-table.css`；tdf-ok 前 th Computed **700**
- [ ] **tcp-spp 留痕**: foundation → `T-FOUNDATION-parity.md`；P1 页 → `{TaskId}-tcp-spp.md`（含 **Computed 数值**）；progress 填 `tcpSppNotes`
- [ ] **fidelityOverall**: foundation → `typography-base-ok`+`spacing-base-ok`；P1 页 → `typography-page-ok`+`spacing-page-ok`+`structure-ok`（**禁止**仅 `structure-ok` 过批）

## 脚本API速查

```typescript
// AST解析（获取React组件结构化信息，供AI理解用）
parseReactComponent(filePath: string): ReactSemanticModel

// 乱码扫描（必须通过才能落盘）
scanForGarbledText(content: string): { clean: boolean; issues: string[] }

// 规范自校验
validateVueSfc(code: string, filePath: string): SelfValidateResult

// 代码格式化
formatWithKspSpec(code: string): string

// 安全文件写入
writeFileSafe(filePath: string, content: string): Promise<void>

// 分批计划生成
generateBatchPlan(migrateTaskPath: string, projContextPath: string): BatchPlan

// 分批进度更新
updateBatchProgress(batchId: string, taskResults: TaskResult[]): void
```

## 禁止行为（P0）

- ❌ **用正则自动生成Vue代码**——AI必须理解语义后手写
- ❌ **单轮对话全量转换**——必须分批，每批确认
- ❌ **「骨架页」未回填**——禁止只实现标题+统计卡+简表且无工具栏全按钮/全列/全弹窗
- ❌ **子组件 convert 完成但父页未接线**——禁止 `onSave`/`onOpenXxx` 留 `TODO` 即标 task 通过
- ❌ **极简 mock 数据代替源 initial 数组**——条数明显少于源文件（如 5 条 vs 50+ 条）即失败
- ❌ **把功能/持久化/子分类逻辑留给 ui-parity**——Stage 4 不负责补业务逻辑与子组件 props
- ❌ **跳过乱码扫描**——阻断项
- ❌ **CSS-in-JS属性名保持camelCase**——必须转为kebab-case
- ❌ **模板中残留React JSX**——必须完全转为Vue语法
- ❌ **臆造文案**——必须从React源逐字复制
- ❌ **降低门禁标准放行低质量代码**——一律严格门禁
- ❌ **未读分析产物即开始转换**——违反分析产物契约
- ❌ **按 React 目录镜像落盘**（`src/app/**`）——须在 analyze 矩阵审定 + convert 2.0 校验
- ❌ **用脚本启发式覆盖 AI 审定 targetFile**——脚本仅 suggested / validate
- ❌ **指望 assemble/fix 整体搬目录**——目录在 Stage 3 按审定路径落盘
- ❌ **调用 `convertComponent()` 代替 AI 手写**——v4.0+ 脚本无自动出码；仅 `parseReactComponent` / `scanForGarbledText` / `writeFileSafe` 等
- ❌ **Layout 批保留 init 顶栏叠套**——须整文件替换为 React 侧栏+`router-view` 结构
- ❌ **无 Tailwind 却删光 class 写简陋 Less**——须按 baseline 换算或先接入 Tailwind
- ❌ **无 Tailwind 却保留 React utility class 当布局**（`flex`/`grid`/`p-8` 等）——`build` 可通过但页面必乱；见 **`convert_business_page_styles.md`**
- ❌ **P1 页 batch 只 Less 化 `views/*/index.vue`，弹窗/Form 仍 utility-only**——用户会判定「没有新增表单」；见 **§7**
- ❌ **因 Dialog 在更早 P0 batch 已 passed 而跳过弹窗样式与新增冒烟**
- ❌ **从 vue_v2/vue_v1 复制页面样式**——仅 React 源 + 目标工程既有样例（如 dashboard）
- ❌ **壳层用 EP 图标替代 Lucide**——除非 analyze 明确映射表约定改写
- ❌ **P1 批 `fidelityOverall` 仅 `structure-ok` / `shell-ok`**——须含 `typography-page-ok` + `spacing-page-ok` + **`ist-ok`** + **`tdf-ok`**
- ❌ **P1 页批未建 `convert-notes/{batchId}-ist-inventory.md` 即写码**——见 [`interaction_subtree_parity.md`](../references/convert/interaction_subtree_parity.md)
- ❌ **关联/详情 Modal 内第二套简化详情**（内联 `el-dialog` stub）——须复用或实现完整 IST 叶子（如 `TableStructDetail`）；见 **CPG-K**
- ❌ **React antd/shadcn 主表默认 `el-table`**——须 TDF-PRE 书面选型；见 **CPG-J** / [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)
- ❌ **IST-POST 未勾 / 用户反馈子组件不对仍递增 `currentBatchId`**——记 `blockingDebt` + `rework`；见 [`convert_batch_workflow.md`](../references/orchestrator/convert_batch_workflow.md) §5.2
- ❌ **未写 `{TaskId}-tcp-spp.md` 即请用户确认 P1 batch**——见 `convert_parity_gates.md`
- ❌ **validation-report-convert 写「字号/间距移交 ui-parity」**——见 `report_templates.md`

## 阶段 3 闭合条件

同时满足：
- [ ] `CONVERT_BATCH_PLAN.md` 的 `planStatus=confirmed`
- [ ] 所有 batch 的 `status=passed` 且均有 `userConfirmedAt`
- [ ] `CONVERT_BATCH_PROGRESS.md` 的 `phase3Status=closed`
- [ ] 全项目 `.vue` 乱码扫描通过
- [ ] **高复杂度页面**（`INTERACTION_ANALYSIS` 标注 high 或源文件 >800 行）附有 **功能对照表** 且主交互路径已勾选
- [ ] **本阶段新写 `.vue`** 均落在 目标路径（抽查 + 禁止新增 `src/app/**`）
- [ ] `validation-report-convert.md` 已按 [`report_templates.md`](../references/orchestrator/report_templates.md) 填写（TCP foundation、分批 fidelity、**禁止**移交 ui-parity 措辞）
- [ ] `PIXEL_DEBT_TO_STAGE4.md` 存在且 **无 TCP/SPP 债务行**（模板 [`report_templates.md`](../references/orchestrator/report_templates.md)）
- [ ] 全部 P1 page task 有 `convert-notes/{TaskId}-tcp-spp.md`
- [ ] 全部 **P1 页批** 有 `convert-notes/{batchId}-ist-inventory.md` 且 IST-POST 通过
- [ ] `CONVERT_BATCH_PROGRESS.md` 无未闭合 **blockingDebt**（或用户书面豁免）
- [ ] 用户明确确认进入 **ui-parity（阶段 4）**

**进入 ui-parity 前自检一句**：若仍需在父页面「补按钮、补表格列、接 Dialog、补 localStorage」，则 **不得** 闭合 Stage 3，应回到 convert 修复。

## Resources

### scripts/
- `ksp-atomic-converter.ts` — 简化版工具脚本（AST解析 + 验证 + 格式化 + 分批管理），AI智能体在执行转换时应读取此文件获取类型定义和工具函数

### references/
- `ksp_path_mapping.md` — **React→目标落盘路径权威表**（analyze + convert 共用）
- **`convert_layout_shell_checklist.md`** — **P2-layout / Layout 壳**样式与验收（vue_v3 教训固化，批后必过）
- **`convert_parity_gates.md`** — **P1 页 / foundation** 批后 TCP+SPP+Computed 留痕模板
- **`convert_parity_gates.md`** — CPG A～K 批前/批后总门禁
- **`interaction_subtree_parity.md`** — CPG-K 交互子树（IST）闭合
- `conversion_rules.md` — 转换规则详细规格（保持原有参考价值）
