# P1 业务页样式策略（无 Tailwind 工程 · vue_v3 教训固化）

> **适用**：`batch-*-page-*`（如 `ContractArchive`、`Dashboard`）及所有 `src/views/<feature>/index.vue`。  
> **黄金样例**：`vue_v3/src/views/dashboard/index.vue`（`page-dashboard` + scoped Less）。  
> **反例**：`class="flex grid p-8 mb-6"` 原样保留但工程 **未安装 Tailwind** → 浏览器中 **零布局**，页面纵向堆叠、统计块错位。

---

## 1. 底层逻辑（为何「功能对、样式全乱」）

| 层 | React 源 | 错误迁移假设 | 实际 vue_v3 |
|----|----------|--------------|-------------|
| 样式引擎 | Tailwind utility `className` | 「`className`→`class` 逐字保留即可」 | `package.json` **无** `tailwindcss` / PostCSS 插件 |
| 运行时 | Tailwind 生成对应 CSS | class 名在 DOM 上存在 | **无 CSS 规则** 匹配 `flex`/`grid`/`p-8` 等 |
| 验收 | 人眼对照 React | 仅 `npm run build` | build **不校验** 布局是否生效 |

**结论**：在无 Tailwind 的目标工程里，Tailwind class 不是「待优化的样式」，而是 **无效字符串**；必须 **语义换算** 为 scoped Less（BEM）或 inline style（与 React 中 `style={{}}` 一致处）。

---

## 2. 转换前强制探测（P0）

在写任何 `views/*/index.vue` 前：

```text
目标 package.json 是否含 tailwindcss / @tailwindcss/* ？
  ├─ 否 → 走本文件 §3–§5（禁止依赖 utility class）
  └─ 是 → 确认 main.ts / postcss 已接入后，方可 class 逐字保留
```

读取 `TARGET_PROJECT_CONTEXT.md` 中样式策略（若有）。**不得**从 `vue_v2` / `vue_v1` 复制样式文件作为捷径。

---

## 3. 落盘模式（P0）

### 3.1 页面根块

```vue
<template>
  <div class="page-<feature>">
    <header class="page-<feature>__header">...</header>
    <section class="page-<feature>__panel">...</section>
  </div>
</template>

<style lang="less" scoped>
.page-<feature> { padding: 32px; ... }
.page-<feature>__toolbar { display: flex; gap: 16px; ... }
.page-<feature>__stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
</style>
```

### 3.2 React className → Less 换算

对照 `UI_PARITY_BASELINE.md` 或主 SKILL「Tailwind → px 对照表」。**禁止**：

- 模板里留 `flex` / `grid` / `p-6` / `mb-6` 等 utility 作为主布局手段；
- 仅写 `padding: 32px` 的全局占位而不实现 toolbar 横排、统计四列、表格区。

### 3.3 保留 inline style

React 中已有 `style={{ boxShadow: '...', background: 'linear-gradient(...)' }}` 的，Vue 用 `:style` **原样保留**（统计卡渐变等）。

### 3.4 图标

`lucide-react` → `@lucide/vue`；尺寸用 `:size="20"` 或 Less 控制，**勿**依赖 `size-5` class。

---

## 4. 批后门禁（P0 · 智能体执行）

在 `npm run build` 之前/之后，对**本批新增/改写的** `views/**/index.vue`：

| 检查 | 命令/方法 | 失败即阻断 |
|------|-----------|------------|
| 无裸 Tailwind utility | 模板中不应出现 `class="...flex...grid...p-\d..."`（允许 BEM 如 `page-foo__btn--primary`） | 是 |
| 有 scoped Less | 文件含 `<style lang="less" scoped>` 且行数足以覆盖 toolbar/stats/table | 是 |
| 布局关键字在 Less 中 | 同文件 style 含 `display: flex` 或 `grid` | 是 |
| dev 冒烟 | `npm run dev`，经 layout 打开本页，目视 toolbar 横排、统计 4 列 | P1 页推荐 |

可选脚本化（团队可自行加）：`rg 'class="[^"]*\b(flex|grid|p-\d|mb-\d|text-gray)\b' src/views/` 在无 Tailwind 工程中应为 0。

---

## 5. 与 ui-parity 的边界

| 事项 | Stage 3（convert） | Stage 4（ui-parity） |
|------|------------------|----------------------|
| flex/grid/间距/卡片列数 | **必须** | 微调 |
| 字号 ±1px、色值精确 | 尽量 | 可补 |
| 业务逻辑、弹窗接线 | **必须** | 不负责补 |

若用户反馈「整页竖排、统计卡叠在一起」，**默认归因 convert 未做 §3**，而非 assemble。

---

## 6. 合同归档页专项（batch-20 复盘）

| React 结构 | Less 落点 |
|------------|-----------|
| `p-8` 页边距 | `.page-contract-archive { padding: 32px }`（或 ui-parity 全局根枚举，**勿** `[class^='page-']`） |
| toolbar `flex` + `gap` | `__toolbar { display:flex; flex-wrap:wrap; gap:16px }` |
| 统计 `grid-cols-4` | `__stats { grid-template-columns: repeat(4,1fr) }` |

### 6.1 工具栏内 mini-stat（P0 · DOM 真值）

React `ContractArchive.tsx` 每张统计卡**禁止**压成 `flex(icon | column(label,num))`。

**必须**模板结构：

```vue
<div class="mini-stat stat-blue">
  <FileText :size="96" class="mini-watermark" />
  <div class="mini-stat-inner">
    <div class="mini-stat-head">
      <FileText :size="20" class="mini-icon" />
      <p class="stat-label">合同总数</p>
    </div>
    <p class="stat-num">{{ count }}</p>
  </div>
</div>
```

Less：`.mini-stat-head { display:flex; align-items:center; gap:8px; margin-bottom:8px }`；水印 `position:absolute; top:0; right:0; opacity:.3; transform: rotate(15deg) translate(20%,-20%)`。

底层原因见 `../references/ui-parity/global_shell_parity.md` 反模式 2。
| 白卡片阴影 | `__panel { box-shadow: 0 0 15px rgba(232,233,240,.9) }` |
| 表格 `overflow-x-auto` | `__table-scroll { overflow-x:auto }` |

修复后文件：`vue_v3/src/views/contract-archive/index.vue`。

---

## 7. 弹窗 / 新增·编辑表单（P0 · 非「后续批次才有」）

> **vue_v3 教训**：固定汇率维护、合同登记（`contract-archive`）列表页已用 scoped Less，但点击「新增汇率」「新建合同」**像没有表单**——实为 **弹窗子组件仍含 Tailwind utility**，与 §1 同一底层逻辑，只是表现在 **Modal 层**。

### 7.1 是否排在后续批次？

| 页面（菜单） | React 源 | 表单组件 | 计划 batch | 页面是否接线 |
|--------------|----------|----------|------------|--------------|
| 固定汇率维护 | `ExchangeRateMaintenance.tsx` | `ExchangeRateForm` | **batch-19** T023；**batch-22** 仅 T006 页 | ✅ `index.vue` 已 `v-if` 挂载 |
| 合同登记 | `ContractArchive.tsx` | 源用 **`DynamicContractForm`**（T019）；Vue 接 **`ContractForm`**（T015） | **batch-20** T015 + 页 T003 | ✅ 已挂载 `ContractForm` |

**结论**：表单 **不是**「留到 batch-25+ 再做」；已在 **batch-19/20** 落盘。用户看不到，是因为 **弹窗样式未随 P1 页一起 Less 化**（或组件选型与源不一致），**不是**未转换。

### 7.2 底层逻辑（三层）

```
列表页 batch（P1）→ 只重写 views/*/index.vue 为 scoped Less
     ↓
依赖的 Dialog/Form 若在更早 P0 batch 已「convertStatus=passed」
     ↓
仍保留 flex/fixed/inset-0/max-w-2xl 等 utility（无 tailwindcss → 无 CSS）
     ↓
弹窗：无遮罩居中、宽高塌缩、或叠在不可见层 → 用户判定「没有新增表单」
```

| 误判 | 事实 |
|------|------|
| `npm run build` 通过 | 不校验弹窗 `display:flex` / `position:fixed` 是否生效 |
| 子组件 batch 已 passed | 只验了逻辑/接线，未验 **无 Tailwind 工程下的弹窗可视** |
| P1 batch 只含 page taskId | plan 合法，但 **未强制** 本批复检已挂载弹窗的样式 |

### 7.3 P1 页 batch 强制动作（与列表页同批闭合）

对 React 源中 **本页 JSX 出现的每一个** `*Dialog` / `*Form` / `*Manager`（含 `import` 子路径）：

1. **列清单**（写入 `convert-notes/batch-XX.md`）：组件名 → taskId → 目标 `.vue` → 是否本批重写样式。  
2. **样式策略**：与 §3 相同——`dialog-<name>` / `form-<name>` + **scoped Less**（遮罩 `position:fixed; inset:0; display:flex; align-items:center; justify-content:center; z-index:50` 等须在 Less 中显式写出）。  
3. **禁止** 仅 `v-if` 接线而沿用带裸 utility 的旧 `.vue`（除非该文件已确认无 utility，见 §7.4）。  
4. **批后交互冒烟（P0）**：`npm run dev` → 经 layout 打开本页 → 点击 **「新增」/「新建」** → 须见 **居中模态框、可滚动表单、可关闭**；否则本批 **不得** `passed`。

### 7.4 批后 grep 范围（勿只扫 views）

无 Tailwind 时，对本批 **页面 import 到的所有** `src/components/*.vue`（及本批新建子组件）执行：

```bash
# 示例：合同登记页
rg 'class="[^"]*\b(fixed|inset-0|flex|grid|max-w-|rounded-lg|bg-black)\b' src/views/contract-archive src/components/ContractForm.vue src/components/ArchiveDialog.vue

# 示例：固定汇率页
rg 'class="[^"]*\b(fixed|inset-0|flex|grid)\b' src/views/exchange-rate-maintenance src/components/ExchangeRateForm.vue src/components/ExchangeRateBatchImportDialog.vue
```

命中 utility → **本批须改** 或记入 `blockers`，不得标 passed。

### 7.5 组件选型（合同登记专项）

React `ContractArchive.tsx` 挂载的是 **`DynamicContractForm`**（T019，batch-26 计划）。若 Vue 页接 **`ContractForm`**（T015），属 **功能路径差异**；即使弹窗可见，也可能与源交互不一致。P1 页 batch 须在留痕中写明 **源组件 → 实际接线组件** 及是否接受简化。

### 7.6 与 ui-parity 边界

| 事项 | Stage 3（convert） | Stage 4（ui-parity） |
|------|---------------------|----------------------|
| 弹窗能打开、遮罩与居中、主按钮可点 | **必须** | 微调色值/间距 |
| 仅列表区版式 | convert §3–§6 | ui-parity |

用户反馈「新增表单没有」→ **默认归因 convert 弹窗层 §7 未闭合**，而非「等后面批次」。

---

## 8. 动态表单 `grid-cols-3` 列宽（P0 · batch-26/27 复盘）

> **现象**：`DynamicContractForm`「新建合同」末行仅 2 个字段时，第二列输入/下拉 **被拉宽**（约 2/3 行宽），与 React `grid grid-cols-3 gap-4` 下「每格固定 1/3、右侧留白」不一致。  
> **样例修复**：`vue_v3/src/components/DynamicContractForm.vue`（与 React 相同：**单** `grid` + `minmax(0,1fr)` + 全局 `box-sizing`）。

### 8.1 底层逻辑（通用）

| 层 | React 源 | 错误迁移 | 正确做法 |
|----|----------|----------|----------|
| 布局 | 每子分组 **一个** `grid grid-cols-3 gap-4` | 缺 `minmax(0,1fr)` / 子项无 `min-width:0` | 与源同：**单 grid 容器** + `repeat(3, minmax(0, 1fr))` |
| 控件宽度 | Tailwind `w-full` + 全局 `border-box` | `width:100%` 写在 **scoped 子组件**，但 `* { box-sizing }` 误放在 **App.vue scoped** → 全站未生效 → 控件 padding 撑破格子 **横向重叠** | **`main.ts` 非 scoped** 引入 `base.css`；字段 `min-width:0; max-width:100%; overflow:hidden` |
| 末行不足 3 格 | 仍占 1 列，第 3 列空 | 误用 flex 均分末行 | 保持 React 单 grid，勿改 flex 换行 |

**结论**：表单栅格问题常常是 **全局盒模型未生效 + grid 子项缺 min-width:0**，不是「再拆一行 grid」 alone 能根治。见 **§9**。

### 8.2 转换强制（任意 `grid-cols-N` 表单）

1. **读源**：子分组内 grid 结构（通常 **一个** grid 包住全部字段）。  
2. **Less（scoped）**：
   ```less
   .form-xxx__grid {
     display: grid;
     width: 100%;
     max-width: 100%;
     box-sizing: border-box;
     grid-template-columns: repeat(3, minmax(0, 1fr));
     gap: 16px;
   }
   .form-xxx__field {
     min-width: 0;
     max-width: 100%;
     overflow: hidden;
     box-sizing: border-box;
   }
   .form-xxx__field--full { grid-column: 1 / -1; }
   ```
3. 控件组件内：`width/max-width: 100%; box-sizing: border-box`。  
4. **禁止**：仅依赖 `App.vue` scoped 写 `*` 重置；禁止 `flex:1` 假三列。  
5. **批后**：打开弹窗，目视 **相邻输入框不重叠**、末行 2 格与首行同宽。

---

## 9. 全局字体与盒模型（P0 · ui-parity 复盘）

> **现象**：全站字体像系统默认英文栈；与 React（`theme.css` + 中文 PingFang/雅黑）不一致。  
> **根因**：`base.css` 写在 **`App.vue` 的 `<style scoped>`** → `html`/`body`/`*` 选择器**不作用于**子路由页面 → 字栈与 `box-sizing: border-box` 均未全局生效。

### 9.1 强制（init 或 convert 首批必做）

1. **`src/assets/base.css`**：`box-sizing: border-box` 于 `*`；**勿**在此写与 React 冲突的第二套 `font-family`。  
2. **`src/assets/ksp-global.css`**（foundation 批必做）：`--ksp-font-sans` **全文摘录** React `client/src/tailwind-theme.css` 的 `--font-sans`；`html { font-size: 16px }`；`body`/`#app`/`--el-font-family` 均用该变量（**禁止** body 一套、`.ksp-sans-metric` 另用 `ui-sans-serif`）。  
3. **`main.ts` 顶部**（Element Plus 之前）：
   ```ts
   import '@/assets/base.css'
   import '@/assets/ksp-global.css'
   ```
4. **`App.vue` 禁止** scoped 引入全局 reset。  
5. **ui-parity 门禁**：对比 React `theme.css` 的 `html` 字号与中文栈；抽 1 个业务页 + 1 个弹窗目视。

### 9.2 排版契约（TCP · P0 · 防字号「像又不像」）

> **必读**：`../references/ui-parity/visual_contracts_parity.md`  
> **现象**：金额与标题同高、统计数字偏小、仅页头对齐业务区仍 14px。  
> **根因**：Tailwind→px 查表时忽略 **无 class 继承 base**、漏 **line-height**、PingFang 与 React **sans** 视觉差。

**convert 落盘强制**：

1. **每个文本节点**单独读 React `className`；**无 `text-*` → `var(--text-base)` + `var(--leading-base)`**（禁止默认 14px）。  
2. **禁止**因同行有 `text-sm` 就把相邻金额写成 14px（典型：`Dashboard` 排名右侧 `¥`）。  
3. `font-size` 与 `line-height` **成对**；大数用 `text-3xl` / `text-4xl` 须与源一致（统计页为 **4xl**）。  
4. 在 `css-vars.css` 维护 `--text-xs`～`--text-4xl` 与 `--leading-*`（与 React theme 一致）。  
5. 渐变统计卡 / 排名行：块级 `ui-sans-serif` 栈（body 仍可 PingFang）。  
6. 批后：DevTools **Computed** 抽 3 点（标题 / 大数 / 金额）与 React 并排。

### 9.2.1 间距契约（SPP · P0 · 防「挤/松/错位」）

> **必读**：`../references/ui-parity/visual_contracts_parity.md`（**CPG-I**）  
> **现象**：页面栈松垮、卡内标签贴数字、工具栏比 React 高一截、双列间距不对。  
> **根因**：丢 `gap-6`/`space-y-2`；`space-y` 未迁为 `flex`+`gap`；`el-card`/`el-form-item` 默认 padding/margin 叠加。

**convert 落盘强制**：

1. **三层节奏**（页栈 L1 / 区块 grid L2 / 卡内 L3）逐容器摘录 React class，禁止整页单一 `padding:32px` 代替。  
2. `gap-6`→`24px`、`gap-4`→`16px`、`space-y-2`→列 `gap:8px`、`p-6`→`padding:24px`（见 SPP §1 刻度表）。  
3. `el-card` 须 `:deep(.el-card__body){ padding:24px }` 或等价。  
4. 双列图表：间距与 **LCP** 同批（`align-items:stretch` + `gap:24px`），勿只调 margin。  
5. 批后：本批涉及页至少 spot-check **根 gap + 首屏卡 padding**（CPG-POST I）。

### 9.3 按钮契约（BCP · P0 · 工具栏实心按钮）

> **必读**：`../references/ui-parity/visual_contracts_parity.md`

**convert / ui-parity 强制**：

1. React `<button className="px-4 py-2 rounded-lg …">` → Vue **`el-button` 外包 `<motion.div class="ksp-action-btns">`**（或依赖 `ksp-global` 页面回退选择器）。  
2. **禁止** 并排 `type="primary"` + 仅 `.btn-import { background }` 的 default。  
3. 仅改语义色（`--el-button-bg-color`），几何由 `--ksp-btn-*` 统一。  
4. 工具栏行：`justify-between` + `align-items: center`（TLC）。  
5. 批后：成对按钮 **height / padding / border-radius** Computed 差为 0。

### 9.4 控件高度链（CHC · P0 · 工具栏整行）

> **必读**：`../references/ui-parity/visual_contracts_parity.md`（**须在 BCP 之后**）

1. React 同行 `input/select/button` 均为 `py-2 rounded-lg` → 行容器 **`.ksp-toolbar-row`**。  
2. `el-input__wrapper` / `el-select__wrapper` 与按钮同 **`--ksp-control-height`（40px）**、**`--ksp-control-radius`（8px）**。  
3. **select wrapper**：`display: flex` + `width: 100%`；**禁止** `inline-flex`（会裁空 `.el-select__placeholder` 文案，见 ICP / `global_css` 反模式 7）。  
4. **禁止** 只包 `ksp-action-btns` 不抬输入框。  
5. 批后：同行 **input wrapper、select wrapper、button** 的 Computed **height** 与 **border-radius** 差为 0；**select 框内须可见选中/占位文字**。

---

## 10. 原生 `<table>` 列宽（P0 · 列表页）

> **现象**：备注列文字 **竖排逐字折行**、行高暴增；与 React 横排不一致。  
> **根因**：`<table width:100%>` + 多列 `th[style=width]` 但 **无 `table-layout:fixed` + `<colgroup>`** → 末列被算法压到极窄；叠加未全局 `word-break: normal`。

### 10.1 强制

1. 读 React 表头每列 `style={{ width }}` 与末列弹性列。  
2. 模板：
   ```html
   <table class="page-xxx__table ksp-native-table">
     <colgroup>
       <col style="width: 100px" />
       <!-- ... -->
       <col /> <!-- 备注等弹性列 -->
       <col style="width: 120px" />
     </colgroup>
   ```
3. 使用工程内 **`ksp-global.css`** 的 `.ksp-native-table`（`table-layout: fixed`）。  
4. 备注列：`white-space: normal; min-width: 120px;`，**禁止** `break-all` 作用于 `td`。  
5. 批后：目视备注为 **正常横排换行**，行高与 React 同量级。

### 8.3 与 §7 / ui-parity

| 事项 | convert §8 | ui-parity |
|------|------------|-----------|
| 末行字段列宽与 React 一致 | **必须** | 微调 gap/字号 |
| 弹窗能否打开 | §7 | — |

---

## 11. 产品线 Tab / TabsList（P0 · CPG-F · 用量页复盘）

> **分册**：[`page_patterns.md`](page_patterns.md)  
> **现象**：灰底 Tab 条占满一行，三个选项挤在左侧（条全宽、钮不伸展）。  
> **根因**：无 Tailwind 时把 React `w-full grid grid-cols-3 sm:inline-flex sm:w-auto` **只抄了** `sm:inline-flex` 到 `@media (min-width:640px)`，未保留满宽三等分 grid。

### 11.1 convert 强制

1. 读 `*TabSection.tsx` 中 **TabsList 完整 className**。  
2. 落盘：`.ksp-product-tab-bar` + `grid-template-columns: repeat(3, minmax(0, 1fr))` + `width: 100%`；子 `button` **`width: 100%`**。  
3. **禁止** Tab 条上 `@media … { display: inline-flex; width: auto }`。  
4. **禁止** `el-tabs` 默认皮肤代替 shadcn Tabs。  
5. 批后 dev：目视 **三等分铺满**；写 CPG-POST **F** 勾选项。

### 11.2 与 ui-parity

| 事项 | convert §11 | ui-parity |
|------|-------------|-----------|
| Tab 条三等分布局 | **必须** | 仅 Δpx / 色 / 阴影 |
| 仍为钮缩左 | 回 convert 重做 | 非仅改 `ksp-global` 色 |

---

## 12. 指标卡 icon+文案行（P0 · CPG-G · MCR）

> **分册**：[`page_patterns.md`](page_patterns.md)  
> **现象**：用量/统计卡「图标在左角、数字在右角」；React 为 icon 与 label **紧挨**（`flex items-center gap-3`）。

convert 时必须画清 **两层 flex**：外层可有 `justify-between`（仅当左右两组）；**icon+标题+数值必须在同一 leading 子节点内**。批后目视任一张指标卡，禁止在 ui-parity 只改色不修 DOM。
