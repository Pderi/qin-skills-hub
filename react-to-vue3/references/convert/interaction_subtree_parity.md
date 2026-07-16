# 交互子树对齐（Interaction Subtree Parity, IST · CPG-K）

> **P0 · convert 每 P1 页批必跑**  
> **教训来源**：`FieldTypePage` / `DataDictPage` — 主表 `structure-ok` + build 通过，但「关联 → 查看详情 → 嵌套字典详情」整棵子树被 stub 化；用户返工多轮。  
> **根因**：批次按「页面文件」切分，parity 单元却是「从入口到叶子的完整交互路径」；`build` 可验证，深 UI 不可验证 → Agent 有损压缩。

**与 RST 区别**：RST 禁止**臆造业务**；IST 禁止**简写 UI 深度**（读了源仍只写骨架）。

---

## 1. parity 基本单位（硬定义）

| 错误单位 | 正确单位 |
|----------|----------|
| 一个 `index.vue` 文件 | **交互子树（IST）**：从页面入口沿用户可点击路径到 **叶子 UI** 的组件集合 |
| `npm run build` 通过 | IST 清单 **100% 闭合** + build + 冒烟点击 |

**叶子 UI**：不再打开新弹窗/抽屉、且承载完整信息区块（如 `TableStructDetail` 三块属性 + 字段表）的终端界面。

---

## 2. 批前：IST-PRE（写第一个 `.vue` 之前）

对 **P1 页批** 内每个 page task，在 `convert-notes/{batchId}-ist-inventory.md` 登记：

```markdown
# IST Inventory — {batchId} / {PageName}

## 2.1 React 组件树（从 page 源文件递归）

| 深度 | React 组件/文件 | 触发方式 | Vue 目标 | 嵌套深度 |
|------|-----------------|----------|----------|----------|
| 0 | FieldTypePage.tsx | 路由 | index.vue | — |
| 1 | FieldTypeRelationModal.tsx | 操作列「关联」 | components/FieldTypeRelationModal.vue | 1 |
| 2 | TableStructDetail.tsx | 关联表「查看详情」 | metadata-table/.../TableStructDetail.vue | 2 |
| 3 | DataDictDetail.tsx | 字典引用 chip 点击 | metadata-dict/.../DataDictDetail.vue | 3 |

## 2.2 计数（批前填预期，批后填实际）

- React IST 节点数（含 page）: {N}
- Vue 应对齐 SFC 数（可复用他页组件，但须写路径）: {N}
- 最大嵌套深度: {D}

## 2.3 禁止项（批前勾选已读）

- [ ] 禁止用「内联 el-dialog 10 行」代替独立 React 子组件文件
- [ ] 禁止关联类 modal 的「查看详情」用 stub 表（≤3 列且无分区样式）
- [ ] 禁止未登记 IST 节点就标 task `passed`
```

**生成树的方法（Agent 必做）**：

```bash
# 从 page 源文件起
rg "import.*from|<.*Modal|<.*Drawer|<.*Detail" <PageDir>/
rg "onOpenChange|setIs.*Open|open=\{" <PageDir>/
```

凡 React **独立文件** 的 `*Modal` / `*Drawer` / `*Detail` → Vue **必须有对应 SFC**（可跨 batch 目录复用，须在 IST 表写 `targetFile`）。

---

## 3. 批中：深路径禁止 stub

### 3.1 「查看详情」类叶子（高频返工点）

React 源若 `TableStructDetail` / 内嵌 `Dialog` 含 **技术/业务/管理** 三分区 + 字段表：

| 禁止（stub 信号） | 必须 |
|-------------------|------|
| 单个 `el-dialog` + 3 行字段 | 复用或实现完整 `TableStructDetail`（见 ui-parity `table_dom_family_parity` 无关；这是 **IST 深度**） |
| mock 数据仅 1～3 条且无列定义 | 字段表列集合 **⊇** React `columns` 的 `title` 集合 |
| 无字段搜索、无字典引用点击 | React 有则 Vue 有（`mode=full` 时） |

**数据字典引用关系页**：`ReferenceRelationModal` 内详情 **必须** `import TableStructDetail`，`mode="reference"`，`title="字段详情"` — **禁止** 批内再写一套简化详情。

### 3.2 跨页复用组件

允许 `FieldTypeRelationModal` → `views/metadata-table/components/TableStructDetail.vue`，但：

- IST 表须登记 **复用路径**
- 批后须从 **本页** 点击路径冒烟到该组件
- 若 `TableStructDetail` 尚未实现完整，**本批不得 `passed`**（不得将债推给未执行的 batch）

### 3.3 LLM 有损压缩 — 机械拦截

写码后自检（任一为真 → task **failed**）：

#### LOC 对账阈值（v2.0 · 与 RIP T1-loc 对齐）

| 条件 | 判定 |
|------|------|
| React Modal/Form SFC **>200 行**，Vue 对应 **<80 行** | **failed**（除非 IST 表书面豁免 + 字段对账表全绿） |
| Vue/React 行数比 **<25%**（Modal 类 IST 节点） | **failed** |
| React 表单字段数 **N**，Vue 可见表单项 **<N** | **failed**（须列缺失字段 ID） |

批内 **`{batchId}-ist-inventory.md`** 须含 LOC 对账表（模板见 `interaction_subtree_parity.md`）。

```bash
# Vue 详情/关联组件行数远低于 React（经验阈值：React>200 行而 Vue<80 行且无 IST 豁免说明）
# 内联详情：ReferenceRelationModal / FieldTypeRelationModal 内不应含第二套 detail-block 网格（应只有 TableStructDetail）
rg "detail-block--tech" vue-code/src/views/metadata-dict/components/ReferenceRelationModal.vue
# 命中 → 未复用共享详情，返工
```

---

## 4. 批后：IST-POST（与 CPG-POST 并列，未全勾不得请用户确认）

```
IST-POST（P1 页批）:
- [ ] convert-notes/{batchId}-ist-inventory.md 已更新「实际 Vue 路径」列
- [ ] React IST 节点数 = Vue 登记数（或差异行有书面豁免）
- [ ] 每条深度≥2 的路径已 dev **点击冒烟**（关联→详情→若有则第三层）
- [ ] 无 stub 信号（§3.3）
- [ ] fidelityOverall 含 **ist-ok**（非仅 structure-ok）
```

### 4.1 冒烟路径表（批报告必填）

| 路径 ID | 操作步骤 | 预期 | 已测 |
|---------|----------|------|:----:|
| IST-01 | 主表首行 → 关联 | 关联弹窗打开、表列与 React 一致 | ☐ |
| IST-02 | 关联弹窗 → 查看详情 | 详情 1400px 级、三块分区、字段表 | ☐ |
| IST-03 | （若 React 有）详情 → 字典 chip | 嵌套 DataDictDetail 打开 | ☐ |

**IST-01 扩展（HFSS）**：若关联弹窗内含 `AntdTable`，预期须写明 **表头 #fafafa、行高 52px、分页文案**；不得仅写「弹窗打开」。

---

## 4.1 IST-TDF（节点级 · HFSS）

**含 `Table` import 的 IST 节点**须单独闭合 TDF，**不得**继承 page 的 `tdf-ok`。

| 节点 | IST-PFG | IST-POST 必填 |
|------|---------|---------------|
| FieldTypeRelationModal 内表 | A（antd） | th 背景、行高、列宽、分页与 React 行号对照 |

分册：[`heterogeneous_subtree_family_parity.md`](../ui-parity/heterogeneous_subtree_family_parity.md)。

---

## 5. 批次状态机（禁止带债前进）

| 条件 | 规则 |
|------|------|
| 本批 `IST-POST` 未全勾 | `batch status` 不得 `passed` |
| 用户反馈「子组件不对」 | 该 batch 改 `rework`；**禁止** `currentBatchId` 递增 |
| 后续 batch 已完成但前批 IST 债未清 | progress 顶部加 `blockingDebt: [batch-XX]`；开新批前须用户确认或先还债 |

---

## 6. 与 CPG-J（TDF）协同

| 层级 | 负责 |
|------|------|
| **CPG-J / TDF** | 主列表用何种 **DOM 族**（原生 table vs el-table） |
| **CPG-K / IST** | 弹窗内表格、嵌套详情是否 **另一棵子树** 也对齐 |

**同批返工典型组合**：主表 TDF 改原生 table + 关联弹窗 IST 复用 `TableStructDetail`。

---

## 7. fidelityOverall 扩展（P1 页批）

**禁止**仅：

```text
typography-page-ok + spacing-page-ok + structure-ok
```

**必须**含：

```text
typography-page-ok + spacing-page-ok + structure-ok + ist-ok + tdf-ok
```

| 标记 | 含义 |
|------|------|
| `tdf-ok` | 本页主表 TDF-PRE/POST 已勾；shadcn/antd 表未默认 el-table |
| `ist-ok` | IST-PRE/POST 已勾；深路径冒烟通过 |

---

## 8. 分册索引

| 关联 | 文件 |
|------|------|
| CPG 总册 | [`convert_parity_gates.md`](convert_parity_gates.md) § CPG-K |
| 表格 DOM 族 | [`../ui-parity/table_dom_family_parity.md`](../ui-parity/table_dom_family_parity.md) |
| 分批流程 | [`../orchestrator/convert_batch_workflow.md`](../orchestrator/convert_batch_workflow.md) §5.2 |
| IST 清单模板 | [`interaction_subtree_parity.md`](interaction_subtree_parity.md) |


---

## [interaction_subtree_parity.md]

# IST Inventory 模板

> 复制到 `{target}/proj-context/convert/convert-notes/{batchId}-ist-inventory.md`  
> **P1 页批**：批前建文件填「预期」；批后填「实际」与 IST-POST。

```markdown
# IST Inventory — {batchId} / {PageName}

- pageTaskId: {T-PAGE-XXX}
- reactSource: {sourcePath}
- vueTarget: {targetPath}
- generatedAt: {ISO8601}
- istStatus: draft | post-passed | blocked

## 组件树

| 深度 | React（文件/组件） | 触发 | **IST-PFG** | Vue 目标（预期） | Vue 目标（实际） | 状态 |
|------|-------------------|------|-------------|------------------|------------------|------|
| 0 | | 路由 | A/B/C | index.vue | | pending |
| 1 | FieldTypeRelationModal | 关联 | **A**（内 AntdTable） | components/... | | pending |
| 2 | | | | | | |

- React IST 节点数: 
- Vue 登记数: 
- 最大嵌套深度: 

## 源码行数对账（IST-POST · v2.0）

| IST 节点 | React 文件 | React LOC | Vue 文件 | Vue LOC | 比率 | 判定 |
|----------|-----------|-----------|----------|---------|------|------|
| | | | | | | ok / debt / fail |

- Modal/Drawer 类：**比率 < 25%** → `blockingDebt: deep-path-stub`，须在 convert 批报告与 ui-parity OPS 显式返工，禁止静默过批
- 页级 index.vue：**比率 < 40%** → 同上

## 冒烟路径

| ID | 步骤 | 预期 | tested |
|----|------|------|--------|
| IST-01 | | | ☐ |

## IST-POST

- [ ] 节点数一致或差异已豁免
- [ ] **LOC 对账表已填**；Modal 类比率 ≥25% 或已登记 blockingDebt
- [ ] 深度≥2 路径已点击
- [ ] 无 stub（内联简化详情）
- [ ] **含表 IST 节点** 各有 IST-PFG + 节点级 tdf-ok（HFSS）
- [ ] fidelityOverall 含 ist-ok + tdf-ok
```
