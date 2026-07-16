# Convert 视觉语义门禁（Convert Parity Gates, CPG）

> **Stage 3 每批必跑**。ui-parity 闭合每页 L4；**不能**补救本表根因（**TCP foundation 须在 Stage 3 首批完成**）。  
> 细则分册见下表；本文件是 **convert skill 总门禁**（针对**根因类型**，非单页清单）。

**写码前必读（P0）**：本文件是 **总索引**，不是唯一要读的一份。进入 convert、开批、开写每个 task 之前，须先 Read [`README.md`](README.md)（分册库纪律 + §3 全目录必读表），再按源文件特征 Read 下表对应 **分册正文**；**禁止** 只勾选本文件 checklist 却不打开分册。

## 十三类根因（CPG-A～L、S）

| 类 | 代号 | 本质 | 典型误判 |
|----|------|------|----------|
| **A 色令牌** | CPG-A | 未读 `tailwind-theme.css`，用侧栏紫/EP `type` 名/硬编码 `#8b5cf6` 代替 React `--primary` | 「build 过了就行」 |
| **B 图标栈** | CPG-B | `lucide-react` 与 `@element-plus/icons-vue` **同名不同形**（`Eye`≠`View`）；**convert 批即须 Lucide 同族**，禁止推迟 ui-parity | 按 import 名字 1:1 替换 |
| **C 壳层** | CPG-C | Layout 批未对照 `bg-primary/20`；滚动归属(SCC)未迁 | 只抄 flex 外观 |
| **D 动效引擎** | CPG-D | 删掉 `framer-motion` 后无 CSS 等价；误把柱图当 ECharts | 只留静态 div |
| **E 作用域** | CPG-E | 主色只写 `ksp-global` 全局 class，**同元素 scoped** 覆盖 (SCP-8) | 「已加 --ksp-primary」 |
| **F 响应式 Tab** | CPG-F | `grid grid-cols-3` + `sm:inline-flex` **误译**为桌面 `inline-flex`+满宽父级 → 条全宽、钮缩左 | 「Tailwind 响应式逐字保留即可」 |
| **G 指标卡行** | CPG-G | 图标与文案未包在同一 `flex gap-3` 组，`justify-between` 拆散 | 以为「都是 flex 就对」 |
| **H 排版/字栈** | CPG-H | **只扫 className、忽略 `@layer base` 隐式继承**；未读 `tailwind-theme.css` `--font-sans`；原生 input/button 误用 **EP 默认 14px**；`body` 与统计数字 **分叉 font-family** | 「字号移交 ui-parity」；「表单页统一 14px」 |
| **I 间距节奏** | CPG-I | 丢 `gap-6`/`space-y-2`/`p-6`；`space-y` 改散乱 margin；EP 卡体默认 padding | 「差不多 16px」 |
| **S 间距壳层** | CPG-S | 各页 scoped 重复 `.page-wrap`；只抄 padding 忽略 **margin+line-height**；无 `SPACING_TOKEN_MAP`；反馈偏宽时全局下调 padding | 「16px 折中」；交付后宽↔紧摆动 |
| **J 表格 DOM 族** | CPG-J | React **shadcn `ui/table` 或 antd `Table`**，Vue 用 **`el-table`** + 仅改字号/`:deep` | 「14px 对了就行」；行高仍松散；右侧留白 |
| **K 交互子树** | CPG-K | 主表 done 但 **关联→详情→嵌套** 用内联 stub；IST 节点缺失；**Modal 内表未 IST-PFG** | 「build 过了」；`structure-ok` 即过批 |
| **L 路由名注册** | CPG-L | Layout 菜单 `router-link :to="{ name }"` 引用全集 routeKey，foundation 批 router **未注册** → 展开菜单即 `No match for` | 「P2-tail 再写路由」；「build 过了侧栏能看就行」 |

**CPG-K 分册**：[`interaction_subtree_parity.md`](interaction_subtree_parity.md)（IST）。**禁止** P1 页批仅 `structure-ok` 无 `ist-ok` 请用户确认。

**CPG-S 分册**：[`spacing_shell_system.md`](../shared/spacing_shell_system.md)（SSS）。**foundation 批**须 `page-layout.css` + token 变量；**P1 页**禁止 scoped 重复页壳 padding；`spacing-page-ok` 须 **SSS-POST**。

**CPG-L 分册**：[`runnable_navigation_triangle.md`](../orchestrator/runnable_navigation_triangle.md)（RNT/RNR）。**foundation 批**须 `rnr-ok`；**P1 批**须把 stub **替换** 为真实页 `component`。

**CPG-J 分册**：ui-parity [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)（TDF）。**shadcn 源或 antd Table → convert 优先原生 `<table>`**；ui-parity 若已 `el-table` 且目视差 → **换 DOM 族**，禁止第三轮 deep。

### 色令牌三层（写码前必分清）

| 层 | React 来源 | Vue 落点 | 禁止 |
|----|------------|----------|------|
| **主题业务 primary** | `--primary` in `tailwind-theme.css` | `--ksp-primary` / `var(--ksp-primary)` | 业务区 `#8b5cf6` |
| **壳层侧栏高亮** | `bg-primary/20` + `text-primary` on `hsl(222…)` 底 | `layout/index.vue` active/logo | 紫块 `@nav-active-*` |
| **产品线语义色** | **本页** `productConfig` / `Badge`（见 RST） | 同值 hsl/hex **逐字复制** + 图标 | 套用他页 `productLineMap` 或全改成 primary |

分册：**[`semantic_color_convert.md`](semantic_color_convert.md)**、ui-parity [`layout_shell_color_parity.md`](../references/ui-parity/global_shell_parity.md)（LSC）

---

## 批前：写码前扫描（每个 task / 每批一次）

在 **2.1 读 React 全文之后、写 template 之前** 填写（可贴在批摘要）：

```
CPG-PRE:
- [ ] **RST**: 已读**本 task**全部 React 源全文；已填 RST-PRE（禁止套用他页映射）— [`react_source_strict_truth.md`](react_source_strict_truth.md)
- [ ] A: 已打开 tailwind-theme.css（或源内 theme 变量）并记录 --primary / --secondary；**页级** Badge/productConfig 已从**当前 Section**摘录
- [ ] B: 已列出 lucide-react import 全表 → 预定 Lucide SFC 或已登记 EP 异形对照
- [ ] C: 本 task 含 Layout? → convert_layout_shell_checklist + LSC + SCC
- [ ] D: rg "framer-motion|motion\." <source> → 有则 MOP 计划（CSS keyframes/hover/height transition）；有 echarts? → CEP
- [ ] E: 本特性目录（同路由族 components+views）将一并落盘，避免只改单文件
- [ ] F: 含 TabsList / 分段 Tab? → 读 [`page_patterns.md`](page_patterns.md) RSP-PRE（禁止无 Tailwind 时抄 sm:inline-flex）
- [ ] G: 含 StatCard/用量五卡/mini-stat? → 读 [`page_patterns.md`](page_patterns.md) MCR（icon+label 同一 leading 组）
- [ ] H: 已 Read **DSST** [`dual_source_style_truth.md`](../shared/dual_source_style_truth.md)：已 Read `@layer base`（button/input 默认）；已计划 **§5 节点矩阵** mandatory 行
- [ ] H: 已摘录 React `--font-sans`（`tailwind-theme.css`）；本批涉及 `text-*` 行高已对照 [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)
- [ ] H（仅 foundation 批）: 计划落盘 `ksp-global.css` + `main.ts` 导入顺序 + `convert-notes/T-FOUNDATION-parity.md`
- [ ] I: 已摘录本 task 根/section/卡片 **gap、p、space-y**（见 [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md) §2 三层）
- [ ] S: 已 Read [`spacing_shell_system.md`](../shared/spacing_shell_system.md)；已打开 `analyze/SPACING_TOKEN_MAP.md`；P1 页 **禁止** scoped `.page-wrap`/`.page-header` padding
- [ ] S（foundation）: 计划 `page-layout.css` + `ksp-global.css` spacing 变量与 token 表一致
- [ ] J: 含 Table? → `rg "ui/table|<Table|antd-table|<th "` 本 Section；已填 **TDF-PRE**（native / el-table；**裸 th 还是 TableHead**）— [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)
- [ ] K: **P1 页批** → 已建 `convert-notes/{batchId}-ist-inventory.md`；已 Read [`interaction_subtree_parity.md`](interaction_subtree_parity.md) IST-PRE — 登记 Modal/Drawer/Detail 全树
- [ ] L: **foundation 批** → 已从 `KSP_PATH_MATRIX` 提取 RNR 全集；计划 `router/index.ts` 为每个 menu `name` 注册 stub（[`runnable_navigation_triangle.md`](../orchestrator/runnable_navigation_triangle.md)）
- [ ] L: **P1 页批** → 本页 `name` 将 **替换** router 中 stub 的 `component`（非新增第二条路由）
```

### 特性目录（CPG-A/E）

同一 **路由族** 须一次扫全目录再写码，例如：

- `/main/tenants` → `tenant-list` + `tenant-create` + `views/tenant-create`
- `/main/dashboard` → `global-dashboard` + `views/global-dashboard`

```bash
# 将 <feature-dirs> 换成本批涉及目录
rg "#8b5cf6|a78bfa|139,\s*92,\s*246" vue_test/src/<feature-dirs> vue_test/src/views/<feature>
rg "type:\s*['\"]primary['\"]|el-tag.*type=" vue_test/src/<feature-dirs> --glob "*.{vue,ts}"
```

---

## 批后：硬门禁（步骤 3，与 build 并列）

**未全勾 → 本批不得请用户确认。**

**AUTOPARITY（与 ui-parity 衔接）**：P1 页批 CPG-POST 通过后，须在 `PAGE_PARITY_REGISTRY.json` 登记该页，以便阶段 4 跑 `npm run check:parity -- --page <PageKey>`（见 [`references/orchestrator/automated_parity_gate.md`](../../references/orchestrator/automated_parity_gate.md)）。**禁止** convert 批后仅 `structure-ok` 即期待 ui-parity 用人工目视补救 DOM 族（TDF/ICM）。

```
CPG-POST:
- [ ] build 通过；P1 页 dev 冒烟（layout 路由打开）
- [ ] A: 本批涉及目录无 #8b5cf6（layout 侧栏禁止紫 active/logo，见 LSC）
- [ ] B: 无 :icon="View" 冒充操作列查看；无未登记的 lucide→EP 同名替换
- [ ] C: Layout 批 → convert_layout_shell_checklist §7；非 Layout 批 → 侧栏 active 仍为蓝高亮非紫
- [ ] D: 源含 motion 的组件 → 柱/列表有 hover 或入场/切换过渡（MOP 目视一项）
- [ ] E: 含 wizard/step/selected 的 SFC → scoped 内 is-active/is-selected 使用 var(--ksp-primary)
- [ ] H: `{TaskId}-tcp-spp.md` 含 **DSST §5 mandatory 行**（筛选 input/button 无 React text-sm → Vue **16px**；button **500**）；无矩阵 **禁止** `typography-page-ok`
- [ ] H: `body`/`#app`/`--el-font-family` 同 `--ksp-font-sans`；无 `ui-sans-serif` 与 body 分叉栈（foundation 批后全库 grep）
- [ ] H: 本批新增文本样式成对 `font-size`+`line-height`（禁页头/大数仅 `line-height:1.2`）；foundation 批留痕 + DevTools 抽 3 点（页头/大数/表头或金额）
- [ ] I: 本批 flex/grid 容器 **gap** 与 React 一致（`gap-6`→24、`gap-4`→16、`space-y-2`→列 gap 8）；`el-card__body` 若用卡须 `padding:24px` 或等价
- [ ] J: shadcn/antd 主表 → 非仅 `el-table`+deep；或已 native `<table>` + `width:100%`；**裸 th** → 无 scoped `font-weight:400`，`data-table.css` th=700；TDF-POST 已勾
- [ ] K: **P1 页批** IST-POST 已勾；`{batchId}-ist-inventory.md` 已更新；深路径（关联→详情→嵌套）已点击冒烟；**含表节点 IST-PFG + 节点 tdf-ok**（HFSS）；`fidelityOverall` 含 **ist-ok** + **tdf-ok**
- [ ] L: **foundation 批** → RNR 表已写入 `T-FOUNDATION-parity.md`；dev **展开**各父菜单无 `No match for`；`fidelityOverall` 含 **rnr-ok**
- [ ] L: **P1 页批** → router 本页 `component` 已从 stub 换为真实 SFC；侧栏进入非 stub 页
- [ ] **留痕**：foundation → `convert-notes/T-FOUNDATION-parity.md`；P1 页 → `convert-notes/{TaskId}-tcp-spp.md` + **`convert-notes/{batchId}-ist-inventory.md`**（模板 [`interaction_subtree_parity.md`](interaction_subtree_parity.md)）；`CONVERT_BATCH_PROGRESS` 已填 `tcpSppNotes` + `istNotes` + 合规 `fidelityOverall`
```

### 禁止措辞与 fidelity（批失败）

| 禁止 | 说明 |
|------|------|
| `fidelityOverall` 仅 `structure-ok` / `shell-ok`（P1 页批） | 须 `typography-page-ok` + `spacing-page-ok` + `structure-ok` + **`ist-ok`** + **`tdf-ok`** |
| P1 页关联弹窗内 **第二套** 简化 `detail-block` | 须复用共享 `TableStructDetail` 或同级完整 SFC |
| 未建 `ist-inventory` 即请用户确认 batch | IST-PRE/POST 未跑 |
| validation 报告写「字号/间距全部移交 ui-parity」 | TCP/SPP foundation 须在 Stage 3 闭合 |
| CPG-POST 只勾 checkbox、留痕无 Computed 数值 | DevTools 3～4 点须写入 tcp-spp / T-FOUNDATION |
| `typography-page-ok` 无 DSST 节点矩阵 | 须 [`dual_source_style_truth.md`](../shared/dual_source_style_truth.md) §5 + Computed 抽样 |

### 统一 grep（Windows / cross-platform）

```bash
rg "#8b5cf6" vue_test/src --glob "!**/node_modules/**"
rg ":icon=\"View\"|from '@element-plus/icons-vue'.*\bView\b" vue_test/src --glob "*.vue"
rg "framer-motion" <react-source-dir>   # 批前：源仍有 motion 则 Vue 须有 MOP
rg "<motion" vue_test/src --glob "*.vue" # 批后：禁止残留 motion 标签
rg "ui-sans-serif" <target>/src --glob "*.{vue,css}"   # H：禁止与 --ksp-font-sans 分叉
rg "line-height:\s*1\.2" <target>/src --glob "*.vue"    # H：须改 var(--leading-*)
# I：批后 spot-check — 源含 gap-6 的页，Vue 须有 gap:\s*24px 或 var(--space-6)（勿仅 margin-bottom 凑）
```

---

## 决策树：图表 / 柱形区（CPG-D）

```
React 源该区块
├─ import echarts / ReactECharts → vue-echarts + 复制 option（CEP）
├─ import framer-motion + div 柱/列表 → CSS transition + @keyframes + :hover（MOP）
└─ 纯 Tailwind + 静态 div → scoped Less 尺寸/色字面量与源一致
```

**禁止**：源是 MOP 却去装 ECharts；源是 CEP 却用静态 div 冒充。

分册：ui-parity [`chart_engine_parity.md`](../references/ui-parity/chart_engine_parity.md)、[`global_shell_parity.md`](../references/ui-parity/global_shell_parity.md)

---

## 组件映射反模式（CPG-A/B，通用）

| React | 禁止 Vue | 正确 |
|-------|----------|------|
| `Badge variant="default"` | `el-tag type="primary"` | `ksp-badge--primary` |
| `Badge variant="secondary"` | `el-tag type="success"` | `ksp-badge--secondary` |
| `Button` default (`bg-primary`) | 侧栏紫实心 | `el-button type="primary"` + `--ksp-primary` |
| `Eye` (lucide) | `View` (EP) | `LucideEye.vue` 或登记对照表 |
| `Table` / `TableHead h-10` / `TableCell p-2` | `el-table` + 仅 `:deep` 改色 | 原生 `<table>` + th 40px / td 8px（TDF） |
| `bg-primary/10 text-primary` (StatCard) | `#8b5cf6` scoped | `var(--ksp-primary)` |

---

## 与 ui-parity 边界

| Stage 3 (CPG) 必须闭合 | Stage 4 (ui-parity) 必须闭合 |
|------------------------|-------------------------|
| **TCP foundation**（`--ksp-font-sans`、令牌、`main.ts` 顺序）、CPG A～J、本批 `{TaskId}-tcp-spp.md` **含 Computed 数值** | 每页 **L4 框体表**（[`templates.md`](../references/ui-parity/templates.md)：SPP 四行 + TCP + **列表页 TDF 两行** + **convert 留痕对照列** + Computed **复测** + 目视 |
| P1 页 `typography-page-ok` + `spacing-page-ok` | EP `:deep` / CHC/ICP；**禁止**因 convert 未写 tcp-spp 而在 ui-parity 整页重抄 TCP |
| 功能按钮/列/弹窗数量 | 非补整页业务逻辑 |

**PIXEL_DEBT_TO_STAGE4.md**：仅允许 **书面豁免** 或 **组件形态不可 1:1** 项；**禁止** 将 TCP/SPP 整体列入债务表。

---

## 分册索引

| 代号 | 文件 |
|------|------|
| CPG-A | [`semantic_color_convert.md`](semantic_color_convert.md) |
| CPG-B | [`icon_library_convert.md`](icon_library_convert.md) |
| CPG-C | [`convert_layout_shell_checklist.md`](convert_layout_shell_checklist.md)、[`scroll_containment_parity.md`](scroll_containment_parity.md) |
| CPG-D | ui-parity [`global_shell_parity.md`](../references/ui-parity/global_shell_parity.md)、[`chart_engine_parity.md`](../references/ui-parity/chart_engine_parity.md) |
| CPG-E | ui-parity [`semantic_color_parity.md`](../references/ui-parity/global_shell_parity.md) § SCP-8 |
| CPG-F | [`page_patterns.md`](page_patterns.md) |
| CPG-G | [`page_patterns.md`](page_patterns.md) |
| CPG-H | [`dual_source_style_truth.md`](../shared/dual_source_style_truth.md)（**DSST · P0**）、[`convert_business_page_styles.md`](convert_business_page_styles.md) §9、ui-parity [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md) |
| CPG-I | [`convert_business_page_styles.md`](convert_business_page_styles.md) §9.2、ui-parity [`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md) |
| CPG-S | [`spacing_shell_system.md`](../shared/spacing_shell_system.md)（**SSS · P0**）、[`global_shell_parity.md`](../ui-parity/global_shell_parity.md) 反模式 5～6 |
| CPG-J | ui-parity [`table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md) |
| CPG-K | [`interaction_subtree_parity.md`](interaction_subtree_parity.md)、[`interaction_subtree_parity.md`](interaction_subtree_parity.md) |


---

## [convert_parity_gates.md]

# TCP/SPP 批后留痕 — `{TaskId}-tcp-spp.md`

> **路径**：`{targetPath}/proj-context/convert/convert-notes/{TaskId}-tcp-spp.md`  
> **何时写**：foundation 批写 `T-FOUNDATION-parity.md`（本模板扩展版）；**每个 P1 页批** 的 page task **必须** 各写一份（或与 `T-FOUNDATION-parity.md` 合并仅 foundation 批）。  
> **权威分册**：[`visual_contracts_parity.md`](../../references/ui-parity/visual_contracts_parity.md)（TCP）、[`visual_contracts_parity.md`](../../references/ui-parity/visual_contracts_parity.md)（SPP）。

---

## 元数据

| 字段 | 值 |
|------|-----|
| taskId | `{TaskId}` |
| batchId | `{batchId}` |
| sourceFile | `{react path}` |
| targetFile | `{vue path}` |
| batchTier | `foundation` \| `P1-page` \| `P0` \| `P2-tail` |
| fidelityOverall | 见下表「必填组合」 |

### fidelityOverall 必填组合（禁止单独 `structure-ok` / `shell-ok` 过批）

| batchTier | 必须同时包含 |
|-----------|----------------|
| **foundation** | `typography-base-ok` + `spacing-base-ok` +（`shell-ok` 可选） |
| **P1-page** | `typography-page-ok` + `spacing-page-ok` + `structure-ok` |
| **P0 / P2-tail** | 若本批无页面排版：至少 `structure-ok`；若改全局样式则 `typography-base-ok` |

---

## TCP — 排版（逐节点，≥5 行 + DSST mandatory）

> **DSST mandatory**（[`dual_source_style_truth.md`](../shared/dual_source_style_truth.md) §5）：筛选 input/select、工具栏 button **无 React text-sm** → **16px**；button **font-weight 500**（若 `@layer base` 如此）。**禁止**无下列行标 `typography-page-ok`。

| # | 节点/区块 | React 证据（class 或 **继承 base**） | font-size | line-height | font-weight | font-family | Vue 选择器 | CPG-H |
|---|-----------|---------------------------|-----------|-------------|-------------|-------------|------------|-------|
| DSST-1 | 筛选 input/select | 无 text-sm → **base** | 16px | | 400 | | | ☐ |
| DSST-2 | 工具栏 button | 无 text-sm → **base** | 16px | | **500** | | | ☐ |
| 1 | 页标题 | e.g. `text-2xl` | | | | 继承 / sans | | ☐ |
| 2 | 副标题 | e.g. `text-sm` | | | | | | ☐ |
| 3 | 统计大数 | e.g. `text-3xl` / `text-4xl` | | | | sans? | | ☐ |
| 4 | 列表金额 | **无 text-\*** → base | | | | | | ☐ |
| 5 | 表头/工具栏 | EP 区须标 `:deep` | | | | | | ☐ |

**禁止**：整块统一 `14px`；页头/大数仅 `line-height: 1.2`（须 `var(--leading-*)`）。

---

## SPP — 间距（四层，每层 ≥1 行）

| 层 | React 证据 | px 等价 | Vue 选择器 / 规则 | CPG-I |
|----|------------|---------|-------------------|-------|
| **L1 页面栈** | e.g. 根 `gap-6` | 24 | | ☐ |
| **L2 区块 grid** | e.g. `grid gap-6` | 24 | | ☐ |
| **L3 卡 padding** | e.g. `p-6` | 24 | `el-card__body` :deep 若用 EP | ☐ |
| **L4 块内/工具栏** | e.g. `space-y-2` / `gap-4` | 8 / 16 | | ☐ |

---

## Computed 抽样（批后必填数值，非只勾 ☐）

同视口 **≥1280px**；React dev 与 Vue dev（经 layout）各抄 **Computed**：

| 抽样点 | React Computed | Vue Computed | Δ | 通过 |
|--------|----------------|--------------|---|------|
| 页标题 | font-size / line-height | | ≤2px | ☐ |
| 统计大数或首屏主数字 | | | ≤2px | ☐ |
| 列表金额或表头 | | | ≤2px | ☐ |
| 页面根 gap（SPP L1） | gap | | ≤2px | ☐ |

---

## CPG-POST 勾连

- [ ] H：`--ksp-font-sans` 与 React `tailwind-theme.css` `--font-sans` 一致；无 `ui-sans-serif` 与 body 分叉栈
- [ ] I：本批 flex/grid 的 gap/p/space-y 与 React 一致
- [ ] 本文件已落盘；`CONVERT_BATCH_PROGRESS.md` 该 task 的 `fidelityOverall` 已更新

---

## 与 ui-parity 衔接

阶段 4 填 [`templates.md`](../../references/ui-parity/templates.md) 时，**「convert 留痕值」列** 须引用本文件 Computed 表；ui-parity **复测** Δ，非整页重写 TCP/SPP。
