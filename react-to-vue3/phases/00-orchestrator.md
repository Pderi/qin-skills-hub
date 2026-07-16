> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 00 — Orchestrator（迁移编排）

# Migrate Manager — 迁移编排（方案 B）

## AI 为主 · 脚本为辅（P0）

**智能体默认亲自读写源码做语义工作；`scripts/*.ts` 只负责加速和守门**（环境检查、扫描初稿、格式化、校验、报告骨架、断点 JSON）。

**生产迁移** = 按本包 `phases/0N-*.md` 执行；`runMigration()` **不能**替代真实 convert/ui-parity。**跑脚本 exit 0 ≠ 阶段完成。**

## React 源真值（P0 · 全流水线）

凡 **convert / ui-parity / fix / assemble** 修改 `{targetPath}` 源码前：

1. **必读** 当前 task 对应 React `sourceFile` **全文**（含各 `*Section` / `*Modal`；不可只读 analyze 摘要）。  
2. **禁止自由发挥（RST）**：convert / ui-parity 须遵守 [`../references/shared/react_source_strict_truth.md`](../references/shared/react_source_strict_truth.md) — **禁止**跨页套用映射表、`el-tag type` 猜色、未读 React 即改 Vue。  
3. **冲突** 以 React 实现为准；ksp-spec 管 **落盘形式**，不授权删按钮/列/弹窗。  
4. **归因**：缺控件 → 回 **convert** 对照 React；fix 只做形式修复；assemble 路由/菜单对照 React `routes` + `SOURCE_*`。

## 阅读顺序（建议）

1. **定位与边界**（本节与「脚本与智能体分工」）— 避免误用 `runMigration()`。
2. **用户侧：防上下文失忆** + **门禁回复模板** — 引导用户回复时 **必须 @ `react-to-vue3`**。
3. **易误解点澄清** — 门禁、终端、CI。
4. **阶段编排总表** — 顺序、产物、验证锚点。
5. **最小执行蓝图 / 失败恢复蓝图** — 给智能体直接照做。
6. **ksp-spec 严格门禁与规范锚点** — 与 `ksp-spec` SKILL 中 Guardrails 对齐。
7. **AI 执行规范、环境变量、维护说明** — 排障与改文档时对照。

---

## 定位（必读）

本 Skill 是 **React→Vue3 方案 B 下「流程 + 门禁 + 产物约定」的权威说明**：规定 **阶段顺序、上下文路径、验证报告、人工确认** 应如何做。

| 层级 | 职责 |
|------|------|
| **本 SKILL.md** | 智能体编排的**唯一流程真相**；阶段表、门禁语义、与子 Skill 契约。 |
| **本包各 `phases/`** | 真实读写源码、调用各自 `scripts/*.ts` API；须各自阅读其 `SKILL.md`。 |
| **`scripts/pipeline/ksp-migrate-manager.ts`** | **编排壳 + 本地兜底**：环境检查、建 `proj-context`、简化阶段占位执行、写 `validation-report-*.md`、断点 `proj-context/.migration-state.json`、控制台门禁**文案**；**不** `import` 并完整执行 initializer / analyzer / converter / **ui-parity（样式对齐须智能体执行 `ksp-ui-react-parity`）** 等全部业务逻辑。 |

**禁止**向用户或文档承诺：仅运行脚本即可**无人值守完成**与全部子 Skill **生产级等价**的迁移。生产迁移必须由智能体 **按阶段表逐步执行本包 `phases/`** 执行。

---

## 用户侧：防上下文失忆（P0）

迁移通常 **跨多轮对话**（分批 convert、隔天续作、新开 Chat）。模型 **不会** 自动记住上一轮的阶段顺序、`proj-context` 路径约定与子 Skill 调度关系。

| 场景 | 用户必须做 | 不要做 |
|------|------------|--------|
| **首次开跑** | 对话 **@ `react-to-vue3`**，说明 `{sourcePath}`、`{targetPath}` | 只口头说「帮我迁 Vue」却不 @ `react-to-vue3` |
| **本对话内确认进下一阶段** | 按智能体固定问句回复（如「确认」「继续下一阶段」）；**保持本对话已 @ `react-to-vue3`** | 只回复「好」却不看报告路径 |
| **新开对话 / 隔天续作** | **再次 @ `react-to-vue3`**，并说明当前阶段或贴 `proj-context/.migration-state.json`（ui-parity 默认 AUTOPARITY，**无需**再写 AUTOPARITY 口令） | 只 @ 子 Skill、或误以为每页都要目视确认 |
| **只改一页样式 / 单批返工** | 仍 **@ `react-to-vue3`**，由总控调度对应子 Skill | 以为「改 CSS 不用总控」 |

**智能体义务**：凡向用户发起「请确认 / 请回复以继续」的门禁话术，**必须在同一段或紧接的固定尾注**中提醒上表（见下节 **门禁回复模板**）。不得只问「是否继续」而不写 @ `react-to-vue3`提醒。

**断点文件**：续作时优先让用户提供或你读取 `proj-context/.migration-state.json` 的 `currentPhase` / `completedPhases`，避免从聊天记忆猜阶段。

---

## 门禁回复模板（智能体向用户展示，强制）

阶段切换、分批 plan/batch 确认、`HUMAN_GATE_PENDING` 状态下，展示报告要点后 **必须** 使用下列结构（可替换 `{phase}`、`{next}`、`{reportPath}`、`{batchId}`）：

```markdown
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 {阶段名称} — 验证摘要
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- 结论：{通过 / 未通过}
- 报告：{reportPath}
- 阻断项：（若有则列出，否则写「无」）

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏸️ 请确认是否进入下一阶段（{phase} → {next}）

- 回复 **「确认」** / **「继续下一阶段」** / **「按这个执行」** → 我将继续推进
- 回复 **「再看看」** / **「有问题：…」** → 留在当前阶段处理
- 回复 **「重做 …」** → 按你的说明在当前阶段返工

📌 **防失忆（重要）**
- **本对话**：请保持已 **@ `react-to-vue3`**（总控）；勿跳过本包加载协议。
- **新开对话或隔天续作**：请务必 **再次 @ `react-to-vue3`**，并附上：
  - `sourcePath` / `targetPath`（若变更须说明）
  - 当前阶段（可贴 `proj-context/.migration-state.json` 或上表报告路径）
- 本包阶段文档（convert / ui-parity 等）由总控调度，**不需要你逐个 @**。
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**分批 convert 专用尾句**（叠加在 batch 问句后，不可省略 @ 提醒）：

- 确认计划：`确认 batch 计划`（须已展示 `CONVERT_BATCH_PLAN.md` 要点）
- 批后：`继续下一批 convert` / `重做 batch-XX`（须已展示本批 `CONVERT_BATCH_PROGRESS.md` 要点）

**禁止**：仅输出「好了，要进下一步吗？」「在终端输入继续」等 **无报告路径、无 @ `react-to-vue3`提醒** 的简问句。

---

## 脚本与智能体分工

| 事项 | 脚本（辅） | **智能体（主）** |
|------|-----------|------------------|
| init / analyze / convert / ui-parity / fix / assemble | 占位、初稿扫描、校验信号、报告格式 | **按本包 `phases/0N-*.md` 读写源码**；脚本 API **按需**调用 |
| 阶段完成 | 写出 report 骨架 ≠ 通过 | 解读报告 + 对照 React + **对话门禁** |
| 人工门禁 | 控制台文案 only | 展示报告路径并征得用户同意 |
| `validateCode` | 失败列表 | **决定如何改码**；禁止降阈值或删业务 |
| 断点 | `.migration-state.json` | 结合用户续作 |

**结论**：`runMigration()` = 演练/CI；生产 = 智能体主路径，脚本可跳过等价手工步骤（批摘要留痕）。

---

## 易误解点澄清

1. **「在终端输入继续」**：脚本**不会**等待终端输入；看到门禁提示后，**默认**仍须由智能体在**对话**里向用户确认是否继续。
2. **`KSP_SKIP_HUMAN_GATE=1` / `KSP_MIGRATION_SKIP_HUMAN_GATE=1` / `CI=true`**：只影响控制台**提示文案**（避免误以为要 stdin），**不**等于通过质量门禁；**不**替代 `ksp-verifier` 或用户对话确认（若流程要求确认）。
3. **`targetPath` 须为空**：非断点恢复时，脚本前置检查要求目标目录**为空**（与 `checkEnvironment` 一致）；若目标已有工程，须先调整策略或使用断点恢复路径（以脚本与现场为准）。
4. **编排技能包**：基础层为 **[`references/spec/README.md`](../references/spec/README.md)`、`references/utils`、`phases/07-verify`**；流水线执行为 **initializer → analyzer → converter → `ksp-ui-react-parity` → fixer → assembler**；**不是**指「脚本里内置了与上述全部等价的无头实现」。
5. **阶段编号**：脚本内部 `阶段 n/7` 对应 **7 个业务阶段**（init→verify，含 **`ui-parity`**），不含前置 precheck 与最终 deliver；与下表「顺序 0–8」并列理解即可。

---

## 核心原则

| 原则 | 说明 |
|------|------|
| **子 Skill 执行** | 初始化 → `ksp-project-initializer`；分析 → `ksp-intelligent-analyzer`；转换 → `ksp-atomic-converter`；**UI/版式与 React 源码对齐 → `ksp-ui-react-parity`（在 fix 之前）**；修复 → `ksp-auto-fixer`；组装 → `ksp-auto-assembler`；终验 → `ksp-verifier`（及 `verifyProject` 等）。 |
| **规范优先** | 任何生成/修改目标工程代码前：**先** [`references/spec/README.md`](../references/spec/README.md)（含 **Code Generation Guardrails** 与 **易错点提醒**），**再** [`references/utils/README.md`](../references/utils/README.md)，验证按需 **`phases/07-verify.md`**；顺序与本包各 `phases/` `Mandatory Pre-load` 一致。 |
| **阶段门禁（硬）** | 每阶段：**执行** → **验证** → **写报告** → **向用户展示并等待确认**（默认）→ **下一阶段**。未拿到明确确认前，状态必须停留在当前阶段，禁止预执行下一阶段任务。 |
| **阶段 3 质量优先** | convert 是后续 ui-parity/fix/assemble 的**基石**；**禁止**单轮对话内「一次性转换全部页面」；默认 **分批 + 每批人工确认**（见「阶段 3：分批转换」）。 |
| **问题阻断** | 阻断级验证失败 → 停止推进，修复或回滚后再试；与子 Skill 内「最多重试 3 次」等以**本包各 `phases/`** 为准。 |
| **可追溯** | 主上下文：`{targetPath}/proj-context/`；断点：`proj-context/.migration-state.json`；总结：`proj-context/migration-summary.md`；日志目录：`{targetPath}/.migration-logs/`（脚本写入时）；`traceId` 见迁移日志与 `MigrationResult`。 |
| **总控常驻** | 用户 **每轮新对话 @ 本 Skill**；智能体门禁话术 **必须** 提醒 @ `react-to-vue3`，防止跳步与失忆（见「防上下文失忆」「门禁回复模板」）。 |

---

## 阶段编排总表（权威）

**上下文目录（固定）**：`{targetPath}/proj-context/`。勿与过时的「仓库根 `./proj-context`」混淆。

**分阶段子目录（v2.4+，新迁移强制）**：阶段产物写入 `proj-context/{phase}/`（如 `analyze/migrate-task.md`、`convert/CONVERT_BATCH_PLAN.md`），**禁止**再往根目录堆 `validation-report-*.md`。根目录仅保留 `.migration-state.json`、`migration-summary.md`、`README.md`。完整表见 [`references/proj_context_layout.md`](../references/orchestrator/proj_context_layout.md)。**存量**根目录旧文件不迁移；读取时 **子目录优先 → 根目录回退**（`ksp-migrate-manager.ts` 内 `resolveContextArtifact`）。

表中 **报告文件名** 与脚本常量 `PIPELINE_PHASES[].reportFileName` 一致（`precheck` / `deliver` 无独立 validation 报告名，由脚本逻辑处理）；**落盘路径**为 `proj-context/{phase}/validation-report-*.md`。

| 顺序 | 阶段（脚本 `PhaseType`） | 脚本展示名 | 智能体主要使用的 Skill | 典型验证报告 / 产物 |
|:----:|--------------------------|------------|--------------------------|---------------------|
| 0 | `precheck` | 前置环境检查 | 本编排 + `ksp-utils`（路径/日志等） | 创建 `proj-context/`；无 `validation-report-*.md` |
| 1 | `init` | 项目初始化 | [`phases/01-init.md`](../phases/01-init.md) | `validation-report-init.md` |
| 2 | `analyze` | 智能分析（**B 精读 → C 合并**） | [`phases/02-analyze.md`](../phases/02-analyze.md) | `SOURCE_*`、`TARGET_*`、`migrate-task-approved.md`、`KSP_PATH_MATRIX.md`、`PAGE_READING_LEDGER.md`、`page-notes/`、`INTERACTION_*`、`UI_PARITY_*`、`validation-report-analyze.md`；**须** `T-FOUNDATION-STYLE`（P2-layout） |
| 3 | `convert` | **分批**组件转换（固定六步） | `ksp-atomic-converter` + [`convert_parity_gates.md`](../references/convert/convert_parity_gates.md)（**CPG 每批必跑**）+ [`convert_batch_workflow.md`](../references/orchestrator/convert_batch_workflow.md) | `CONVERT_BATCH_PLAN.md`、`CONVERT_BATCH_PROGRESS.md`、`validation-report-convert.md` |
| 4 | `ui-parity` | **重心：像素级对齐**（TCP 字号行高 / SPP 间距 / CHC·BCP 控件几何 / LCP·SNP）；ILP 守门；全页 L4=✅ 后进 fix（**OPS 单页一包** 见下） | [`phases/04-ui-parity.md`](../phases/04-ui-parity.md) | v4.20+ | 每页 `*-l4-frame-table.md`（**必填 TCP+SPP**）+ `*-interaction-checklist.md`；`OPS_ROUND_LOG.md`；`UI_REACT_PARITY_GAP.md` |
| 5 | `fix` | 自动错误修复 | [`phases/05-fix.md`](../phases/05-fix.md) | `manual-fix-list.md`；可选 `.fix-stats.json`；`validation-report-fix.md` |
| 6 | `assemble` | 项目组装 | [`phases/06-assemble.md`](../phases/06-assemble.md) | 路由 / API / Store / 入口等；`validation-report-assemble.md` |
| 7 | `verify` | 全项目终验 | [`phases/07-verify.md`](../phases/07-verify.md) | `verifyProject` 等；`validation-report-verify.md` |
| 8 | `deliver` | 最终交付 | 智能体 + `ksp-utils` + 目标项目脚本 | `migration-summary.md`；`.migration-logs/` 下迁移日志 |

**脚本内 `validateKspSpecCompliance`（`KSP_STRICT_SPEC_GATE`）**：在 **`init`、`analyze`、`convert`、`ui-parity`、`fix`、`assemble`、`verify`** 的阶段校验中与各阶段自定义 checks 合并执行；**`precheck` / `deliver`** 不在此合并列表中（以前置环境与交付逻辑为准）。

**阶段 4 重心：像素级对齐（P0 · 用户约定）**

- **做什么**：对照 React `className` → **可度量 px** — 字栈与 **font-size / line-height**（**TCP**）、**gap / padding / margin**（**SPP**）、按钮与输入 **高度/圆角**（**BCP / CHC**）、侧栏字号（**SNP**）、图表区 **定高/栅格**（**LCP**）。
- **不做什么**：不在本阶段补未迁移的业务 DOM（缺按钮/列/弹窗 → **convert**）；不以换图标/改 `el-tag type`（**ICM/SCP**）代替间距与字号验收。
- **配置模块运行时（P0 阻断）**：改 `*-data.ts` / 顶层 `productLineConfig` 等含 `icon: Component` 时，**禁止**裸写 `Monitor`/`Edit` 等未 import 符号（事故：`ReferenceError` → 路由进不去）。每 OPS 包 **`npm run build` + dev 打开该页路由** 缺一不可。见 [`references/ui_parity_config_module_runtime_guard.md`](../references/orchestrator/automated_parity_gate.md)。
- **表格 DOM 族（P0 · CPG-J/TDF）**：React 为 shadcn `ui/table` 时，**禁止**仅靠 `el-table` + `:deep` 闭合 L4；ui-parity 目视仍差 → **换原生 `<table>`**（见 [`../references/ui-parity/table_dom_family_parity.md`](../references/ui-parity/table_dom_family_parity.md)）。**BCP**：页内主钮须对照 React `Button` 尺寸，**禁止**一律套全局 40px `ksp-action-btns`。
- **权威分册**：[`references/ui_parity_phase4_pixel_focus.md`](../references/orchestrator/automated_parity_gate.md)；执行执行 `phases/04-ui-parity.md` 时 **TCP / SPP 分册优先于** 配色与图标。

**ui-parity 单页一包加速（OPS · 可选，P0 与质量门禁并存）**：

- **启用口令**：`ui-parity 加速：单页一包` / `做完再确认` / `继续 #N <页面名>`（见 [`../references/ui-parity/ui_parity_one_page_pack.md`](../references/ui-parity/ui_parity_one_page_pack.md)）。
- **含义**：智能体在**单轮对话**内完成该页 React 全文 → Vue 改码 → L4+ILP（+MSP）落盘 → `build` + **`check:parity`**；**默认**自动闭合该页（AUTOPARITY），**禁止**页内拆多轮「改一半就确认」。
- **不减免**：RST、逐 Tab MSP、每页双表、全页 L4=✅ 后才可闭合阶段 4→fix；**阶段切换**仍用 **「门禁回复模板」** + 用户明确确认（与页间 AUTOPARITY 不同）。
- **与 convert 区分**：阶段 3 仍 **分批 + 每批确认**；OPS **仅**作用于阶段 4 页间节奏。
- **OPS 对话/报告格式（P0）**：每包结束须更新 `ui-parity/OPS_ROUND_LOG.md` + `validation-report-ui-parity.md` 的 **「当前单页包」**；对话门禁用 [`references/ops_page_gate_template.md`](../references/orchestrator/ops_page_gate_template.md)（首屏写清 **#N 页面名**，禁止只写路由）。

**自动化像素门禁 AUTOPARITY（P0 · 默认开启）**：

> **权威**：[`references/automated_parity_gate.md`](../references/orchestrator/automated_parity_gate.md)

| 模式 | 行为 |
|------|------|
| **默认（无需口令）** | ui-parity **页间**以 `check:parity` 闭合；**禁止**每页「请 dev 目视」；通过即 L4=✅ 并**自动推进** backlog 下一页 |
| **断点续作** | 读 `proj-context/.migration-state.json` → `uiParityOps.autoparity`（缺省视为 `true`） |
| **关闭** | 用户说「每页目视」「关闭 AUTOPARITY」或 `KSP_AUTOPARITY=0` → 恢复 OPS 目视模板 |

**新开对话不必再写** `AUTOPARITY` 或设 `KSP_AUTOPARITY=1`；只要 **@ `react-to-vue3`** 并续 ui-parity，智能体**默认**走登记册自动门禁。

**每页闭合硬顺序**（AUTOPARITY 与 OPS 共用）：

1. React 全文（RST）→ **族栈扫描**（F）→ 改 Vue → **`component-stack.md`** + L4 框体表（G）+ ILP 落盘  
2. `npm run build` + `npm run type-check`  
3. **`npm run check:parity -- --page <PageKey>`**（React 源 **自动派生** F 层子集 + 登记册路径/RST）  
4. **G∧F∧ILP** 全过 → 更新 `UI_REACT_PARITY_GAP` **L4=✅**、`OPS_ROUND_LOG`；AUTOPARITY 下**自动推进** backlog 下一页  
5. `visualUncertain` **仅**追加 **G 层** LCP/布局契约留痕；**F 层不豁免**（见 `l4_dual_layer_closure.md`）

**诚实边界**：脚本**不能**替代截图 diff；AUTOPARITY 阻断 **F 层换栈**（ICM/TDF/CEP/MOP）、臆造 UI、build 假绿；**G 层** `check:parity` 通过 ≠ 肉眼一致时，查是否 **仅几何层闭合**（L4-13）。

**ui-parity 闭合（P0 · v4.18）**：`UI_REACT_PARITY_GAP` **每页 L4=✅** 且同时具备：① `ui-parity/<Page>-l4-frame-table.md`（像素）；② `ui-parity/<Page>-interaction-checklist.md`（交互，见 `interaction_logic_parity.md`）；③ Tab/多 Section 页另有 `*-section-stack.md` 且 **每个 Tab** 已验收（见 `multi_section_page_parity.md`）；④ 源含 ECharts 的须 `vue-echarts` + tooltip（`chart_engine_parity.md`）。**禁止** L3 ✅ + L4 ⏸、色清扫、仅默认 Tab 验收入 fix。

**verify / assemble 后强制本地门禁（P0，与 L3 脚本互补）**：

| 命令 | 阻断条件 |
|------|----------|
| `{targetPath}` 下 `npm run check:theme`（`scripts/check-theme-integrity.mts`） | `:root --muted` 非浅色或缺少 `.dark` 分块 |
| 目视 `/main/dashboard` | 双列图表白卡 **外框等高**；饼图下图例 5 行可见；折线区 **定高约 400px**（见 **`visual_contracts_parity.md`**） |
| 含双列图表页的 convert/ui-parity 闭合前 | 须存在 **LCP 布局契约** 留痕（`ui-parity/*-layout-contract.md` 或 convert-notes） |

---

## 产物与路径速查

> 下列路径为 **v2.4+ 规范落盘位置**；读取时若子目录不存在则回退 `proj-context/` 根目录同名文件（兼容 `vue_v2` 等存量）。

| 路径 | 说明 |
|------|------|
| `{targetPath}/proj-context/README.md` | 目录索引（`precheck` 时 `ensureProjContextLayout` 生成） |
| `{targetPath}/proj-context/.migration-state.json` | 断点（仅根目录） |
| `{targetPath}/proj-context/migration-summary.md` | 交付总结（仅根目录） |
| `{targetPath}/proj-context/init/validation-report-init.md` | 初始化阶段报告 |
| `{targetPath}/proj-context/analyze/` | 分析阶段：见下表各 `*.md` / `migration-plan.json` |
| `{targetPath}/proj-context/convert/` | 转换阶段：`CONVERT_BATCH_*.md`、`CONVERSION_*.md`、`validation-report-convert.md` |
| `{targetPath}/proj-context/convert/convert-notes/` | 单任务留痕：`{TaskId}-parity.md`、**`{TaskId}-tcp-spp.md`**、`T-FOUNDATION-parity.md` |
| `{targetPath}/proj-context/convert/PIXEL_DEBT_TO_STAGE4.md` | 阶段 3 像素债务登记（TCP/SPP 不得入表） |
| `{targetPath}/proj-context/ui-parity/` | UI 对齐：`UI_REACT_*.md`、`validation-report-ui-parity.md`、**`OPS_ROUND_LOG.md`**（OPS 每轮单页摘要） |
| `{targetPath}/proj-context/fix/manual-fix-list.md` | 修复阶段清单 |
| `{targetPath}/proj-context/assemble/` | 组装阶段报告与诊断 |
| `{targetPath}/proj-context/verify/validation-report-verify.md` | 终验报告 |
| `{targetPath}/.migration-logs/` | 脚本迁移日志（含 `traceId`） |

**analyze/ 内核心文件**：`migrate-task.md`、`migrate-task-approved.md`、`KSP_PATH_MATRIX.md`、`PAGE_READING_LEDGER.md`、`page-notes/`、`migration-plan.json`、`SOURCE_*`、`TARGET_*`、`INTERACTION_*`、`UI_PARITY_*`、`validation-report-analyze.md`。

---

## 分析产物依赖契约（analyze → 后续全阶段，P0）

分析阶段产物不是「存档备查」，而是 **后续生成/修改目标工程代码的强制输入**。进入阶段 3 及之后前，智能体须先完成 **分析产物预检**；缺任一 **🔴 阻断** 项则不得进入对应阶段。

### 产物清单与消费关系

| 产物 | 阻断 | 主要消费阶段 | 用途（生成代码时必须引用） |
|------|:----:|--------------|---------------------------|
| `SOURCE_PROJECT_CONTEXT.md` | 🔴 | convert、ui-parity、fix、assemble | 源架构、页面/组件/API/路由/状态/样式真值 |
| `TARGET_PROJECT_CONTEXT.md` | 🔴 | convert、fix、assemble | 目标映射规则、目录与命名、路由/API/Store 策略、迁移注意事项 |
| `migrate-task.md` | 🔴 | **convert**（主）、ui-parity、fix | 任务粒度、依赖顺序、目标路径、`acceptanceCriteria`、风险备注 |
| `migration-plan.json` | 🟡 | convert（脚本/批量） | 与 `migrate-task.md` 同源的结构化任务；缺 JSON 时以 md 为准 |
| `INTERACTION_ANALYSIS.md` | 🔴 | **convert**（主）、fix | 事件链、数据流、条件渲染、UI 状态机、副作用、表单、通信、导航、动画；**禁止凭猜测补交互** |
| `UI_PARITY_BASELINE.md` | 🔴 | **convert**、**ui-parity** | 逐页 **排版/间距表**（来自阶段 B `page-notes`，非脚本「未检测到」）；含全局 `--font-sans` 等 |
| `PAGE_READING_LEDGER.md` | 🔴 | **analyze 闭合** | 阶段 B 精读台账；全 `done` 后才可 analyze 门禁 |
| `analyze/page-notes/*.md` | 🟡 | analyze 留痕、convert/ui-parity 对照 | 单页 TCP/SPP 摘录；可抄入 `{TaskId}-tcp-spp.md` |
| `UI_PARITY_TASKS.md` | 🔴 | **ui-parity** | L1–L4 分层任务，驱动逐页核对 |
| `UI_PARITY_RISKS.md` | 🔴 | ui-parity、fix | 阻断项与视觉风险，须在 gap/修复中闭环 |
| `validation-report-analyze.md` | 🔴 | 全阶段（门禁） | 须含 **禁止偷懒度量表**（实测行数）；未达标不得标 PASS |

### 各阶段进入前：必读与必引用

| 阶段 | 进入前必须读取 | 执行时必须做到 |
|------|----------------|----------------|
| **2 analyze** | 阶段 A 脚本稿 + [`analyze_execution_constraints.md`](../references/analyze/analyze_execution_constraints.md)（**P0 禁止偷懒**）+ [`stage_b_source_reading.md`](../references/analyze/stage_b_source_reading.md) | A→**B**→ **C0+C0c** 内联主文件（BASELINE **≥1000** 行、high **≥80** 行/节）→ C 矩阵/approved → D **度量表** → E 用户确认 |
| **3 convert** | `migrate-task-approved.md`（非全量稿）→ `CONVERT_BATCH_PLAN`；批内 + `INTERACTION` + `UI_PARITY_BASELINE` 对应页 + `SOURCE_*`/`TARGET_*` | [`convert_batch_workflow.md`](../references/orchestrator/convert_batch_workflow.md)；**batch-01-foundation** 含 Layout + **T-FOUNDATION-STYLE** |
| **4 ui-parity** | `UI_PARITY_*` 三份 + `INTERACTION_ANALYSIS.md` + `migrate-task.md` + React **页面+全部 Section 全文** | 执行 `phases/04-ui-parity.md` **v4.20+**：逐页 L4+ILP；Tab 页逐 Tab；用户启用 OPS 时按 **单页一包**（一轮闭合再页级门禁）；见 `ui_parity_one_page_pack.md`、§工作流程 0g/0h、§阶段闭合 |
| **5 fix** | `manual-fix-list`（若有）、`INTERACTION_ANALYSIS.md`（未闭合交互项）、`UI_PARITY_RISKS.md`（未闭合视觉项）、`TARGET_*` | 修复不得违背分析阶段已约定的映射与交互路径 |
| **6 assemble** | `TARGET_PROJECT_CONTEXT.md`（路由/API/Store 映射表）、`migrate-task.md`（route/store/api 类任务）、`SOURCE_*` | 路由表、API 聚合、Store 须与 **TARGET 映射表** 一致，禁止扫描 views 后臆造结构 |

### 单组件转换最小引用模板（阶段 3）

对每个 `migrate-task.md` 中的组件任务，转换前在对话或 `proj-context` 留痕（推荐）须列出：

1. **taskId / 组件名 / sourceFile → targetFile**（来自 `migrate-task.md`）
2. **acceptanceCriteria** 摘要（来自同一任务）
3. **交互要点**（来自 `INTERACTION_ANALYSIS.md` 对应页面节，无则写明「该页无独立交互节」并说明依据）
4. **目标侧约束**（来自 `TARGET_PROJECT_CONTEXT.md` 相关映射行）

未列出上述 4 项即开始写 `.vue`，视为 **违反分析产物契约**。

---

## 阶段 3：分批转换（质量优先，固定流程，P0）

> **流程权威**：[`references/convert_batch_workflow.md`](../references/orchestrator/convert_batch_workflow.md)（batch 拆分算法、产物模板、六步流程、用户口令）。本节为摘要，冲突时以该文件为准。  
> **定位**：阶段 3 是一切的**基石**；须 **先计划、再确认、再逐批执行**，禁止跳过计划直接写 `.vue`。

### 固定六步（不可跳步）

| 步骤 | 动作 | 产物 / 门禁 |
|:----:|------|-------------|
| **0** | 分析产物 + `migrate-task.md` + **`analyze/KSP_PATH_MATRIX.md`（AI 审定）** | 缺矩阵或未审定路径则停止 analyze；convert 按任务表 + `validateKspPath` |
| **1** | 按 §4 算法生成 batch 列表 | `CONVERT_BATCH_PLAN.md` |
| **2** | 展示计划要点，等待用户确认 | `planStatus: confirmed` |
| **3** | **仅**执行 `currentBatchId` 对应 taskIds | 调用 `ksp-atomic-converter` |
| **4** | 更新进度 + 批后人工确认 | `CONVERT_BATCH_PROGRESS.md` |
| **5** | 全部 batch 确认后闭合阶段 3 | `validation-report-convert.md` → 确认进 ui-parity |

**用户固定口令**：`确认 batch 计划` · `继续下一批 convert` · `重做 batch-XX`

### 产物（路径固定）

| 文件 | 步骤 |
|------|------|
| `proj-context/CONVERT_BATCH_PLAN.md` | 1 生成，2 确认 |
| `proj-context/CONVERT_BATCH_PROGRESS.md` | 1 初始化，4 逐批更新 |

### 分批 tier 摘要（算法详见 workflow 文档）

| tier | 内容 | 每批上限 |
|------|------|----------|
| P2-layout | layout 壳任务 | 1 组（通常最先） |
| P0 | 公共 `component` | **batchWeight ≤5/批**（轻量最多约 5 个；见 workflow §4.3.1） |
| P1 | 1 个 `page` + 仅属该页的子组件 | 1 页 |
| P2-tail | route / api / store / style | 1 组（在 P1 之后） |

### 禁止行为

- 未生成/未确认 **PLAN** 即转换；单轮全量 convert；跳过乱码扫描；阶段 3 未闭合即进 ui-parity/assemble。
- **按 React 目录镜像落盘**或脚本覆盖 AI 审定路径——须先有 `KSP_PATH_MATRIX`（v4.3）；convert 只校验不擅自改路径（除非矩阵同步更新）。
- **layout 批后用整页视觉效果评判壳层**——须按 `convert_batch_workflow.md` §5.1 说明范围，并要求用户只评侧栏。
- **P1 页批只写 `views` 不写 `router/index.ts`**——菜单（A）与视图（C）无路由（B）时主区空白；须闭合 **可运行导航三角**，见 [`references/runnable_navigation_triangle.md`](../references/orchestrator/automated_parity_gate.md) 与 `convert_batch_workflow.md` §5 步骤 3.3。
- **layout 侧栏用 `router-link custom` + `prevent` 导航**——易导致点击完全无反应；须标准 `router-link` + `isLinkActive`，批后 dev 连点菜单（见 `runnable_navigation_triangle.md` §6.2、`convert_layout_shell_checklist.md` §6.1）。
- **未闭合 TCP foundation 即闭合 convert**——首批须含 `ksp-global` + React `--font-sans`（**CPG-H**）；见 `convert_batch_workflow.md` §5.1、`convert_parity_gates.md`。

### 像素级分工（TCP / SPP · 与 CPG-H / CPG-I 一致）

| 阶段 | 闭合项 |
|------|--------|
| **3 convert** | foundation 字栈/令牌 + 本批节点 `font-size`+`line-height` 成对（[`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)）；flex/grid **gap、p、space-y** 三层节奏（[`visual_contracts_parity.md`](../references/ui-parity/visual_contracts_parity.md)） |
| **4 ui-parity** | 每页 L4 框体表（**SPP 四行** + TCP）+ **`check:parity` 通过**（默认 AUTOPARITY）→ `UI_REACT_PARITY_GAP` L4=✅ |

### fidelityOverall 与阶段闭合（P0 · v2.8）

| 阶段 | 批/页通过条件 | 模板 |
|------|----------------|------|
| **3 foundation** | `typography-base-ok` + `spacing-base-ok` | [`convert_parity_gates.md`](../references/convert/convert_parity_gates.md) → `T-FOUNDATION-parity.md` |
| **3 P1 页** | `typography-page-ok` + `spacing-page-ok` + `structure-ok`；**禁止**仅 `structure-ok` | 每 page task：`convert-notes/{TaskId}-tcp-spp.md` |
| **3 闭合** | [`report_templates.md`](../references/orchestrator/report_templates.md)；[`report_templates.md`](../references/orchestrator/report_templates.md) 无 TCP/SPP 债务 | |
| **4 单页** | L4 表含 **convert 留痕对照列**；foundation 已 ✅ | [`templates.md`](../references/ui-parity/templates.md) |

### 与后续阶段的关系

| 若阶段 6 效果仍差 | 优先回退 |
|-------------------|----------|
| 文案乱码、占位、结构塌 | **阶段 3** 重做 `CONVERT_BATCH_PLAN` 中对应 batch |
| **菜单能点、主区空白** | **阶段 3** P1 页 batch：缺 `router/index.ts` 子路由（非 SFC 坏）；见 `runnable_navigation_triangle.md` |
| **列表正常，点「新增」无表单/弹窗** | **阶段 3** P1 页 batch：弹窗子组件仍 Tailwind utility（非未转换）；见 `convert_business_page_styles.md` §7、`convert_batch_workflow` §5 步骤 3.2 |
| 间距/颜色/壳层 | 阶段 4（该页 batch 已 `passed`） |
| 路由/全局样式 | 阶段 6（全量闭合；**不能**替代 P1 批增量注册） |

### 与子 Skill 的分工

- **`ksp-intelligent-analyzer`**：负责生成并保证上述产物完整、可解析。
- **`ksp-atomic-converter` / `ksp-ui-react-parity` / `ksp-auto-fixer` / `ksp-auto-assembler`**：各自 `SKILL.md` 中「分析产物强制输入」须与本表一致。
- **`ksp-verifier`**：阶段验证除报告外，应对关键分析产物做存在性/可解析性检查（以实现为准）。

---

## 触发本 Skill 后：最小执行蓝图（智能体）

1. **加载规范链**：`ksp-spec` → `ksp-utils` → `ksp-verifier`（读各 `SKILL.md` 与必要 `scripts/*.ts`）。
2. 读本 Skill 全文；若跑脚本对齐行为，再读 `scripts/pipeline/ksp-migrate-manager.ts`（入口 `runMigration`、类型 `MigrationResult`、`PIPELINE_PHASES`）。
3. 确认 **`sourcePath` / `targetPath` / `projectName`**；确保 `targetPath/proj-context/` 策略与用户一致。
4. **按上表顺序**，对每一阶段：
   - **进入阶段 3+ 前**：执行「分析产物依赖契约」预检；缺阻断项则停止并回到 analyze 或请用户确认补全；
   - 切换到**对应子 Skill**，严格按其 `SKILL.md` 执行（含该 Skill 的「分析产物强制输入」）；
   - 调用 **`ksp-verifier`** 中与该阶段匹配的验证（如 `verifyStage` / `verifyStageWithHumanGate` / `verifyFixStage` 等，以 verifier 文档为准）；
   - 将 `proj-context` 下 **`validation-report-*.md` 要点**展示给用户（至少含：通过/失败结论、阻断项、报告路径）；
   - 使用 **「门禁回复模板」** 发起确认（含报告路径 + **@ `react-to-vue3` 防失忆尾注**）；
   - 仅当用户给出**明确肯定**（如「确认」「继续下一阶段」「按这个执行」）才推进；「再看看」「差不多」「你看着办」视为**未确认**，必须继续追问（**仍附带 @ `react-to-vue3`提醒**）；
   - 若用户未回复确认/改为讨论，保持在当前阶段，**不得静默跳过**、不得提前执行下一阶段代码改写。
5. **交付**：按目标工程约定执行 `npm install`、类型检查、`vite`/`dev` 等，并更新 `migration-summary.md` 或等价交付说明（可与脚本生成的总结并存，须说明来源）。

---

## 阶段切换硬门禁（新增，P0）

每次阶段切换前，智能体必须同时满足以下 4 项；缺一不可：

1. 已完成当前阶段对应子 Skill 的执行。
2. 已完成当前阶段验证，并在 `proj-context` 写入或指向对应报告（通常为 `validation-report-*.md`）。
3. 已在对话中展示报告要点与风险结论，并使用 **「门禁回复模板」**（含 **@ `react-to-vue3`防失忆尾注**）。
4. 已收到用户对“进入下一阶段”的**明确肯定**。

若仅满足 1-3 而未满足第 4 项，状态定义为 **`HUMAN_GATE_PENDING`**：

- 允许：答疑、补充报告、按用户要求在**当前阶段**继续修正。
- 禁止：切换到下一阶段子 Skill、写入下一阶段产物、宣称“已进入下一阶段”。

可选留痕（推荐）：在 `proj-context/.migration-state.json` 增加或更新
`humanGate.pending=true`、`humanGate.phase=<currentPhase>`、`humanGate.report=<reportPath>`、`humanGate.requestedAt=<isoTime>`。

用户确认后 Agent **须**调用 `confirm-gate --phase <当前> --report <路径>`（原子写 `completedPhases` + 清 `pending`；deliver 写 `migrationClosedAt`），再 `set-phase` 进入下一阶段。迁移闭合可自检：`gate --check closure`。

---

## 失败恢复蓝图（摘要）

| 情况 | 建议动作 |
|------|----------|
| 某阶段验证失败 | 阅读该阶段 `validation-report-*.md` 与子 Skill 日志；修复源码或配置后重试该阶段 |
| 使用脚本断点 | 检查 `proj-context/.migration-state.json` 中 `currentPhase` / `completedPhases`；恢复运行 `runMigration` 前确认与用户目标一致 |
| 规范类阻断 | 优先对照 `ksp-spec` **Guardrails** 与 **易错点**；必要时临时 `KSP_STRICT_SPEC_GATE=0` 排障，**须在交付说明记录原因与恢复计划** |
| 人工要求中止 | 记录已完成阶段与报告路径；不要在未确认下继续写生产分支 |
| **阶段 6 启动后布局明显错乱** | 先跑「布局错乱归因矩阵」定位责任阶段，再回退到对应 Skill 修复；**禁止**仅在 assemble 盲目改样式 |

---

## 布局错乱归因矩阵（阶段 6 启动后才发现时必读）

> **现象**：`npm run dev` 能起，但侧栏/顶栏/内容区挤压、双滚动条、页面全宽顶格、Tailwind 间距失效等。  
> **要点**：此类问题常在 **整应用路由 + 布局壳 + 全局样式** 叠加后才暴露，**不一定**是 assemble 单阶段写坏。

### 快速判别（按现象 → 优先怀疑阶段）

| 现象 | 优先怀疑阶段 | 典型根因 | 回退修复 Skill |
|------|--------------|----------|----------------|
| 侧栏 + 页面内再次出现顶栏/侧栏（**双壳**） | **3 convert** → 4 ui-parity | React `Layout`/`App` 壳被整页搬进 `views/*/index.vue`，与 `views/layout` 叠套 | `ksp-atomic-converter` 去壳 + `ksp-ui-react-parity` 壳对齐 |
| 侧栏缺失、内容全屏顶格，但单页 SFC 结构正常 | **1 init** + **6 assemble** | 初始化通用 `layout/index.vue` 与源 React 壳不一致；assemble 未按 `TARGET_PROJECT_CONTEXT` 迁移壳 | `ksp-ui-react-parity`（Layout 源）+ `ksp-auto-assembler`（壳与路由） |
| 仅间距/字号/颜色错，flex 结构对 | **4 ui-parity** 未做或未做壳维度 | 阶段 4 只改业务页、未做 **F.18 侧栏/顶栏/内容区** 与 **G.20 全局** | `ksp-ui-react-parity` |
| 路由对但菜单高亮/默认页错 | **6 assemble** | 路由表扫描与 `public/config.js` `defaultMenu` 不一致 | `ksp-auto-assembler` + `TARGET_PROJECT_CONTEXT` 路由映射 |
| 全局字号/button 被压扁、Element 与 Tailwind 冲突 | **6 assemble** + **1 init** | `main.ts` 样式导入顺序、`base.css`/`element-plus` 覆盖 Tailwind | `ksp-auto-assembler` 样式整合 + ui-parity 全局对照 |
| 断点/栅格整页塌掉 | **3 convert** | JSX→template 丢 `flex`/`grid`/wrapper | [`phases/03-convert.md`](../phases/03-convert.md) |
| 页头/标题/分页区异常留白、栅格行宽错位 | **4 ui-parity** | `ksp-global.css` 用 `[class^='page-']` 误给 `page-header`/`page-info` 等加页级 padding | `ksp-ui-react-parity` + `references/global_shell_parity.md` |
| 统计条图标与标签不在同一行 | **3 convert** | mini-stat DOM 压扁（icon 与 label+num 并列 flex） | `ksp-atomic-converter` §6.1 |
| assemble 后突然变差、assemble 前单页预览正常 | **6 assemble** | 重生成 `router/index.ts`、聚合 `css-vars.css`、改 `main.ts` 导入 | `ksp-auto-assembler` + 查 `.assembler-backups/` |
| 主区深灰底、白卡像浮层、标题在暗底上 | **6 assemble** | `migrateCssVariables` 把 `.dark` 的 `--muted` 等写入 `:root`；layout 用 `var(--muted)` | 恢复 `css-vars.css` 浅色 `:root`；layout 用 `--ksp-surface-muted`；见 assembler **css-vars 保护门禁** |
| 仪表盘饼图巨大/无图例、折线被压扁；双列外框不等高 | **3 convert** / **4 ui-parity** | **布局契约未读**（令牌对齐≠grid/SVG 几何）；症状对立法；只迁 `*Chart.vue` | **`visual_contracts_parity.md`** + `page_patterns.md` + 反模式 3 |
| 字号偏小、金额与标题同高、统计数字层级错 | **3 convert** / **4 ui-parity** | **TCP 未做**：Tailwind→px 无继承链；漏 line-height；`fidelityOverall` 仅 `structure-ok`；无 `*-tcp-spp.md` | **`visual_contracts_parity.md`** + `convert_parity_gates.md` |
| 工具栏按钮大小/圆角不齐、与筛选行错位 | **3 convert** / **4 ui-parity** | **BCP/TLC 未做**：EP primary+default 混用；或 **套全局 40px** 而 React 该页 **36px** default | **`visual_contracts_parity.md`** + 反模式 5 |
| **表格行高松散、双线、与 React 列表差很多** | **3 convert** / **4 ui-parity** | **TDF/CPG-J**：shadcn 源用 `el-table` + 仅 `:deep`；未 th **40px**/td **8px** | **`table_dom_family_parity.md`**（换原生 `<table>`） |
| 输入框与按钮高度/圆角不一致 | **4 ui-parity** | **CHC 未做**：仅 BCP；EP 32px/4px vs 按钮 40px/8px | **`visual_contracts_parity.md`** + 反模式 6 |
| 下拉框仅箭头、选中/占位文字全空 | **4 ui-parity** | **CHC/ICP 误用**：`el-select__wrapper` 为 `inline-flex` 宽度塌缩 + `placeholder` 被 `overflow:hidden` 裁空 | **`visual_contracts_parity.md`** + **`global_shell_parity.md`** 反模式 7 |
| 侧栏一级/二级字号相同、整体偏小 | **3 convert** / **4 ui-parity** | **SNP 未做**：全 nav `14px`；React 一级继承 **base 16px**、二级 **text-sm** | **`sidebar_nav_typography_parity.md`** |
| **`npm run dev` 白屏**，`__VUE_HMR_RUNTIME__ is not defined` | **1 init**（vite 模板） | dev 注入 CDN `vue.global.prod` + external vue，与 Vite HMR 冲突；`build` 仍可通过 | `ksp-project-initializer`：`useCdn = command === 'build'`；convert 批后用 dev 冒烟 |
| **点菜单进不去**，Router `ReferenceError: X is not defined` at `*-data.ts` | **4 ui-parity**（ICM 数据层） | `productLineConfig` 等顶层对象写了 `icon: Monitor` 等**未 import**；模块加载即崩 | 按 [`ui_parity_config_module_runtime_guard.md`](../references/orchestrator/automated_parity_gate.md) 修 import + **重启 dev / 硬刷新** 后再路由冒烟 |

### 推荐排障顺序（智能体）

1. 读 `proj-context/ASSEMBLE_LAYOUT_DIAGNOSIS.md`（assemble 阶段应生成；若无则按 `ksp-auto-assembler` 模板现场补写）。  
2. 对比 React 根 `Layout`/`App` 与 Vue `src/views/layout/index.vue` + 任一业务 `views/*/index.vue`（是否 **双 layout-container**）。  
3. 查 `UI_REACT_PARITY_GAP.md` 是否含 **维度 F.18 / G.20** 勾选；若无 → 阶段 4 未覆盖集成壳。  
4. 查 `validation-report-ui-parity.md` / `validation-report-convert.md` 是否在用户确认前放行。  
5. 归因后 **只回退到责任阶段** 修复，修复后 **从该阶段重新验证并走人工门禁**，勿跨阶段叠补丁。

### 阶段 4 与 6 的衔接门禁（新增）

进入 **assemble（阶段 6）** 前，须满足其一并在 `proj-context` 留痕：

- **A（推荐）**：`UI_SHELL_INTEGRATION_CHECK.md` 已记录 `npm run dev` 下经 **layout 路由** 打开 ≥1 个业务页的壳层结论（见 `ksp-ui-react-parity`）；或  
- **B（豁免）**：用户书面确认跳过集成壳验收，且 `UI_REACT_PARITY_GAP.md` 中 F.18/G.20 均为 ✅。

未满足 A/B 即进入 assemble，若阶段 6 出现布局问题，**默认归因阶段 4 验收不足**，而非仅 assemble。

---

## ksp-spec 严格门禁与规范锚点

- 默认 **`KSP_STRICT_SPEC_GATE=1`**（设为 `0` 关闭）：脚本在 **init / analyze / convert / ui-parity / fix / assemble / verify** 的阶段校验中合并执行 `validateKspSpecCompliance`（对目标树做 ksp-spec 合规扫描；实现见 `scripts/pipeline/ksp-migrate-manager.ts`）。
- 出现 **`error` 级**违规时，阶段验证应判失败并阻断推进；报告中须保留可复现样例。
- **规范正文锚点**：本包各 `phases/` 在**生成或修改**任何目标工程源码前，必须已加载 **`ksp-spec`**，并遵守其 `SKILL.md` 中的 **「Code Generation Guardrails」**（12 硬 + 10 软）与 **「⚠️ 易错点提醒」**；**不得以子 Skill 内摘要替代阅读原文**（摘要仅作速查）。

---

## 人工门禁双模式（P0-2）

| 模式 | 典型场景 | 谁负责「等人」 | `ksp-migrate-manager.ts` 行为 |
|------|-----------|----------------|---------------------------|
| **A. 对话门禁（默认 / 方案 B）** | **阶段切换**（如 convert→ui-parity、ui-parity→fix） | 智能体展示报告 +「门禁回复模板」+ 用户确认（**含 @ `react-to-vue3`**） | `outputHumanGatePrompt` **仅 console** |
| **A′. 页间 AUTOPARITY（ui-parity 默认）** | **同一阶段内**逐页 OPS | **`check:parity` 通过**即下一页；**不**每页等人目视 | 见 `automated_parity_gate.md`；`uiParityOps.autoparity` |
| **B. 脚本无交互提示** | CI、本地无人值守跑壳、演练 | **无人确认**；不替代质量判断 | **`KSP_SKIP_HUMAN_GATE=1`** 等 |

**验证 API**：`verifyStage` / `verifyProject`（不带 `WithHumanGate`）用于不需要门禁话术的自动化；带 `WithHumanGate` 的封装仍以 **智能体在对话中展示 `formattedPrompt` 并等待用户** 为准，见 `ksp-verifier/references/human_gate.md`。

---

## 环境变量（与脚本一致）

| 变量 | 默认 | 含义 |
|------|------|------|
| `KSP_STRICT_SPEC_GATE` | `1` | 非 `0` 时在上述阶段合并 ksp-spec 合规扫描 |
| `KSP_SKIP_HUMAN_GATE` / `KSP_MIGRATION_SKIP_HUMAN_GATE` | 未设 | 设为 `1`/`true`/`yes` 时抑制「需在终端继续」类误导文案 |
| `KSP_AUTOPARITY` | **`1`（逻辑默认）** | **未设或 `1`/`true`**：ui-parity 页间 AUTOPARITY（见 `automated_parity_gate.md`）。**仅** `0`/`false` 关闭，恢复每页目视 |
| `CI` | 未设 | 为 `1`/`true` 时与上类似，脚本按 CI 文案处理 |

---

## 依赖（子 Skill 列表）

编排时须能访问以下技能中的脚本与文档（**推荐加载顺序**与「规范优先」一致）：

| 序号 | Skill | 作用 |
|:----:|-------|------|
| 1 | `ksp-spec` | 规范源、`validateCode`、Guardrails |
| 2 | `ksp-utils` | 工具库、路径、格式化、`KspValidator` |
| 3 | [`phases/07-verify.md`](../phases/07-verify.md) | 验证与门禁 API |
| 4 | [`phases/01-init.md`](../phases/01-init.md) | 阶段 1 |
| 5 | [`phases/02-analyze.md`](../phases/02-analyze.md) | 阶段 2 |
| 6 | [`phases/03-convert.md`](../phases/03-convert.md) | 阶段 3 |
| 7 | [`phases/04-ui-parity.md`](../phases/04-ui-parity.md) | | **阶段 4（convert 与 fix 之间）** |
| 8 | [`phases/05-fix.md`](../phases/05-fix.md) | 阶段 5 |
| 9 | [`phases/06-assemble.md`](../phases/06-assemble.md) | 阶段 6 |

注：**`ksp-verifier`**（序号 3）在各阶段按需调用，并主导 **阶段 7（`verify`）** 全项目终验。**`deliver`（顺序 8）**无单独 Skill 包，按目标工程与团队约定执行。

---

## 输入 / 输出

| 参数 | 必填 | 说明 |
|------|------|------|
| `sourcePath` | ✅ | 源 React 项目根 |
| `targetPath` | ✅ | 目标 Vue 项目根 |
| `projectName` | ❌ | 默认取目标目录名 |

`runMigration()` 返回的 **`MigrationResult`**（含 `traceId`、`resumedFromCheckpoint`、`summaryReportPath` 等）以 **`scripts/pipeline/ksp-migrate-manager.ts` 导出类型为准**。

---

## 何时使用 / 不适用

**适用**

- 需要 **整条迁移流水线的权威顺序**（含前置与交付）。
- 需要智能体 **按表驱动** 调用多个子 Skill，而不是只跑一个脚本。
- 需要对齐 **`proj-context` 报告命名**、断点文件或 `runMigration` 行为做演练。

**不适用**

- 期望「**只**调用本 Skill、不读子 Skill」即完成与生产级 initializer / analyzer / converter 等**完全等价**的全量自动迁移（当前仓库**不承诺**）。

---

## AI 执行规范（强制）

1. **每阶段用对子 Skill**：不得跳过子 Skill 文档而仅凭臆测改迁移产物。
2. **阶段结束后验证**：按 `ksp-verifier` 与各阶段约定执行检查并生成/指向报告路径。
3. **完整展示报告**：向用户展示 `proj-context` 下对应 `validation-report-*.md` 要点（及阻断项），并给出报告路径。
4. **显式询问再继续**：必须使用 **「门禁回复模板」**（不得省略报告路径与 @ `react-to-vue3`尾注）。
5. **确认语义从严**：只有明确肯定才可推进；模糊回复一律按未确认处理并继续追问（追问时 **仍附带 @ `react-to-vue3`提醒**）。
6. **不得静默跳过门禁**：未确认前不得执行下一阶段（流程约定或团队显式豁免除外，须留痕并在交付说明声明）。
7. **React 源真值（P0）**：阶段 3+ 改 `{target}` 源码前，必须已读 **React `sourceFile` 全文**；遇歧义以 React 为准。仅读 analyze 摘要即写码 → 流程违规。
8. **AI 主脚本辅**：子 Skill 以 `SKILL.md` 为流程真相；**不得**用「已跑 ts」代替语义迁移。
9. **分析产物契约**：阶段 3+ 须引用 `migrate-task-approved.md` / `INTERACTION_ANALYSIS.md` / `UI_PARITY_*` 等；analyze 与 React 矛盾时 **以 React 为准** 并回退 analyze。
10. **阶段 3 分批**：须先 `CONVERT_BATCH_PLAN.md` 并用户确认计划，再按 workflow 逐批执行 `CONVERT_BATCH_PROGRESS.md`。
11. **异常**：说明原因、报告路径、`traceId`（若有）、建议下一步；若用户将新开对话，提醒 **@ `react-to-vue3`** 并附 `.migration-state.json`。
12. **引导用户时强调 @ `react-to-vue3`**：任何「请你回复以继续」类话术 **必须** 包含防失忆尾注（见「门禁回复模板」）；**禁止** 引导用户仅 @ 子 Skill 续作。
13. **本对话未 @ `react-to-vue3`时**：若用户未 @ 本 Skill 却要求推进迁移，先说明须 **@ `react-to-vue3`** 并读取 `proj-context` 断点，再执行；不得在无总控前提下跨阶段改 `{target}` 源码。
14. **ui-parity 配置模块（P0）**：动 `*-data.ts` 内 `icon:` 时遵守 [`ui_parity_config_module_runtime_guard.md`](../references/orchestrator/automated_parity_gate.md)；**禁止**仅 `npm run build` 不打开 dev 路由即发起目视门禁；修复未导入图标后须提示用户 **重启 dev 或硬刷新**。
15. **ui-parity 表格/页内钮（P0）**：shadcn 表须 **TDF**（原生 table + th 40px / td 8px）；用户反馈目视「差很多」且已两轮 `:deep` → **结构返工**，禁止第三轮假闭合。页内 `Button` default **36px** 时禁止套全局 **40px** BCP（见 `table_dom_family_parity.md`、`visual_contracts_parity.md` §F）。
16. **AUTOPARITY（P0 · 默认）**：ui-parity 每页 **G∧F∧ILP** + `check:parity`；**禁止**仅 G 层框体表或 build 即标 L4=✅（`l4_dual_layer_closure.md`）。续作读 `.migration-state.json` 的 `uiParityOps.autoparity`。新页先更新 registry **路径**条目。

---

## 资源

- `scripts/pipeline/ksp-migrate-manager.ts` — `runMigration`、`PIPELINE_PHASES`、`saveCheckpoint` / `tryResumeCheckpoint`、`validateKspSpecCompliance`、报告与日志写入。
- 仓库总览：`.cursor/skills/README.md`（流程图与子 Skill 关系、P0-1 / P0-2）。
- **阶段 3 分批固定流程**：`references/convert_batch_workflow.md`。
- **自动化像素门禁（AUTOPARITY）**：`references/automated_parity_gate.md`；目标工程 `scripts/ksp-parity-gate.mts`、`proj-context/ui-parity/PAGE_PARITY_REGISTRY.json`。

---

## 维护说明

若调整 **阶段名、报告文件名、`PhaseType`、与 `ksp-verifier` 的对应关系**，须**同步**：

- 本 `SKILL.md`；
- **`references/convert_batch_workflow.md`**（阶段 3 batch 固定流程）；
- `.cursor/skills/README.md` 中相关表与表述；
- `scripts/pipeline/ksp-migrate-manager.ts` 内 **`PIPELINE_PHASES`**、各 `validate*Phase`（含 **`validateUiParityPhase`**）/ `validateKspSpecCompliance` 调用及 **`SUMMARY_REPORT_NAME`**、**`STATE_FILE_NAME`**。

并保持 **方案 B**、**人工门禁双模式**、**`KSP_STRICT_SPEC_GATE`**、**门禁回复模板（含 @ `react-to-vue3`提醒）** 四处表述一致。
