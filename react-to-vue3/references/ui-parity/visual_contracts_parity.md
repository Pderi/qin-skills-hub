# Visual Contracts Parity（视觉契约合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [visual_contracts_parity.md]

# 排版契约对齐（Typography Contract Parity, TCP）— 通用底层说明

> **P0 前置**：改 TCP 前须 Read [**DSST 双源样式真值**](../shared/dual_source_style_truth.md) — React = 显式 utility + `@layer base` 隐式继承；**禁止** EP 14px 启发式。  
> **适用**：字号「看起来差不多」但并排偏小/偏大、同级文字高度一致、金额与标题分不清层级、全站仅部分页对齐。  
> **与布局契约关系**：[`visual_contracts_parity.md`](visual_contracts_parity.md) 管 **grid / flex / SVG 几何**；本节管 **字号 / 行高 / 字重 / 字体栈**。只做其一仍会「像 React 又不像」。

---

## 1. 本项目复盘（合同系统迁移）

| 现象 | React 真值 | Vue 初版问题 | 修复要点 |
|------|------------|--------------|----------|
| 仪表盘统计卡数字偏小 | `text-3xl` + `font-bold`（30px 量级 + 行高） | 写死 `30px`、无 `--leading-3xl`；全站 PingFang 压视觉 | `css-vars` 补 `--text-3xl`/`--leading-*`；统计卡用 **rem 令牌** + 可选 **ui-sans-serif** 栈 |
| 页头标题/副标题偏挤 | `text-2xl` + `text-sm`（含默认行高） | 副标题仅 `14px` 无 `line-height` | `ksp-global` 页头改用 `var(--text-*)` + `var(--leading-*)` |
| 前五名右侧金额与合同名同高 | 金额：**无** `text-sm`，继承 **`text-base`（16px）**；名称：`text-sm`（14px） | 金额误写 **14px**（与名称同级） | `.rank-amount` → `--text-base`；`.rank-name` → `--text-sm`；行级 **sans 栈** |
| 其他业务页仍不齐 | 各页 `text-3xl` / `text-4xl` 不一 | 仅改 dashboard；scoped 大量裸 `14px` | 按页填 **TCP 清单**；统计页大数字为 **4xl** 非 3xl |
| 主区发灰（易误判为字号） | `:root --muted` 浅色 | assemble 把 `.dark` 写入 `:root` | **主题问题**，见 `check:theme`；非 TCP |
| 侧栏一级/二级字号一样 | 一级 **无 text-sm** → 16px；二级 **text-sm** → 14px | 全 nav 写死 14px | 必读 [**`sidebar_nav_typography_parity.md`**](sidebar_nav_typography_parity.md)（SNP） |

---

## 2. 为什么智能体会反复做错（通用根因）

### 根因 A：把「排版对齐」窄化为「Tailwind→px 查表」

| 智能体常做 | React 源码里还有 |
|------------|------------------|
| 见 `text-sm` → 一律写 `14px` | **未带 `text-*` 的节点继承 `text-base`（16px）** |
| 见 `font-semibold` → 只写 `font-weight: 600` | 须同时落 **字号 + 行高**（`leading-*` 或 theme `calc`） |
| 整页统一 14px「像后台系统」 | 同屏存在 **14 / 16 / 18 / 30 / 36** 多级刻度 |

**本质**：只搬运 **显式 class**，未解析 **继承链与兄弟节点对比**。

### 根因 B：误把「相邻节点的 class」套到「当前节点」

典型错误（仪表盘金额排名）：

```tsx
// React Dashboard.tsx
<p className="text-sm font-semibold">{contract.name}</p>
<div className="text-blue-600 font-semibold">¥{amount}</motion.div>  // 无 text-sm！
```

错误 Vue：`.rank-amount { font-size: 14px }`（抄了同行的 sm，而非 base）。

**规则**：**每个 DOM 节点单独做 TCP 行**；禁止「这一块都是 14px」。

### 根因 C：只写 `font-size` 不写 `line-height`

Tailwind v4 每个 `text-*` 自带 `--text-*--line-height`（如 `text-sm` → `calc(1.25/0.875)`）。  
仅写 `14px` 会导致行盒偏紧，中文栈下与 React 并排 **显得更矮、更小**。

**强制**：`font-size` 与 `line-height` **成对**落盘（优先 `var(--leading-sm)` 等，见 §4）。

### 根因 D：字体栈（font-family）与 React 默认 sans 不一致

| 层 | 常见设置 | 视觉后果 |
|----|----------|----------|
| React 业务页 | Tailwind 默认 **ui-sans-serif / system-ui** | 拉丁与数字偏「饱满」 |
| Vue `ksp-global` | **PingFang SC + 微软雅黑**（G.20 中文栈） | 同 px 数字/英文 **显得更细、更小** |
| Element Plus | `--el-font-family`、表单项 14px | 表格/表单第三套刻度 |

**规则**：

- **全站 body** 可保持中文栈（与 EP 一致）。  
- React 在 **渐变统计卡、排名金额、大数字** 等若未指定中文字体，须在对应 **块级容器** 显式 `ui-sans-serif, system-ui, …` 对齐，**不要**假设 16px 会自动看起来一样。

### 根因 E：rem 令牌未进 `css-vars`，scoped 裸 px 漂移

`html { font-size: 16px }` 时 `1rem = 16px`，但各页手写 `30px`/`36px` 无法在主题变更时联动，且 **text-3xl vs text-4xl** 易混（统计页为 4xl）。

**强制**：在 `src/assets/css-vars.css` 维护与 React `theme.css` / Tailwind `@theme` 一致的 **`--text-xs`～`--text-4xl` 与 `--leading-*`**；业务 scoped 优先 `var(--text-3xl)` 而非裸 px。

### 根因 F：第三套字号 — Element Plus 与「裸 px」叠加

`el-table`、`el-form`、`el-dialog` 默认 14px；React 列表多为原生 `text-sm` 表头。  
若不再 `:deep` 或变量覆盖，会出现 **表头 14、自定义块 16、金额 14** 的混乱。  
**shadcn 源**：仅改 14px **不能**闭合行高 — 须 **TDF**（原生 `<table>`，th 40px / td 8px），见 [`table_dom_family_parity.md`](table_dom_family_parity.md)。

**ui-parity**：在 gap 表单独列 **「EP 控件 vs React 原生」** 一行；含表则 L4 必填 **TDF 两行**。

### 根因 G：未做 computed 验收

「类名表写了 16px」≠ 浏览器 **Computed** 为 16px（被父级、`!important`、EP 覆盖）。

**强制门禁**：关键节点至少抽 3 个：**页标题、统计大数、列表金额**，DevTools 对照 **font-size / line-height / font-family** 与 React 同节点一致（±0 或注明 ⏸）。

### Computed 抽样属性（foundation 批 + 每页 L4 闭合）

| 属性 | 说明 |
|------|------|
| `font-family` | 须与 React 同区域一致（全站单栈 `--ksp-font-sans`） |
| `font-size` / `line-height` / `font-weight` | 成对对照；数值差 **≤2px** 或记 ⏸ |
| `margin-*` / `padding-*` / `gap` | 工具栏、卡片内边距、页面栈；详见 [**SPP**](visual_contracts_parity.md) |
| `color` / `background-color` | 见 SCP；hsl/hex 等价可接受 |

禁止：类名表写了 `24px` 但 Computed 被 EP/`line-height:1.2` 压扁。

---

## 3. 强制方法：排版契约清单（TCP，每页 / 每区块一次）

在 **convert 写样式前** 或 **ui-parity 改页面前**，对 React **页面入口** 填写（可复制到 `proj-context/ui-parity/<Page>-typography-contract.md`）：

```markdown
### Typography Contract — <PageName>

| # | 节点/区块 | React 证据（class 或继承） | 字号 | 行高 | 字重 | 字栈 | Vue 选择器 | 禁止 |
|---|-----------|---------------------------|------|------|------|------|------------|------|
| 1 | 页标题 h1 | `text-2xl` | 1.5rem | leading-2xl | 700 | 继承 | `.page-title` | 勿 24px 无行高 |
| 2 | 副标题 | `text-sm text-gray-500` | 0.875rem | leading-sm | 400 | 继承 | `.page-subtitle` | 勿仅 14px |
| 3 | 统计大数 | `text-3xl` / `text-4xl` | 查表 | 查表 | 700 | sans? | `.stat-value` | 勿全页统一 30px |
| 4 | 排名金额 | **无 text-*` → base | 1rem | leading-base | 600 | sans | `.rank-amount` | 勿 14px |
| 5 | 排名名称 | `text-sm` | 0.875rem | leading-sm | 600 | sans | `.rank-name` | — |
```

**无 TCP 不得闭合该页的 convert / ui-parity。**

---

## 4. React 节点 → Vue 落盘决策树（智能体必走）

```
1. 该节点是否有 text-xs | sm | base | lg | xl | 2xl | 3xl | 4xl …？
   ├─ 有 → 查 css-vars / UI_PARITY_BASELINE 表，写入 font-size + line-height +（若有）letter-spacing
   └─ 无 → 视为继承 text-base（1rem）+ leading-base，禁止默认 14px

2. 是否有 font-medium | semibold | bold？
   └─ 写入 font-weight（400/500/600/700），与 React 一致

3. 是否有 text-blue-600 等仅颜色 class？
   └─ 只改 color；字号仍走步骤 1

4. 父级是否为 flex 行内多列文字？
   └─ 每一列子节点单独走 1–3，禁止「行内统一 14px」

5. 是否与 EP 组件同区域？
   └─ gap 表增加 EP 行；必要时 :deep 或 --el-font-size-*

6. 是否为渐变卡/白字大数/排名金额？
   └─ 考虑块级 ui-sans-serif + antialiased；中文栈保留在 body

7. 落盘后 DevTools Computed 与 React 并排截图或填 gap 表
```

### Tailwind v4 令牌（须在 `css-vars.css` 存在）

| Token | 字号 | 行高（line-height） |
|-------|------|---------------------|
| `text-xs` | `0.75rem` | `calc(1 / 0.75)` |
| `text-sm` | `0.875rem` | `calc(1.25 / 0.875)` |
| `text-base` | `1rem` | `calc(1.5 / 1)` |
| `text-lg` | `1.125rem` | `calc(1.75 / 1.125)` |
| `text-xl` | `1.25rem` | `calc(1.75 / 1.25)` |
| `text-2xl` | `1.5rem` | `calc(2 / 1.5)` |
| `text-3xl` | `1.875rem` | `calc(2.25 / 1.875)` |
| `text-4xl` | `2.25rem` | `calc(2.5 / 2.25)` |

Vue 推荐：

```css
.stat-value {
  font-size: var(--text-3xl, 1.875rem);
  line-height: var(--leading-3xl, calc(2.25 / 1.875));
  font-weight: 700;
}
```

---

## 5. 反模式速查（禁止）

| 反模式 | 后果 | 正确做法 |
|--------|------|----------|
| 整块列表统一 `14px` | 金额与标题同高 | 按节点 TCP；金额用 `text-base` |
| 侧栏 nav 统一 `14px` | 一级与子级无层级 | 一级 `.nav-label` → base；二级 `.nav-child-label` → sm（SNP） |
| 只抄 `text-sm` 到相邻金额 | 金额偏小 | 无 class → `text-base` |
| `font-size` 无 `line-height` | 视觉偏矮 | 成对 `var(--leading-*)` |
| 全站仅改 `ksp-global` 页头 | 业务 scoped 仍裸 px | 每页 TCP + 令牌 |
| 认为 `30px === text-3xl` 足够 | 统计页应为 `text-4xl` | 回 React 查 class |
| 忽略 font-family | 同 px 仍不像 | 块级 sans 栈对齐 |
| 只靠目视「差不多」 | 漏 2px 级差异 | Computed + gap 表 |

---

## 6. 验收（ui-parity / verify 门禁）

对 `UI_REACT_ROUTE_MAP` 每一页至少勾选：

- [ ] 已填 **TCP 清单**（或并入 `UI_REACT_PARITY_GAP.md` 关键框体表）  
- [ ] 页头 `text-2xl` + 副标题 `text-sm` **含行高**  
- [ ] 所有 **无 text-\*** 的强调数字已按 **base** 或 React 显式 xl/3xl/4xl 落盘  
- [ ] 渐变统计卡 / 排名金额已核对 **字栈**（若 React 为默认 sans）  
- [ ] 抽 3 个节点 **Computed** 与 React 一致  
- [ ] `css-vars.css` 含 `--text-*` / `--leading-*`（`npm run check:theme` 不替代 TCP）  
- [ ] **Layout 侧栏**已按 [**SNP**](sidebar_nav_typography_parity.md) 验收（一级 16px / 二级 14px）

---

## 7. 与阶段分工

| 问题类型 | 责任阶段 |
|----------|----------|
| 单节点 class→px 错误、漏继承 base | **convert**（`convert_business_page_styles.md` §9.2） |
| 全站页头、css-vars 令牌 | **init** + **ui-parity** |
| 仅 EP 表格/表单字号 | **ui-parity**（F.19 + TCP EP 行） |
| assemble 后主题色发灰 | **assemble**（非 TCP，见 theme 门禁） |
| 跨页未统一 scoped px | **ui-parity** 按页 TCP，禁止只修一页就闭合阶段 |

---

## 8. 维护

新增业务页或改版 React 字号时：先更新 React 侧 class，再改 `UI_PARITY_BASELINE.md` 排版表，最后改 Vue `css-vars` + 该页 TCP。  
与 [`global_shell_parity.md`](global_shell_parity.md) **反模式 4** 联动。

---

## [visual_contracts_parity.md]

# 间距契约对齐（Spacing Contract Parity, SPP）— 通用底层说明

> **适用**：字号已 TCP 但仍「挤/松/错位」、工具栏与筛选行对不齐、卡片内标签与数字贴太近、双列区块节奏不对。  
> **与 TCP / LCP 关系**：[`visual_contracts_parity.md`](visual_contracts_parity.md) 管字号行高；[`visual_contracts_parity.md`](visual_contracts_parity.md) 管 **grid 列比 / SVG 定高 / 外框等高**；本节管 **gap / padding / margin / space-y** 节奏层。

---

## 1. Tailwind 间距刻度（默认 scale，写码前必记）

| class 后缀 | px | 典型用途 |
|------------|-----|----------|
| `1` | 4 | `mt-1` 页头副标题上距 |
| `2` | 8 | `space-y-2` 卡内标签↔数字 |
| `3` | 12 | 紧凑行内 |
| `4` | 16 | `gap-4` 统计四列、工具栏 |
| `6` | 24 | `gap-6` 页面栈、双列图表 |
| `8` | 32 | `p-8` 主区内容边距（Layout） |

**禁止**：凭印象写 `margin: 20px`、`padding: 12px` 等与上表不一致的「近似值」。

---

## 2. 三层节奏（每页 RST 后必摘录）

| 层 | React 典型 | Vue 落盘 | 常见错误 |
|----|------------|----------|----------|
| **L1 页面栈** | 根 `flex flex-col gap-6` | 根容器 `display:flex; flex-direction:column; gap:24px` | 无 gap，靠子块 `margin-bottom` 凑 |
| **L2 区块** | `section` 间由 L1 承担；双列 `grid gap-6` | 同名 grid + `gap:24px` + `align-items:stretch`（见 LCP） | 只改色不改 grid gap |
| **L3 块内** | `p-6` 卡体、`space-y-2` 纵向栈、`gap-4` 工具栏 | `padding:24px`；`flex-direction:column; gap:8px`；`gap:16px` | `space-y` 改成仅第一项 `margin-top` |
| **L4 行内** | `gap-3`/`gap-4` + 控件 `h-9`/`h-10` | 与 [**CHC**](visual_contracts_parity.md)、[**BCP**](visual_contracts_parity.md) 同批验收 | 只调 EP `el-form-item` margin |

**规则**：**每个 flex/grid 容器单独一行 SPP**；禁止「整页 padding 32px」代替源里的分层。

---

## 3. 为什么智能体会反复做错（通用根因）

### 根因 A：`space-y-*` 未等价迁移

React `space-y-2` = 子项之间 **8px**（非首项 `margin-top` 一种写法即可）。

```less
// ✅
.stack { display: flex; flex-direction: column; gap: 8px; }
// ❌ 仅 .stack > * + * { margin-top: 8px } 且首子无间距 — 与 flex gap 在部分 EP 子树不一致
```

### 根因 B：Element Plus 默认 padding/margin 叠加

`el-card__body` 默认 ≠ `p-6`；`el-form-item` 带 `margin-bottom: 18px` → 工具栏行比 React 高出一截。

**ui-parity**：`:deep(.el-card__body) { padding: 24px }`；表单项行用 `margin-bottom: 0` + 父级 `gap:16px`（见 CHC）。

### 根因 C：全局 `[class^='page-']` 误伤

`page-header` / `page-info` 被加上页级 `padding:32px` → 标题区异常留白。见 [`global_shell_parity.md`](global_shell_parity.md) 反模式 1。

### 根因 D：与 LCP 混淆

双列外框不等高、折线区被压扁 → **先 LCP**，不是再加 `margin-top`。

### 根因 E：未做 Computed 验收

L4 框体表须含至少 **4 行间距**：页面根 gap、首屏卡 padding、块内 `space-y`、工具栏/双列 gap。属性：`gap`、`padding-*`、`margin-*`（±2px）。

---

## 4. 强制方法：间距契约清单（SPP，每页一次）

可与 `ui-parity/<Page>-l4-frame-table.md` 合并，或另写 `<Page>-spacing-contract.md`。

```
SPP-PRE（读 React 全文后）:
- [ ] L1：根容器 class 已摘录（gap-* / flex-col）
- [ ] L2：每个 section / grid 的 gap、列比已摘录
- [ ] L3：CardContent p-*、space-y-*、工具栏 gap-* 已摘录
- [ ] 含 EP 表单/卡片 → 已标 :deep 补偿项

SPP-POST（改码后 · v4.25 GCC）:
- [ ] 已在 **/main/** layout 路由、视口 ≥1280px 下采样
- [ ] L1–L3 **React Computed 与 Vue Computed** 并排（≥4 点，差 ≤2px）
- [ ] l4-frame-table **Computed 列已填**（禁止仅 class→px 标 Δ=0，L4-17）
- [ ] 无 magic number 与 Tailwind 表冲突（rg 裸 px 须可追溯到 class）
- [ ] 图表页：LCP 留痕已存在（若有双列/定高）
```

### 与 L4 框体表必填行（`l4_dual_layer_closure.md` §2）

| 框体 | React 真值 | Vue Computed | Δpx | 状态 |
|------|------------|--------------|-----|------|
| 页面根 gap | e.g. `gap-6` → 24px | | | |
| 区块 grid gap | e.g. `gap-6` | | | |
| 统计/卡片 padding | e.g. `p-6` → 24px | | | |
| 卡内纵向栈 | e.g. `space-y-2` → 8px | | | |
| 工具栏行 gap | e.g. `gap-4` → 16px | | | |

---

## 5. Stage 3 vs Stage 4 分工

| 阶段 | 闭合项 |
|------|--------|
| **convert（CPG-I）** | 每个 flex/grid 保留源 `gap`/`p-*`/`space-y` 字面或 px 等价；禁止整页单一 `padding:32px` 代替分层 |
| **ui-parity** | 每页 SPP 四行 + Computed + 目视；EP 壳补偿；与 TCP/LCP 同页闭合 |

**禁止**：convert 批后写「间距移交 ui-parity」却不落 L1–L3 结构。

---

## 6. 分册交叉索引

| 现象 | 先看 |
|------|------|
| 双列图表挤/外框不等高 | `visual_contracts_parity.md` |
| 页头莫名 32px 留白 | `global_shell_parity.md` |
| 按钮与输入框高度不齐 | `visual_contracts_parity.md` + `visual_contracts_parity.md` |
| 图标与标签两端对齐 | convert `page_patterns.md`（CPG-G） |

---

## 7. 反模式（命中则 L4 不得 ✅）

| ID | 反模式 |
|----|--------|
| SPP-1 | 仅改 `ksp-global` 不逐容器对照 gap/padding |
| SPP-2 | `space-y-*` 未迁为 `flex`+`gap` 或等价列间距 |
| SPP-3 | 工具栏只改按钮色未改 `gap` + CHC |
| SPP-4 | 图表页只调 margin 未读 LCP |
| SPP-5 | 类名表写了 24px 但 Computed 被 EP 默认 padding 覆盖 |

---

## [visual_contracts_parity.md]

# 按钮契约对齐（Button Contract Parity, BCP）+ 工具栏布局（TLC）

> **适用**：主操作区两个按钮大小不一、圆角不一致、与筛选行栅格错位；全站 `el-button` + 零散 `.btn-import` 改色。  
> **与 TCP/LCP/CHC**：TCP=字号；LCP=grid/SVG；**BCP=实心按钮盒模型**；**TLC=工具栏行 flex 对齐**；**CHC=同行 input/select/button 外廓等高** → 必读 [`visual_contracts_parity.md`](visual_contracts_parity.md)。

---

## 1. 本项目复盘

| 现象 | React 真值 | Vue 初版问题 |
|------|------------|--------------|
| 新增 / 批量导入 高度不一 | 两个 `<button>` 同 `px-4 py-2 rounded-lg gap-2` | `type="primary"` + default + 仅改 `background` |
| 圆角/边框不一致 | `rounded-lg`（8px）、无 border | EP primary 与 default 不同 `--el-button-*` |
| 与「共 N 条」不在一线 | `flex justify-between items-center mt-6` | `filter-actions` 缺 `align-items: center` |
| 全站复发 | 每页 `.btn-import` 各色 | 无全局 BCP，仅 scoped 改色 |

---

## 2. 通用根因

### A. 换库未换契约（React 原生 → Element Plus）

只映射颜色，未映射 **height / padding / border-radius / border-width / gap**。

### B. primary + default 混用

EP 两种变体盒模型不同；**禁止**并排时一个 `type="primary"`、一个仅 `.btn-import` 改色。

### C. 无容器级统一

应对齐 **`.ksp-action-btns`** 容器统一 `--el-button-*` 或固定 `height: 36px; padding: 8px 16px; border-radius: 8px; border: none`。

### D. TLC 未做

工具栏须 `display:flex; align-items:center; justify-content:space-between; gap:8px`，与 React `mt-6` 一致。

### E. 与原生 `<button class="action-btn">` 混用

范本卡片等同时存在 EP 与原生按钮 → 须 `.ksp-card-actions .action-btn` 与 BCP 同几何。

### F. 页级几何例外（**禁止** 全站 `ksp-action-btns` 硬套）

React 该 Section 的 `Button` **须逐钮摘录** `className` / `size`（见 RST-PRE）。**子账号教训**：

| React | 全局 BCP 误用 | 正确 |
|-------|---------------|------|
| shadcn `Button` default `min-h-9`（**36px**）、`rounded-md`（**6px**） | `.ksp-action-btns` **40px/8px** | 页内 **原生 `<button>`** 或 scoped **36×6** |
| 租户列表双钮 `py-2 rounded-lg`（40px/8px） | 单钮套 36px | `.ksp-action-btns` |

**规程**：先 `rg "Button|min-h-9|size=" <Section.tsx>`，再决定容器；**禁止**用别页工具栏高度评判本页。

---

## 3. 强制落盘（`ksp-global.css` + `css-vars.css`）

**令牌**（`:root`）：

- `--ksp-btn-height: 36px`（≈ `py-2` + `text-sm` 行高）
- `--ksp-btn-padding-x: 16px`（`px-4`）；范本筛选用 `--ksp-btn-padding-x-wide: 24px`（`px-6`）
- `--ksp-btn-padding-y: 8px`
- `--ksp-btn-radius: 8px`（`rounded-lg`）
- `--ksp-btn-gap: 8px`（`gap-2`）

**容器**：工具栏 **双钮** 实心按钮外包 `<div class="ksp-action-btns">`（40px）。

**单钮 default（36px · GLU-1）**：React `Button` 无 `size` / `min-h-9` 时用 **`.ksp-btn-default-sm`**，**禁止** `.ksp-action-btns`：

```html
<div class="ksp-btn-default-sm">
  <el-button type="primary">…</el-button>
</div>
```

几何：`height 36px`；`padding 8px 16px`；`border-radius 6px`；内联 `gap 8px`。

**语义色**（仅改色，几何不变）：

| 类名 / 页面 | React 色 |
|-------------|----------|
| `type="primary"` / 默认主按钮 | `#2563eb` |
| `.page-email-maintenance .btn-import` | `#00d8ff` |
| `.page-contract-archive .btn-import` | `#6366f1` |
| `.page-exchange-rate .btn-import`、`.page-templates .btn-export` | `#4f46e5` |
| `.btn-category` / `.btn-dict` / `.btn-confirm` | FieldMaintenance 内联色 |

---

## 4. BCP 清单（每页工具栏一次）

```markdown
| # | 按钮 | React class / style | Vue 落点 |
|---|------|---------------------|----------|
| 1 | 主操作 | px-4 py-2 bg-blue-600 rounded-lg | ksp-action-btns + type=primary |
| 2 | 次操作 | 同几何，仅 background 不同 | 同容器，禁止 default 盒模型 |
| 3 | 工具栏行 | justify-between items-center mt-6 | .filter-actions TLC |
```

**验收**：DevTools 成对按钮 **height / padding / border-radius** 差为 0。

---

## 5. 反模式（禁止）

- 仅 `.btn-import { background: #00d8ff }` 不设高度与圆角  
- 并排 `type="primary"` + 无 type 的 default 按钮  
- 整页多种 `size="small"` 与默认混用于同一工具栏  
- 未包 `ksp-action-btns` 即闭合 ui-parity（**双钮工具栏**）  
- React **36px default** 页却套全局 **40px** `ksp-action-btns`（BCP-F / SubAccounts）

---

## 6. 阶段分工

| 问题 | 阶段 |
|------|------|
| 应用 BCP 容器与色板 | **ui-parity** / 交付热修 |
| 改筛选区 flex 对齐 | **ui-parity**（TLC） |
| 应用层换 API | **convert** 可保留 `el-button`，但须带 BCP 类 |

---

## 7. 维护

改 React 按钮样式时：先更新本表与 `ksp-global.css`，再改单页 scoped。**禁止**在 scoped 重复写 height/padding。

---

## [visual_contracts_parity.md]

# 控件高度链对齐（Control Height Chain Parity, CHC）

> **适用**：同一工具栏行内 `el-input` / `el-select` 与 `el-button` 外廓高度、圆角不一致；输入 4px 圆角、按钮 8px。  
> **依赖**：须与 [`visual_contracts_parity.md`](visual_contracts_parity.md)（BCP）、[`visual_contracts_parity.md`](visual_contracts_parity.md)（TCP）、[`visual_contracts_parity.md`](visual_contracts_parity.md)（ICP）联用；带 `field-label` 的行另见 [`visual_contracts_parity.md`](visual_contracts_parity.md)（LTP）。

---

## 1. 根因（最底层）

React 工具栏是 **一行原生控件**，共享 `py-2` + `rounded-lg` +（input/select）`border`。

Vue 迁移为 **EP 三类组件**：

| 控件 | EP 默认 | React 行 |
|------|---------|----------|
| `el-input` / `el-select` | 高 **32px**、圆角 **4px** | 外廓约 **38～40px**、**8px** |
| `el-button`（仅 BCP 后） | 高 **36～40px**、圆角 **8px** | 同左 |

**BCP 只统一了按钮之间，未统一「输入 vs 按钮」→ CHC 缺失。**

---

## 2. 强制令牌（`css-vars.css`）

```css
--ksp-control-height: 40px;   /* React py-2 + border 外廓 */
--ksp-control-radius: 8px;    /* rounded-lg */
--ksp-toolbar-gap: 16px;      /* gap-4 */
--ksp-control-border: #d1d5db; /* border-gray-300 */
--ksp-btn-height: var(--ksp-control-height); /* BCP 与 CHC 同高 */
```

---

## 3. 强制落盘

### 3.1 行容器

工具栏行加 **`.ksp-toolbar-row`**（或与 `ksp-global` 枚举的 `.toolbar` / `.toolbar-row` / `.filter-grid` 等价）。

```html
<div class="toolbar ksp-toolbar-row">
  <el-input ... />
  <el-select ... />
  <div class="ksp-action-btns">...</div>
</div>
```

### 3.2 全局样式（`ksp-global.css`）

对行内：

- `.el-input__wrapper`、`.el-select__wrapper` → `min-height/height: var(--ksp-control-height)`、`border-radius: var(--ksp-control-radius)`、边框对齐 `gray-300`
- **`.el-select__wrapper` 额外**：`display: flex`、`width: 100%`（与 EP 默认一致；**禁止** `inline-flex` 导致宽度塌缩）
- **`.el-select__selection`**：`flex: 1; min-width: 0`
- **`.el-select__placeholder`**：见 [`visual_contracts_parity.md`](visual_contracts_parity.md)（单选文案展示层；`z-index: 0` + 字色，防「下拉框无字」）
- `.ksp-action-btns .el-button` → 已用 `--ksp-btn-height`（= control-height）

### 3.3 禁止

- 仅 BCP、不 CHC  
- scoped 写 `gap: 12px` 覆盖全局 `gap-4`（16px）  
- 输入圆角留 EP 默认 4px  
- **`.el-select__wrapper { display: inline-flex }` 且无 `width: 100%`** → 选中/占位文字被 `overflow: hidden` 裁空（全站下拉空白）；见 ICP §4  

---

## 4. CHC 清单（每工具栏行）

| # | 控件 | React | Vue 验收 |
|---|------|-------|----------|
| 1 | 搜索 input | `py-2 rounded-lg border` | wrapper 40px × 8px 圆角 |
| 2 | select | 同左 | 同左；**框内可见选中/占位文案**（非仅箭头） |
| 3 | 实心按钮 | `py-2 rounded-lg` | 40px × 8px，与 1/2 差 0 |
| 4 | 行 | `gap-4 items-center` | gap 16px、垂直居中 |
| 5 | 控件内字号 | 原生 **16px**（非 label 的 text-sm） | `--ksp-control-font-size` → **ICP** |

**DevTools**：同行抽 input wrapper、select wrapper、button → **height、border-radius、font-size(16px)** 一致。

---

## 5. 与阶段分工

| 问题 | 阶段 |
|------|------|
| 工具栏 CHC | **ui-parity** / 热修 `ksp-global` |
| 换 `el-input` 未映射 py-2 | **convert** 须挂 `ksp-toolbar-row` 或文档注明 |

---

## 6. 维护

新增筛选/工具栏行时：复制 **CHC 清单** 到 `proj-context/ui-parity/<Page>-chc.md`；改 React `py-*` 时同步 `--ksp-control-height`。

---

## 7. 日期触发器（Popover+Button 族 · DTP）

React 为 **`Popover` + outline `Button` `h-9 w-[140px]`**（框内无 calendar icon）时，**必读** [`visual_contracts_parity.md`](visual_contracts_parity.md)：

| 项 | 要点 |
|----|------|
| F 族 | 禁止裸 `el-date-picker` 默认 prefix 皮 |
| G 宽 | `--el-date-editor-width: 140px` + `.el-date-editor.el-input` 双写 |
| 全局类 | `.ksp-date-trigger-sm`（`ksp-global.css`） |
| L4 | 必填 **width Computed 140px**（GCC-G） |

筛选行若 React 本就有 input prefix icon → **不适用** DTP，仍走 CHC+ICP。

---

## [visual_contracts_parity.md]

# 布局契约对齐（Layout Contract Parity）— 通用底层说明

> **适用**：图表双列白卡、统计条、列表+弹窗等「结构看起来对、整体比例却错」的返工。  
> **与令牌对齐关系**：字号/行高/字栈 → **TCP**；工具栏 input/button 外廓 → **CHC**；色值/间距 → **Design Token**；栅格/SVG → **LCP**。见 [`visual_contracts_parity.md`](visual_contracts_parity.md)、[`visual_contracts_parity.md`](visual_contracts_parity.md)。

---

## 1. 为什么智能体会反复做错（通用根因）

### 根因 A：把「版式对齐」窄化为「样式令牌搬运」

| 智能体常做 | React 源码里还有 |
|------------|------------------|
| 对齐 `#fff`、`p-6`、`text-lg` | `grid` 默认 `align-items: stretch` |
| 复制 `gap-6`、`rounded-lg` | `svg width={800} height={400}` **显式几何** |
| 在 Vue 写 `chart-body { min-height: 400px }` 一刀切 | 饼图 **无** flex-grow，折线 **无** `aspect-ratio` 替代定高 |

**本质**：未建立页面的 **布局契约清单**，只优化了可枚举的 CSS 变量。

### 根因 B：用「Vue 惯用响应式」覆盖「React 固定几何」

迁移时 unconsciously 引入在 Vue 项目里「更正确」、但与 React 设计稿 **语义相反** 的模式：

| Vue 启发式（易误用） | React 仪表盘图表常见真值 |
|---------------------|------------------------|
| `flex: 1` 填满剩余空间 | 图表 **定高**（400px），剩余空间在 **flex 区居中** 而非拉长 SVG |
| `height: 100%` / `aspect-ratio` | `svg` 上 **字面量 width/height** |
| `align-items: start` 避免撑开 | 双列卡 **需要** `stretch` 外框等高 |
| 子组件 `scoped` 写满 responsive | **页面入口** `index.vue` 管 grid + 三区壳 |

**本质**：未区分 **「响应式容器」** 与 **「固定设计稿几何」**；合同系统 UI 源多为 **后者**。

### 根因 C：症状对立法（缺少布局模型）

典型振荡（本次图表白卡）：

1. `stretch` + `chart-body { flex:1 }` → 饼图被拉高、图例挤出 → 判为 flex 有害  
2. 改为 `align-items: start` → 双列 **外框不等高**、折线用 `aspect-ratio` **变矮**  
3. 再改回 stretch + 定高 → 才接近 React  

**本质**：每次只根据 **截图症状** 改一条 CSS，没有在纸上画出 React 的 **三区壳**（标题 / 绘图区 / 图例），也没有区分 **「外框等高」** 与 **「SVG 本体定高」** 两个独立约束。

### 根因 D：只读子组件、不读页面入口（集成层盲区）

| 只读文件 | 漏掉的信息 |
|----------|------------|
| `PieChartSVG` / `LineChartSVG` | 图例 HTML、双列 `grid`、`mb-4` 节奏在 **Dashboard.tsx** |
| `*Chart.vue` 子 SFC | `chart-panel` 是否 `flex` 列、legend 是否 `flex-shrink: 0` |

**本质**：把页面当成「子组件拼装」，而 React 的版式契约 **一半在页面入口**。

### 根因 E：过早跨页抽象（`chart-body` 全局规则）

为 Statistics / Dashboard 共用 `.chart-body { min-height: 400px }` 或 `{ flex: 1 }`，未逐页核对 React 是否同一契约。

**本质**：**DRY 优先于真值**，违反「React 文件为唯一真值」。

---

## 2. 强制方法：布局契约清单（LCP，每页一次）

在 **convert 写样式前** 或 **ui-parity 改页面前**，对 React **页面入口**（非仅子组件）填写：

```markdown
### Layout Contract — <PageName>

| # | 原语 | React 证据（类名/行号） | Vue 落点 | 禁止 |
|---|------|-------------------------|----------|------|
| 1 | 双列 grid | `grid grid-cols-2 gap-6` 无 items-start | `.charts-grid` | 勿 start 规避留白 |
| 2 | 列等高 | 默认 stretch | `align-items: stretch` | — |
| 3 | 卡壳 | `bg-white p-6` 块级 + 子块顺序 | `.chart-panel` flex 列 `height:100%` | 勿省略壳层 |
| 4 | 绘图区 | 饼 `svg 400×400`；折线 `svg 800×400` | `.chart-body` flex:1 min-height 400；折线 wrap height 400 | 勿仅 aspect-ratio |
| 5 | 图例区 | `mt-4` 块级在 SVG **后** | `flex-shrink:0; margin-top:16px` | 勿 flex:1 挤图例 |
| 6 | 图例 DOM | 左组 dot+name / 右 value | 两子节点 `justify-between` | 勿 3 子项 space-between |
```

**无 LCP 不得闭合该页的 convert / ui-parity。**

---

## 3. 图表页标准契约（摘要）

完整模板与验收：**`../references/convert/page_patterns.md`**。  
反模式与振荡案例：**`global_shell_parity.md` 反模式 3**。

**记忆口诀**：

- **外框**：grid `stretch`，两卡等高  
- **壳**：panel = flex 列 + `height: 100%`  
- **区**：`chart-body` 可 `flex:1` + `min-height: 400px`（区长、图不定）  
- **图**：饼 `max 400` 定比例；折线 **高度 400px**（对齐源常量）  
- **脚**：图例 `flex-shrink: 0`，永远在图表块之下  

---

## 4. 与各阶段分工

| 阶段 | 必须做 |
|------|--------|
| **convert** | 页面入口与子组件 **同时打开**；落盘前写 LCP（可 `convert-notes/<Page>-layout.md`） |
| **ui-parity** | 禁止未读 LCP 调 `flex`/`min-height`；图表页目视 + 与 React 并排 |
| **assemble** | **不**改页面 chart 壳（仅全局 theme/router）；改前跑 `check:theme` |
| **verify / deliver** | 仪表盘列入强制目视路由 |

---

## 5. 禁止语句（智能体自检）

- 「加个 `flex:1` 让图表自适应」— 除非 React 同源有 grow  
- 「两列用 `items-start` 避免撑开」— 除非 React 写了 `items-start`  
- 「用 `aspect-ratio` 代替 svg height」— 除非 React 无字面量 height  
- 「子组件已对齐，页面不用看」— 图表页 **必须看入口**  

---

*版本：2026-05-19 · 由 Dashboard 图表白卡返工归纳*

---

## [visual_contracts_parity.md]

# 带标签工具栏对齐（Labeled Toolbar Parity, LTP）

> **适用**：筛选行含 **`field-label` 在上、控件在下**，右侧按钮需与 **下拉框外廓** 水平对齐（非整列 `flex-end`）。  
> **典型页**：范本库 `/main/templates`。  
> **依赖**：CHC + ICP + BCP；邮件维护等 **按钮在第二行** 的页面不适用本契约整行套用。

---

## 1. React 真值

```tsx
// 行：items-center gap-6（24px）
// 按钮列外包：pt-7（1.75rem）— 与左侧带 label 的下拉同行对齐
<div className="flex items-center gap-6">
  <div>…label + select…</div>
  <div className="pt-7 flex gap-2">…buttons…</div>
</div>
```

**禁止** 用 `items-end` / `align-items: flex-end` 让无 label 的列与有 label 列底对齐——按钮会低于下拉。

---

## 2. 强制令牌

```css
--ksp-ltp-offset: 1.75rem;              /* pt-7 */
--ksp-toolbar-gap-labeled: 24px;        /* gap-6 */
```

---

## 3. 强制落盘

### 3.1 模板

```html
<div class="filter-row ksp-toolbar-row ksp-ltp-row">
  <div class="filter-field">…field-label + el-select…</div>
  <div class="filter-actions ksp-action-btns ksp-ltp-actions">…</div>
</div>
```

### 3.2 全局（`ksp-global.css`）

- `.ksp-ltp-row` → `align-items: center`、`gap: var(--ksp-toolbar-gap-labeled)`  
- `.ksp-ltp-actions` / `.filter-actions.ksp-action-btns` → `padding-top: var(--ksp-ltp-offset)`  
- **勿** 在 scoped 写 `.filter-row { align-items: flex-end }`

---

## 4. 邮件维护等例外

`filter-grid` 上 label + 控件，但 **按钮在 `.filter-actions` 第二行**：

- 继续 CHC + ICP 于 `filter-grid`  
- 按钮行用 TLC（`justify-between mt-6`），**不加** `ksp-ltp-row`

---

## 5. 验收

范本库筛选行：按钮顶边与左侧 **select wrapper 顶边** 大致齐平；DevTools 见 `.ksp-ltp-actions` 的 `padding-top: 28px`。

---

## 6. 维护

新增「label 在上」的单行筛选时复制 §3.1；改 React `pt-*` 时同步 `--ksp-ltp-offset`。

---

## [visual_contracts_parity.md]

# 控件内排版对齐（Interior Control Parity, ICP）

> **适用**：工具栏 input/select/button **外廓已 CHC 对齐**，但框内字偏小、未垂直居中，或同行控件字号不一致。  
> **依赖**：[`visual_contracts_parity.md`](visual_contracts_parity.md)（CHC）、[`visual_contracts_parity.md`](visual_contracts_parity.md)（BCP）。

---

## 1. 根因

React 筛选行：**标签** 常用 `text-sm`（14px），**原生 input/select/button 本体** 多为默认 **16px**（无 `text-sm`）。

Vue + EP 迁移常见失误：

- CHC/BCP 全局或 scoped 给 **wrapper / button** 写了 `text-sm` → 控件内 14px  
- 仅改 `height`，未改 `.el-input__inner` / `.el-select__selected-item` / `.el-button` 字号  
- `field-label` 与控件内字号混为一谈

---

## 2. 强制令牌（`css-vars.css`）

```css
--ksp-control-font-size: var(--text-base);   /* 16px */
--ksp-control-line-height: var(--leading-base-rem, 1.5);
```

---

## 3. 强制落盘（`ksp-global.css`）

对 `.ksp-toolbar-row` 及已枚举业务行（`.toolbar`、`.filter-grid`、`.filter-row` 等）：

| 节点 | 规则 |
|------|------|
| `.el-input__inner` | `font-size: var(--ksp-control-font-size)`；`height: 100%` |
| `.el-select__wrapper` | **`display: flex; width: 100%`**（禁止 `inline-flex` 收缩宽度）、`align-items: center`、同上字号 |
| `.el-select__selection` | `flex: 1; min-width: 0`（为 placeholder 留出宽度） |
| `.el-select__placeholder`（及内层 `span`） | 同上字号；**`z-index: 0`**、`color: var(--el-text-color-regular)`、`-webkit-text-fill-color: currentColor`（EP 单选展示层，非仅 `.el-select__selected-item`） |
| `.ksp-action-btns .el-button` | `font-size: var(--ksp-control-font-size)` |

**保留** `.field-label` 为 `text-sm`（14px），勿改。

---

## 4. 禁止

- 工具栏控件 wrapper 使用 `text-sm` 或 `font-size: 14px`  
- 只调 BCP 按钮、不调 select/input 内文  
- 用 `line-height: 1` 导致 EP 内文贴顶（应用 `--ksp-control-line-height`）  
- **`.el-select__wrapper` 使用 `display: inline-flex` 且无 `width: 100%`**：宽度收缩 + `.el-select__placeholder { overflow: hidden }` → 选中/占位文字全不可见；须 **`display: flex` + `width: 100%`**，并对 `.el-select__placeholder` 设 `z-index: 0` 与 `color`

---

## 5. 验收（DevTools）

同一工具栏行抽取：

1. `input` 内文 → **font-size 16px**  
2. `select` 选中项 / 占位 → **16px**，且 **可见**（非空白框；见 §4 禁止项）  
3. 实心 `button` → **16px**  
4. 标签 `.field-label` → **14px**（允许与控件不同）

---

## 6. 维护

React 若将某页控件改为 `text-sm`，须在 `ui-parity/<Page>-icp.md` 逐条记录例外，勿全局改 `--ksp-control-font-size`。

---

## [visual_contracts_parity.md]

# 日期触发器对齐（Date Trigger Parity, DTP）

> **适用**：React 为 shadcn **`Popover` + `Button variant="outline"`** 日期触发（框内**无**日历 icon），Vue 误用 **`el-date-picker` 默认皮**。  
> **依赖**：[`visual_contracts_parity.md`](visual_contracts_parity.md)（CHC）、[`g_layer_computed_closure.md`](g_layer_computed_closure.md)（GCC）、[`l4_dual_layer_closure.md`](l4_dual_layer_closure.md) F 层「Popover/Calendar 族」。

---

## 1. 根因（最底层）

| 维度 | React 真值 | Vue 常见误迁 | 后果 |
|------|------------|--------------|------|
| **F 族** | `Button` 纯文本触发器 | `el-date-picker` | 框内多 prefix 日历 icon |
| **G 宽** | `w-[140px]`（**140px**） | EP 默认 `--el-date-editor-width: **220px**` | 单框 +80px，双框 +160px |
| **G 高** | `h-9`（**36px**） | EP 默认 32px（未 CHC） | 与同行 outline 钮不齐 |
| **ICP** | 标签区 1 个 `CalendarIcon` | 标签 + 每框 prefix icon | 视觉「更宽、更挤」 |

**禁止**：L4 只写 `width: 140px` 不覆盖 CSS 变量、不测 Computed width（GCC **L4-17** / **GCC-G**）。

---

## 2. 族栈判定（DTP-PRE）

读 React Section，若日期区为：

```tsx
<Popover><PopoverTrigger asChild>
  <Button variant="outline" size="sm" className="h-9 w-[140px] justify-start ...">
    {date ? format(...) : '开始日期'}
  </Button>
</PopoverTrigger></Popover>
```

→ **DTP 页**；**不是**筛选行里带 prefix 的 `Input type=date` 族（后者可保留 Lucide `#prefix-icon`）。

---

## 3. 强制落盘（保留 `el-date-picker` 时）

类名：**`.ksp-date-trigger-sm`**（全局 `ksp-global.css`）。

| 项 | React | Vue 必做 |
|----|-------|----------|
| 外宽 | `w-[140px]` | `--el-date-editor-width: 140px` **且** `.ksp-date-trigger-sm.el-date-editor.el-input { width: 140px }` |
| 外高 | `h-9` | wrapper **36px**、圆角 **6px**（outline sm） |
| 框内 icon | **无** | `:clearable="false"`（清理由页内 ghost 钮）；**隐藏** `.el-input__prefix` |
| 内边距 | `px-3`（12px） | wrapper `padding-left/right: 12px` |
| 文案 | `justify-start text-left` | `.el-input__inner { text-align: left }` |
| 标签区 icon | 仅「统计周期」旁 1 个 | **禁止**每框再嵌 calendar |

```html
<el-date-picker
  class="ksp-date-trigger-sm"
  type="date"
  :clearable="false"
  ...
/>
```

**特异性**：EP 规则 `.el-date-editor.el-input { width: var(--el-date-editor-width) }` 与 scoped 单 class 同特异性；**必须**双写变量 + `.el-date-editor.el-input` 选择器（或全局 `.ksp-date-trigger-sm`）。

---

## 4. GCC 采样（DTP 页 L4 必填行）

| 框体 | React Computed | Vue Computed | 通过 |
|------|----------------|--------------|------|
| 单个日期触发器 **width** | **140px** | **140px** | Δ≤2px |
| 同行 **gap** | `gap-3` → **12px** | actions 行 gap | Δ≤2px |
| 触发器 **height** | **36px** | wrapper **36px** | Δ≤2px |

DevTools：点 `.el-date-editor.ksp-date-trigger-sm` → Computed **width** 不得为 220px。

---

## 5. 禁止（反模式 DTP-1～3）

| ID | 反模式 |
|----|--------|
| **DTP-1** | 仅 scoped `width: 140px`，未设 `--el-date-editor-width` |
| **DTP-2** | React Button 无框内 icon，Vue 保留 EP 默认 prefix 日历 |
| **DTP-3** | L4 只写「el-date-picker 36px ✅」，无 **width Computed** 列 |

---

## 6. 长期 RST（可选）

Popover+Calendar 与 EP datepicker 交互等价但 **皮** 永不对齐时，可改 **outline 按钮 + `el-popover` + 日历面板**（仍须 CHC 36px×140px）。**ui-parity 阶段允许**为 DTP 改 DOM，不算「补 convert 业务」。

---

## 维护

- 调整 EP 默认宽度/token → 同步 `ksp-global.css` `.ksp-date-trigger-sm` 与本分册、`g_layer_computed_closure.md` **GCC-G**。

