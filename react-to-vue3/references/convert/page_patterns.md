# Convert Page Patterns（页面模式合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [page_patterns.md]

# 用量/统计指标卡行 DOM（Metric Card Row, MCR · CPG-G）

> **首案**：`LiveUsageSection.tsx` → `LiveUsage.vue`（用量页直播 Tab 五卡区）。  
> **现象**：图标在卡左侧、标题数字在卡右侧，像被 `justify-between` 拉散；与 React「图标+文案紧挨 gap-3」不符。

---

## 1. React 真值（必须同构）

```tsx
<div className="flex items-start justify-between">
  <div className="flex items-center gap-3">
    <div className="h-10 w-10 rounded-lg …">{/* icon */}</div>
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold …">{value}{unit}</p>
    </div>
  </div>
</div>
```

**要点**：`justify-between` 外层往往**只有一个**子节点（leading 组）；**图标与文案必须在同一 `flex gap-3` 容器内**。

---

## 2. 错误 convert 模式（禁止）

```vue
<!-- ❌ 图标与文案为 metric-head 的两个直接子元素 + justify-between -->
<div class="metric-head">
  <div class="icon">…</div>
  <div><p>label</p><p>value</p></div>
</div>
```

```less
.metric-head {
  display: flex;
  justify-content: space-between; /* 把 icon 与 text 拉到两侧 */
}
```

---

## 3. 正确 Vue 模板

```vue
<div class="usage-live__metric-head">
  <div class="usage-live__metric-leading">
    <div class="usage-live__icon">…</div>
    <div>
      <p class="usage-live__label">…</p>
      <p class="usage-live__value">…</p>
    </div>
  </div>
</div>
```

```less
.usage-live__metric-leading {
  display: flex;
  align-items: center;
  gap: 12px; /* gap-3 */
}
```

---

## 4. 关联：`ksp-shadcn-card` 勿默认 `height:100%`

指标卡在 `grid` 中 **不应** 继承全局 `height:100%`（会把第二行两卡撑成与第一行同高的空块感）。  
图表卡等需等高时单独加 **`ksp-shadcn-card--fill`**。

---

## 5. CPG 批检

| 批前 | 批后 dev |
|------|----------|
| React 该段是否 `flex gap-3` 包 icon+text？ | 五卡区 icon 与 label **紧挨**，非左右顶格 |
| 是否误套 `justify-between` 且无右侧第二列？ | 进度条在卡底 full width |

---

## 6. 反模式

| ID | 反模式 |
|----|--------|
| MCR-1 | 只抄 `justify-between`，未抄内层 `items-center gap-3` 包裹 |
| MCR-2 | 用 `> div:first-child { display:flex }` 补丁，但 first-child 仅是 icon 盒 |
| MCR-3 | 指标卡加 `height:100%` 导致栅格行高异常 |

**ui-parity**：MCR 未在 convert 闭合时，禁止只调字号/色。

---

## [page_patterns.md]

# 图表页壳与图例布局（convert 必读）

> 来源：vue_v3 Dashboard batch-19 返工。SVG 子组件可与 React 一致，**页面级** 图例/栅格若写错仍会明显跑偏。  
> **通用底层原因**：见 `../references/ui-parity/visual_contracts_parity.md`（布局契约 vs 样式令牌；禁止症状对立法）。

## 1. 饼图 / 环形图图例（左文右数）

**React 真值**（`Dashboard.tsx` 等）：

```tsx
<div className="flex items-center justify-between text-sm">
  <div className="flex items-center gap-2">
    <div /* dot */ />
    <span>{item.name}</span>
  </div>
  <span>{item.value} 份</span>
</div>
```

**禁止**（三子项平铺）：

```html
<li class="row" style="justify-content: space-between">
  <span class="dot" />
  <span>{{ name }}</span>   <!-- 会被挤到中间 -->
  <span>{{ value }} 份</span>
</li>
```

**Vue 正确**：外层 `justify-between` 仅 **2** 个子节点——`legend-label`（dot+name）与 `legend-value`。

## 2. 双列图表卡等高 + 绘图区定高（布局契约）

**React 真值**：`grid grid-cols-2 gap-6` **无** `items-start` → 两列白卡 **外框等高**（`align-items: stretch`）。  
饼图 `svg 400×400`、折线 `svg 800×400` 为 **字面量定高**；禁止用 `aspect-ratio` 随列宽把折线高度缩到 400 以下。

**典型失败链（症状对立法）**：`stretch`+`chart-body flex:1` 撑爆饼图 → 改 `items-start` 右卡变矮 → 改 `aspect-ratio` 折线压扁。  
**正确模型**：`flex:1` 只给 **`.chart-body` 区**；`stretch` 给 **grid 列**；折线包裹层 **height: 400px**（或区 `min-height:400` 且 svg 填满区）。

**页面壳结构（两卡对称）**：

```html
<section class="chart-panel">  <!-- flex column; height 100% -->
  <header class="chart-panel-title">...</header>
  <div class="chart-body">     <!-- flex:1; min-height:400px -->
    <PieChartSVG /> | <LineChartSVG />
  </div>
  <footer class="chart-legend">...</footer>
</section>
```

**折线**：`viewBox="0 0 800 400"` + 外层 **`height: 400px`**（对齐 React）；`.chart-body` 可 `flex:1; min-height:400px` 使区在等高卡内居中。  
**饼图**：在 `.chart-body` 内居中，`max-width: 400px` + `aspect-ratio: 1`。

**禁止**：`align-items:start`；饼图 SVG 自身 `flex:1`；只改 `*Chart.vue` 不读页面入口；convert 前未填 **LCP**（`visual_contracts_parity.md` §2）。

## 3. 验收清单（P1 含 Dashboard/Statistics 等）

- [ ] 图例：色点 + 类别名 **左对齐成组**，份数/数值 **贴右**
- [ ] 双列图表行：两白卡 **外框等高**（grid `stretch`），折线绘图区 **高度约 400px** 未压扁
- [ ] 折线图图例 `mt-4` / `gap-4` / `justify-center` 与 React 同级容器一致
- [ ] SVG 子组件尺寸（如 400×400、800×400）与源文件常量一致

## 4. 与子组件边界

| 层级 | 职责 |
|------|------|
| `*PieChart.vue` / `*LineChart.vue` | 仅 SVG 几何与 series 绘制 |
| `views/*/index.vue` | 标题、Tab、**图例 HTML**、双列 grid、panel padding |

转换时 **必须同时打开** 页面入口 TSX 与子组件 TSX，禁止只迁 SVG 而在 index 臆造图例结构。

---

## [page_patterns.md]

# 响应式分段 Tab / TabsList 转换（RSP · CPG-F）

> **适用**：`Tabs` / `TabsList` / `TabsTrigger`（shadcn）、`grid grid-cols-N` + `sm:inline-flex` 等**同一节点上叠加强制断点**的控件。  
> **首案真值**：`UsageDetailPage/ProductTabSection.tsx` → `components/usage-detail/ProductTab.vue` + `ksp-global.css` `.ksp-product-tab-bar`。

---

## 1. 典型故障（vue_test 用量页复盘）

| 目视 | 根因 |
|------|------|
| 灰底条 **整行满宽**，三个 Tab **挤在左侧** | 容器 `width:100%` + `grid` 与 `@media` 内 `inline-flex` + 子项 `width:auto` **混用** |
| 用户要求 **三等分铺满** | 未落实 `grid-template-columns: repeat(3, minmax(0,1fr))` + 子按钮 `width:100%` |

**不是**「父级 `flex-direction: column` 单独导致」——列布局只让外层 `section` 满宽；真正让 Tab **缩左** 的是 **≥640px 误用 `inline-flex` + `width:auto`**（误译 React 的 `sm:inline-flex sm:w-auto`）。

---

## 2. React 源（必读全文）

```tsx
// ProductTabSection.tsx — TabsList className 真值
className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex bg-muted/50 p-1 rounded-lg"
```

| 断点 | React 计算样式（要点） |
|------|------------------------|
| **&lt; sm（&lt;640px）** | `width:100%` + `display:grid` + `grid-cols-3` → **三等分满行** |
| **≥ sm** | `width:auto` + `display:inline-flex` → Tab 条 **按内容宽度** 靠左（窄屏工具栏场景） |

主内容区（layout 右侧）在桌面端 **宽度通常 ≥640px**，但产品期望往往是 **与 React 窄屏/全宽一致的三等分条**（用量页、产品线 Tab 等）。**禁止**在无 Tailwind 工程里用一条 `@media (min-width:640px)` 把 Tab 条改成 `inline-flex` 却 **仍让父级撑满一行**。

---

## 3. 无 Tailwind 目标工程 — 强制落盘（P0）

### 3.1 默认策略（`vue_test` / 无 `tailwindcss`）

对 `w-full grid grid-cols-3` + `sm:inline-flex sm:w-auto` 同节点：

| 做法 | 要求 |
|------|------|
| **采用** | 始终 `display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); width:100%` |
| **子 Trigger** | `width:100%; min-width:0; justify-content:center` |
| **禁止** | `@media (min-width:640px) { display:inline-flex; width:auto }` 写在 Tab 条容器上 |
| **禁止** | 默认 `el-tabs` / `el-radio-group` 顶替 shadcn Tabs 几何 |

全局复用类（已落在 `ksp-global.css`）：

- `.ksp-product-tab-bar` — 容器  
- `.ksp-product-tab-bar__btn` — Trigger  
- `.ksp-product-tab-bar__btn.is-active` — 白底 + `shadow-sm`  

**新页**若结构相同，**复用该类名**；勿再复制一套带 `sm:inline-flex` 的媒体查询。

### 3.2 何时允许「桌面 compact 左对齐」

仅当 **同时** 满足：

1. 已对照 React **≥640px** 同屏截图，源站 Tab 条 **确实** 非满宽三等分；且  
2. 用户书面确认偏离 主内容区默认满宽策略；  

方可在 `proj-context/convert/convert-notes/` 留痕后使用 `inline-flex` + `width:auto`。

---

## 4. 转换步骤（写入 ProductTab 等 SFC 前）

```text
RSP-PRE（贴在批摘要 / task 留痕）:
1. 列出 TabsList 完整 className（含 sm:/md: 前缀）
2. 判定：是否同时含 grid-cols-N 与 sm:inline-flex（或 sm:flex）
3. 目标 package.json 无 tailwind? → 走 §3.1 满宽 grid，不抄 sm:inline-flex
4. 禁止 el-tabs；Lucide 图标 + 原生 button[role=tab]
```

```text
RSP-POST（批后 dev）:
- [ ] Tab 条灰底 **整行**，三个 Tab **等宽 1/3**（目视）
- [ ] 选中项白底圆角 + 轻阴影；未选 muted 字色
- [ ] 切换 Tab 后中间 Section 切换，底部共用块仍在（MSP）
```

---

## 5. 与 ui-parity 边界

| Stage 3 convert（本册） | Stage 4 ui-parity |
|-------------------------|-------------------|
| DOM：button + grid 三等分；禁止错误断点 CSS | 像素 Δ≤2、图标色 primary、CHC/BCP 微调 |
| 禁止「留到 ui-parity 再改 Tab 条布局」 | 若仍为「条满宽、钮缩左」→ **回 convert**，非只改色 |

---

## 6. 反模式（RSP）

| ID | 反模式 |
|----|--------|
| RSP-1 | 见 `sm:inline-flex` 就写 `@media (min-width:640px){ inline-flex }`，未看主内容区实际宽度 |
| RSP-2 | 容器 `width:100%` + 子项 `width:auto` → **条全宽、钮缩左** |
| RSP-3 | 只用 `el-tabs`，未对照 `TabsTrigger` 的 `py-2.5 px-4` |
| RSP-4 | `grid-cols-3` 缺 `minmax(0,1fr)`，长文案撑破列宽 |
| RSP-5 | build 通过即标 Tab 完成，未 dev 目视三等分 |

---

## 7. grep 自检（批后）

```bash
rg "ksp-product-tab-bar|ProductTab" vue_test/src --glob "*.vue"
rg "inline-flex" vue_test/src/assets/ksp-global.css
# 若 .ksp-product-tab-bar 块内仍有 min-width:640px + inline-flex → 未闭合 RSP
```

---

## 8. 关联分册

- P1 样式总策：[`convert_business_page_styles.md`](convert_business_page_styles.md) §11  
- CPG 总门禁：[`convert_parity_gates.md`](convert_parity_gates.md) **CPG-F**  
- Tab 页闭合：ui-parity [`multi_section_page_parity.md`](../references/ui-parity/multi_section_page_parity.md) §4

