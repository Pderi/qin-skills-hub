# Agent 开跑协议（P0）

> 用户 **只 @ `react-to-vue3` 并说路径**；以下由 **Agent 自动执行**，勿要求用户在终端输入命令。

## 首次开跑（用户给出 sourcePath + targetPath）

1. **终端执行**（Agent 自行调用，不向用户解释 CLI 细节）：
   ```bash
   npx tsx .cursor/skills/react-to-vue3/scripts/pipeline/ksp-flow-cli.ts start \
     --source "<React绝对路径>" --target "<Vue绝对路径>"
   ```
2. **Read** `start` 输出阅读导航中 **全部 ⬜ 项**（含 `phases/0N-*.md`、阶段 `blockingReads`、RST）。
3. **RST 阶段**（convert / ui-parity / fix / assemble）：Read `references/shared/react_source_strict_truth.md` 后执行  
   `ksp-flow-cli rst --target "<Vue>"`（用户无感）。
4. **自检**：`ksp-flow-cli assert-ready --target "<Vue>"` → exit 0 后再改目标 `src/**`。
5. 用自然语言告诉用户：当前阶段、下一步、是否已有 `proj-context`（**勿**罗列 CLI 名）。
6. 按阶段手册执行；阶段末用 **门禁回复模板** 请用户确认。

## 续作（仅 targetPath 或「继续」）

1. `ksp-flow-cli resume --target "<Vue>"`（或尚无配置时 `start`）。
2. 读 `{target}/proj-context/.migration-state.json` 的 `currentPhase`。
3. 对导航中 **⬜** 逐项 Read；`assert-ready` 通过后再改 `src/**`。

## 改目标工程 `src/**` 之前（每轮首批写入）

1. 若本对话尚未 `assert-ready` 成功，或刚 `set-phase`：**先** `assert-ready`。
2. 失败 → 对输出中 ⬜ 路径 Read；RST 阶段补 `rst`；**不要**改 `src/**`。
3. **convert**：除阻断项外，每个 task 写 template 前按 `references/convert/README.md` §3 Read 命中分册。

## 阶段切换（Agent 内部）

- 用户确认后：**先** `confirm-gate --phase <当前> --report <报告路径>`，**再** `set-phase --phase <下一>`（用户无感）。
- `confirm-gate` **原子更新** `.migration-state.json`：`completedPhases` 追加当前阶段、`humanGate.pending=false`；deliver 时写 `migrationClosedAt`。
- `set-phase` 后：重新 Read 新阶段导航 **全部 🔒 项** + `rst`（若适用）+ `assert-ready`。
- 迁移闭合自检：`ksp-flow-cli gate --target <Vue> --check closure` → exit 0。
- **禁止**在未 Read 新阶段 `phases/0N-*.md` 及 `blockingReads` 前改 `src/**`。

## 环境与 Shell

- **Windows / PowerShell**：链式命令用 `;` 不用 `&&`；路径可用反斜杠，Skill 包内统一正斜杠 ack。
- **Skill 包路径**：`.cursor/skills/react-to-vue3`（名称 **`react-to-vue3`**），以 `KSP_SKILL_ROOT` / 实际 @ 路径为准。

## Read 与 ack

- 用 **Read 工具**打开 Skill 包内路径；`postToolUse` hook（若启用）或 `ack-read` 会写入 `proj-context/.ksp-flow-enforcement.json`。
- **禁止**只读 SKILL 摘要或对话记忆代替 Read 阻断项。

## 脚本原则

- **需要时** Agent 自行调用 `scripts/`；**不要求**用户运行 `activate` / `guide` / 安装 hook。
- `runMigration` exit 0 **≠** 迁移完成。

## 可选严格模式

团队可安装 [`hooks/install-cursor-hooks.mjs`](../../hooks/install-cursor-hooks.mjs)；**默认不装**也能完整迁移（靠本协议 + `assert-ready`）。


---

## [agent_boot_protocol.md]

# 对话引导与门禁模板索引（P0 · 不得省略）

> 向用户发起「请确认 / 继续 / 目视」时，**必须**使用下表对应模板，禁止简化为「好了要继续吗？」。迁移对话 **@ `react-to-vue3`**。

| 场景 | 权威模板 | 何时用 |
|------|----------|--------|
| **阶段切换 / 通用门禁** | 根 [`SKILL.md`](../../SKILL.md) §门禁回复模板；详 [`phases/00-orchestrator.md`](../../phases/00-orchestrator.md) | init/analyze/convert/fix/assemble/verify 阶段闭合 |
| **分批 convert 计划/批后** | [`references/orchestrator/convert_batch_workflow.md`](../orchestrator/convert_batch_workflow.md) | 展示 `CONVERT_BATCH_*` 后 |
| **ui-parity AUTOPARITY（默认）** | [`references/orchestrator/automated_parity_gate.md`](../orchestrator/automated_parity_gate.md) §对话模板 | `check:parity` 通过自动推进 |
| **ui-parity OPS 单页包** | [`references/orchestrator/ops_page_gate_template.md`](../orchestrator/ops_page_gate_template.md) | 用户启用单页一包或 `KSP_AUTOPARITY=0` |
| **verify 人工门禁** | [`references/verify/human_gate.md`](../verify/human_gate.md) | `verifyStageWithHumanGate` / 终验 |
| **分析阶段 E** | [`phases/02-analyze.md`](../../phases/02-analyze.md) 阶段 E + 上表通用模板 | analyze 闭合 |
| **各阶段 verifyStage** | 对应 `phases/0N.md` 末尾「暂停等待人工确认」 | 见各 phase 文档 |

## 智能体义务（全阶段）

1. 展示 **报告路径** `{reportPath}`（`proj-context/{phase}/validation-report-*.md`）。
2. 使用 **固定结构**（分隔线 + 摘要 + 确认选项 + **防失忆尾注**）。
3. **禁止**提示「在终端输入继续」— 脚本不读 stdin，须在**对话**中确认。
4. 续作提醒用户 **再次 @ `react-to-vue3`** 并附 `.migration-state.json`。

## 用户常用回复（智能体须识别）

| 用户说 | 含义 |
|--------|------|
| `确认` / `继续下一阶段` / `按这个执行` | 进入下一阶段 |
| `确认 batch 计划` | convert 计划门禁通过 |
| `继续下一批 convert` / `重做 batch-XX` | convert 批门禁 |
| `ui-parity 全页闭合，进 fix` | 阶段 4→5（须全页 L4=✅） |
| `单页通过 {PageKey}` | OPS 整页闭合（**人工模式**或用户显式确认） |
| `主表通过` | 仅 L-Shell（**人工模式**；AUTOPARITY 下由 AV-ILP 替代） |
| `交互清单确认` | 人工模式 **全部 ILP** 确认 |
| `ILP-xx 有问题：…` | OPS 单项返工（**AUTOPARITY 默认唯一用户口令**） |
| `关闭 AUTOPARITY` / `恢复 AUTOPARITY` | ui-parity 切换人工/自动逐页模式 |
| `重做 #{N}：…` | ui-parity 单页返工 |
| `ui-parity 全页闭合，进 fix` | 阶段 4→5（须全页 L4=✅） |
| `再看看` / `有问题：…` | 留在当前阶段 |
| `重做 …` | 当前阶段返工 |
