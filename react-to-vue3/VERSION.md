# react-to-vue3 版本

| 字段 | 值 |
|------|-----|
| **skill package** | 2.6.0 |
| **pipeline** | 1.0.0 |
| **flow / phases 强制阅读** | 1.2.0 |
| **一键 start / 用户零 CLI** | 1.3.0 |
| **blockingReads + assert-ready** | 1.4.0 |
| **IST/CPG-K + TDF 硬门禁** | 1.5.0 |
| **SFO/PFG 结构优先 ui-parity** | 1.6.0 |
| **HFSS / IST-PFG 异构子树族** | 1.7.0 |
| **RIP 交互分层确认** | 1.8.0 |
| **AV-ILP Agent 交互自证** | 1.9.0 |
| **v2.0 状态机 + T1-form/LOC + fix 手工路径** | 2.0.0 |
| **v2.1 分册合并精简（85 文件）** | 2.1.0 |
| **整合说明** | 原 10 个 Skill 单包合并；行为基线见各 `phases/` 与原包版本 |

## v2.6.0 变更摘要（UPG · 阶段 4 用户引导）

- **根因**：AUTOPARITY 下 Agent 自动下一页，用户不知当前页、要不要回复、还剩几页；OPS 模板偏 Agent 视角。
- **新增**：[`ui_parity_user_guide.md`](references/ui-parity/ui_parity_user_guide.md)（UPG）— A/B/C 决策树、快速口令、开场白、反模式 UPG-1～5。
- **产物**：`UI_PARITY_PAGE_QUEUE.md`（模板 [`UI_PARITY_PAGE_QUEUE.template.md`](references/ui-parity/UI_PARITY_PAGE_QUEUE.template.md)）。
- **模板**：[`automated_parity_gate.md`](references/orchestrator/automated_parity_gate.md)、[`ops_page_gate_template.md`](references/orchestrator/ops_page_gate_template.md) 首屏 **👤 本轮你需要做什么**。
- **SKILL.md**：用户速查增 **§ 阶段 4 专用**；`phases/04-ui-parity.md` v4.36。

## v2.5.0 变更摘要（TDF §2.2 · 裸 th 表头字重 / DSST-7）

- **根因**：Agent 见 `text-sm` 将表头与表体同写 **400**；忽略 React 裸 `<th>` 的 **UA 默认 bold (700)**；DSST §5 曾误写 th=400。
- **修正**：[`dual_source_style_truth.md`](references/shared/dual_source_style_truth.md) 增 **UA 语义默认** 层；表头矩阵分行（裸 th / TableHead）；**DSST-7**。
- **TDF**：[`table_dom_family_parity.md`](references/ui-parity/table_dom_family_parity.md) §2.2 裸 table；**TDF-7**；TDF-POST 须 th Computed font-weight。
- **init**：生成 `data-table.css`（`thead th { font-weight:700 }`）；禁止 P1 scoped 400。

## v2.4.0 变更摘要（SSS · 间距壳层体系）

- **根因**：Tailwind spacing 未等价迁移；padding + margin + line-height 未对账；各页 scoped 重复页壳；`spacing-page-ok` 无框高验证 → 交付后宽↔紧摆动。
- **新增**：[`spacing_shell_system.md`](references/shared/spacing_shell_system.md)（SSS）— 垂直节奏公式、token 表、init 壳文件、SSS-POST、反模式 SSS-1～6。
- **CPG-S**：convert 十三类根因新增壳层类；foundation/P1 批强制 Read SSS。
- **阶段**：init 生成 `page-layout.css`；analyze 产出 `SPACING_TOKEN_MAP.md`；ui-parity **G.20-SHELL** 框高报告。
- **blockingReads**：analyze、convert、ui-parity 阶段强制 Read SSS。

## v2.3.0 变更摘要（DSST · 双源样式真值）

- **最底层根因**：Agent 只读 React **显式 className**，忽略 **`@layer base` 隐式继承**，并将 **Element Plus 默认（14px、实心图标、字栈）** 当作 Vue 真值。
- **新增**：[`dual_source_style_truth.md`](references/shared/dual_source_style_truth.md)（DSST）— 误判链、§5 节点矩阵、DSST-PRE/POST。
- **RST-9** / **CPG-H** / **CPG-B**：convert 批须 Read `@layer base` + DSST 矩阵；无矩阵禁止 `typography-page-ok`。
- **blockingReads**：convert、ui-parity 阶段强制 Read DSST。

## v2.2.0 变更摘要（RNR · 可运行导航三角）

- **根因**：foundation 批 Layout 菜单引用全集 `routeKey`，但 router 渐进注册 → 展开菜单即 `No match for`（Vue Router 渲染期 resolve，非点击触发）。
- **CPG-L**：新增 [`runnable_navigation_triangle.md`](references/orchestrator/runnable_navigation_triangle.md)；foundation 批须 **RNR stub + `rnr-ok`**；P1 批 **替换** stub。
- **纠正**：P2-tail 负责 guards/hooks/API，**非** layout 菜单 name 的首次注册。

## v2.1.0 变更摘要（分册合并 · 质量不变）

- **ui-parity**：`visual_contracts_parity.md`、`global_shell_parity.md`、`templates.md` 三合集；核心门禁（TDF/HFSS/SFO/RIP/L4）仍独立。
- **analyze**：`README.md` + `templates.md` + `ui_baseline.md`；blockingReads 不变。
- **convert**：`page_patterns.md`；IST/TCP 模板并入 `interaction_subtree_parity.md` / `convert_parity_gates.md`。
- **orchestrator**：`report_templates.md`；AUTOPARITY 附录并入 `automated_parity_gate.md`。
- **verify**：changelog/report 附录并入 `verification_spec.md`。
- **删除**：重复 RST、legacy-aliases、runtime 生成物（由 `start/resume` 再生）。

## v2.0.0 变更摘要

- **状态机**：`confirm-gate` 原子写 `.migration-state.json`；`gate --check closure` 校验 deliver 闭合。
- **RIP T1-form / T1-loc**：Modal 表单字段与 LOC 对账硬门禁。
- **fix / assemble / deliver**：职责边界与报告模板。

## 模块版本（与原 Skill frontmatter 对齐）

| 模块 | 版本 | 文档 |
|------|------|------|
| orchestrator | 2.9 | `phases/00-orchestrator.md` |
| init | 2.4 | `phases/01-init.md` |
| analyze | 3.8 | `phases/02-analyze.md` |
| convert | 4.30 | `phases/03-convert.md` |
| ui-parity | 4.36 | `phases/04-ui-parity.md` |
| fix | 2.3 | `phases/05-fix.md` |
| assemble | 3.2 | `phases/06-assemble.md` |
| verify | （见原 verifier） | `phases/07-verify.md` |
| spec | 2.2 | `references/spec/README.md` |
| utils | （工具库） | `references/utils/README.md` |
