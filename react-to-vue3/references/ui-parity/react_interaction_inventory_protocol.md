# React 交互清单提取协议（RIP · React Interaction Inventory Protocol）

> **P0 · ui-parity 每页必跑**  
> **v1.9（AV-ILP）**：在 v1.8「两层确认」之上，**默认由 Agent 自证 ILP**；用户确认降级为 **T3 抽检** 或 **关闭 AUTOPARITY** 时的全量确认。  
> **与 ILP / IST / HFSS**：RIP = **提取 + 自证 + 确认流程**；ILP = 行为等价规则；IST = 深路径子树；HFSS = 子树内表族判定。

---

## 1. 三层确认模型（v1.9）

| 层 | 谁闭合 | 闭合条件 | **不能**代表 |
|----|--------|----------|--------------|
| **L-Shell** | Agent（T1+T2）或用户 | 工具栏/主表/主分页迹线 + `check:parity` F 子集 | 弹窗/抽屉/嵌套 |
| **L-ILP** | **Agent（默认）** 或用户 | AV-ILP 全部行 ☑ AV；无 `❌`；T3 `uncertain` 已书面或用户抽检 | 仅主表 |
| **L-Page** | Agent（AUTOPARITY）或用户 | L-Shell + L-ILP + IST 冒烟 + `check:parity` | 任一子路径 ⏸ |

### 1.1 模式矩阵

| 模式 | L-ILP 谁闭合 | 页级 passed |
|------|-------------|-------------|
| **AUTOPARITY（默认）** | Agent 跑 **AV-ILP**；T3 uncertain=0 → 自动标 passed | Agent 自动；**无需**「交互清单确认」 |
| **人工模式**（`KSP_AUTOPARITY=0` / 用户「每页目视」） | 用户「交互清单确认」 | 用户「单页通过 {PageKey}」 |
| **混合** | Agent 自证 + **仅 T3 uncertain 行**请用户 | uncertain 清零后 Agent 标 passed |

**Agent 禁止**：用户只说「主表通过」即将 `PAGE_PARITY_REGISTRY` 标 **页级 passed**（RIP-3，不变）。

```text
AUTOPARITY + AV-ILP 全绿 → Agent 可标页级 passed，自动下一页
用户「ILP-xx 有问题」→ 打回该行 + 返工，ripStatus 回 draft
```

---

## 2. AV-ILP（Agent Verification · OPS 包必跑）

### 2.0 T1-form（Modal / Drawer / 大表单 · v2.0 硬门禁）

**禁止** 仅用 T1「open 迹线」闭合含 **新增/编辑表单** 或 **≥300 行 React 源** 的 IST 节点。

| 检查项 | 通过条件 |
|--------|----------|
| **T1-open** | handler + `v-model:open` + 子组件 import 非 stub |
| **T1-form** | Vue 表单区须含：分组标题数 ≥ React 源 section 数；可见字段控件数 ≥ React 主要字段数 × **80%**；chip/穿梭/内嵌表等 **特征控件** 各至少 1 处迹线 |
| **T1-loc** | `vueTarget` 行数 ≥ React 源行数 × **25%**（Modal 类）；低于阈值须标 `❌ fail` 或 `blockingDebt: deep-path-stub`，**禁止** L-ILP ☑ |

**T1-form 证据示例**：

```text
T1-form: React FieldTypeModal.tsx 349L 4 sections 12 fields → Vue FieldTypeModal.vue 349L chip-selector + 4 group titles + 11 inputs
T1-loc: react TableStructModal.tsx 1987L → vue TableStructModal.vue 434L (22%) ❌ → 返工
```

含表 Modal 另须 **T3/HFSS**（不变）。

### 2.1 验证层级

| tier | 验什么 | Agent 动作 | 通过标记 |
|------|--------|------------|----------|
| **T1** | 静态迹线（含 **T1-open + T1-form + T1-loc**） | React handler / 表单 DOM / 行数对账 → Vue 等价 | ☑ AV |
| **T2** | 行为逻辑 | 读代码：筛选函数、分页 slice、删除 splice、状态变更、toast | ☑ AV |
| **T3** | 视觉 / HFSS | Modal 内表 DOM 族、行高/表头色、hover、动画 | ☑ AV（机检够）或 ⏸ uncertain |

**uncertain 触发**：HFSS 内表、嵌套 Dialog 像素、ECharts tooltip、无 `check:parity` 覆盖的观感项。

### 2.2 AV-ILP 硬顺序（OPS 改码后、标 passed 前）

```text
1. RST-ILP-PRE：从 React 提取/更新 interaction-checklist.md
2. 对每行 ILP：跑 T1 → T2 →（含表 Modal）T3/HFSS
3. 落盘 ui-parity/<PageKey>-ilp-verify-report.md（摘要 + 逐行证据）
4. checklist 同步：Agent验证 / tier / 证据 列
5. npm run build && npm run check:parity -- --page <PageKey>
6. 判定：
   - 无 ❌ 且 uncertain=0 → ripStatus=ilp-agent-confirmed → 可标 L-ILP +（AUTOPARITY）页级 passed
   - 有 uncertain → 对话仅列 uncertain 行，请用户抽检或 dev 目视
   - 有 ❌ → 同轮修码，最多 3 次
```

### 2.3 证据格式（`证据` 列 / verify-report）

```text
T1: react FieldTypePage.tsx:355 handleViewRelation → vue index.vue:355 isRelationOpen=true + FieldTypeRelationModal.vue import
T2: filteredData computed 含 typeFilter/statusFilter/searchKeyword；paginatedData slice
T3: RelationModal relation-table #fafafa th 52px（HFSS-IST-04）
```

### 2.4 落盘产物

| 文件 | 时机 |
|------|------|
| `<PageKey>-interaction-checklist.md` | OPS **改码前**（RST-ILP-PRE） |
| `<PageKey>-ilp-verify-report.md` | OPS **改码后**（AV-ILP-POST） |

verify-report 模板见 [`templates.md`](templates.md)。

---

## 3. RST-ILP-PRE（改 Vue 前 / OPS 包开头）

### 3.1 必读范围（按深度）

```text
1. React page 入口（*Page.tsx）
2. 同目录全部 *Modal / *Drawer / *Detail / *Section
3. 入口 import 的外链详情组件（如 TableStructDetail）
4. 内嵌第二 Dialog（Modal 内的详情 Dialog）
```

### 3.2 提取命令（Agent 必跑）

```bash
rg "useState|onOpenChange|setIs.*Open|open=\{" <PageDir>/
rg "onClick|onChange|onSubmit|handle[A-Z]" <PageDir>/
rg "pagination|currentPage|pageSize|showTotal" <PageDir>/
rg "navigate|useNavigate|Link to=" <PageDir>/
```

### 3.3 清单列（`templates.md`）

| 列 | 说明 |
|----|------|
| `ID` | ILP-01…（shell 用 ILP-S01…） |
| `layer` | `shell` \| `modal` \| `drawer` \| `nested` |
| `React 触发` | 按钮文案 / 列操作 |
| `React 源` | `文件:行号` 或 handler 名 |
| `预期行为` | 开闭、筛选、副作用 |
| `Vue 路径` | 组件 + 方法 |
| `tier` | T1 \| T2 \| T3 |
| `Agent验证` | ☑ AV \| ⏸ uncertain \| ❌ fail \| — |
| `证据` | AV-ILP 迹线（§2.3） |
| `用户确认` | **仅 T3 uncertain 或人工模式**填 ☐/☑；AV 闭环填 — |

---

## 4. 清单生成规则（从 React 反推，禁止臆造）

（与 v1.8 §3 相同，略 — 见 [`templates.md`](templates.md)）

含表 Modal 须另记 **HFSS** 子项或 T3 tier。

---

## 5. 对话门禁（OPS 包结束）

### 5.1 AUTOPARITY（默认）

```markdown
### AV-ILP 自证摘要

- 报告：`ui-parity/<Page>-ilp-verify-report.md`
- 通过：**{N}/{M}** 行 ☑ AV；uncertain：**{k}**；失败：**{f}**
- `check:parity`：✅ / ❌

（若有 uncertain，仅列下表）

| ID | 触发 | 为何 uncertain |
|----|------|----------------|
| ILP-04 | 关联弹窗内表 | HFSS 像素需抽检 |

- **无需**逐项请点击；整页已自动标 passed 并推进下一页（除非 uncertain > 0）
- 返工口令：**「ILP-xx 有问题：…」**
```

### 5.2 人工模式（`KSP_AUTOPARITY=0`）

保留 v1.8 A/B 分层模板（见 [`ops_page_gate_template.md`](../orchestrator/ops_page_gate_template.md)）。

---

## 6. Agent 闭合检查（标页级 passed 前）

- [ ] checklist 由 **React 全文** 生成（RIP-2）
- [ ] `ilp-verify-report.md` 存在且每行有 tier + 证据
- [ ] 无 `Agent验证=❌`；uncertain 已用户确认或书面豁免
- [ ] `check:parity --page <PageKey>` 通过（AUTOPARITY）
- [ ] IST 含表节点 HFSS 已 T3 验或标 uncertain
- [ ] **禁止** 仅 `build` 替代 AV-ILP（RIP-5）

---

## 7. 反模式 RIP-1～5

| ID | 反模式 |
|----|--------|
| RIP-1 | 只验主表，未列 Modal/抽屉 |
| RIP-2 | 清单从 Vue 反推，未读 React |
| RIP-3 | 用户「主表通过」→ Agent 标整页 passed |
| RIP-4 | 返工后未同步 React diff / verify-report |
| RIP-5 | **无 AV-ILP 证据列即标 ☑ AV**（v1.9 新增） |
| RIP-6 | **Modal 仅 T1-open、无 T1-form/T1-loc 即标 L-ILP 通过**（v2.0；见 §2.0） |

---

## 8. 分册索引

| 关联 | 文件 |
|------|------|
| ILP 规则 | [`interaction_logic_parity.md`](interaction_logic_parity.md) |
| AUTOPARITY | [`../orchestrator/automated_parity_gate.md`](../orchestrator/automated_parity_gate.md) |
| IST 子树 | [`../convert/interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md) |
| HFSS | [`heterogeneous_subtree_family_parity.md`](heterogeneous_subtree_family_parity.md) |
| OPS 模板 | [`../orchestrator/ops_page_gate_template.md`](../orchestrator/ops_page_gate_template.md) |
| 清单模板 | [`templates.md`](templates.md) |
| 验证报告模板 | [`templates.md`](templates.md) |
