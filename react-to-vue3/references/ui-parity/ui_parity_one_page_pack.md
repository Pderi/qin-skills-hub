# UI Parity — 单页一包加速（OPS）

> **与 convert 的 P1「一页一批」不同**：convert 按 **batch** 拆任务；ui-parity 按 **业务页** 拆 L4+ILP 闭合包。  
> **启用**：用户口令如 `ui-parity 加速：单页一包，做完再确认` 或 `UI_PARITY_REWORK_PLAN` 标明 OPS 模式。  
> **AUTOPARITY（默认）**：见 [`automated_parity_gate.md`](../../references/orchestrator/automated_parity_gate.md)；**页间不等待目视**，以 `check:parity` 通过为闭合条件。仅当 `autoparity: false` 或 `KSP_AUTOPARITY=0` 时用目视模板。

## 原则

| 保留（不可砍） | 合并（加速） |
|----------------|--------------|
| React 页 + 全部 Section/Modal **全文**（RST） | 页内 **不** 拆「先 L4 再问、再 ILP 再问」 |
| 每页 `*-l4-frame-table.md` + `*-interaction-checklist.md` | Tab 页在同轮对话内 **逐 Tab** 改码+验收，**一次** dev 目视 |
| Tab 页 `*-section-stack.md` + **每个 Tab** MSP | 页与页之间：**做完一包 → 一次门禁** |
| `npm run build` 每包至少 1 次 | 禁止「仅改 gap 表、未改 Vue」即标 L4=✅ |
| 阶段 4→5、全页 L4=✅→fix：**仍须** 总控「门禁回复模板」+ 用户明确确认 | 禁止页内多次「确认继续」打断 |

## 单页一包固定步骤（智能体一轮闭合）

1. **定位**：`UI_PARITY_REWORK_PLAN` / `UI_REACT_PARITY_GAP` 当前序 `#N`；列出 Vue 路径 + React 入口 + 全部 `*Section`。**禁止** 同轮推进 `#N` 与 `#N+1`。
2. **0s SFO + PFG**：读 [`structure_first_ops_parity.md`](structure_first_ops_parity.md)；**SFO-PRE**；族判定写入 `component-stack`；若 GAP/PIXEL_DEBT 标 TDF 债 → 本包 **唯一目标 = F 层整表**，禁止先改分页/colgroup。
3. **0a–0h**：RST + L4/ILP/MSP 分册**速读**（可合并为对话内 checklist，但不得跳过 Tab 页 MSP）；**分册命中 ≠ 必改**（见 SFO §4）。
4. **改码**：同轮完成该页全部 SFC（含 Tab 四态、SCP 本页摘录、CHC/BCP 若有工具栏）。**含 shadcn/antd 表**：先 [`table_dom_family_parity.md`](table_dom_family_parity.md) TDF-PRE；若已是 `el-table` 且上轮目视差 → **本包优先换原生 `<table>`**，禁止再叠 `:deep` 或只改 PGN。
5. **落盘**（同轮写完）：
   - `ui-parity/<Page>-l4-frame-table.md`（按 [`templates.md`](templates.md)；**OPS 最小 6 框体**：SPP 四行 + TCP 两行「页标题 + 统计大数/主数字」；含表单页再加 CHC 两行）
   - `ui-parity/<Page>-interaction-checklist.md`
   - Tab 页：`ui-parity/<Page>-section-stack.md`
   - 对照 `convert-notes/{TaskId}-tcp-spp.md` 填 **convert 留痕值** 列（复测 Δ，禁止未读 convert 留痕整页重写 TCP/SPP）
6. **验证**（缺一不可）：
   - `npm run build` + `npm run type-check`；
   - **`npm run check:parity -- --page <PageKey>`**（先确保 `PAGE_PARITY_REGISTRY.json` 有该页；见 `automated_parity_gate.md`）；
   - **dev 路由冒烟**（`check:parity` 不替代）：改过 `*-data.ts` 的 `icon:` 时 **必做**（见 `ui_parity_config_module_runtime_guard.md`）；
   - **AUTOPARITY**：上述全过 → `UI_REACT_PARITY_GAP` 该页 **L4=✅**，**禁止**写「待目视」；
   - **仅当关闭 AUTOPARITY**（`autoparity: false`）：L4 列 🔧 待目视，门禁用 `ops_page_gate_template.md`。
7. **留痕轮次（P0）**：
   - 在 `{targetPath}/proj-context/ui-parity/OPS_ROUND_LOG.md` **表首插入**一行（含 **路由冒烟 ✅/❌** + **像素闭合 TCP/SPP/CHC** 摘要，非仅 ICM）。
   - 将 `validation-report-ui-parity.md` 的 **「当前单页包」** 整段替换为最新一页；框体表 **TCP+SPP 行须更新**。
8. **门禁（每页一次）**：
   - 对话 **首屏** 贴 [`ui_parity_user_guide.md`](ui_parity_user_guide.md) §4 **👤 本轮你需要做什么**（N/Total、A/B/C、3 条目视项）；再按 AUTOPARITY 或 [`ops_page_gate_template.md`](../../references/orchestrator/ops_page_gate_template.md) 输出。
   - **AUTOPARITY**：通过后**直接**继续 backlog 下一页（A 档无需用户「单页通过」）。
   - **人工模式**：仍须 `check:parity` 通过再请 C 档目视。
9. **更新队列** — 写 `proj-context/ui-parity/UI_PARITY_PAGE_QUEUE.md` 当前行（模板 [`UI_PARITY_PAGE_QUEUE.template.md`](UI_PARITY_PAGE_QUEUE.template.md)）。

## 用户固定口令（OPS）

| 意图 | 口令 |
|------|------|
| 本页目视通过，做下一页 | `继续 #N+1 <页面名>` 或 `单页通过，继续下一页` |
| 本页返工 | `重做 #N <页面名>：…` |
| 全 11 页 L4=✅ 后闭合阶段 4 | `ui-parity 全页闭合，进 fix`（须 @ `react-to-vue3`） |

## 单页门禁话术

**权威模板**（禁止省略「本轮修复页面」表头）：[`references/orchestrator/ops_page_gate_template.md`](../../references/orchestrator/ops_page_gate_template.md)

**最低要求**：对话首屏必须出现 **👤 本轮你需要做什么**（UPG §4）+ **#N/Total + 中文页面名 + dev 路由 + A/B/C 档位**；总进度（GAP/阶段报告）放在**后半段**。

## 禁止（OPS 下仍适用）

- 未读 React 即改 Vue；跨页 SCP 套表；**仅 build 通过、未 dev 打开路由**即 L4 门禁；`*-data.ts` 裸写 `icon: Monitor` 无 import；只验默认 Tab；阶段 4 未全页 L4=✅ 即进 fix。
- shadcn 表页 **第三轮仍只 `:deep(.el-table)`**（TDF §4）；未读 `button.tsx` 即套全局 **40px** 钮评判 **36px** 页（BCP-F）。
- **一轮多页**「批量像素」、**族 A 页套 PGN**、**F 未闭合只改分页**（SFO-1～2）。
