# 间距壳层体系（Spacing Shell System · SSS）

> **P0 · init / analyze / convert / ui-parity 共用**  
> **定位**：固化「侧栏/页头留白偏宽 → 全局收太紧 → 再折中」事故的**根本对策**。  
> **关联**：[`dual_source_style_truth.md`](dual_source_style_truth.md)（DSST）· CPG-I · CPG-S · [`global_shell_parity.md`](../ui-parity/global_shell_parity.md) · [`visual_contracts_parity.md`](../ui-parity/visual_contracts_parity.md) SPP

---

## 1. 最底层根因（一句话）

**React 间距 = Tailwind utility 刻度 + Preflight margin 清零 + `@layer base` 行高继承，三层叠加决定「视觉高度」；迁移只抄 padding px、各页分散写壳、未建全局 token，且 `spacing-page-ok` 未验框高 → 交付后只能靠肉眼调变量，必然出现宽↔紧摆动。**

---

## 2. 垂直节奏公式（写码前必算）

**区域视觉高度 ≠ padding 单列数值。**

```text
块区外框高度 ≈ padding-top
              + padding-bottom
              + Σ(子节点 line-box 高度)
              + Σ(子节点 margin-top/bottom)
              + border
```

| React 节点 | 显式 spacing | 隐式层 | Vue 须同步 |
|------------|--------------|--------|------------|
| 页根 `p-6` | padding 24px | — | `--ksp-page-padding: 24px` → `.page-wrap` |
| 页头 `px-6 py-5` | px 24 / py 20 | — | `--ksp-page-header-py: 20px`；`--ksp-page-header-px: 24px` |
| 侧栏标题 `px-6 py-6` | padding 24px | — | `--ksp-sidebar-header-padding: 24px` |
| 侧栏 nav `p-3` | padding 12px | — | `--ksp-sidebar-nav-padding: 12px` |
| 页头 `h2` `text-[20px] font-bold` | font 20 / bold | **base `line-height: 1.5`** | `font-size: 20px`；**勿**写死 28px；`line-height: 1.5`（或 inherit + reset margin） |
| 副标题 `text-sm mt-1` | 14px + mt 4px | — | `font-size: 14px`；`margin-top: 4px` |

**铁律**：用户反馈「留白大」时，**先查 margin + line-height 叠加**，禁止无对账表就把 `--ksp-page-padding` 全局下调。

---

## 3. Tailwind spacing 真值表（analyze 产物模板）

analyze 阶段须从 React **`App.tsx` / `Layout.tsx` + 各页入口** 摘录，写入  
`proj-context/analyze/SPACING_TOKEN_MAP.md`（**mandatory**）。

| CSS 变量（init 写入 `ksp-global.css`） | Tailwind 源 | px（root=16px） | React 摘录位置 |
|----------------------------------------|-------------|-----------------|----------------|
| `--ksp-page-padding` | `p-6` | 24 | 各页根 `className` |
| `--ksp-page-header-py` | `py-5` | 20 | 页头区 |
| `--ksp-page-header-px` | `px-6` | 24 | 页头区 |
| `--ksp-sidebar-header-padding` | `px-6 py-6` | 24 | Layout 标题区 |
| `--ksp-sidebar-nav-padding` | `p-3` | 12 | Layout nav |
| `--ksp-sidebar-width` | `w-64` | 256 | Layout aside |

**禁止**：凭经验写 16/18/20「折中」替代上表，除非 L4 框体表写明 React 源已变且用户确认。

---

## 4. 全局壳层文件（init 必生成 · convert 禁止重复）

| 文件 | 职责 |
|------|------|
| `src/assets/ksp-global.css` | `:root` spacing 变量；`h1–h4, p { margin: 0 }`（对齐 Tailwind Preflight）；body 字栈 |
| `src/assets/page-layout.css` | **唯一** `.page-wrap` / `.page-card` / `.page-header` / `.page-title` / `.page-subtitle` |
| `src/main.ts` | `element-plus/dist/index.css` → `ksp-global.css` → `page-layout.css`（顺序固定） |

**CPG-S-1**：P1 业务页 template **只允许**使用上述 class 名；**禁止**在 scoped 再定义 `.page-wrap` / `.page-header` / `.page-title` 的 padding 或 line-height。

Layout 侧栏须 **只读** `--ksp-sidebar-*` 变量，禁止 magic number 与 token 表并存。

---

## 5. 阶段职责

### 5.1 init

- [ ] 生成 `page-layout.css` + `ksp-global.css` spacing 变量占位（默认可填 §3 表）
- [ ] `main.ts` 引入顺序见 §4
- [ ] 留痕：`proj-context/init/SPACING_SHELL_FOUNDATION.md`（列出已生成文件）

### 5.2 analyze

- [ ] 从 React 摘录 §3 真值表 → `SPACING_TOKEN_MAP.md`
- [ ] `UI_PARITY_BASELINE.md` Layout 节引用 token 表（含行号）
- [ ] `migrate-task-approved` 含 **T-FOUNDATION-SHELL**（init 壳 + token 对齐）

### 5.3 convert

**foundation / layout 批**：

- [ ] Read 本文件 + `SPACING_TOKEN_MAP.md`
- [ ] 将 token 写入 `ksp-global.css`（若 analyze 与 init 占位不一致则 **以 analyze/React 为准**）
- [ ] Layout 仅用 CSS 变量

**P1 页批**：

- [ ] template 使用全局 `.page-wrap` 等；scoped **不含**页壳 padding/lh
- [ ] `convert-notes/{TaskId}-tcp-spp.md` 增 **SSS 壳层行**（见 §6）
- [ ] `spacing-page-ok` 前完成 **SSS-POST**（§7）

### 5.4 ui-parity

**G.20-SHELL 包**（AUTOPARITY 下在首个业务页 OPS 前完成）：

1. Layout 侧栏 header / nav **Computed 框高** vs React（±2px）
2. 任选一 P1 页 `.page-header` **Computed 框高** vs React
3. DevTools：`h2.page-title` **无** EP 额外 margin；`line-height` 与 DSST/base 一致

写入：`proj-context/ui-parity/layout-shell-sss-report.md`

**禁止**：未跑 G.20-SHELL 即标全站 `spacing-page-ok` 闭合。

---

## 6. SSS 壳层矩阵（mandatory · 并入 tcp-spp / l4-frame-table）

| 区域 | React 证据 | padding | 标题 font/lh | 副标题 mt | Vue 选择器 |
|------|------------|---------|--------------|-----------|------------|
| 页面根 | `p-6 bg-gray-50` | 24 | — | — | `.page-wrap` |
| 页头 | `px-6 py-5` | py20 px24 | h2 20px / **1.5** | p `mt-1` 4px | `.page-header` + `.page-title` |
| 侧栏标题区 | `px-6 py-6` | 24 | h2 20px / **1.5** | p `mt-1` | `.sidebar-header` |
| 侧栏菜单 | `p-3` | 12 | — | — | `.sidebar-nav` |

---

## 7. SSS-POST（标 spacing-page-ok / L4 G 层前）

```
- [ ] SPACING_TOKEN_MAP.md 存在且与 ksp-global.css 变量一致
- [ ] rg 业务 views：无 scoped `.page-wrap`/`.page-header` padding 定义（仅 page-layout.css）
- [ ] h1–h4, p margin:0 已生效；页头 h2 Computed margin-block = 0
- [ ] 页头/侧栏标题区：Computed 框高 vs React ±2px（附 layout-shell-sss-report）
- [ ] 用户反馈「留白大」时：已核对 line-height/margin，非仅下调 padding
```

---

## 8. 反模式（SSS-x）

| ID | 反模式 | 后果 | 对策 |
|----|--------|------|------|
| SSS-1 | 各页 scoped 重复 `.page-wrap { padding: 24px }` | 改一处漏八处；交付后大改 | init `page-layout.css` + CPG-S-1 |
| SSS-2 | 只抄 padding、标题写 `line-height: 28px` | padding 对仍偏宽 | §2 公式；h2 用 base 1.5 |
| SSS-3 | 未 reset heading margin，EP 叠加 | 页头虚高 | `ksp-global` margin:0 |
| SSS-4 | 反馈偏宽 → 全局 padding 16px | 过紧、与 React 脱节 | 先修 lh/margin；token 对齐 §3 |
| SSS-5 | `spacing-page-ok` 无框高对账 | 纸面 ✅，用户交付后返工 | SSS-POST + G.20-SHELL |
| SSS-6 | analyze 无 SPACING_TOKEN_MAP | convert 各自 magic number | analyze mandatory 产物 |

---

## 9. 事故样例（合规绩效考核 · 2026）

| 阶段 | 现象 | 根因归类 |
|------|------|----------|
| 交付后 | 侧栏/页头偏宽 | SSS-2 + SSS-3（28px lh + h2 margin） |
| 第一次修复 | 全局 16px 过紧 | SSS-4（未分因，整体下调 padding） |
| 第二次修复 | 20px 折中 | 未回到 React `p-6`/ `py-5` 真值 |

**正确修复顺序**：margin 清零 → line-height 1.5 → token 24/20/24/12 → 目视微调。

---

## 10. Agent 执行顺序（摘要）

```text
analyze → SPACING_TOKEN_MAP.md
init    → page-layout.css + ksp-global 变量
convert foundation → Layout 用变量
convert P1         → 全局壳 class only + SSS 矩阵行
ui-parity          → G.20-SHELL 框高报告 → 再标 spacing-page-ok
```
