---
name: react-to-vue3
description: React→Vue3 迁移。用户 @ 本 Skill 并提供源/目标路径即可；Agent 自动开跑、按 phases 阶段手册引导至 deliver。含 RST、IST/CPG-K、SFO/PFG/HFSS、RIP/AV-ILP 交互自证、阶段 blockingReads、assert-ready、UPG 用户引导。v
---

# React→Vue3 迁移 Skill

## Overview

**`react-to-vue3`** 将一次 **React → Vue3** 迁移所需的规范、阶段手册、专题分册、脚本与对话门禁收拢在 **同一个 Skill 包**。  
**用户**只需 @ 本 Skill 并说明路径；**Agent** 负责开跑、读阶段手册、改代码、写报告并在阶段边界请你确认。

| 能力 | 说明 |
|------|------|
| 工程初始化 | 规范下的 Vue3 + Vite 骨架 |
| 源项目分析 | 迁移任务、交互说明、UI 基线 |
| 分批转换 | 手写 Vue SFC + CPG 门禁 |
| UI / 像素对齐 | 对照 React；默认 AUTOPARITY |
| 修复与组装 | 形式收敛；路由 / API / Store |
| 终验与交付 | 全项目验证、`migration-summary` |

**目标栈**：KspBasePlus · Element Plus · ksaComponents（见 [`references/spec/README.md`](references/spec/README.md)）。

---

## 完整流程图

> 下文 **§ Skill 执行流程** 为文字细则；Agent 开跑见 [`agent_boot_protocol.md`](references/shared/agent_boot_protocol.md)。

### 图 1 — 九阶段总览（产物写入 `{target}/proj-context/`）

```mermaid
flowchart LR
  P0["precheck"] --> P1["init"]
  P1 --> P2["analyze"]
  P2 --> P3["convert 可多批"]
  P3 --> P4["ui-parity"]
  P4 --> P5["fix"]
  P5 --> P6["assemble"]
  P6 --> P7["verify"]
  P7 --> P8["deliver"]
  P8 --> Done(["migration-summary"])
```

| 阶段 | 用户须确认 | 关键产物（示例） |
|:----:|------------|------------------|
| precheck → init | init 末「确认」 | Vue 骨架、`build` 通过 |
| analyze | 「确认」 | `migrate-task-approved`、`KSP_PATH_MATRIX`、UI 基线 |
| convert | **计划** + **每批** + 阶段「确认」 | `CONVERT_BATCH_*`、`validation-report-convert`、**`{batchId}-ist-inventory.md`** |
| ui-parity → verify | 各阶段「确认」 | 各阶段 `validation-report-*` |
| deliver | 终验确认 | `migration-summary.md` |

### 图 2 — 用户 × Agent × 门禁（全程）

```mermaid
flowchart TB
  U0(["用户引用 Skill 并提供路径"]) --> A0["Agent start"]
  U1(["续作用目标路径 resume"]) --> A1["Agent resume"]
  A0 --> L1
  A1 --> L1
  L1["start 或 resume 写配置"] --> L2["输出阅读导航"]
  L2 --> L3["Read 阻断项与 phases"]
  L3 --> L4["rst 登记"]
  L4 --> L5["assert-ready"]
  L5 --> L6["改 target 写报告"]
  L6 --> L7["门禁模板"]
  L7 --> L8{"用户回复"}
  L8 -->|确认进下一阶段| L9["confirm-gate set-phase"]
  L8 -->|继续下一批 convert| L6
  L8 -->|返工或重做 batch| L6
  L9 --> L2
  L9 --> FIN(["迁移闭合 deliver"])
```

**用户只需**：@ Skill、给路径、在模板处回复（「确认」「确认 batch 计划」「继续下一批 convert」等）。**不必**跑 CLI / 装 hook。

### 图 3 — convert 分批子流程（唯一多轮阶段）

```mermaid
flowchart TB
  C0["analyze 产物齐全"] --> C1["生成 CONVERT_BATCH_PLAN"]
  C1 --> C2{"用户确认 batch 计划?"}
  C2 -->|否| C1
  C2 -->|是| C2b["IST-PRE 建 ist-inventory"]
  C2b --> C3["执行 currentBatchId"]
  C3 --> C4["手写 Vue 与 CPG 冒烟"]
  C4 --> C5["更新 CONVERT_BATCH_PROGRESS"]
  C5 --> C6{"用户确认本批通过?"}
  C6 -->|继续下一批| C3
  C6 -->|重做 batch| C3
  C6 -->|全部 batch 完成| C7["validation-report-convert"]
  C7 --> C8{"确认进 ui-parity?"}
  C8 -->|是| C9["set-phase ui-parity"]
```

### 图 4 — 改 `src/**` 前 Agent 读档（每阶段 / 每批首批）

```mermaid
flowchart LR
  B1["SKILL.md"] --> B2["spec README"]
  B2 --> B3["phases 手册"]
  B3 --> B4["blockingReads 专题"]
  B4 --> B5["RST 分册"]
  B5 --> RSTcmd["rst 登记"]
  RSTcmd --> AR["assert-ready"]
  AR --> OK{"exit 0?"}
  OK -->|是| SRC["允许改 target src"]
  OK -->|否| READ["继续 Read"]
  READ --> B1
```

convert 每个 **task** 另须：Read React `sourceFile` 全文 + [`references/convert/README.md`](references/convert/README.md) §3 命中分册。

> **执行流程文字版**：见下节 **§ Skill 执行流程**（§1～§7）。

---

## Skill 执行流程

### 1. 角色分工

| 角色 | 职责 | 不做 |
|------|------|------|
| **用户** | @ 本 Skill；提供源/目标路径；阶段末与 convert 分批处按模板回复 | 跑 CLI、装 hook、维护 `proj-context` 状态 |
| **Agent** | `start`/`resume`；Read 阻断文档；`rst`/`assert-ready`；按 `phases/0N` 改码写报告；`set-phase` | 向用户解释 CLI；未读 ⬜ 就改 `src/**`；用脚本一次转完全站 |

### 2. 总流水线（`currentPhase` 顺序）

见文首 **图 1～图 4**。产物根目录：`{targetPath}/proj-context/`（见 § 状态与产物）。

### 3. 单次会话：Agent 标准循环（每阶段重复）

见文首 **图 2、图 4**。步骤摘要：① `start`/`resume` → ② Read 导航 ⬜ → ③ `rst`（适用阶段）→ ④ `assert-ready` → ⑤ 执行 `phases/0N` → ⑥ 门禁模板 → ⑦ 用户确认 → ⑧ `set-phase` → 回到 ②。

**改 `src/**` 前硬条件**：③④⑤ 完成；convert 每个 task 另须 Read React 源 + [`references/convert/README.md`](references/convert/README.md) §3 命中分册。

**内部 CLI（Agent 调用，用户无感）**：

| 命令 | 时机 |
|------|------|
| `start --source <React> --target <Vue>` | 用户首次给出两路径 |
| `resume --target <Vue>` | 续作 / 新对话 |
| `assert-ready --target <Vue>` | 每阶段首批改 `src` 前；`set-phase` 后 |
| `rst --target <Vue>` | convert / ui-parity / fix / assemble |
| `confirm-gate` + `set-phase --phase <next>` | 用户回复「确认」后 |
| `gate --check closure` | deliver 后或续作自检迁移是否闭合 |

路径：`.cursor/skills/react-to-vue3/scripts/pipeline/ksp-flow-cli.ts`（`npx tsx` 调用）。

### 4. 九阶段：用户确认点 · Agent 手册 · 关键产物

| 顺序 | `currentPhase` | 用户何时确认 | Agent 强制手册 | 进入本阶段前 `proj-context` 须具备 |
|:----:|----------------|--------------|----------------|-------------------------------------|
| 1 | precheck | 常随 init 推进 | [`phases/00-orchestrator.md`](phases/00-orchestrator.md) | （新建或续作） |
| 2 | init | 「确认」 | [`phases/01-init.md`](phases/01-init.md) | — |
| 3 | analyze | 「确认」 | [`phases/02-analyze.md`](phases/02-analyze.md) | 目标工程可写 |
| 4 | convert | **计划** + **每批** + 阶段「确认」 | [`phases/03-convert.md`](phases/03-convert.md) | `analyze/migrate-task-approved.md`、`KSP_PATH_MATRIX.md`、交互/UI 基线等 |
| 5 | ui-parity | 「确认」 | [`phases/04-ui-parity.md`](phases/04-ui-parity.md) | `convert/validation-report-convert.md` |
| 6 | fix | 「确认」 | [`phases/05-fix.md`](phases/05-fix.md) | ui-parity 报告 |
| 7 | assemble | 「确认」 | [`phases/06-assemble.md`](phases/06-assemble.md) | fix 报告、目标上下文 |
| 8 | verify | 「确认」 | [`phases/07-verify.md`](phases/07-verify.md) | assemble 报告 |
| 9 | deliver | 终验确认 | [`phases/00-orchestrator.md`](phases/00-orchestrator.md) | verify 报告 |

各阶段 **改 `src/**` 前阻断阅读**（`phase-manifest.json` → `start` 导航 ⬜/✅）：

| 阶段 | 除 `phases/0N` + `SKILL.md` + `spec/README` 外的 **blockingReads** |
|------|---------------------------------------------------------------------|
| analyze | `references/analyze/analyze_execution_constraints.md`、`stage_b_source_reading.md` |
| convert | `references/convert/README.md`、`convert_parity_gates.md`、`ksp_path_mapping.md`、`convert_batch_workflow.md`、**`interaction_subtree_parity.md`**、**`references/shared/dual_source_style_truth.md`**、**`references/shared/spacing_shell_system.md`** |
| ui-parity | `references/orchestrator/automated_parity_gate.md`、`references/ui-parity/l4_dual_layer_closure.md`、**`references/ui-parity/ui_parity_user_guide.md`**、**`references/ui-parity/structure_first_ops_parity.md`**、**`references/ui-parity/heterogeneous_subtree_family_parity.md`**、**`references/ui-parity/react_interaction_inventory_protocol.md`**、**`references/shared/dual_source_style_truth.md`**、**`references/shared/spacing_shell_system.md`** |
| fix | `references/fix/fix_rules.md` |
| assemble | `references/assemble/assembly_spec.md` |
| verify | `references/verify/human_gate.md`、`verification_spec.md` |

RST 阶段另加：[`react_source_strict_truth.md`](references/shared/react_source_strict_truth.md) + `rst` 登记。

### 5. convert 分批子流程（固定六步，不可跳）

见文首 **图 3**。文件：`proj-context/convert/CONVERT_BATCH_PLAN.md`、`CONVERT_BATCH_PROGRESS.md`。细则：[`convert_batch_workflow.md`](references/orchestrator/convert_batch_workflow.md)。

### 6. 读档分层（Agent）

| 类型 | 内容 | 时机 |
|------|------|------|
| 🔒 **阻断** | 上表 blockingReads + 当前 `phases/0N` + `SKILL.md` + `spec/README` | 改 `src/**` 前；Read 后 ack |
| 🔒 **RST** | `react_source_strict_truth.md` + `rst` | convert / ui-parity / fix / assemble |
| 📂 **按需** | 阶段手册引用的专题；convert 每 task 按 [`convert/README.md`](references/convert/README.md) §3 | 执行任务时 |

导航文件：`runtime/phase-reading-guide.md`（`start`/`resume` 生成，Agent 自用）。

### 7. 续作与完成定义

| 情况 | 用户 | Agent |
|------|------|-------|
| 隔天 / 新 Chat | @ Skill + 目标路径 | `resume`，不重头 init（除非无 `proj-context`） |
| 只做 ui-parity | @ Skill + 说明 | 须有 analyze + convert 产物 |

**迁移完成**须：九阶段经用户确认 → **deliver** → `migration-summary.md`；convert 全批闭合 + `validation-report-convert`。**不是** `runMigration` exit 0。

---

## 用户速查

### 你要做的事（始终如此）

| 步骤 | 你做什么 | 你不必做 |
|:----:|----------|----------|
| 1 | 对话 **@ `react-to-vue3`** | 安装 hook、跑 CLI、@ 多个旧子 Skill |
| 2 | 提供 **React 源路径** + **Vue 目标路径**（首次）；续作可只给目标路径 | 维护 `readAck`、打开 `phase-reading-guide` |
| 3 | 听 Agent 说明当前阶段；阶段末按模板回复 | 自己改 `proj-context` 状态文件 |

**首次开跑示例：**

```text
@react-to-vue3
源项目：D:\work\react-app
目标项目：D:\work\vue-app
```

**常用回复（仅此几类）：**

| 场景 | 你可回复 |
|------|----------|
| 阶段结束（init / analyze / ui-parity …） | **「确认」** / **「继续下一阶段」** |
| **ui-parity 逐页（见下表）** | 见 **§ 阶段 4 专用** |
| convert 计划生成后 | **「确认 batch 计划」** / **「按这个计划执行」** |
| 某一 convert 批完成 | **「继续下一批 convert」** / **「重做 batch-XX」** |
| 有问题 | **「再看看」** / **「有问题：…」** / **「重做 …」** |
| 新开对话续作 | 再 **@ Skill** + 目标路径（或说明「继续 convert」） |

### 阶段 4 专用（ui-parity 逐页对齐）

> 细则：[`ui_parity_user_guide.md`](references/ui-parity/ui_parity_user_guide.md)

| 场景 | 你可回复 | 说明 |
|------|----------|------|
| **默认（AUTOPARITY 开）** | **不必回复** | Agent 自证通过后自动下一页；有问题随时打断 |
| 某个按钮/弹窗不对 | **`ILP-xx 有问题：…`** | 例：`ILP-03 有问题：导出无反应` |
| **表单/Modal 差距大** | **`{ModalName} 表单返工`** / **`T1-form 未过：缺字段 …`** | Agent 对照 React 补字段 |
| 整页样式不对 | **`重做 #{N}：…`** | 例：`重做 #3：表头未加粗` |
| 想每页亲自过目 | **`关闭 AUTOPARITY`** | 恢复自动：**`恢复 AUTOPARITY`** |
| 人工模式本页 OK | **`单页通过 {PageKey}`** / **`交互清单确认`** | 仅 AUTOPARITY 关时 |
| 全页做完进 fix | **`ui-parity 全页闭合，进 fix`** | 须队列全 ✅ |
| 阶段 4 整体满意 | **`确认`** | 仅 **全页 ✅ 后** 阶段末门禁 |

**Agent 每页会告诉你**：当前 **第 N/Total 页**、dev 路由、**A/B/C 你要做什么**（多数情况是 **A 无需操作**）。

九阶段、convert 分批、Agent 循环与完成定义见文首 **完整流程图** 与 **§ Skill 执行流程**。

---

## 阶段手册索引（`phases/`）

执行步骤、闭合条件、禁止项以各阶段手册为准（上节 §4 已列路径）。编排总览：[`phases/00-orchestrator.md`](phases/00-orchestrator.md)。

---

## 状态与产物写在哪

**配置与断点**在 **目标 Vue 工程**（随项目走，便于续作与复用 Skill 包）：

```text
{targetPath}/proj-context/
├── .ksp-migration.json      # sourcePath + targetPath（start 写入）
├── .migration-state.json      # currentPhase、completedPhases、migrationClosedAt（confirm-gate 原子写）
├── .ksp-flow-enforcement.json # readAcks、rstAck、humanGateConfirmed（可选 hook 维护）
├── analyze/ | convert/ | ui-parity/ | fix/ | assemble/ | verify/
└── migration-summary.md       # deliver 闭合
```

布局详见 [`references/orchestrator/proj_context_layout.md`](references/orchestrator/proj_context_layout.md)。

---

## 核心原则

1. **AI 为主 · 脚本为辅** — 业务与 UI 由 Agent 对照 React 完成；脚本扫描与报告。
2. **规范优先** — 改目标工程前 [`references/spec/README.md`](references/spec/README.md)。
3. **RST** — 改 UI/路由语义前读 React 源，禁止臆造（[`react_source_strict_truth.md`](references/shared/react_source_strict_truth.md)）。
4. **IST（CPG-K）** — P1 页批 parity 基本单位是 **交互子树**（入口→叶子），非单个 `index.vue`；须 `ist-inventory` + `ist-ok`（[`interaction_subtree_parity.md`](references/convert/interaction_subtree_parity.md)）。
5. **TDF（CPG-J）** — React shadcn/antd 表 **禁止** 默认 `el-table`；主表优先原生 `<table>`（[`table_dom_family_parity.md`](references/ui-parity/table_dom_family_parity.md)）。
6. **完成定义 ≠ build** — P1 页 `fidelityOverall` 须含 `typography-page-ok` + `spacing-page-ok` + `structure-ok` + **`tdf-ok`** + **`ist-ok`**；禁止仅 `structure-ok` 过批。
7. **阶段门禁** — 验证 → 报告 → **用户确认** → 下一阶段；**blockingDebt** 未清禁止递增 batch。
8. **完成定义** — `deliver` + `migration-summary` + 各阶段确认；非脚本一次跑通。
9. **SFO（结构优先）** — ui-parity 每页先 **PFG 族判定** + **LFO 层序**（F→G）；分册命中 ≠ 必改；禁止一轮多页浅改、F 未闭合只改分页（[`structure_first_ops_parity.md`](references/ui-parity/structure_first_ops_parity.md)）。
10. **HFSS（异构子树族）** — 含表/分页的 **IST 节点**须 **IST-PFG**（可与页级族不同，如 Dialog 壳 + AntdTable 内表）；`ist-ok` ≠ SFC 存在，须节点级 **tdf-ok** + 深路径目视（[`heterogeneous_subtree_family_parity.md`](references/ui-parity/heterogeneous_subtree_family_parity.md)）。
11. **RIP / AV-ILP（交互自证）** — OPS 前从 **React 全文** 提取 `interaction-checklist`；OPS 后 Agent 跑 **AV-ILP**（T1 迹线 / T2 行为 / T3 HFSS）并写 `ilp-verify-report`；**AUTOPARITY 默认 Agent 闭合 L-ILP**；用户仅抽检 T3 uncertain 或 **`ILP-xx 有问题`** 返工（[`react_interaction_inventory_protocol.md`](references/ui-parity/react_interaction_inventory_protocol.md)）。
12. **RNR（CPG-L）** — Layout 菜单 `router-link :to="{ name }"` 时，foundation 批须在 router **注册 RNR 全集**（未迁页 → stub）；P1 批 **替换** stub；**禁止**「P2-tail 再写路由」导致展开菜单 `No match for`（[`runnable_navigation_triangle.md`](references/orchestrator/runnable_navigation_triangle.md)）。
13. **DSST（双源样式真值）** — React 样式 = **显式 utility** + **`@layer base` 隐式继承** + **UA 语义默认**（如裸 `<th>` bold）+ **lucide 原语栈**；**禁止**只扫 className 后用 EP 14px/实心图标作 Vue 默认；`typography-page-ok` 须 **DSST 节点矩阵**（[`dual_source_style_truth.md`](references/shared/dual_source_style_truth.md)）。
14. **SSS（间距壳层体系）** — 页壳/侧栏 spacing 须 **analyze token 表 → init 全局 `page-layout.css`**；垂直节奏 = **padding + margin + line-height**；**禁止**各页 scoped 重复 `.page-wrap`；**禁止**无框高对账标 `spacing-page-ok`（[`spacing_shell_system.md`](references/shared/spacing_shell_system.md)）。

### 返工根因速查（Agent 自检）

| 根因 | Skill 对策 |
|------|------------|
| Layout 菜单 name 超前于 router | **CPG-L RNR**；foundation 批 stub 注册全集；dev 展开菜单自检 |
| 异构 UI 栈无同构映射 | CPG-J TDF-PRE/POST；书面 DOM 族选型 |
| 批次按页切、深路径被 stub | CPG-K IST 清单 + 冒烟表 |
| `build` 替代目视 parity | `ist-ok` / `tdf-ok` 硬门禁 |
| LLM 有损压缩子组件 | 禁止 RelationModal 内第二套简化详情；行数/列数对账 |
| 带债前进 | `blockingDebt` + 用户反馈即 `rework` |
| 分册当必改清单 / 跨族套 PGN | **SFO + PFG**；PGN 仅族 B |
| ui-parity 一轮多页抛光 | **OPS 单页一包**；TDF 债页先 F 层 |
| 产物勾选 ≠ 用户可感知 parity | GCC 实测 + dev 冒烟；无 check:parity 禁 AUTOPARITY 纸面 ✅ |
| 主表像、弹窗内表不像 | **HFSS / IST-PFG**；Modal 源单独 TDF |
| 主表通过即标整页 ✅ | **RIP** 禁止；须 **AV-ILP** 全绿或用户全量确认 |
| 无证据即标 ILP ☑ | **RIP-5**；须 `ilp-verify-report` 迹线 |
| Modal 表单字段缩水 / 行数暴减 | **RIP-6 / T1-form**；LOC≥25%、字段对账表；convert IST-POST + ui-parity AV-ILP |
| 输入 14px、按钮 400、EP 实心图标、阴影偏重 | **DSST**；Read `@layer base`；无 text-sm → 16px/500；lucide 非 EP 同名；见 [`dual_source_style_truth.md`](references/shared/dual_source_style_truth.md) |
| 侧栏/页头留白宽↔紧反复调 | **SSS**；analyze `SPACING_TOKEN_MAP`；init `page-layout.css`；先 margin/lh 再 padding；见 [`spacing_shell_system.md`](references/shared/spacing_shell_system.md) |
| 全站表头不加黑、与表体同细 | **DSST-7 / TDF §2.2**；裸 `<th>` → UA **700**；init `data-table.css`；禁止 scoped `font-weight:400` |
| ui-parity 用户不知要不要回复 | **UPG**；首屏 **👤 本轮你需要做什么** + `UI_PARITY_PAGE_QUEUE.md`；见 [`ui_parity_user_guide.md`](references/ui-parity/ui_parity_user_guide.md) |

---

## 包目录结构

```text
react-to-vue3/
├── SKILL.md · README.md · VERSION.md
├── phases/              # 00～07 阶段手册（上表）
├── references/          # spec、RST、CPG、L4 等（v2.1 合并后 ~60 篇）
├── hooks/               # 可选严格模式（默认不装）
├── scripts/pipeline/    # ksp-flow-cli（start/resume/…）、migration-flow
├── runtime/             # start 生成的阅读导航
├── docs/ADOPTION.md     # 拷贝到其他项目
└── legacy-aliases/
```

| 目录 | 用途 |
|------|------|
| `phases/` | 当前阶段怎么干（**强制读**） |
| `references/` | 专题细则（**按需读**） |
| `scripts/` | Agent 按需调用的工具与编排壳 |

---

## 可选：Cursor Hook（严格模式）

默认 **不安装** 也能完整迁移。若需「未读当前 `phases/0N` 就禁止改目标 `src`」：

```bash
node .cursor/skills/react-to-vue3/hooks/install-cursor-hooks.mjs
```

在使用方仓库根生成 `.cursor/hooks.json`（逻辑仍在 Skill 包 `hooks/`）。说明：[`hooks/README.md`](hooks/README.md) · 复用：[`docs/ADOPTION.md`](docs/ADOPTION.md)。

---

## 对话与门禁（P0）

> 模板索引：[`references/shared/agent_boot_protocol.md`](references/shared/agent_boot_protocol.md)

### Agent 何时出模板

阶段切换、分批 convert plan/batch、ui-parity 阶段闭合（非 AUTOPARITY 单页自动推进）、verify 终验。

须含：**结论**、**报告路径**、**阻断项**；用户确认后 Agent 执行 `confirm-gate`（用户无感）。

### 门禁回复模板

```markdown
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 {阶段名称} — 验证摘要
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- 结论：{通过 / 未通过}
- 报告：{reportPath}
- 阻断项：（若有则列出，否则写「无」）

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⏸️ 请确认是否进入下一阶段（{phase} → {next}）

- 回复 **「确认」** / **「继续下一阶段」** → 我将继续推进
- 回复 **「再看看」** / **「有问题：…」** → 留在当前阶段
- 回复 **「重做 …」** → 在当前阶段返工

📌 **防失忆**：本对话请保持 @ `react-to-vue3`；新对话请再 @ 并附目标路径或当前阶段。
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**分批 convert**：[`convert_batch_workflow.md`](references/orchestrator/convert_batch_workflow.md)  
**ui-parity**：[`ui_parity_user_guide.md`](references/ui-parity/ui_parity_user_guide.md)（**用户向**）· [`automated_parity_gate.md`](references/orchestrator/automated_parity_gate.md) · OPS：[`ops_page_gate_template.md`](references/orchestrator/ops_page_gate_template.md)  
**verify**：[`human_gate.md`](references/verify/human_gate.md)

---

## 更多文档

| 内容 | 路径 |
|------|------|
| Agent 开跑细则 | [`agent_boot_protocol.md`](references/shared/agent_boot_protocol.md) |
| 阶段清单 machine-readable | [`phase-manifest.json`](references/shared/phase-manifest.json) |
| 版本 | [`VERSION.md`](VERSION.md) |
| 在其他项目安装 | [`docs/ADOPTION.md`](docs/ADOPTION.md) |
