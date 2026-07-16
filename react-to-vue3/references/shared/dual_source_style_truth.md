# 双源样式真值（Dual Source Style Truth · DSST）

> **P0 · convert 与 ui-parity 共用**  
> **定位**：解释「结构对了、build 过了、肉眼仍差很多」的**最底层根因**，并给出可执行的阻断协议。  
> **关联**：[`react_source_strict_truth.md`](react_source_strict_truth.md)（RST）· [`convert_parity_gates.md`](../convert/convert_parity_gates.md) CPG-H/B · [`visual_contracts_parity.md`](../ui-parity/visual_contracts_parity.md) TCP

---

## 1. 最底层根因（一句话）

**Agent 只扫描 React 节点上的「显式 Tailwind utility」，把 Vue 侧默认样式（Element Plus 14px、实心图标、未设字栈）当作可接受真值，而从未对 React 的「隐式样式层」（`@layer base` 继承 + **UA 语义默认** + `theme.css` 全局规则 + lucide 原语栈）做逐节点对账。**

这不是「少调几个 px」——是**读档模型错了**：把 React 当成「className 字符串集合」，而不是「utility + base layer + **UA 语义默认** + 组件原语栈」四层叠加。

---

## 2. 误判链（表层 → 根因）

```text
用户：「肉眼差很多」
  ↑
表层：输入 14px、按钮 14px/400、阴影偏重、EP 实心图标
  ↑
中层：convert 标 typography-page-ok；ui-parity 才补 G 层
  ↑
根因 A【ITL 盲区】：React <input>/<button> 无 text-sm → 继承 @layer base 16px/500
        Agent 见相邻 <label className="text-sm"> → 整页 heuristic 14px
  ↑
根因 B【EP-default 陷阱】：目标栈含 Element Plus → 原生 DOM 误用 EP 默认（14px、--el-font-family）
        而 React 该页是 native input/button + Tailwind，非 el-input/el-button
  ↑
根因 C【F 层推迟】：lucide-react → @element-plus/icons-vue 同名替换，convert 未 ICM 阻断
  ↑
根因 E【UA 语义默认】：React 裸 `<th className="text-sm …">` 无 font-normal → 浏览器 th 默认 **700**
        Agent 见 text-sm 与 td 相同 → Vue 写 thead th { font-weight:400 } → 全站表头不加黑
  ↑
根因 D【纸面闭合】：fidelityOverall 无 DSST 对账表即标 typography-page-ok
```

---

## 3. 双源真值模型（写码前必内化）

| 源 | React 在哪 | Agent 常见遗漏 | Vue 正确做法 |
|----|------------|----------------|--------------|
| **显式 utility** | `className="text-sm px-3 …"` | 有时会对 | 按 utility→px 写 scoped CSS |
| **隐式 base** | `theme.css` / `index.css` 的 `@layer base`：`button`/`input`/`label` 默认 `text-base`+`font-medium` | **几乎总漏** | 无 `text-*` 的节点 → **16px**；button 另加 **500** |
| **UA 语义默认** | 裸 `<th>`/`<strong>` 等无 `font-normal` | **几乎总漏** | 须 DevTools Computed；裸 `th` 无 `font-normal` → **700**（见 TDF §2.2） |
| **原语栈 F 层** | `lucide-react` import 全表 | 推迟到 ui-parity | convert 即 **Lucide SVG 同族**（见 ICM） |
| **全局 token** | `--font-sans`、`shadow-sm` | 只抄部分 gray 色 | `ksp-global.css` 同步 + 卡片用 `--ksp-shadow-sm` |

**铁律**：React 节点上**没有** `text-sm` ≠ 可以写 14px；**没有** className ≠ 可以忽略该节点。

---

## 4. DSST-PRE（每 task / 每页 · 未填禁止写 template/style）

在 RST-PRE 之后、写 Vue 之前，须留痕（推荐写入 `convert-notes/{TaskId}-tcp-spp.md` 顶部或 `ui-parity/{Page}-l4-frame-table.md`）：

```
DSST-PRE:
1. 已 Read 源项目 theme.css / index.css 的 @layer base（button/input/label 规则）
2. 已列出本页 lucide-react import 全表 → 预定 LucideIcon / Lucide SFC（非 EP 同名）
3. 已填「节点样式矩阵」≥ 下列 mandatory 行（见 §5）
4. 已判定：本页控件是 native DOM 还是 EP 组件族（React 无 EP → Vue 禁止裸用 EP 默认字号）
```

---

## 5. 节点样式矩阵（mandatory 行 · P1 列表/表单页）

| 节点类型 | React 典型 className | 显式 text-* | **有效排版（须写入 Vue）** | 常见误写 |
|----------|---------------------|-------------|---------------------------|----------|
| 筛选 `<label>` | `text-sm text-gray-700 mb-1` | sm | 14px / 400 | ✓ |
| 筛选 `<input>`/`<select>` | `px-3 py-2 border rounded-md`（**无 text-sm**） | **继承 base** | **16px / 400** | ❌ 14px |
| 工具栏 `<button>` | `px-5 py-2 rounded-lg …`（**无 text-sm**） | **继承 base** | **16px / 500** | ❌ 14px / 400 |
| 表头 `<th>`（裸 table） | `text-sm text-gray-700`（**无** `font-normal`） | sm（仅字号） | **14px / 700**（UA th bold） | ❌ 400；❌ 见 text-sm 即跟 td 同重 |
| 表头 `<th>`（shadcn `TableHead`） | `font-medium` + `text-sm` | sm + medium | **14px / 500** | ❌ 700；❌ 400 |
| 表体 `<td>` | `text-sm text-gray-900` | sm | 14px / 400 | ✓ |
| 卡片容器 | `shadow-sm rounded-xl` | — | `box-shadow: 0 1px 2px rgb(0 0 0 / 5%)`；radius 12px | ❌ 重阴影 |
| 装饰图标 | `lucide-react` `w-4 h-4` | — | Lucide 轮廓 SVG 16px | ❌ EP 实心 |
| 页壳根 | `p-6 bg-gray-50` | — | `--ksp-page-padding: 24px` → `.page-wrap` | ❌ 各页 scoped 重复 padding |
| 页头区 | `px-6 py-5` + h2 `text-[20px]` | **base lh 1.5** | py 20 / px 24；h2 margin:0；lh 1.5 | ❌ lh 28px；未 reset margin |
| Layout 侧栏标题 | `px-6 py-6` | **base lh 1.5** | `--ksp-sidebar-header-padding: 24px` | ❌ magic number 与 token 并存 |

**表头字重**须与 [`table_dom_family_parity.md`](../ui-parity/table_dom_family_parity.md) §2.2 一致；init 全局 `data-table.css`，**禁止**各页 scoped `thead th { font-weight:400 }`。

**间距壳层 mandatory 行**须与 [`spacing_shell_system.md`](spacing_shell_system.md) §6 一致；`spacing-page-ok` 另须 **SSS-POST**。

**闭合条件**：矩阵中每行 Vue 列已填且与 React「有效排版」一致；**禁止**仅填「见 React」不写 px。

---

## 6. 与现有门禁的关系（不重复造轮子）

| 现有分册 | DSST 补充什么 |
|----------|---------------|
| **RST** | 双源：全文 ≠ 只有 className |
| **CPG-H** | `@layer base` 须与 utility 分开摘录 |
| **CPG-B / ICM** | F 层不得因「后台页」推迟 |
| **visual_contracts TCP** | 「无 text-* = text-base」的**执行载体**即 §5 矩阵 |
| **fidelityOverall** | `typography-page-ok` 须 **DSST 矩阵已填 + 批后 3 点 Computed** |

---

## 7. 反模式（DSST-x）

| ID | 反模式 | 后果 | 对策 |
|----|--------|------|------|
| DSST-1 | 见表单页 → 输入/按钮统一 14px | 控件偏矮、字偏小，肉眼「不像」 | §5 矩阵；input/button 无 text-sm → 16px |
| DSST-2 | 目标栈 EP → 原生 DOM 用 EP 默认 | 字栈/字号/阴影全系偏移 | native DOM 跟 React Computed，非 `--el-*` |
| DSST-3 | 只 grep `text-sm`/`text-lg` 写 TCP | 漏掉 half 节点 | DSST-PRE + theme `@layer base` Read |
| DSST-4 | convert 标 typography-page-ok 无 tcp-spp 矩阵 | 债务推到 ui-parity，用户先看到丑页 | CPG-POST 硬勾；无矩阵不得过批 |
| DSST-5 | lucide → EP 同名（Plus/Edit/Document） | 图标形态完全不同 | convert 批 ICM；`LucideIcon.vue` 或同族 SFC |
| DSST-6 | `spacing-page-ok` 无 SSS 框高对账 | 侧栏/页头交付后宽↔紧摆动 | [`spacing_shell_system.md`](spacing_shell_system.md) SSS-POST |
| DSST-7 | 裸 `<th>` text-sm → Vue `font-weight:400` | 全站表头不加黑 | TDF §2.2；`data-table.css`；Computed th=700 |

---

## 8. 批后自检（DSST-POST）

```
- [ ] tcp-spp / l4-frame-table 含 §5 mandatory 行且 Vue px 已填
- [ ] 本页 input/button DevTools Computed font-size：无 text-sm 源节点 = 16px
- [ ] 本页 button Computed font-weight：无 font-* 源 = 500（若 @layer base 如此）
- [ ] 裸 `<th>` Computed font-weight：源无 `font-normal` = **700**（与 td 400 对照）
- [ ] 无未登记的 lucide→EP 装饰图标（rg "@element-plus/icons-vue" 本页 vs React lucide 表）
- [ ] body/#app font-family 与 --ksp-font-sans 一致（非 EP 独霸）
```

---

## 9. 事故样例（合规绩效考核 · PerformanceDetail）

| 项 | React 真值 | 初版 Vue 误写 | DSST 归类 |
|----|-----------|--------------|-----------|
| 筛选 input | 无 text-sm → 16px | 14px | DSST-1 |
| 工具栏 button | 无 text-sm → 16px/500 | 14px/400 | DSST-1 + base weight |
| 字栈 | Tailwind ui-sans-serif 栈 | 未设，EP 污染 | DSST-2 |
| 卡片阴影 | shadow-sm | 0 1px 3px / 10% | DSST-3 未读 utility |
| 侧栏/操作图标 | lucide FileText/Edit | EP Document/Edit | DSST-5 |
| 表头 th | 裸 th text-sm 无 font-normal → **700** | thead th font-weight:400 | DSST-7 |

---

## 10. Agent 执行顺序（convert / ui-parity 每页）

1. Read React **页面 TSX 全文** + **`theme.css`/`index.css` 的 `@layer base`**
2. 填 **DSST-PRE** + **§5 矩阵**
3. 写 Vue scoped CSS（**禁止** EP-default 启发式）
4. ICM：lucide → Lucide SFC
5. DSST-POST + dev 目视 → 才可标 `typography-page-ok` / L4 G 层 ✅
