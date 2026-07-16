# UI Parity Baseline（基线提取与模板）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [ui_baseline.md]

# UI Parity 前置提取与 C0 合并规程（v3.8 · 像素上游）

> **禁止偷懒**：[`analyze_execution_constraints.md`](analyze_execution_constraints.md) LAZY-1/2/3/7 — C0 不得交付薄 BASELINE。

> **用途**：阶段 B `page-notes` → 阶段 C0 **内联合并**进 `UI_PARITY_BASELINE.md`（主文件，非摘要外链版）。  
> **版式**：**必遵** [`templates.md`](templates.md)（Part A/B/C）。  
> **下游**：convert（CPG-H/I、`{TaskId}-tcp-spp.md`）、ui-parity（L4 框体 id）。

---

## 0. v3.7 核心变更（相对 v3.5/v3.6）

| v3.6 问题 | v3.7 要求 |
|-----------|-----------|
| high 页在 BASELINE 仅 4～10 行 +「详见 page-notes」 | high 页 **内联** template Part B 全部子节（**≥80 行/页**） |
| 合并 = 粘贴 §4～§6 三张表 | 合并 = **十节结构**（结构栈、尺寸、语义色、MOP、勾连表） |
| 与脚本 3600 行二选一 | **保留**脚本 token 附录于 §B.10，**不替代**语义主表 |
| 另存 `UI_PARITY_BASELINE_V36.md` | **禁止**作唯一执行源；须回写 **`UI_PARITY_BASELINE.md`** |

---

## 1. 全局节（Part A · 强制 · 先于逐页）

**禁止** 在存在 `tailwind-theme.css` 时写「未扫描到全局 CSS」。

### 1.1 必打开文件

| 优先级 | 路径启发 | 摘录内容 |
|--------|----------|----------|
| P0 | `**/tailwind-theme.css` | `--font-sans` **完整字符串**、`--text-*`、`--leading-*`、色板 |
| P0 | `index.css` / `globals.css` | `body`、`@layer base` |
| P1 | `package.json` | tailwind 版本 |

模板：[`global_theme_extract_template.md`](global_theme_extract_template.md) → 扩展为 Part A（≥60 行）。

### 1.2 全局 → 任务归属（P0）

| 项 | analyze 必须写入 |
|----|------------------|
| 全局样式迁移 | **`migrate-task-approved`**：`T-FOUNDATION-STYLE` |
| **suggestedBatchTier** | **`P2-layout`**，**禁止** 仅 `assemble` |
| 风险 | 仅 assemble → `UI_PARITY_RISKS` 🔴 |

---

## 2. C0 合并算法（B → BASELINE 主文件）

对每个 `page-notes/{PageKey}.md`：

```
1. 在 UI_PARITY_BASELINE.md 定位该页章节（PageKey 或 route）
2. 删除该页内脚本占位：「未检测到」「待补充」「无 CSS 变量」（仅本页范围）
3. 按 templates.md Part B 写入 **完整十节**（禁止跳过 B.4/B.5/B.7）
4. 从 page-notes 映射：
   - §2 → B.1 结构栈
   - §4 → B.2 排版（**语义表**，补全 8 列）
   - §5 → B.3 间距（SPP 层）
   - §6 → B.6 关键框体（加框体 id 列）
   - §3 → B.8 弹窗/Tab/工具栏
5. 从精读补充 B.4 尺寸/LCP、B.5 语义色、B.7 图表（page-notes 无则回读 Section 源）
6. 填写 B.9 勾连表
7. （可选）脚本 AST 表移至 B.10 附录，标题标注「仅供参考」
8. page-notes §7 勾选「已写入 BASELINE 本页 **全文**」
```

### 2.1 禁止的「合并」方式

| ❌ | ✅ |
|----|-----|
| `详见 page-notes/GlobalDashboard.md` | 把 page-notes 表 **复制进** BASELINE |
| 仅列 L1 gap + 页标题 3 行 | high 页满足 §B.2～B.6 行数底线 |
| 新建 `*_V36.md` 且不更新主文件 | **更新** `UI_PARITY_BASELINE.md` |
| 删掉脚本全文且新文 <1000 行 | 按页替换空块，总行数 ≥ 门禁 |

---

## 3. 行数与质量底线（阶段 D · 与 template Part C 一致）

| parityLevelTarget | 页节总行数 | B.2 排版 | B.3 间距 | B.6 框体 | B.4 尺寸 |
|-------------------|------------|----------|----------|----------|----------|
| **high** | **≥80** | **≥12** 语义行 | **≥6** | **≥6** | **≥4** |
| **medium** | **≥45** | **≥8** | **≥5** | **≥3** | **≥2** |
| low | **≥20** | **≥3** | **≥3** | 可选 | 可选 |

**全文**：`≥ max(manifest.baselineLineCount×90%, 1000)`；合并后通常 **≥1200**（11 页级项目）。

---

## 4. 排版表列定义（语义主表 · TCP）

| 列 | 说明 |
|----|------|
| 节点/区块 | 与 convert TCP、ui-parity L4 同名（PageHeader、StatsCard.value…） |
| React 证据 | class 或「继承 base」 |
| 继承? | 无 `text-*` 时 **必填**「是」 |
| font-size / line-height | rem + px；**两列都填** |
| font-weight / 字栈 | 金额/统计块若特殊须写 |
| 源:行号 | B 阶段证据 |

**Tailwind scale**：见 v3.5 表；`text-[14px]` 原样记录。

---

## 5. 间距表（SPP）

| 层 | 必摘录 | 默认 px |
|----|--------|---------|
| L1 | 根 `gap-*` | gap-6=24 |
| L2 | section `grid gap-*` | |
| L3 | `p-*`、Card | p-6=24 |
| L4 | `space-y-*`、工具栏 `gap-*` | |

---

## 6. UI_PARITY_TASKS 同步

每页 L3/L4 **引用 BASELINE 框体 id 或 §节号**：

```markdown
- [ ] L4：`page-title`（GlobalDashboard §B.6 #2）→ font-size 24px, line-height 与 leading-2xl 一致
```

**禁止**「目视对齐」且无 §B.6 框体 id。

---

## 7. UI_PARITY_RISKS 阻断

| 条件 | 级别 |
|------|------|
| high 页节 <80 行或 B.2<12 行 | 🔴 BL-1 |
| 全局 `--font-sans` 未内联完整栈 | 🔴 |
| high 页排版唯一内容为「未检测到」 | 🔴 |
| 仅 assemble 承担 foundation | 🔴 |
| BASELINE 主文件未更新、仅存在 `*_V36.md` | 🔴 BL-6 |

---

## 8. 反模式汇总

| ID | 反模式 |
|----|--------|
| UIP-1 | 保留脚本「未检测到」作为 high 页终稿 |
| UIP-2 | 全局变量表空 |
| UIP-3 | 无「继承 base」行 |
| UIP-4 | 间距只写 padding 无 L1 gap |
| UIP-5 | TASKS 与 BASELINE token 不一致 |
| UIP-6 | foundation 仅 assemble |
| **BL-1** | high 页 BASELINE 摘要化（v3.7） |
| **BL-2** | `--font-sans` 外链不写全文（v3.7） |
| **BL-6** | 执行源与主文件名不一致（v3.7） |

---

## 9. 交叉引用

| 文档 | 关系 |
|------|------|
| [`page_reading_notes_template.md`](page_reading_notes_template.md) | B 产出须能 **无损填满** B.2～B.6 |
| [`stage_b_source_reading.md`](stage_b_source_reading.md) | B4～B6 行数与 template 对齐 |
| [`README.md`](README.md) §7 | 文档规格 |
| [`analyze_quality_gate.md`](analyze_quality_gate.md) §5 | D 门禁 |

---

## [interaction_analysis_merge.md]

# INTERACTION 合并规程（v3.8 · C0c）

> **禁止偷懒**：[`analyze_execution_constraints.md`](analyze_execution_constraints.md) LAZY-4/6/10 — 不得跳过 C0c 或用 161 行摘要代替九维终稿。

> **用途**：阶段 B `page-notes` §3 → 阶段 **C0c** 合并进 **`INTERACTION_ANALYSIS.md` 主文件**（业务页 §2.x）。  
> **版式**：[`interaction_analysis_page_template.md`](interaction_analysis_page_template.md)  
> **与 UI C0 并列**：UI 合并不得替代本规程；analyze 门禁 **两项都查**。

---

## 0. 为何常被漏做

| 现象 | 原因 |
|------|------|
| 用户以为「没有交互文档」 | v3.6 重分析只做了 C0 UI，**未执行 workflow 步骤 5（INTERACTION）** |
| 目录里只有 `INTERACTION_ANALYSIS.md` | 脚本 **2026-05-21** 旧稿（58 文件、Section 拆碎、大量「无显著交互」） |
| `ANALYZE_*_SUMMARY` 未列出 | 执行清单遗漏，**非** skill 未要求 |

**v3.7 硬门禁**：`PAGE_READING_LEDGER` 全 done 后，**必须**完成 C0c，再写 `validation-report-analyze`。

---

## 1. 合并范围

| 写入 §2 | 不写入 §2（保留脚本附录或忽略） |
|---------|--------------------------------|
| `migrate-task-approved` 中 **page / layout** 业务单元 | `components/ui/*`、`*Section` 独立节（除非无父页） |
| PageKey：Layout + 11 业务页 | `app`、`index`、`ExamplePage` |

**禁止**：另存 `INTERACTION_*_V36.md` 作**唯一**执行源；须更新 **`INTERACTION_ANALYSIS.md`**（可在文首加 v3.7 业务页索引块）。

---

## 2. C0c 算法（逐 PageKey）

```
1. 读 page-notes/{PageKey}.md §3（交互摘录）
2. 在 INTERACTION_ANALYSIS.md 定位或新建 ## 2.x {PageKey}
3. 删除/替换该节「(无显著交互路径)」若 §3 有 state/Dialog/onClick
4. 按 interaction_analysis_page_template 填九维
5. 关键路径、弹窗、handler 须附 源文件:行号（回读 React 补全）
6. 更新 §1.4 弹窗总表（全项目一行不漏）
7. page-notes §9 勾选「已写入 INTERACTION §2.x 全文」
```

### 九维行数底线

| parityLevelTarget | 关键路径 | 事件表 | 状态机/弹窗 | 其余维度 |
|-------------------|----------|--------|-------------|----------|
| **high** | **≥2** 条，含行号 | **≥4** 行 | 有 Dialog/Tab 则**必填** | 无则写「无」，不可整节省略 |
| **medium** | **≥1** 条 | **≥2** 行 | 有则填 | 表单/导航二选一必填 |
| low | **≥1** 条或「仅展示」 | 可选 | 可选 | — |

---

## 3. §1 全局（先于 §2）

| 节 | 要求 |
|----|------|
| **§1.3** | 跨页：`globalRole` / localStorage / 共享 API（Layout、dashboard 双角色） |
| **§1.4** | 弹窗总表：宿主页、触发文案、state 变量、Vue 目标、**源:行号** |

与 `migrate-task-approved`「子组件与弹窗清单」**100% 一致**。

---

## 4. 与存量脚本稿关系

- **保留**脚本 §1.1/§1.2 统计（可标注「含噪声，仅供参考」）  
- **替换**业务页 §2 中「无显著交互」终稿  
- **不删除**未审定的 Section 节（避免 manifest 行数误杀）；在文首增加 **「业务页索引（v3.7 执行）」** 指向新 §2 节号  

---

## 5. 阻断规则（analyze 不通过）

| 条件 | 级别 |
|------|------|
| high 业务页 §2 仍为「无显著交互」且存在 Dialog/useState | 🔴 INT-1 |
| §1.4 与 approved 弹窗表不一致 | 🔴 |
| 未更新主文件、仅口头/page-notes | 🔴 INT-2 |
| C0 UI 做了但 C0c 未做 | 🔴 INT-3 |

---

## 6. 反模式

| ID | 反模式 |
|----|--------|
| INT-1 | TenantList 有 Modal 却写无交互 |
| INT-2 | 只更新 SUMMARY 不写 INTERACTION |
| INT-3 | §2 按 Section 文件拆分且无父页聚合 |
| INT-4 | 组件通信表 15 行重复 `props: className` 当作终稿 |

