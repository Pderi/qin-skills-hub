# 阶段 3 分批转换 — 固定通用流程（权威）

> 版本: 1.1.0 | 归属: `react-to-vue3` 阶段 3 | 执行 Skill: `ksp-atomic-converter`  
> v1.1.0：**P0 动态批量**（`batchWeight` 预算 ≤5/批；轻量最多 5 个；页面仍 1 页/批）  
> 本文件为 **batch 拆分与执行的唯一流程真相**；`SKILL.md` 仅摘要，智能体须按本节逐步执行。

---

## 1. 目标与原则

| 项 | 约定 |
|----|------|
| 输入 | **`migrate-task-approved.md`**（convert 主源；无则回退 `migrate-task.md`）+ `KSP_PATH_MATRIX.md` |
| 输出 | `CONVERT_BATCH_PLAN.md`（计划）+ `CONVERT_BATCH_PROGRESS.md`（执行态） |
| 原则 | **质量 > 速度**；每批人工确认；禁止单轮全量 convert |
| **React 源真值** | 每 task **必须先读** `sourceFile` 全文再写 Vue；遇冲突 **以 React 为准**（见 `ksp-atomic-converter` SKILL 文首 P0） |
| **AI 主 / 脚本辅** | 分批计划可由脚本生成初稿，**执行 convert 必须由智能体手写 SFC**；`parseReactComponent` 等按需调用 |
| 基石 | 阶段 3 质量不足时，阶段 4–6 **无法根治** 观感差距 |
| **目录（v4.3）** | analyze 产出 **`analyze/KSP_PATH_MATRIX.md`（AI 审定）**；convert 按任务表落盘 + `validateKspPath`；规范见 `VUE3_CODING_GUIDELINES_ksp.md` §2 |

---

## 2. 固定六步流程（不可跳步）

```
步骤 0  前置检查     → 分析产物 + migrate-task + **KSP_PATH_MATRIX.md** 可解析；targetFile 与矩阵审定列一致
步骤 1  生成计划     → 写入 CONVERT_BATCH_PLAN.md（本流程 §4 算法）
步骤 2  计划门禁     → 向用户展示计划全文要点 → 等待明确确认计划（话术含 @ `react-to-vue3` 提醒）
步骤 3  执行单批     → 仅处理 currentBatchId 对应 taskIds（§5）
步骤 4  批后更新     → 更新 CONVERT_BATCH_PROGRESS.md + 对话确认
步骤 5  阶段闭合     → 全部 batch=userConfirmed → validation-report-convert → 用户确认进 ui-parity
```

| 步骤 | 禁止 |
|------|------|
| 未做 1–2 | 不得写任何 `.vue` 转换产物（紧急修 bug 须用户明示 taskId） |
| 未做 2 确认 | 不得执行步骤 3 |
| 步骤 3 | 不得处理 `currentBatchId` 以外的 task |
| 步骤 4 未确认 | 不得递增 `currentBatchId`、不得进入步骤 5 |

**用户循环口令**（固定）：

- 确认计划：`确认 batch 计划` / `按这个计划执行`
- 下一批：`继续下一批 convert` / `执行 batch-XX`
- 重做：`重做 batch-XX` / `重做 task-<id>`

---

## 3. 产物文件（路径固定）

均位于 `{targetPath}/proj-context/convert/`（见 `proj_context_layout.md`）。

### 3.1 `CONVERT_BATCH_PLAN.md`（步骤 1 生成，步骤 2 前必须存在）

```markdown
# Convert Batch Plan

- project: {projectName}
- sourcePath: {sourcePath}
- targetPath: {targetPath}
- planVersion: 1
- generatedAt: {ISO8601}
- totalBatches: {N}
- totalTasks: {M}
- currentBatchId: batch-01
- planStatus: draft | confirmed

## 批次总览

| batchId | tier | 名称 | taskIds | taskCount | batchWeight | p0Profile | dependsOnBatches | status |
|---------|------|------|---------|-----------|-------------|-----------|------------------|--------|
| batch-02 | P0 | 公共组件-展示件 | T003,T004,T005 | 3 | 3 | simple | batch-01-layout | pending |

## 批次明细

### batch-02（P0 · 公共组件-展示件）

- **taskIds**: T003, T004, T005
- **batchWeight**: 3（预算上限 5）
- **p0Profile**: `simple` | `mixed` | `heavy`（见 §4.3.1）
- **taskWeights**: T003=1 light, T004=1 light, T005=1 light
- **dependsOnBatches**: batch-01-layout
- **sources**: `src/components/StatusBadge.tsx`, ...
- **targets**: `src/components/StatusBadge.vue`, ...
- **acceptanceCriteria**: （从 migrate-task 摘录）

（每个 batch 一节…）

## 执行顺序（固定）

batch-01 → batch-02 → … → batch-NN

## 规则摘要

- **P0**：按 **batchWeight 预算 ≤5** 动态装箱（非固定 3 个）；轻量组件最多约 **5 个/批**，重量组件常 **单独 1 个/批**
- **P1**：每批 = **1 个** page + 仅服务于该页的 component 子任务（不变）
- **P2**：每批 = 1 组 layout | route | store | style 任务
```

### 3.2 `CONVERT_BATCH_PROGRESS.md`（步骤 1 初始化骨架，步骤 4 逐批更新）

```markdown
# Convert Batch Progress

- planRef: CONVERT_BATCH_PLAN.md
- currentBatchId: batch-01
- phase3Status: planning | executing | closed

## 批次状态

| batchId | status | startedAt | finishedAt | userConfirmedAt | garbledScan | notes |
|---------|--------|-----------|------------|-----------------|-------------|-------|
| batch-01 | pending | | | | | |

## 当前批任务明细（仅 currentBatchId）

| taskId | source | target | convertStatus | fidelityOverall | tcpSppNotes | istNotes | blockers |
|--------|--------|--------|-----------------|-----------------|-------------|----------|----------|
```

**status 枚举（批次）**：`pending` | `in_progress` | `passed` | `failed` | `skipped`  
**convertStatus（任务）**：`pending` | `converting` | `passed` | `failed`

**fidelityOverall（任务 · P0 像素门禁）**：禁止**单独**使用 `structure-ok` 或 `shell-ok` 作为批通过依据。

| batch 类型 | 必须同时包含 |
|------------|----------------|
| **foundation / P2-layout** | `typography-base-ok` + `spacing-base-ok` + **`rnr-ok`**（可加 `shell-ok`） |
| **P1 页 task** | `typography-page-ok` + `spacing-page-ok` + `structure-ok` + **`tdf-ok`** + **`ist-ok`** |
| **P0 / P2-tail** | 无页面排版时至少 `structure-ok`；改全局样式须 `typography-base-ok` |

**istNotes**：留痕路径，如 `convert-notes/batch-03-page-MetadataFieldType-ist-inventory.md`。模板见 [`../../references/convert/interaction_subtree_parity.md`](../../references/convert/interaction_subtree_parity.md)。

**blockingDebt**（可选顶栏）：用户反馈或 IST-POST 失败时列出须先还债的 `batchId`；**有未清 blockingDebt 时不得递增 `currentBatchId`**（除非用户书面确认跳过）。

**tcpSppNotes**：留痕路径，如 `convert-notes/T-P01-GlobalDashboard-tcp-spp.md`；foundation 批可用 `T-FOUNDATION-parity.md`。模板见 [`../../references/convert/convert_parity_gates.md`](../../references/convert/convert_parity_gates.md)。

---

## 4. Batch 拆分算法（固定）

**输入**：`migrate-task.md` 中所有任务（须含 `id`、`type`、`sourceFile`、`targetFile`、`dependencies[]`、`priority`、`riskLevel`；缺 id 时按出现顺序生成 `T001`…）

### 4.1 任务分类（tier）

| tier | `type` 或路径启发 | 说明 |
|------|-------------------|------|
| **P2-layout** | `type: layout` 或源路径含 `layout`/`Layout` | **foundation 批**（推荐 `batch-01-foundation`）：Layout + `ksp-global`/`base.css`/`main.ts` 顺序；见 §5.1、`convert_business_page_styles.md` §9 |
| **P0** | `type: component` 且被 ≥2 个**页面**任务依赖，或路径在 `components/` 且非单页私有 | 公共组件 |
| **P1** | `type: page` 或 `pages/`/`views/` 下页面入口 | 一页一批 |
| **P1-child** | `type: component` 且仅被**一个** P1 页面依赖 | 并入该页所在 batch |
| **P2-tail** | `type: route` \| `api` \| `store` \| `style` | 路由**守卫/hooks/meta 收敛**、API、store（**非** layout 菜单 route name 的首次注册；RNR 已在 foundation 批 stub 完成） |

### 4.2 依赖与顺序

1. 以 `dependencies` 建 DAG；**循环依赖** → 记入 plan 顶部警告，相关 task 标 `riskLevel=high`。  
2. **拓扑序**得到任务全序 `taskOrder`。  
3. 在 `taskOrder` 上按 tier 规则 **分组**，不得把有未满足依赖的 task 放入更早 batch。

### 4.3 分组规则（硬上限）

| tier | 每批上限 | batchId 命名 |
|------|----------|--------------|
| P2-layout | 1 组 | `batch-00-layout` 或 `batch-01`（若尚无 batch） |
| **P0** | **batchWeight 总和 ≤ 5**（见 §4.3.1）；单 task 权重最大 **5** | `batch-{NN}-p0[-simple]-{slug}`；全为 light 且 ≥4 task 可用 `-p0-simple-` |
| P1 + P1-child | **1** page + 其 P1-child 全部 | `batch-{NN}-page-{PageName}` |
| P2-tail | 1 组 | `batch-{NN}-route` / `-api` / `-store` / `-style` |

`{NN}` 为两位序号 `01`…`99`，按 **执行顺序** 递增。

### 4.3.1 P0 动态批量（batchWeight · v1.1.0）

**常量**：`P0_BATCH_BUDGET = 5`（每批权重总和不得超过此值）。

**步骤 A — 为每个 P0 task 计算权重**（智能体主判；`generateBatchPlan` 脚本可作启发式初稿，**须人工/AI 在步骤 2 确认 plan 前复核**）：

| 档位 profile | batchWeight | 判定条件（满足任一即取该档，就高不就低） |
|--------------|:-----------:|----------------------------------------|
| **light** | **1** | 源文件 &lt; 150 行；且无 `*Dialog`/`*Modal`/`*Drawer` 文件名；无多段 `useEffect` 持久化；`riskLevel` 非 high |
| **medium** | **2** | 150～400 行；或含 **1** 个弹窗/抽屉壳；或含中等表单（约 5～15 字段）；或被 ≥3 个 page 依赖 |
| **heavy** | **5** | &gt; 400 行；或多弹窗/复杂表单/树形编辑；或 `riskLevel=high`；或 `complexityScore≥60`（若有） |

**步骤 B — 按拓扑序装箱**（`ordered.filter(P0)`）：

1. 维护 `currentBatch`、`currentWeight=0`。  
2. 取下一个 P0 task，得 `w`。  
3. 若 `w=5` 且 `currentBatch` 非空 → 先封口当前批，再开新批。  
4. 若 `currentWeight + w > 5` → 先封口，再装入该 task。  
5. 装入后累加权重；若 `w=5` → 立即封口（该批仅 1 个 heavy）。  
6. 每批在 plan 中记录：`batchWeight`、`p0Profile`（全 light→`simple`；含 heavy→`heavy`；否则 `mixed`）、`taskWeights` 表。

**步骤 C — P0 批后验收（防「凑满 5 个却未读源」）**

| 条件 | 要求 |
|------|------|
| 任意 P0 批 | `npm run build`；progress 记每个 task **已读 React 行数**（全文或区间） |
| 含 **medium** 或 **heavy** | 本批至少 **2 个** task 做按钮/导出/弹窗 props 对照 |
| 仅 **light** 且 **4～5** 个 | 允许较快推进，但 **禁止** 多文件共用同一骨架复制 |

**P1 / P2 规则不变**（1 页一批 + 弹窗冒烟 + 路由三角）。

### 4.4 计划生成伪代码

```
tasks ← parse(migrate-task-approved.md || migrate-task.md)
tasks ← assignMissingIds(tasks)
dag ← buildDag(tasks.dependencies)
warn ← detectCycles(dag)
ordered ← topologicalSort(dag, tieBreak: priority high→medium→low)

for t in ordered.filter(P0): t.weight, t.profile ← classifyP0Weight(t, reactSourceRoot)

batches ← []
if any layout tasks: batches.push(oneBatch(P2-layout, layoutTasks))
for batch in packP0ByWeightBudget(ordered.filter(P0), budget=5):
  batches.push(batch)   // 非 chunkByMax(., 3)
for page in ordered.filter(P1):
  children ← P1-child tasks depending only on this page
  batches.push(batch(P1, [page, ...children]))
for group in [routeTasks, apiTasks, storeTasks, styleTasks]:
  if group nonEmpty: batches.push(oneBatch(P2-tail, group))

write CONVERT_BATCH_PLAN.md(batches)   // 含 batchWeight / taskWeights
init CONVERT_BATCH_PROGRESS.md(batches, currentBatchId=batches[0].id)
```

### 4.5 通用示例（任意后台项目）

假设 P0 公共组件（已被 ≥2 个页面引用）：

| task | 源文件（示例） | profile | weight |
|------|----------------|---------|:------:|
| T010 | `components/StatusBadge.tsx`（80 行） | light | 1 |
| T011 | `components/EmptyPlaceholder.tsx`（60 行） | light | 1 |
| T012 | `components/ConfirmModal.tsx`（120 行） | light | 1 |
| T013 | `components/FilterToolbar.tsx`（200 行） | medium | 2 |
| T014 | `components/DataFormPanel.tsx`（350 行，单弹窗表单） | medium | 2 |
| T015 | `components/TreeEditor.tsx`（520 行） | heavy | 5 |

**装箱结果**（预算 5）：

| batchId | taskIds | batchWeight | 说明 |
|---------|---------|:-----------:|------|
| batch-02-p0-simple-badges | T010,T011,T012 | 3 | 3 个轻量，可继续加 2 个 light |
| batch-03-p0-mixed-toolbar | T013,T014 | 4 | 2+2，接近预算 |
| batch-04-p0-heavy-tree | T015 | 5 | heavy 独占一批 |

页面批仍为：`batch-05-page-list` = 1×`pages/ListPage.tsx` + 其私有 `RowActionMenu.tsx` 等子组件。

---

## 5. 单批执行（步骤 3–4，固定）

对 `currentBatchId`：

0. **【P0 · 本批开写前】** Read [`references/convert/README.md`](../convert/README.md) §4「按批次类型的最低阅读包」+ [`convert_parity_gates.md`](../convert/convert_parity_gates.md) 批前清单；**P1 页批**另须 Read [`interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md) 并创建 `convert-notes/{batchId}-ist-inventory.md`。**禁止** 未读适用分册就写第一个 `.vue`。  
0.1 **【P0 · 异构栈警示】** React 的 antd `Table` / shadcn `Table` **无** Element Plus 同构组件；默认 `el-table` 视为 **TDF 失败**，须 IST 表注明主表 DOM 族选型（见 CPG-J）。  
1. 从 `CONVERT_BATCH_PLAN.md` 读取本批 `taskIds`、`sources`、`targets`、`acceptanceCriteria`。  
2. 对本批每个 taskId（**顺序与 plan 一致**）：  
   - 读取 `INTERACTION_ANALYSIS.md` 对应页节 + React 源 **UTF-8**  
   - **【P0】** 按 [`references/convert/README.md`](../convert/README.md) §3 对 **本 task 命中特征** Read 对应分册（写 template **之前**）  
   - **AI 手写 Vue SFC**（`ksp-atomic-converter` v4.0+；**禁止**依赖已移除的 `convertComponent()` 自动出码）  
   - `parseReactComponent` / `scanForGarbledText` / `validateVueSfc` / `writeFileSafe`  
   - **P2-layout / foundation 批**：`convert_layout_shell_checklist.md` + **`convert_business_page_styles.md` §9**（`--ksp-font-sans` 与 React `tailwind-theme.css` 一致）；留痕 `convert-notes/T-FOUNDATION-parity.md`（按 [`convert_parity_gates.md`](../../references/convert/convert_parity_gates.md) 含 **Computed 数值**）；`fidelityOverall` 须含 `typography-base-ok` + `spacing-base-ok`  
   - **P1 页批**：每个 **page** task 批后须写 `convert-notes/{TaskId}-tcp-spp.md`（TCP≥5 行 + SPP L1–L4 + Computed 3～4 点）；`fidelityOverall` 须含 `typography-page-ok` + `spacing-page-ok` + `structure-ok`；**禁止**仅 `structure-ok` 请用户确认  
   - 更新 progress 表中该 task 行（含 `tcpSppNotes` 路径）  
3. 本批全部 task `convertStatus=passed` → 批次 `status=passed`；否则 `failed`。  
3.0 **P0 批补充（v1.1）**：在 progress 记录每 task「已读 React 行数」；含 medium/heavy 时至少 2 个 task 做对照抽检（见 §4.3.1 步骤 C）。  
3.1 **批后验证（固定）**：`npm run build` 通过；**P1 页面批**另须 `npm run dev` 经 layout 路由打开本批页面（无 `__VUE_HMR_RUNTIME__` / 白屏）。`build` 通过不能替代 dev（见 initializer **Vue dev CDN**、`ksp-atomic-converter` v4.5）。**P2-layout / foundation 批后**：dev 下 **展开** 每一组含 `router-link` 的父菜单，控制台无 `No match for`；连点 ≥3 个二级项，URL/主区均变化（stub 或真实页均可）；侧栏仅一项激活（禁 `router-link custom`+`prevent`，见 [`runnable_navigation_triangle.md`](runnable_navigation_triangle.md) §8）。  
3.3 **可运行导航三角（固定 · foundation + P1）**：Layout 菜单、`router/index.ts`、页面 SFC 三顶点 **路由名集合必须相等**（RNR 不变式）。**foundation 批**：菜单引用的 **每一个** `name` 须在 router 注册（未迁页 → `views/_stub`）；**禁止** 仅注册 Dashboard 而菜单引用全站 routeKey。**P1 页批**：写真实 SFC 后须 **替换** 对应 stub 的 `component`，并核对菜单 `to` 与 `KSP_PATH_MATRIX` path。未注册 → 展开菜单即 `No match for`（渲染期抛错）；只写 views 不改 router → 主区空白。**P2-tail 不负责** 首次注册 layout 菜单 name。详见 [`runnable_navigation_triangle.md`](runnable_navigation_triangle.md)。  
3.2 **P1 页弹窗闭合（固定，v4.7）**：从 React 源列出本页全部 `*Dialog`/`*Form`/`*Drawer`/`*Detail`；对本页已 `import` 的 `src/components/*.vue` 执行与 `../references/convert/convert_business_page_styles.md` **§7** 相同的 utility grep；**无 Tailwind 工程**时，若弹窗组件仍为 utility-only，须 **在本 P1 batch 内** 改为 scoped Less（不得因「子组件在 batch-19 已 passed」跳过）。批后 **必须** 点击「新增」/「新建」等主路径，确认模态框可见；否则 batch 不得 `passed`。详见 `convert_business_page_styles.md` §7。  

### 5.2 P1 页交互子树闭合（固定，v1.2.0 · CPG-K）

**根因**：批次按「页」切、验收按 `build`，深路径（关联→查看详情→嵌套）易被 stub。**本节约束 parity 基本单位为 IST（交互子树）**。

对 **P1 页批**，在步骤 3 `build` 之前：

1. **IST-PRE**：`convert-notes/{batchId}-ist-inventory.md` 登记 React 全树（含深度≥2 的 `*Modal`/`*Detail`）。模板：[`interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md)。  
2. **写码规则**：  
   - React 独立子组件文件 → Vue 独立 SFC（可跨目录 **复用**，须在 IST 表登记 `targetFile`）。  
   - **禁止** 在 `*RelationModal` 内再写一套简化「查看详情」`el-dialog`；须 `import` 共享 `TableStructDetail`（或 React 对等组件）。  
   - 关联类弹窗内表格：列 `title` 集合须 ⊇ React `columns`（允许 DOM 族按 TDF 用原生 table）。  
3. **IST-POST**（与 CPG-POST 并列，未全勾不得请用户确认）：  
   - 更新 IST 表「实际」列；React 节点数 = Vue 登记数（或差异行书面豁免）。  
   - **冒烟表**至少覆盖：主表 → 每个深度≥1 的弹窗 → 深度≥2 的「查看详情」→（若 React 有）第三层嵌套。  
   - `fidelityOverall` 含 `ist-ok` + `tdf-ok`。  
4. **带债阻断**：用户反馈「子组件不对」→ 本批 `rework`，`blockingDebt` 记入 progress 顶栏；**禁止**在 IST 未闭合时递增 `currentBatchId`。

分册：[`interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md)。

4. 对话展示：batchId、通过/失败 task、产物路径、**IST 冒烟结果**、阻断项。  
5. **固定问句**（须含报告路径 + **@ `react-to-vue3`防失忆尾注**，格式见根 `SKILL.md`「门禁回复模板」）：  
   `本批（{batchId}）是否通过？确认后回复「继续下一批 convert」或「重做 batch-XX」。`  
   **尾注必填**：新开对话或隔天续作请 **再次 @ `react-to-vue3`**，并附 `proj-context/.migration-state.json` 或本批报告路径；勿只 @ converter。

### 5.1 P2-layout 批批后话术（固定，vue_v3 教训）

向用户展示结果时**必须**包含：

1. **本批范围**：侧栏/布局壳 + **全局排版基础**（`ksp-global.css`、`--ksp-font-sans`、`main.ts` 样式顺序）+ **RNR 路由 stub 注册**；**不**包含业务页真实 UI（未迁页为 stub）。  
2. **主区说明**：未 convert 的页面显示 stub「迁移中」；**禁止** 因控制台 `No match for` 留到 P1 批才发现。  
3. **验收焦点**：请用户 **只对照侧栏** 与 React `Layout.tsx`（图标线型、256px 宽、菜单 padding、激活渐变、子菜单缩进）。  
3.1 **可点击门禁**：智能体须自测 **展开** 各父菜单 + 连点多个二级项，无 `No match for`、URL 与主区均变化（stub 可）；侧栏禁止 `custom`+`href="#"`+`prevent`。  
3.2 **RNR 留痕**：`T-FOUNDATION-parity.md` 须附路由名注册表（name / path / stub|real）；`fidelityOverall` 含 **`rnr-ok`**。  
4. **禁止** 用「整应用已应对齐」表述诱导用户确认。  
6. 用户确认后：写 `userConfirmedAt`；`currentBatchId` ← 下一 `pending` batch。  
7. 无下一批 → `phase3Status=executing` 保持，进入步骤 5。

---

## 6. 阶段 3 闭合条件（步骤 5）

同时满足：

- [ ] `CONVERT_BATCH_PLAN.md` 的 `planStatus=confirmed`  
- [ ] 所有 batch 的 `status=passed` 且均有 `userConfirmedAt`  
- [ ] `CONVERT_BATCH_PROGRESS.md` 的 `phase3Status=closed`  
- [ ] 全项目 `.vue` 乱码扫描通过  
- [ ] `validation-report-convert.md` 已按 [`report_templates.md`](report_templates.md) 填写（含 **TCP foundation ✅**、分批 fidelity 表、**禁止**「字号全部移交 ui-parity」类措辞）  
- [ ] foundation 批 `T-FOUNDATION-parity.md` 或等价留痕存在（含 Computed 抽样数值）  
- [ ] `PIXEL_DEBT_TO_STAGE4.md` 已生成；**TCP/SPP 项为空**（或仅有用户书面豁免行）  
- [ ] 全部 P1 page task 均有 `convert-notes/{TaskId}-tcp-spp.md`  
- [ ] 全部 P1 page batch 均有 `convert-notes/{batchId}-ist-inventory.md` 且 IST-POST 通过  
- [ ] progress 无未闭合 `blockingDebt`（或用户书面豁免）  
- [ ] 用户明确确认进入 **ui-parity（阶段 4）**

---

## 7. 与 migrate-task 的字段契约

分析阶段（`ksp-intelligent-analyzer`）生成的每个任务 **应** 包含：

| 字段 | 必填 | 用途 |
|------|:----:|------|
| `id` | ✅ | batch 分组与 progress 追踪 |
| `type` | ✅ | `page` \| `component` \| `layout` \| `route` \| `api` \| `store` \| `style` |
| `sourceFile` | ✅ | 转换输入 |
| `targetFile` | ✅ | 转换输出 |
| `dependencies` | ✅ | DAG；无则 `[]` |
| `priority` | 推荐 | 同层拓扑 tie-break；`high` 常对应 P0 **heavy(5)** |
| `complexityScore` | 推荐 | ≥60 倾向 P0 **heavy** |
| `acceptanceCriteria` | ✅ | 批后验收 |
| `batchWeightHint` | 可选 | analyze 对 P0 的 1/2/5 预估；convert 定 plan 时可覆写 |

缺 `id` 时：convert 步骤 1 **必须** 补全并写回 plan，**不得** 跳过计划阶段。

---

## 8. 维护

变更 batch 规则、文件名或步骤编号时，须同步：

- `phases/00-orchestrator.md`（阶段 3 摘要）  
- `ksp-atomic-converter/SKILL.md`（执行引用）  
- `ksp-intelligent-analyzer/SKILL.md`（任务字段契约）  
- `scripts/pipeline/ksp-migrate-manager.ts` 的 `validateConvertPhase`（二期可加 TCP 留痕检测）  
- `.cursor/skills/README.md` 阶段 3 一行说明  
- 模板：`convert_parity_gates.md`、`report_templates.md`、`report_templates.md`、`templates.md`
