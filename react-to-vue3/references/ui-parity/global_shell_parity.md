# Global Shell Parity（全局壳层与主题合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [global_shell_parity.md]

# 全局 CSS 与 DOM 结构对齐 — 底层反模式（P0）

> ui-parity / convert 共用。出现「整页间距错乱」「图标与文案错位」时，**先查本节再改数值**。

## 反模式 1：前缀选择器误命中子节点（布局灾难）

### 现象

- 页头与内容区之间异常留白；`page-title` / `page-subtitle` 像独立「方块」；
- 分页区的 `page-info` / `page-controls` 也被挤出内边距；
- 仪表盘双列图表与统计卡行宽不对齐。

### 根因（机制）

使用 `[class^='page-']` 等**前缀选择器**做「页面级」样式时，会同时命中：

- ✅ 页面根：`page-dashboard`、`page-contract-archive`
- ❌ 语义子节点：`page-header`、`page-title`、`page-subtitle`、`page-info`、`page-controls` …

子节点被施加 **整页级 `padding`（如 32px）**，破坏 React 中「仅根容器 `p-8`、子块各自 `mb-*`」的盒模型分层。

### 强制规则

| 允许 | 禁止 |
|------|------|
| 枚举页面根：`.page-dashboard, .page-contract-archive, …` | `[class^='page-']` 作用于 padding/margin |
| 子选择器：`.page-dashboard .page-header { margin-bottom: … }` | 把 `page-*` 当作「任意 BEM 块」全局匹配 |
| 或统一根类：`.ksp-page-root`（convert 落盘时写入） | 裸 `.panel` / `.card` 全局阴影（易误伤 statistics 等） |

### 验收

改 `ksp-global.css` 后，DevTools 选中 `page-header`：**不得**出现来自全局的 `padding: 32px`。

---

## 反模式 2：用设计令牌替代 DOM 信息架构（图标错位）

### 现象

- 合同登记（`ContractArchive`）统计条：图标在左、数字在右，但**图标未与标签同一行**；
- 缺少 React 的水印大图标与 `flex items-center gap-2` 标签行。

### 根因（机制）

convert / ui-parity 只搬运**颜色、圆角、padding 数值**，把 React 的**两层结构**压扁为一层 flex：

```text
React（真值）                    错误 Vue（常见）
┌─ card ─────────────────┐      ┌─ card (flex row) ────┐
│ watermark (absolute)   │      │ icon │ label         │
│ ┌ inner ────────────┐ │      │      │ number        │
│ │ row: icon + label │ │      └──────────────────────┘
│ │ number (block)    │ │
│ └───────────────────┘ │
└────────────────────────┘
```

Tailwind 的 `flex items-center gap-2 mb-2` 表达的是**行内图标+文案**，不是「左侧一列图标 + 右侧整块文字」。

### 强制规则（统计条 / mini-stat）

对照 React 页面入口，须保留：

1. `relative overflow-hidden` 卡片根；
2. 可选 `absolute` 水印图标（`size-24` + `rotate` + `opacity-30`）；
3. `relative z-10` 内容区；
4. **标签行**：`display:flex; align-items:center; gap:8px` + 小图标（20px）+ `stat-label`；
5. **数字行**：独立块级 `text-3xl font-bold`。

### 验收

与 React 同路由并排：标签行图标与「合同总数」**垂直居中同一行**；数字在下一行左对齐标签行起点（非图标列下方）。

---

## 反模式 3：跨页「图表壳」补丁未区分页面语义

> **通用根因（必读）**：[`visual_contracts_parity.md`](visual_contracts_parity.md) — 令牌对齐 ≠ 布局契约；症状对立法；子组件级迁移盲区。

### 现象

- 为对齐图表高度设置 `chart-body { min-height: 400px }`，导致仪表盘区块被撑高、行距失衡；
- **仪表盘双列**：饼图被撑得巨大、**图例在视口外或看不见**；折线图 **纵向压扁**、Y 轴刻度错位；
- 统计卡水印图标「几乎看不见」（若误把 opacity 调到 0.01 或叠了错误 filter）。

### 根因

把 **图表技术实现**（SVG 尺寸）与 **页面栅格节奏**（`mb-8` / `gap-6`）混为一谈，用统一 min-height 代替 React 内联/固定 SVG 尺寸。

**机制（仪表盘高发）**：

```text
charts-grid { align-items: stretch }   ← 两列强制等高
  └ chart-panel { display:flex; flex-direction:column }
       └ chart-body { flex: 1 }         ← 饼图区吃掉整列剩余高度
       └ legend-list                    ← 被挤到列底或视口外
```

React 真值：饼图 `svg width={400} height={400}` **块级居中** + 图例 `mt-4`；折线 `svg width={800} height={400}` **固定高度**；页面为 **grid stretch 双卡等高** + **panel 内三区**（标题 / 绘图区 / 图例），**无**「给 SVG 本身 flex:1」。

### 规则

- **双列外框等高**：`charts-grid { align-items: stretch }` + `.chart-panel { display:flex; flex-direction:column; height:100% }`；
- **图表区**：`.chart-body { flex:1; min-height:400px; align-items:center }`（区增高、图定高），**禁止**给饼图 path 单独 `flex:1` 撑满；
- 饼图：固定 `viewBox` + `max-width: 400px` + `aspect-ratio: 1`；
- 折线图：`max-width: 800px` + **`height: 400px`**（与 React `svg height={400}` 一致），**禁止**仅用 `aspect-ratio` 随列宽缩小高度；
- 图例/Tab：`flex-shrink: 0; margin-top: 16px`，字号 `text-sm` 14px / 折线图例 `text-xs` 12px。

### 验收（合同仪表盘 `/main/dashboard`）

- 饼图下方可见 5 行图例（投资类…其他合同）；
- 折线图高度与 React 并排接近 2:1 宽扁比例，底部图例完整；
- 双列白卡 **外框底部齐平**（`stretch`）。

---

## 反模式 4：Tailwind→px 查表但忽略继承与字体栈（字号「像又不像」）

> **通用根因（必读）**：[`visual_contracts_parity.md`](visual_contracts_parity.md) — 令牌表 ≠ 排版契约；无 `text-*` = `text-base`；须成对行高 + 按节点填 TCP。

### 现象

- 页头、统计数字、列表右侧金额 **整体偏小** 或与 React 并排 **同级字一样高**；
- `UI_PARITY_BASELINE` 写了 14px/30px，目视仍不对；
- 仅改 `ksp-global` 页头后，业务区 scoped 仍大量裸 `14px`。

### 根因（机制）

```text
React 同一 flex 行：
  <p className="text-sm">名称</p>     → 14px + leading-sm
  <motion.div className="font-semibold">金额</motion.div>  → 继承 16px base（无 text-sm！）

错误 Vue：.rank-amount { font-size: 14px }  ← 误用兄弟节点的 sm

叠加：body 为 PingFang/雅黑，React 为 ui-sans-serif → 同 px 视觉仍偏小
仅写 font-size 无 line-height → 行盒偏紧
```

### 规则

1. **每个文本节点**单独查 React class；**无 `text-*` → `--text-base` + `--leading-base`**。  
2. `font-size` 与 `line-height` **成对**（`css-vars.css` 中 `--text-*` / `--leading-*`）。  
3. 渐变统计卡、排名金额等：块级 **`ui-sans-serif` 栈**（与 G.20 中文 body 并存，不全局替换 body）。  
4. **禁止**「整表/整列表统一 14px」；**禁止**未填 TCP 闭合 ui-parity。  
5. 验收：DevTools **Computed** 抽 3 点（标题 / 大数 / 金额）与 React 一致。

### 验收（合同仪表盘示例）

| 节点 | React | Vue 应达到 |
|------|-------|------------|
| 统计值 | `text-3xl` | `var(--text-3xl)` + leading |
| 排名名称 | `text-sm` | `var(--text-sm)` + leading |
| 排名金额 | 仅 `font-semibold` + 色 | `var(--text-base)`，**非** 14px |

---

## 反模式 5：各页 scoped 重复页壳 padding（SSS-1）

### 现象

- 多业务页各自 `.page-wrap { padding: 24px }`、`.page-header { padding: 20px }`；
- 交付后改间距须改 N 个 SFC；line-height 28px 与 padding 叠加导致「偏宽」。

### 规则

| 允许 | 禁止 |
|------|------|
| init 生成 `page-layout.css` + `ksp-global.css` 变量 | P1 页 scoped 定义 `.page-wrap`/`.page-header` padding |
| Layout 用 `--ksp-sidebar-*` | magic number 与 token 表并存 |

分册：[`spacing_shell_system.md`](../shared/spacing_shell_system.md)

---

## 反模式 6：反馈偏宽时只下调 padding（SSS-4）

### 现象

- 用户说留白大 → Agent 把 `--ksp-page-padding` 从 24 改 16 → 整体过紧；
- 未先查 h2 margin、line-height 叠加。

### 规则

1. **先** `h1–h4, p { margin: 0 }` + 对齐 base `line-height: 1.5`  
2. **再** 对照 `SPACING_TOKEN_MAP.md` 对齐 padding  
3. **禁止**无 L4/SSS 框高对账的全局「折中 px」

---

## 与阶段分工

| 问题类型 | 责任阶段 |
|----------|----------|
| mini-stat DOM 压扁 | **convert**（`convert_business_page_styles.md` §统计条） |
| `[class^='page-']` 误命中 | **ui-parity** 写 global 前必读本节；若 convert 已写错 class 命名，可回退 convert |
| 图表 min-height 撑版 | **ui-parity** 按页调整，禁止全局一刀切 |
| 字号/行高/继承/字栈 | **convert** + **ui-parity**（`visual_contracts_parity.md` TCP） |
| 页壳/侧栏 spacing 宽↔紧摆动 | **analyze** token 表 + **init** `page-layout.css` + **SSS** 框高对账 |
| 工具栏按钮大小不一、圆角不齐 | **ui-parity**（`visual_contracts_parity.md` BCP + TLC） |
| 输入框矮于按钮、圆角 4px vs 8px | **ui-parity**（`visual_contracts_parity.md` CHC） |

---

## 反模式 5：Element Plus 按钮仅改色、未统一几何（BCP）

> **必读**：[`visual_contracts_parity.md`](visual_contracts_parity.md)

### 现象

- 并排「新增」「批量导入」高度/圆角不一致；与左侧文案垂直不齐；全站 `.btn-import` 各自为政。

### 根因

`type="primary"` 与 default + `background` 覆盖 → EP 两套盒模型；未使用 `.ksp-action-btns` 统一 `height/padding/border-radius`。

### 规则

1. 实心工具栏按钮外包 **`.ksp-action-btns`**。  
2. 几何见 `css-vars` 的 `--ksp-btn-*`；**禁止** scoped 只写 `background`。  
3. TLC：`.filter-actions { align-items: center; justify-content: space-between; }`。

---

## 反模式 6：仅 BCP 未做 CHC（输入与按钮两套尺度）

> **必读**：[`visual_contracts_parity.md`](visual_contracts_parity.md)

### 现象

- 按钮已对齐，但 `el-input`/`el-select` 仍 **32px、4px 圆角**，按钮 **40px、8px 圆角**。

### 规则

1. 工具栏行加 **`.ksp-toolbar-row`**，`--ksp-control-height: 40px`。  
2. 统一 `el-input__wrapper` / `el-select__wrapper` 与按钮外廓；**select wrapper 须 `display: flex` + `width: 100%`**。  
3. **禁止** 只修 BCP 不抬输入框。

---

## 反模式 7：CHC 误用 `inline-flex` 导致下拉框无字

> **必读**：[`visual_contracts_parity.md`](visual_contracts_parity.md) §3–§4

### 现象

- 工具栏 `el-select` 仅见边框与箭头，**选中项/占位文案全空**；弹窗内 select 偶发同现象。

### 根因

- `.el-select__wrapper { display: inline-flex }` 宽度收缩；EP 文案在 `.el-select__placeholder`（`overflow: hidden; width: 100%`）内被裁空。

### 规则

1. **禁止** 对 select wrapper 使用 `inline-flex`（无 `width: 100%`）。  
2. 强制：`display: flex`、`width: 100%`；`.el-select__selection { flex: 1; min-width: 0 }`。  
3. `.el-select__placeholder`（及 `span`）：`z-index: 0`、`color`、`-webkit-text-fill-color: currentColor`。  
4. 弹窗/表单：`.el-dialog .el-select`、`.el-form .el-select` 同步上述规则。

---

## 反模式 8：shadcn 表误用 `el-table` + 仅靠 `:deep`（TDF）

> **必读**：[`table_dom_family_parity.md`](table_dom_family_parity.md)（CPG-J）

### 现象

- 表头/单元格字号已是 14px，但与 React 并排仍 **行高松散、双线、列对齐怪**；
- 多轮 ui-parity 加 `:deep(.el-table__cell)` 仍「差很多」。

### 根因

- React 为 **原生 `<table>`**（`TableHead h-10`、`TableCell p-2`）；Vue 为 **EP 双层 `.cell`**，盒模型不同族。

### 规则

1. 批前 **TDF-PRE**：shadcn 源 → **优先原生 `<table>`**（convert）或 **结构返工**（ui-parity）。  
2. **禁止** 未填 L4「th 40px / td 8px」即标 ✅。  
3. 用户反馈「差很多」→ **换 DOM 族**，禁止第三轮 deep 堆叠。

---

## 反模式 9：侧栏一级/二级菜单共用 14px（SNP）

> **必读**：[`sidebar_nav_typography_parity.md`](sidebar_nav_typography_parity.md)

### 现象

- 侧栏一级与「参数维护」子项看起来一样大；整体比 React 偏小。

### 根因

- 将业务页「导航 = 14px」套到 Layout；忽略 React 一级 **仅 font-medium → 16px**。

### 规则

1. `.nav-label` → `--text-base`；`.nav-child-label` → `--text-sm`。  
2. **禁止** `.nav-item` 与 `.nav-child` 共用一条 `font-size`。  
3. 侧栏容器加 `.ksp-tcp-sans`；F.18 gap 表须含 SNP Computed 行。

---

## [global_local_utility_parity.md]

# 全局工具类 vs 页级语义（Global–Local Utility Parity · GLU）

> **根本问题**：迁移阶段为提速沉淀了 **全局工具类**（`.ksp-action-btns`、`.ksp-badge`、`.ksp-filter-row` 等），但 React 真值常在 **组件默认 + 页内 `className` 覆盖** 的组合上。只套全局类、不读页内覆盖 → **纸面 class→px 闭合、肉眼仍差**。
>
> **适用**：任何已引入 `ksp-global.css` 的业务页；与 BCP、SCP、CHC、GCC 并列，闭合前 **RST 须 grep 页内覆盖**。

---

## 1. 三层真值（优先级）

| 优先级 | 真值 | 示例 |
|:------:|------|------|
| **1** | **页内 `className` / props** | `Badge className="font-normal"`、`Button` default `min-h-9` |
| **2** | shadcn **组件 cva 默认** | `badge.tsx` 基类 `font-semibold`；`button.tsx` default `min-h-9` |
| **3** | Vue **全局工具类** | `.ksp-action-btns` 40px、`.ksp-badge` 600 |

**闭合规则**：Vue 落盘须对齐 **优先级 1**；全局类仅当 React 该节点 **无页内覆盖** 且与 cva 默认一致时方可套用。

---

## 2. 通用根因矩阵

| ID | 根因 | React 典型 | Vue 误用 | 契约 |
|----|------|------------|----------|------|
| **GLU-1** | **全局 BCP 硬套** | 单钮 `Button` default **36px** | `.ksp-action-btns` **40px** | [`visual_contracts_parity.md`](visual_contracts_parity.md) §F → **`.ksp-btn-default-sm`** |
| **GLU-2** | **全局 SCP 忽略页内字重** | `Badge` + **`font-normal`** | `.ksp-badge { font-weight:600 }` | **`.ksp-badge--normal`** 或页内 scoped |
| **GLU-3** | **EP 默认能力 React 无** | `Input` 无 clear | `el-input` **`clearable`** | 对照 React props；**禁止**为「方便」开 EP 独有能力 |
| **GLU-4** | **F 层族 + 全局皮** | shadcn Pagination **ghost** | `el-pagination` **`background`** | [`pagination_parity.md`](pagination_parity.md) → **`.ksp-pagination-ghost`** |
| **GLU-5** | **只读组件库不读 Section** | `badge.tsx` 写 semibold | 未 grep 页内 `font-normal` | RST：`rg "className=" <Section.tsx>` |

---

## 3. 强制规程（每页改码前 · GLU-PRE）

```bash
# 1. 页内覆盖（优先于组件默认）
rg 'className=|font-normal|font-semibold|min-h-9|size="sm"|clearable|background' <Page>/**/*.tsx

# 2. 拟套用的全局类是否与本页 React 一致
rg 'ksp-action-btns|ksp-badge|ksp-filter-row' vue_test/src/... 
```

| 检查项 | 通过 |
|--------|------|
| 每个 `.ksp-*` 在 L4 表有 **React 节点 + 页内 class** 依据 | ⬜ |
| 单钮页头未套 `.ksp-action-btns`（40px 双钮容器） | ⬜ |
| Badge 已 grep `font-normal` / `font-semibold` | ⬜ |
| `el-input`/`el-pagination` 无 React 不存在的 `clearable`/`background` | ⬜ |

---

## 4. Vue 落盘（`ksp-global.css` 页级例外类）

| 全局类 | 几何/语义 | 何时用 | 禁止 |
|--------|-----------|--------|------|
| **`.ksp-btn-default-sm`** | 36×6px，gap 8px | React `Button` default / `min-h-9` **单钮** | 双钮工具栏（用 `.ksp-action-btns` 40px） |
| **`.ksp-badge--normal`** | `font-weight:400` | React 页内 `Badge … font-normal` | 未 grep 即全局改 `.ksp-badge` |
| **`.ksp-pagination-ghost`** | 32×32 ghost + active primary | React `ui/pagination` | `el-pagination` + `background` |

页内 scoped **仍须**当全局类无法表达 React 独覆盖时使用（优先级高于全局）。

---

## 5. 与 GCC / L4 的关系

| 现象 | 归因 |
|------|------|
| L4 写 Δ=0 但按钮偏高、tag 偏粗、分页偏厚 | **GLU** + **GCC-F**（未测 Computed height/font-weight） |
| `check:parity` ✅ 仍差 | F 层 PGN/GLU-3 或 G 层未 Computed |

L4 框体表对 GLU 相关行 **必填 React/Vue Computed**（height、font-weight、pager 项 background-color）。

---

## 6. 反模式

| ID | 反模式 |
|----|--------|
| GLU-A | 全站 `.ksp-action-btns` 套所有 `el-button type="primary"` |
| GLU-B | 读 `badge.tsx` cva 默认，忽略 Section 上 `font-normal` |
| GLU-C | 「EP 自带 clearable 更好」未对照 React |
| GLU-D | `:deep` 压 `el-pagination` 仍保留 `background` |
| GLU-E | 纸面写「≤4px ⏸」却标 ✅（与 **L4-17** 叠加） |

---

## 7. 批后 grep（特性目录）

```bash
rg "ksp-action-btns" vue_test/src --glob '*.vue'   # 逐文件对照 React 是否双钮 40px
rg "clearable" vue_test/src/components/<feature>
rg "el-pagination[^>]*background|<el-pagination[^>]+background" vue_test/src
```

---

## [layout_shell_color_parity.md]

# 壳层侧栏色（Layout Shell Color, LSC）

> **P0**：侧栏深海蓝底 + **业务 primary 亮蓝** 高亮；**不是** `#8b5cf6` 紫色导航块。

## React 真值（`Layout.tsx`）

| 区域 | React class / 色 |
|------|------------------|
| 侧栏底 | `bg-[hsl(222_47%_11%)]` 深海蓝 |
| Logo | `bg-primary text-primary-foreground` → **亮蓝** |
| 菜单 active | `bg-primary/20 text-primary` → **20% 蓝底 + 蓝字** |
| 菜单 hover | `hover:bg-white/10 hover:text-white` |

## 反模式（LSC-1～3）

| ID | 误做 | 后果 |
|----|------|------|
| LSC-1 | `@nav-active-bg: rgba(139,92,246,0.2)` | 当前项整块发紫 |
| LSC-2 | Logo `@primary: #8b5cf6` | 与 React 蓝 Logo 不一致 |
| LSC-3 | 把 SCP 的「禁止 #8b5cf6」理解成「侧栏也要改紫」 | 侧栏应蓝高亮，紫是 convert 误植 |

## Vue 落盘（`views/layout/index.vue`）

- `@sidebar-bg: hsl(222, 47%, 11%)` 保持不变
- active：`rgba(59, 130, 246, 0.2)` + `color: var(--ksp-primary)`
- Logo：`background: var(--ksp-primary)`

批后：`rg "8b5cf6|a78bfa|139, 92, 246" vue_test/src/views/layout`

---

## [sidebar_nav_typography_parity.md]

# 侧栏导航排版对齐（Sidebar Nav Typography Parity, SNP）

> **适用**：`views/layout/index.vue` 侧栏品牌区、一级/二级菜单、页脚用户区字号层级与 React `Layout.tsx` 不一致。  
> **依赖**：[`visual_contracts_parity.md`](visual_contracts_parity.md)（TCP）；与 [`convert_layout_shell_checklist.md`](../../references/convert/convert_layout_shell_checklist.md) 联用。

---

## 1. 根因（为何「全站导航 = 14px」必错）

| 智能体常做 | React `Layout.tsx` 真值 |
|------------|-------------------------|
| `.nav-item` / `.nav-child` 统一 `font-size: 14px` | **一级** `<span className="font-medium">` → **无 text-sm** → 继承 **16px (text-base)** |
| 见导航就写 `text-sm` | **二级** `<span className="text-sm font-medium">` → **14px** |
| 只改 F.18 宽/色/玻璃态，不填 TCP | 一级与子级**失去 2px 层级差**，视觉「字号没对齐」 |

**本质**：侧栏是 TCP **逐节点**问题，不是布局契约（LCP）问题；禁止用工具栏 CHC/ICP「控件 14px」经验套侧栏。

---

## 2. React → Vue 强制映射（`Layout.tsx`）

| 节点 | React class | 字号 | 行高 | Vue 选择器 |
|------|-------------|------|------|------------|
| 品牌主标题 | `text-lg font-bold` | `--text-lg` | `--leading-lg` | `.brand-title` |
| 品牌副标题 | `text-sm` + opacity | `--text-sm` | `--leading-sm` | `.brand-subtitle` |
| **一级菜单文案** | **`font-medium` 仅此** | **`--text-base`** | **`--leading-base`** | **`.nav-label`** |
| **二级子菜单文案** | **`text-sm font-medium`** | **`--text-sm`** | **`--leading-sm`** | **`.nav-child-label`** |
| 头像内字 | `text-sm` semibold | `--text-sm` | `--leading-sm` | `.user-avatar span` |
| 用户名 | `text-sm font-semibold` | `--text-sm` | `--leading-sm` | `.user-name` |
| 部门 | `text-xs` | `--text-xs` | `--leading-xs` | `.user-dept` |
| 退出登录 | `text-sm font-medium` | `--text-sm` | `--leading-sm` | `.logout-btn` |

图标尺寸（非 SNP 主项，但须一致）：一级 `size-5` 20px；二级/箭头 `size-4` 16px。

---

## 3. 强制落盘

### 3.1 容器

- 侧栏根节点加 **`.ksp-tcp-sans`**（对齐 React 默认 ui-sans-serif，避免仅 PingFang 导致同 px 偏细）。
- **禁止** 在 `.nav-item`、`.nav-parent`、`.nav-child` 共用一条 `font-size: 14px`。

### 3.2 结构

```html
<router-link class="nav-item">
  <Icon class="nav-icon-lg" />
  <span class="nav-label">合同仪表盘</span>
</router-link>
<router-link class="nav-child">
  <Icon class="nav-icon-md" />
  <span class="nav-child-label">邮件信息维护</span>
</router-link>
```

### 3.3 `globals.css` 与 `<button>`

- `.nav-parent` 为 `<button>`，全局 `button { font-size: var(--text-base) }` 与一级 **一致**（16px），勿再在父级写 14px。
- `.nav-item` 为 `<router-link>`，字号**只**来自 `.nav-label`。

---

## 4. 禁止

- 一级、二级菜单共用 `font-size: 14px`  
- 仅改品牌区、不改 `.nav-label` / `.nav-child-label`  
- `UI_REACT_PARITY_GAP` F.18 只勾宽度/颜色、不勾 SNP Computed  
- 侧栏套用工具栏 ICP「控件内 16px」到 **二级**（二级必须为 sm）

---

## 5. 验收（DevTools）

| 节点 | Computed font-size |
|------|------------------|
| `.nav-label`（一级） | **16px** |
| `.nav-child-label`（二级） | **14px** |
| `.brand-title` | **18px** |
| `.user-dept` | **12px** |

硬刷新后侧栏：一级明显大于二级；与 React 源 `Layout.tsx` 并排目视。

---

## 6. 维护

- convert / ui-parity 改 `layout/index.vue` 前**必读**本文并更新 `proj-context/ui-parity/layout-sidebar-tcp.md`。  
- 新增侧栏项时复制 §2 一行，勿改全局「nav 14px」。

---

## [semantic_color_parity.md]

# 语义色契约（Semantic Color Parity, SCP）

> **P0**：React 业务页的「主色 / 标签色」来自 **`tailwind-theme.css` 的 `--primary` 等 CSS 变量**，**不是**侧栏 Logo 的紫色，**不是** Element Plus 默认 `type="primary"`。  
> **P0（页级真值）**：须先读 **当前页** React Section 全文（[`react_source_strict_truth.md`](react_source_strict_truth.md) **RST**）；下表 ProductLine 映射 **仅当** 该页 React 使用 shadcn `Badge variant` 时适用。

## 页级真值优先（RST · 先于本表）

| 步骤 | 动作 |
|------|------|
| 1 | `rg "Badge|productConfig|variant" <当前 Page/Section.tsx>` |
| 2 | 若见 `productConfig.*.color` + 图标 → **按该对象逐字** 落 Vue，**禁止**套用文末 ProductLine 表 |
| 3 | 若见 `Badge variant={...}` → 再对照文末 variant → `.ksp-badge--*` |
| 4 | 子账号页真值：`SubAccountTableSection.tsx`（非 `TenantTableSection`） |

教训：子账号误套租户列表 `productLineMap` → 仅一蓝两灰；React 为三色浅底 + 图标。见 `proj-context/convert/convert-notes/SubAccount-product-badge-page-diff.md`。

## 真值来源（React 本项目）

| 令牌 | React 值 | 用途 |
|------|----------|------|
| `--primary` | `hsl(217 91% 60%)` | 主按钮、Badge `default`、分页激活、链接强调 |
| `--secondary` | `hsl(220 14% 96%)` | 次要标签底、筛选条背景 |
| `--success` / `--warning` / `--destructive` | 见 `tailwind-theme.css` | 状态 Badge |

侧栏深海蓝 `hsl(222 47% 11%)` **≠** `--primary`。

## 反模式（导致「该蓝却紫」）

| ID | 反模式 | 后果 |
|----|--------|------|
| SCP-1 | 把 `layout` 的 `@primary: #8b5cf6` 当作全站主色 | 按钮/Tag/分页/排名高亮变紫 |
| SCP-2 | `el-tag type="primary"` 代替 Badge `variant=default` | 「直播监控」标签变紫底，React 为**蓝底白字** |
| SCP-3 | `compliance_qa` 映射为 `type="success"` | React 为 **secondary 灰**，Vue 变**绿** |
| SCP-4 | 组件内硬编码 `#8b5cf6` | 与 React `hsl(217…)` 永久偏离 |
| SCP-5 | ui-parity 只调间距未读 `tailwind-theme.css` | L3/L4 通过但色相错误 |
| SCP-6 | 只改列表页未扫 **整特性目录**（如 `tenant-list` 修了、`tenant-create` 仍 `#8b5cf6`） | 新建向导/表单仍紫 |
| SCP-7 | 仅用 `:root --el-color-primary`，scoped Less 仍写死紫 | 步骤条、卡片选中态不变蓝 |
| SCP-8 | 主色只写在 `ksp-global` 全局 class，**同元素**另有 scoped 基础样式 | scoped `[data-v-*]` 优先级更高，全局 `.ksp-step-*` **不生效**，仍像紫色/灰色 |
| SCP-9 | **未读当前页 React**，套用他页 `productLineMap` / 本文件 ProductLine 简表 | 色相、图标、药丸形态整列错误（RST-2） |
| SCP-10 | 用 `el-tag type="success"` 等 **猜** React `Badge variant="default"` | 「正常」变绿等非 React 色（RST-3） |
| SCP-11 | 只读 `badge.tsx` cva **font-semibold**，忽略 Section **`className="… font-normal"`** | 标签偏粗偏「鼓」；见 [`global_local_utility_parity.md`](global_local_utility_parity.md) **GLU-2** → **`.ksp-badge--normal`** |

## Vue 落盘（已固化于 `vue_test/src/assets/ksp-global.css`）

| 资产 | 说明 |
|------|------|
| `:root --ksp-primary` | `hsl(217, 91%, 60%)`，并覆盖 `--el-color-primary`（含 teleport Dialog） |
| `--ksp-brand-violet` | `#8b5cf6`，**仅**侧栏/Logo（`layout/index.vue` LESS） |
| `.ksp-badge--primary\|secondary\|outline` | 对照 shadcn Badge variant |
| `.ksp-badge--normal` | React 页内 **`font-normal`** 覆盖（SCP-11 / GLU-2） |
| `.ksp-badge--primary-soft` | React `bg-primary/10 text-primary`（ProductSelect 已选标签等） |
| `.ksp-filter-select-prefix` | 筛选 Select 内 Filter 图标 |

业务页 **禁止**再写 `#8b5cf6` 作主色；优先 `var(--ksp-primary)` 与 `.ksp-accent-*` / `.ksp-step-*`（`ksp-global.css`）。

**特性级 grep**（同一路由族必扫全目录）：

```bash
rg "#8b5cf6" vue_test/src/components/tenant-list vue_test/src/components/tenant-create vue_test/src/views/tenant-create
```

产品线标签 — **仅当本页 React 使用下表 Badge variant**（先 RST 摘录；SCP-9）：

| ProductLine | React Badge | Vue class |
|-------------|-------------|---------|
| live_monitor | `default` → bg-primary | `.ksp-badge--primary` |
| compliance_qa | `secondary` | `.ksp-badge--secondary` |
| text_audit | `outline` | `.ksp-badge--outline` |

## 批前必读

- [ ] 已读 **本页** React Section 全文（RST-PRE）；已 `rg Badge|productConfig` 摘录
- [ ] 已读 `client/src/tailwind-theme.css` 的 `--primary` / `--secondary`
- [ ] 已区分「侧栏品牌色」与「业务主色」
- [ ] 产品线/状态与 **本页 React** 一致（未套用他页映射；未用 `el-tag type` 猜色）
- [ ] `el-button type="primary"` 仅用于实心主按钮，且 `--el-color-primary` 已指向 `--ksp-primary`
- [ ] 批后无业务目录 `#8b5cf6`（layout 侧栏除外）
- [ ] 带 scoped 的步骤/选中态已在 **组件内** 写 `var(--ksp-primary)`（SCP-8，勿只依赖全局 `.ksp-step-*`）

---

## [icon_library_parity.md]

# 图标库对等（Icon Library Parity, ICM）

> **P0**：React 使用 **`lucide-react`** 时，Vue **禁止**用 `@element-plus/icons-vue` **同名**图标替代（`View` ≠ `Eye`，`MoreFilled` ≠ `MoreHorizontal`）。

## 根因（ICM-1 名似形异）

| React (lucide) | 误用 EP 图标 | 后果 |
|----------------|-------------|------|
| `Eye` | `View` | 操作列「查看」呈粗圆眼/像箭头，用户以为按钮丢失 |
| `MoreHorizontal` | `MoreFilled` | 三点样式与 React 不一致 |
| `RotateCcw` | `RefreshLeft` | 可接受但需目视确认 |
| `Building2` | `OfficeBuilding` | 步骤条图标略异，可保留若目视 OK |

## Vue 落盘

1. 对照表写在 `proj-context/ui-parity/ICON_MAP.md`（可选）或批内注释 React import 行。
2. 高频 lucide 图标放 `vue_test/src/components/icons/Lucide*.vue`（SVG path 与 lucide 一致）。
3. 表格操作列使用 `.ksp-action-icon-btn` + `<el-icon><LucideEye /></el-icon>`，**禁止** `el-button :icon="View"`。

## 配置模块（`*-data.ts` · P0 阻断 · ICM-2）

> 事故：`icon: Monitor` 无 import → 路由加载模块即 `ReferenceError`，页面「点不开」。**优先级高于** Lucide 形貌是否 100% 一致。

| 禁止 | 必须 |
|------|------|
| `productLineConfig` 内裸写 `Monitor`/`Edit`/`Plus` | 同文件 `import LucideXxx from '…/LucideXxx.vue'` 或 `import { Monitor } from '@element-plus/icons-vue'` |
| 只改 Record 中部分 key 的 `icon` | 同一 Record **一轮改齐** 所有 key |
| 仅 `npm run build` 即目视门禁 | **build + dev 打开该页路由**（见 [`references/orchestrator/automated_parity_gate.md`](../../references/orchestrator/automated_parity_gate.md)） |

## 批前 / 批后

- [ ] 已列出 React 文件全部 `from 'lucide-react'` import
- [ ] 模板中无 `View`/`MoreFilled` 冒充 `Eye`/`MoreHorizontal`
- [ ] 操作列 icon 按钮 `title` / `aria-label` 与 React `title` 一致（如「查看」）

## 与 convert 衔接

见 `../references/convert/icon_library_convert.md`。

---

## [global_shell_parity.md]

# 动效对等（Motion Parity, MOP）

> **P0**：React 用 **`framer-motion`** 的页面，Vue 须保留**可感知**的同等交互，不能只剩静态 DOM。

## 识别

批前 grep 源文件：

```bash
rg "framer-motion|motion\." <react-page>.tsx
```

## 全局监控大盘 `ProductUsageSection` 真值

| React | Vue 须有 |
|-------|----------|
| `motion.div` 柱 `scaleY` 入场 + `staggerChildren` | CSS `@keyframes` + `animation-delay` 分列 |
| 柱 `whileHover={{ scale: 1.05 }}` | `.bar:hover { transform: scale(1.05) }` |
| 切换「用量/Token」柱高变化 | `transition: height 0.45s` 绑定动态 height |
| 列表行 `hover:bg-secondary` | 已有 `transition: background` |

**不是 ECharts**：本页柱状区无 `echarts-for-react`；CEP 不适用，适用 **MOP**。

## 反模式 MOP-1

convert 删除 `motion` 后只留 `div` + 固定 height → **无入场、无 hover 放大、切换维度无过渡**。

## 验收

- [ ] 首次进入柱条自下而上长出（或等价动画）
- [ ] 鼠标悬停单柱轻微放大
- [ ] 切换「用量统计 / Token消耗」柱高平滑变化
- [ ] 列表行 hover 背景变化

