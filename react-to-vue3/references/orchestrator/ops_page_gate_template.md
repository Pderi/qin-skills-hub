# ui-parity OPS — 单页包对话门禁模板（强制）

> **P0 · 用户引导（UPG）**：每页 OPS 对话 **首屏** 须含 [`ui_parity_user_guide.md`](../ui-parity/ui_parity_user_guide.md) §4 **👤 本轮你需要做什么**（N/Total、A/B/C、3 条目视项）；并更新 `proj-context/ui-parity/UI_PARITY_PAGE_QUEUE.md`。  
> **问题**：只写「请 dev 目视 `/main/usage`」时，用户不知道**本轮修了哪一页**、**要不要回复**、还剩几页。  
> **重心**：阶段 4 = **像素级对齐**（TCP 字号行高、SPP 间距、CHC/BCP 高度）；见 [`automated_parity_gate.md`](automated_parity_gate.md) §ui_parity_phase4_pixel_focus。  
> **规则**：每完成一包 OPS，对话回复**必须先展示「👤 本轮你需要做什么」+「本轮修复页面」+「本轮像素闭合」**（不可省略），并追加 `proj-context/ui-parity/OPS_ROUND_LOG.md` 一行。  
> **运行时**：改过 `*-data.ts` 的 `icon:` 时，须 **dev 路由冒烟**（见 [`ui_parity_config_module_runtime_guard.md`](ui_parity_config_module_runtime_guard.md)），禁止仅 build 即请用户目视。  
> **AUTOPARITY（默认）**：**优先** [`automated_parity_gate.md`](automated_parity_gate.md) 自动门禁模板；`check:parity` 通过 → L4=✅ 并自动下一页。**禁止**默认使用下方「请你 dev 目视」（仅 `KSP_AUTOPARITY=0` / 用户「每页目视」时启用 C 档）。

## AUTOPARITY 对话模板（优先于目视模板）

见 [`automated_parity_gate.md`](automated_parity_gate.md) §对话模板。智能体须贴出 `npm run check:parity` 输出。

## 智能体每轮必做（OPS 包结束后）

1. 在 `OPS_ROUND_LOG.md` **表首插入**一行（最新在上）。
2. 更新 `validation-report-ui-parity.md` 的 **「当前单页包」** 小节（仅保留最新一页，避免堆叠难读）。
3. 对话中使用下方 **完整模板**（禁止只用旧版精简模板且不写页面名）。

---

## 对话模板（复制填空，发给用户）

```markdown
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 阶段 4 ui-parity · 第 **{N}/{Total}** 页 · **{中文名}**（请先读本节）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

### 👤 本轮你需要做什么

| 项 | 内容 |
|----|------|
| **进度** | 第 **{N}/{Total}** 页 |
| **dev** | `{/main/...}` |
| **模式** | AUTOPARITY **{开/关}** |
| **你的动作** | **{A 无需操作 / B 建议抽检 / C 须确认}** — {理由} |

{B/C 档：3 条具体目视项，禁止「整体看一下」}

---

| 项 | 内容 |
|----|------|
| **本轮修复页面** | **#{N} {中文名}**（`{PageKey}`） |
| **dev 路由** | `{/main/...}` |
| **React 入口** | `{UsageDetailPage.tsx}` 等 |
| **Vue 路径** | `{views/...}` + `{components/...}` |
| **本轮结论** | 代码已对齐 + `npm run build` {✅/❌} + **dev 路由冒烟** {✅/❌}；**L4 仍 🔧 待你目视**（未目视不得标 GAP ✅） |
| **路由冒烟** | 已打开 `{/main/...}`，控制台无 `ReferenceError`（改过 `*-data.ts` 的 `icon:` 时必填） |

### 本轮像素闭合（对照 React class → px，**必填**）

| 维度 | 节点 | React 真值 | Vue 落盘 | 状态 |
|------|------|------------|----------|:----:|
| TCP | {例：页标题} | text-2xl 24px/600 | `.ksp-page-title` | ✅ |
| SPP | {例：页根 gap} | gap-6 → 24px | `.xxx-page { gap: 24px }` | ✅ |
| SPP | {例：卡 padding} | p-6 → 24px | `ksp-shadcn-card--body-p6` | ✅ |
| CHC/BCP | {若有工具栏} | 先读 React：`min-h-9`→**36px** 或 `py-2`→**40px** | 页内 `button` / `ksp-action-btns` | ✅/⏸ |
| **TDF** | {若有 shadcn 表} | `TableHead h-10`→**40px**；`TableCell p-2`→**8px** | **原生 `<table>`**（非仅 `el-table`+deep） | ✅/⏸ |

（ICM/配色仅在有改时附一行，**不得**占满摘要而无 TCP/SPP/**TDF** 行。列表页目视仍差 → 注明是否已 **换 DOM 族**（见 `table_dom_family_parity.md`）。）

### 其它改码（若有，≤2 条）

1. …

### 留痕（proj-context/ui-parity/）

- L4：`{Page}-l4-frame-table.md`
- ILP：`{Page}-interaction-checklist.md`
- Tab 页另：`{Page}-section-stack.md`（若有）

### 请你确认（**AUTOPARITY 默认 · AV-ILP 自证**）

#### AV-ILP 摘要（Agent 已跑，默认无需逐项点击）

- 验证报告：`ui-parity/{Page}-ilp-verify-report.md`
- 清单：`ui-parity/{Page}-interaction-checklist.md`
- 通过：**{N}/{M}** ☑ AV · uncertain：**{k}** · `check:parity` {✅/❌}

（仅当 **uncertain > 0** 时列出下表并请抽检）

| ID | 触发 | 为何 uncertain |
|----|------|----------------|
| … | | |

- **整页已自动标 passed 并推进下一页**（uncertain=0 且 parity ✅）
- 返工：**「ILP-xx 有问题：…」**

#### 人工模式（仅 `KSP_AUTOPARITY=0` 或用户要求每页目视）

**A. 主页面（L-Shell）** — 回复 `主表通过` / `主表有问题：…`  
**B. 交互清单（L-ILP）** — 回复 `交互清单确认` / `单页通过 {PageKey}`

> 细则：[`react_interaction_inventory_protocol.md`](../ui-parity/react_interaction_inventory_protocol.md) v1.9

### 队列快照（须与 `UI_PARITY_PAGE_QUEUE.md` 同步）

| 序 | 页面 | L4 | 用户本页动作 |
|:--:|------|:--:|--------------|
| … | 见 `UI_PARITY_PAGE_QUEUE.md` | | |

**下一包默认**：#{N+1} {下一页中文名}（AUTOPARITY 开且 A 档时 Agent 自动推进，无需回复）

### 你怎么回复

| 意图 | 口令 |
|------|------|
| 本页自动通过（默认） | AV-ILP 全绿 + `check:parity` → Agent 自动标 passed |
| 单项返工 | `ILP-xx 有问题：…` |
| 人工全量确认 | `交互清单确认` / `单页通过 {PageKey}`（AUTOPARITY 关闭时） |
| 做下一页 | `继续 #{N+1} {下一页中文名}` |
| 本页返工 | `重做 #{N} {PageKey}：…` |

📌 **防失忆**：续作请保持 **@ `react-to-vue3`**；新开对话请再次 @ `react-to-vue3`并贴 `proj-context/.migration-state.json` 或 `ui-parity/OPS_ROUND_LOG.md`。

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 阶段 4 总进度（背景，非本页专属）
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- 阶段报告：`proj-context/ui-parity/validation-report-ui-parity.md`（**进行中**，全页 L4=✅ 前不可进 fix）
- 轮次日志：`proj-context/ui-parity/OPS_ROUND_LOG.md`
- 全表：`proj-context/ui-parity/UI_REACT_PARITY_GAP.md`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## 禁止

- 只写「请你 dev 目视」而不写 **#N + 中文页面名 + 路由 + A/B/C 档位**。
- 缺少 **👤 本轮你需要做什么** 块（UPG-1）。
- 把「下一包队列」写在「本轮修复」之前（用户会先看到下一页而以为本轮已做完下一页）。
- 未改码却只更新 GAP 为 ✅。
- AUTOPARITY 开时仍每页写「请目视确认」（UPG-3）。
