# 异构子树族判定（HFSS · Heterogeneous Family per Subtree Stack）

> **P0 · IST 节点级 F 层**  
> **教训来源**：`FieldTypePage` — 主表族 A（antd）已对齐，但 `FieldTypeRelationModal` 内 React 为 **shadcn Dialog + AntdTable**；Vue convert 有完整 IST 结构，却用 **通用 table 令牌**（透明表头、48px 行高），用户目视「差距很大」。  
> **与 SFO/PFG 关系**：页级 PFG **不足**；含表/分页的 **每个 IST 节点** 须单独跑 **IST-PFG**。

---

## 1. 最底层根因（比 SFO 再深一层）

**Agent 的「完成」与用户感知的「像」绑定在不同粒度上，且未对异构栈做子树级族判定。**

```text
Agent 优化目标          用户验收目标
─────────────────      ─────────────────
页级产物闭合            每条可点击路径的同屏等价
structure-ok / build    弹窗内表格也要像 React
IST 文件存在            IST 内每棵表的 DOM 族 + 令牌
分册勾选 ✅             未点开的深路径直到被用户发现才还债
```

| 层级 | 机制 | 本项目表现 |
|------|------|------------|
| **L0 完成定义** | 可自证产物 ≠ 可感知等价 | build 过、主表过，关联弹窗仍不像 |
| **L1 判定粒度** | 页级 PFG 一条 | 页=族 A，弹窗内表也是族 A，但未单独判定 |
| **L2 IST 语义** | `ist-ok` 混同「有 SFC」与「子树 F 闭合」 | RelationModal.vue 存在即视为 IST 完成 |
| **L3 反馈回路** | 深路径无强制目视 | 用户截图才触发 R6 返工 |
| **L4 清单误用** | 分册→必改突变（SFO-1） | R1/R3 在主表误改分页/colgroup |

**一句话**：React 真实 UI 是 **按子树叠异构栈** 的；Skill 只要求 **按页** 扫一次族信号 → 深路径表格继承错误视觉默认值。

---

## 2. 硬定义：IST-PFG（节点级族判定）

**凡 IST 清单中某节点 React 源含以下信号，该节点单独一行 IST-PFG，不得继承 page 的族结论：**

| 信号 | 节点级族 | Vue 最低要求 |
|------|----------|--------------|
| `antd-table` / `AntdTable` / `Table` from antd toolkit | **A** | 原生 `<table>` + antd 令牌（`#fafafa` th、52px、分页 `共 N 条`+background） |
| `@/components/ui/table` | **B** | 原生 `<table>` + shadcn 透明 th / 自定义底栏分页 |
| `el-table`（若 React 无） | **禁止** | TDF 返工 |

**落盘位置**（二选一或并存）：

1. `convert-notes/{batchId}-ist-inventory.md` — 列 **IST-PFG**
2. `ui-parity/<Page>-component-stack.md` — 节 **IST 子树族栈**

```markdown
| IST 深度 | 组件 | IST-PFG | React 信号 | F 状态 |
|----------|------|---------|------------|--------|
| 0 | FieldTypePage | A | antd-table | ✅ |
| 1 | FieldTypeRelationModal 内表 | A | AntdTable in modal | 🔧 |
```

---

## 3. IST-TDF 绑定（闭合公式升级）

**旧（不足）**：

```text
页级 tdf-ok ∧ 页级 ist-ok
```

**新（HFSS）**：

```text
页级 tdf-ok
∧ ist-ok（结构 + 路径可达）
∧ ∀ 含表 IST 节点: 节点级 tdf-ok / IST-PFG ✅
∧ 冒烟表 IST-0x 目视（无 check:parity 时强制）
```

| 检查项 | 禁止 |
|--------|------|
| 节点 React `AntdTable` | 用 `var(--muted-foreground)` 表头代替 `#fafafa` |
| 节点有 `pagination={{` | 外置分页未对照 `showTotal` / `background` |
| 节点在 Dialog 内 | 以「弹窗是壳」为由跳过 TDF |

---

## 4. ui-parity OPS 纪律（HFSS-OPS）

**单页一包内顺序**（含 IST 时）：

```text
1. 页级 PFG（SFO §3）
2. 读 IST inventory → 列出所有 IST-PFG≠页级族的节点
3. 本包若用户反馈深路径 → 只改该 IST 节点（禁止顺带抛光主表）
4. IST 节点 F 闭合 → 更新 inventory + component-stack IST 节
5. 全页 ILP 冒烟（含 IST-01…）→ 用户 **`交互清单确认`** 或 **`单页通过`** 才允许页级 ✅
```

**v4.29 SSG 强化**：列表页 **禁止** 在主表标 ✅ 而 Relation/Detail 标 ⏸；须 **ILP + IST 冒烟全绿** 或书面 `blockingDebt`。

---

## 5. convert 阶段衔接

| 时机 | 动作 |
|------|------|
| IST-PRE | 组件树表加 **IST-PFG** 列；深度≥1 且含 `Table` import 必填 |
| IST-POST | 每个含表节点：**列 title 集合** + **表头/行高/分页** 与 React 对照行号 |
| 批报告 | 冒烟表 IST-0x 不得仅写「打开弹窗」，须写 **表视觉**（th 背景、行高、分页文案） |

---

## 6. 反模式 HFSS-1～4

| ID | 反模式 | 对策 |
|----|--------|------|
| HFSS-1 | 页级族 A，弹窗内表用 EP 默认灰头 | 节点 IST-PFG |
| HFSS-2 | `ist-ok` 仅核对 SFC 路径存在 | IST-POST 加 **节点 tdf-ok** |
| HFSS-3 | ui-parity 只 OPS 主表，深路径等用户 | backlog 含 **IST 债务行**；或 SSG 阻断 |
| HFSS-4 | 修弹窗时顺带改主表分页（R3c） | SFO 单页单目标；incident 回滚 |

---

## 7. 分册索引

| 关联 | 文件 |
|------|------|
| 页级 SFO | [`structure_first_ops_parity.md`](structure_first_ops_parity.md) |
| IST 结构 | [`../convert/interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md) |
| TDF | [`table_dom_family_parity.md`](table_dom_family_parity.md) |
| 事故 R1/R3/R6 | [`../shared/parity_incident_metadata_pages.md`](../shared/parity_incident_metadata_pages.md) |
