# Analyze 执行硬约束 — 禁止偷懒（P0 · v3.8）

> **优先级**：与本阶段所有规程冲突时，**以本文件为准**。  
> **适用**：智能体执行 analyze（含「从 0 重跑」「只补 UI」「只补交互」等 **任何子集**）。  
> **目标**：**文件存在 ≠ 阶段完成**；不得用摘要、清单、口头结论代替可执行的 migrate/convert/ui-parity 真值。

---

## 1. 核心原则（必须遵守）

| # | 原则 |
|---|------|
| P1 | **深度优先于速度**：宁可分多轮做完，不得一轮「凑文件数」交差。 |
| P2 | **内联优先于外链**：high 页真值写在 **主文件**（`UI_PARITY_BASELINE.md`、`INTERACTION_ANALYSIS.md`），禁止「详见 page-notes」作为排版/间距/交互的**唯一**内容。 |
| P3 | **实测优先于勾选**：`validation-report-analyze.md` 的 ✅ 须附带**当前磁盘行数**与底线对比，禁止未读文件就标 PASS。 |
| P4 | **React 优先于记忆**：摘录必须来自**本次**打开的源文件 + `源:行号`；禁止照搬旧 analyze、对话摘要或脚本「未检测到」占位。 |
| P5 | **未完成必须明示**：若上下文不足，**停止并列出未完成清单**，禁止交付明显低于底线的终稿并宣称 analyze 完成。 |

---

## 2. 禁止的偷懒行为（LAZY · 命中即 analyze 不通过）

| ID | 偷懒行为 | 正确做法 |
|----|----------|----------|
| **LAZY-1** | `UI_PARITY_BASELINE.md` 全文 **< max(manifest×90%, 1000)** 行，或 high 页节 **<80** 行 | 按 [`templates.md`](templates.md) Part B **十节内联**扩写 |
| **LAZY-2** | high 页仅 3～10 行 bullet（「gap-6；text-2xl」）代替排版/间距表 | B.2 **≥12** 语义行、B.3 **≥6** SPP 行、B.6 **≥6** 框体 id |
| **LAZY-3** | 只新建/更新 `page-notes`，未合并进 **主文件** BASELINE/INTERACTION | 完成 C0 + C0c 合并；page-notes 是底稿不是交付物 |
| **LAZY-4** | 只做 C0 UI，跳过 **C0c** `INTERACTION` 业务 §2 九维 | 并列必做；§1.4 弹窗表与 approved 一致 |
| **LAZY-5** | 保留脚本旧稿 `UI_PARITY_TASKS/RISKS`、`validation-report` 不随本次 BASELINE 重写 | 阶段 C0b + D **按本次真值**更新三件套 |
| **LAZY-6** | `INTERACTION` 业务页仍写「(无显著交互路径)」但源有 Dialog/useState/onClick | 回读 React，写状态机 + 关键路径 + 行号 |
| **LAZY-7** | 删除 `*_V36.md` 或脚本长文后，用 **<200 行** 摘要替代 | 按页替换空块并**扩写**；总行数不得低于 §1 底线 |
| **LAZY-8** | `PAGE_READING_LEDGER` 全 done，但 `page-notes` §4 空表或仅「见上文」 | 台账 done **仅当** 对应 page-notes 已达 §4/§5 行数底线 |
| **LAZY-9** | 用 Python/脚本**生成假表**（无行号、节点名复制粘贴）未核对源文件 | 生成后须 spot-check ≥2 个 high 页 against 源文件 |
| **LAZY-10** | 在回复用户时说「analyze 已完成/门禁 PASS」但未附 **行数自检表** | 必须给出 §4 度量表（见下） |

---

## 3. 最低质量度量（阶段 D 必测 · 不得省略）

智能体在宣称完成前，**必须**在 `validation-report-analyze.md` 填写（或附录）下表，**实测** `wc -l` / 编辑器行数：

| 文件 | 硬性底线 | 实测行数 | 结果 |
|------|----------|----------|------|
| `UI_PARITY_BASELINE.md` | ≥ max(manifest UI 基线×0.9, **1000**) | _____ | ☐ |
| `INTERACTION_ANALYSIS.md` | ≥ max(manifest×0.9, **400**) 且含业务 §2 九维 | _____ | ☐ |
| `page-notes`（每个 **high** 页） | §4 ≥12 行、§5 ≥6 行 | 逐页 ☐ | ☐ |
| `migrate-task-approved.md` | 25–40 条 + T-FOUNDATION-STYLE | _____ 条 | ☐ |
| `UI_PARITY_TASKS.md` | 每条 L3/L4 引用 BASELINE **框体 id 或 §B.x** | 抽检 ☐ | ☐ |

**任一项实测不达标 → 不得标 PASS，不得请用户确认 analyze。**

### high 页 UI 节快速判定

对 `parityLevelTarget=high` 的每个 PageKey，在 `UI_PARITY_BASELINE.md` 中：

- 存在 `## {PageKey}` 节；
- 含 **B.1～B.9** 标题（或等价十节）；
- 该节有效行数 **≥80**（不计 `---` 与空行）。

不满足 → **LAZY-1 或 LAZY-2**。

---

## 4. 大范围重跑时的分批规则（禁止用分批当借口停半成品）

允许分批，但**每批须达到可独立门禁的子集**，且末批必须收敛：

| 批次 | 范围 | 本批出口 |
|------|------|----------|
| 批 1 | `_GLOBAL_THEME` + Layout + 2 个 high 页 | 4 份 page-notes 达标 + BASELINE 中 4 节 **≥80 行/节** + INTERACTION §2 对应 4 节 |
| 批 2 | 其余 high 页 | 同上 |
| 批 3 | medium/low + TASKS/RISKS/validation/README | 全文行数表达标 |

**禁止**：批 1 写完 200 行 BASELINE 就对用户说「后续再补」并标记完成。  
**允许**：批 1 结束后明确回复「未完成：Tenants/HomeDashboard…；BASELINE 当前 ___ 行，距 1000 差 ___」。

---

## 5. 与脚本稿的关系（禁止误删偷懒）

| 动作 | 允许 | 禁止 |
|------|------|------|
| 脚本 `UI_PARITY` 3600 行 | 按页**替换**「未检测到」块，保留未改节作附录 | 整文件删除后只留 200 行摘要 |
| 脚本 `INTERACTION` 2000 行 | 替换业务页 §2 九维；Section 碎节可保留标注噪声 | 161 行业务摘要冒充终稿 |
| `migrate-task.md` 全量 | 保留 + 文首链 approved | Write 覆盖为 30 条 |

---

## 6. 智能体自检话术（完成前必写进 validation-report）

```markdown
## 禁止偷懒度量（v3.8 必填）

| 检查 | 底线 | 实测 | PASS |
|------|------|------|------|
| UI_PARITY_BASELINE 全文行数 | ≥1000 | | |
| high 页节数 × 每节≥80 行 | 见 LEDGER | | |
| INTERACTION 业务 §2 无「无显著交互」终稿 | 是 | | |
| C0 + C0c 均已合并主文件 | 是 | | |
| TASKS 引用框体 id | 抽检 | | |

**结论**：通过 / 不通过（不通过须列 LAZY-id 与补做顺序）
```

---

## 7. 交叉引用

| 文档 | 关系 |
|------|------|
| [`README.md`](README.md) | 阶段出口须满足本文件 §3 |
| [`analyze_quality_gate.md`](analyze_quality_gate.md) | §0 前须读 §LAZY |
| [`ui_baseline.md`](ui_baseline.md) | BL-* 与本文件 LAZY-* 同时满足 |
| [`interaction_analysis_merge.md`](interaction_analysis_merge.md) | INT-* + LAZY-4/6 |
| [`README.md`](README.md) | 产物底线 |
