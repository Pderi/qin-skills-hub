# Orchestrator Report Templates（阶段报告模板合集）

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [report_templates.md]

# validation-report-convert.md — 阶段 3 闭合报告模板

> **路径**：`{targetPath}/proj-context/convert/validation-report-convert.md`  
> **生成时机**：全部 batch `passed` 且 `phase3Status=closed` 后，向用户展示并走总控门禁前**必须**按本模板填写。  
> **禁止措辞**（出现任一则视为**报告不合格**，不得进 ui-parity）：`字号全部移交 ui-parity`、`视觉移交阶段 4`、`仅 structure-ok` 作为像素结论。

---

## 1. 结论

| 项 | 值 |
|----|-----|
| 阶段 | convert（阶段 3） |
| 结论 | 通过 / 未通过 |
| planRef | CONVERT_BATCH_PLAN.md |
| progressRef | CONVERT_BATCH_PROGRESS.md |
| 阻断项 | （无则写「无」） |

---

## 2. TCP foundation（CPG-H · 阻断）

| 检查项 | 状态 | 留痕路径 |
|--------|------|----------|
| `--ksp-font-sans` 对齐 React `--font-sans` | ✅ / ❌ | `convert-notes/T-FOUNDATION-parity.md` 或等价 |
| `css-vars` 含 `--text-*` / `--leading-*` | ✅ / ❌ | |
| `main.ts` 样式导入顺序正确 | ✅ / ❌ | |
| foundation 批 `fidelityOverall` 含 `typography-base-ok` + `spacing-base-ok` | ✅ / ❌ | CONVERT_BATCH_PROGRESS 表 |

---

## 3. 分批像素摘要（每批一行）

| batchId | tier | fidelityOverall（须符合 workflow 枚举） | tcp-spp 留痕 | ist-inventory | 用户确认 |
|---------|------|----------------------------------------|--------------|---------------|----------|
| batch-01-foundation | P2-layout | | T-FOUNDATION-parity.md | — | |
| batch-XX-page-* | P1 | typography-page-ok + spacing-page-ok + structure-ok + **ist-ok** + **tdf-ok** | `{TaskId}-tcp-spp.md` | `{batchId}-ist-inventory.md` | |

**规则**：任一 P1 批若仅 `structure-ok` / `shell-ok`、缺 `ist-ok` 或 `tdf-ok`、或无 IST 清单 → 本报告 **未通过**。

---

## 4. CPG A～K 闭合声明

- [ ] 全部 batch 已执行 CPG-PRE / CPG-POST（见 [`convert_parity_gates.md`](../../references/convert/convert_parity_gates.md)）
- [ ] H/I 未以「移交 ui-parity」代替本阶段闭合
- [ ] 全部 P1 页批 IST-POST 通过（`convert-notes/{batchId}-ist-inventory.md`）
- [ ] progress 无未闭合 `blockingDebt`（或用户书面豁免）

---

## 5. 像素债务登记表

**路径**：`proj-context/convert/PIXEL_DEBT_TO_STAGE4.md`

| 要求 | 状态 |
|------|------|
| 文件存在 | ✅ |
| **TCP / SPP 项为空**（或仅有用户书面豁免行） | ✅ / ❌ |

**禁止**：将「全站字号」「gap 节奏」「font-family」写入债务表推给阶段 4。

---

## 6. 构建与乱码

| 检查 | 状态 |
|------|------|
| `npm run build` | |
| views/components 乱码扫描 | |

---

## 7. 建议下一步

- 通过且用户确认 → **ui-parity（阶段 4）**；前置：本报告无禁止措辞、`PIXEL_DEBT` 合规。
- 未通过 → 列出需返工的 `batchId`、`convert-notes/*-tcp-spp.md` 与 `*-ist-inventory.md`。

---

## [report_templates.md]

# PIXEL_DEBT_TO_STAGE4.md — 像素债务登记（阶段 3 闭合）

> **路径**：`{targetPath}/proj-context/convert/PIXEL_DEBT_TO_STAGE4.md`  
> **默认**：无债务行（仅保留表头说明）即 **通过**。  
> **禁止**：将 TCP、SPP、全站 `font-family`、`gap` 节奏整体推给 ui-parity。

---

## 允许登记的行（示例）

| 项 | 原因 | 豁免 |
|----|------|------|
| 原生 `<select>` vs EP 形态差 | 组件形态不可 1:1 | 用户书面 ⏸ |
| 某图表 tooltip 动画 | 非 TCP/SPP | 阶段 4 CEP |

---

## 债务表（无则留空表或写「无」）

| page/task | 类型 TCP/SPP/LCP/其他 | 描述 | 责任阶段 | 用户确认 |
|-----------|----------------------|------|----------|----------|
| | | | | |

**闭合检查**：上表 **无** TCP/SPP 行 → 可进 ui-parity。

---

## [migration_summary_template.md]

# React→Vue3 迁移总结

> 交付时间: {ISO8601}  
> Skill: react-to-vue3 **{skillVersion}**  
> 状态: **已闭合**（{confirmedAt} 用户确认）

## 项目信息

| 项 | 路径 |
|----|------|
| React 源 | `{sourcePath}` |
| Vue 目标 | `{targetPath}` |

## 九阶段闭合

| # | 阶段 | 报告 | 用户确认 |
|---|------|------|----------|
| 1 | init | `init/validation-report-init.md` | ✅ |
| … | … | … | … |
| 9 | deliver | 本文件 | ✅ |

## 迁移范围

（页面路由表、convert 批次数、ui-parity PageKey 列表）

## 验证结果

| 检查 | 结果 |
|------|------|
| `npm run type-check` | |
| `npm run build` | |
| `npm run dev` 冒烟（verify 建议） | |

## 已知遗留（非阻断）

| ID | 描述 | 文档 |
|----|------|------|
| DEBT-01 | | `fix/manual-fix-list.md` |

## 产物索引

- `proj-context/migration-summary.md`
- `proj-context/.migration-state.json`（含 `migrationClosedAt`）
- `proj-context/ui-parity/PAGE_PARITY_REGISTRY.json`

## 结论

（1～2 句）

