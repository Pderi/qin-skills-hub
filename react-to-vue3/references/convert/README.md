# Convert 分册库（`references/convert/`）

> **P0 · 写码前必读**  
> 本目录下的分册 **不是可选参考、不是 ui-parity 的附录**，而是 Stage 3（convert）的 **操作规程与返工教训汇编**。  
> **禁止** 在未阅读适用分册的情况下写任何 `.vue` / `.less` / 路由增量；**禁止** 以「先搭骨架、阶段 4 再对齐」「build 过了就行」跳过阅读。

**阶段入口索引**：[`phases/03-convert.md`](../../phases/03-convert.md) §「Convert 分册库」  
**分批流程**：[`references/orchestrator/convert_batch_workflow.md`](../orchestrator/convert_batch_workflow.md) §5  
**总门禁**：[`convert_parity_gates.md`](convert_parity_gates.md)（CPG-A～K）

---

## 1. 为什么「一直要写码前读」

| 误区 | 事实 |
|------|------|
| 「分册太长，凭经验写 Vue」 | 返工主因是 **未读分册 + 未读 React 全文**（套他页配色、保留无 Tailwind 的 utility、侧栏滚动归属错误等） |
| 「convert 只管能跑，像素给 ui-parity」 | **功能、接线、色令牌、壳层、表格 DOM 族** 必须在 convert 闭合；ui-parity **不能** 补救 CPG 根因 |
| 「只读 CPG 总册就够」 | CPG 是 **索引**；命中特征时必须 **Read 对应分册全文**（或该分册规定的强制章节） |
| 「脚本/模型会替我读」 | 脚本只做 AST、路径校验、build；**理解语义与对照 React 是 Agent 职责** |

**纪律（每个 task）**：

```text
读 migrate-task + 矩阵 → Read React sourceFile 全文
    → 按下方「分册必读表」Read 适用分册（写 template 之前）
    → 填 CPG-PRE → 手写 Vue → CPG-POST → build/dev
```

---

## 2. 三层必读（不可跳层）

| 层级 | 时机 | 必读分册 |
|------|------|----------|
| **L1 阶段** | `currentPhase=convert` 后、**第一批计划确认前** | 本 **README**；[`convert_parity_gates.md`](convert_parity_gates.md)；[`ksp_path_mapping.md`](ksp_path_mapping.md)；[`../orchestrator/convert_batch_workflow.md`](../orchestrator/convert_batch_workflow.md)（以上四份在 `phase-manifest` **`blockingReads`**，`start` 导航 ⬜/✅；Read 后自动 ack） |
| **L2 每批** | `currentBatchId` 开写 **第一个** `.vue` 之前 | 再读 **CPG** 批前/批后清单；按本批 tier 读 **L3 批级** 行（layout / P1 页 / P0 公共件） |
| **L3 每 task** | **2.1 读完 React 全文之后、写 template 之前** | 按 §3「分册必读表」中 **触发条件** Read；无触发条件的 task 仍须完成 **CPG-PRE 全勾** |

**L3 硬规则**：源文件一旦出现下表「触发条件」对应特征，**必须 Read 该行分册**（不得凭记忆、不得只读 CPG 表格摘要）。多个特征命中 → **全部** Read。

---

## 3. 分册必读表（全目录 · 均重要）

路径均相对于 `references/convert/`（Skill 包内）。

| 分册 | 重要性 | 触发条件（命中则写码前必读） | 跳过时的典型后果 |
|------|:------:|------------------------------|------------------|
| [`convert_parity_gates.md`](convert_parity_gates.md) | **P0 总册** | **每批、每 task** | 批前/批后漏项；build 误当通过 |
| [`ksp_path_mapping.md`](ksp_path_mapping.md) | **P0** | **每个 task**（步骤 2.0 路径门禁） | 落盘 `src/app/**`、扁平 views；assemble 无法救 |
| [`conversion_rules.md`](conversion_rules.md) | **P0** | 含 Ant Design / Redux / React Router / 复杂 Props·Hooks 映射时 | 组件库替换错、store 未迁、v-model 漏接 |
| [`semantic_color_convert.md`](semantic_color_convert.md) | **P0** | 含 `Badge`/`productConfig`/业务色、`--primary`、禁止 `el-tag type` 猜色 | 发紫、产品线色全错、套他页 `productLineMap` |
| [`icon_library_convert.md`](icon_library_convert.md) | **P0** | 源含 `lucide-react` 或操作列图标 | `Eye`→`View` 等异形；按钮像没图标 |
| [`convert_layout_shell_checklist.md`](convert_layout_shell_checklist.md) | **P0** | **P2-layout / foundation 批**；或改 `layout`/`Sidebar` | 侧栏样式差、双壳、hover 花屏、菜单不可点、`No match for` |
| [`../orchestrator/runnable_navigation_triangle.md`](../orchestrator/runnable_navigation_triangle.md) | **P0** | **foundation 批**（RNR stub）；**每个 P1 页批**（替换 stub） | 展开菜单抛错；主区空白 |
| [`scroll_containment_parity.md`](scroll_containment_parity.md) | **P0** | Layout 批；或 React 源 `Sidebar`/`fixed`/`h-svh` | 滚动时侧栏跟着动 |
| [`convert_business_page_styles.md`](convert_business_page_styles.md) | **P0** | **每个 P1 页面 task**；foundation 批读 **§9** | 整页竖排；弹窗 utility 残留「点新增没表单」 |
| [`page_patterns.md`](page_patterns.md) | **P0** | Tabs/StatCard/图表壳等页面模式（§合并分册） | Tab/指标/图表布局错 |
| [`convert_parity_gates.md`](convert_parity_gates.md) | **P0** | **P1 页批后留痕**（§TCP/SPP 模板）；foundation → `T-FOUNDATION-parity.md` | 仅 `structure-ok` 误批过 |
| [`../shared/react_source_strict_truth.md`](../shared/react_source_strict_truth.md) | **P0** | **每个 task** | 未读源就写、跨页套映射 |
| [`../shared/dual_source_style_truth.md`](../shared/dual_source_style_truth.md) | **P0** | **每个 P1 页面 task**；含 native input/button/select | 输入 14px、按钮 400、忽略 `@layer base`；纸面 typography-page-ok |
| [`../shared/spacing_shell_system.md`](../shared/spacing_shell_system.md) | **P0** | **foundation 批**；**每个 P1 页面 task**；React 含 `p-6`/`py-5` 页壳 | 各页 scoped 重复页壳；宽↔紧摆动；纸面 spacing-page-ok |
| [`interaction_subtree_parity.md`](interaction_subtree_parity.md) | **P0** | **每个 P1 页批**；含 IST 清单模板 + 深路径 | 主表 done、关联/详情 stub |

**ui-parity 联动（convert 仍须读）**：CPG 引用的表格 DOM、动效、间距等若在 `references/ui-parity/`，在 CPG-PRE 勾选时 **一并 Read**（例如 `table_dom_family_parity.md`、`global_shell_parity.md`），规则见 [`convert_parity_gates.md`](convert_parity_gates.md)。

---

## 4. 按批次类型：最低阅读包

在 §3 的 **L3 按特征必读** 之外，每批开写前至少完成：

| 批次 tier | 批级最低阅读包（本目录） |
|-----------|--------------------------|
| **P2-layout / foundation** | `convert_parity_gates` + **`spacing_shell_system`** + `convert_layout_shell_checklist` + **`../orchestrator/runnable_navigation_triangle.md`** + `scroll_containment_parity` + `icon_library_convert` + `semantic_color_convert` + `convert_business_page_styles` **§9** |
| **P0 公共组件** | `convert_parity_gates` + `conversion_rules`（若含 UI 库）+ 按 §3 特征加 `semantic_color` / `icon_library` / `page_patterns` 等 |
| **P1 页面 + 子组件** | `convert_parity_gates` + **`dual_source_style_truth`** + **`spacing_shell_system`** + **`interaction_subtree_parity` 全文**（含 IST 清单模板）+ `convert_business_page_styles` 全文 + `ksp_path_mapping` + §3 特征分册 + 批后 CPG §TCP/SPP + **`{batchId}-ist-inventory.md` 更新** |
| **P2-tail（route/store）** | `convert_parity_gates` + `conversion_rules` 相关章 + `ksp_path_mapping` |

---

## 5. 与 analyze 产物、脚本的关系

| 输入 | 关系 |
|------|------|
| `proj-context/analyze/*` | 任务边界、交互链、基线表；**不能替代** convert 分册 |
| `ksp-atomic-converter.ts` | 查映射常量 / `parseReactComponent`；**不能替代** 分册与手写 |
| `npm run build` | 必要条件，**不是** 分册已执行的证明 |

---

## 6. 防偷懒自检（写码前口头确认）

在第一个 task 落盘前，批摘要须能回答 **是**：

1. 已 Read 本 README + 本批「最低阅读包」？  
2. 已 Read 本 task React **全文** + RST-PRE？  
3. 已按 §3 对 **每个命中特征** Read 对应分册？  
4. 已填 **CPG-PRE**（见 `convert_parity_gates.md`）？  
5. **P1 页批**：已建 **`{batchId}-ist-inventory.md`** 并完成 IST-PRE？  
6. **foundation 批**：已从 `KSP_PATH_MATRIX` 提取 RNR，并计划为 **每个** menu `name` 注册 router（未迁页 → stub）？

任一为 **否** → **禁止写 template**。

---

## 7. 维护说明

- 新增 convert 教训 → **优先** 写入对应分册 + 在 **本 README §3 增行** + 更新 `convert_parity_gates.md` 索引。  
- 禁止在 `phases/03-convert.md` 重复大段细则；阶段文档只保留 **纪律 + 指向本目录**。
