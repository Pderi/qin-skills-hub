# 结构优先 OPS（Structure-First OPS · SFO）

> **P0 · ui-parity 每页必跑**  
> **教训来源**：元数据三页 R1 — Agent 将分册清单（PGN/TDF colgroup）当作「每页必改指令」，一轮浅改三页分页/colgroup；用户目视 **比改前更不像**。  
> **与 GCC/L4-17 区别**：GCC 禁止 G 层纸面闭合；SFO 禁止 **在 F 层未闭合时改 G 层**，以及 **把分册当必改清单**。

---

## 1. 最底层根因（一句话）

**「完成」绑定在 Agent 可自证的产物（分册勾选、L4 表、build、页级 ist-ok），而非绑定在用户可感知的、每条交互路径上的 React 同屏等价；分册条目被误执行为必改突变；族判定默认仅页级一次，未对 IST 内异构栈做节点级 IST-PFG。**

| 表层现象 | 中层机制 | 底层根因 |
|----------|----------|----------|
| 改分页后更不像 | 在 antd 页套 shadcn PGN 规则 | **跨族规则误用** |
| 主题域 colgroup 列宽怪异 | 未对照 React 即套 TDF 模板 | **清单替代 RST** |
| 三页一轮「ui-parity 推进」 | 违反 OPS 单页一包 | **批量浅改换深度闭合** |
| L4 表 Δ=0 但用户否 | 无 DevTools / dev 冒烟 | **纸面闭合（L4-17 未执行）** |
| DataDict 仍 el-table 却改分页 | convert TDF 债未清 | **阶段边界/层序错误** |
| **主表像、关联弹窗不像** | Modal 有 SFC 但未 IST-PFG | **页级 PFG 粒度不足（HFSS）** |

---

## 2. 层序硬门禁（LFO · Layer-First Order）

**禁止跳层。改 `src/**` 前书面勾选：**

```
SFO-PRE:
- [ ] 本页仅 **一页** OPS（禁止一轮多页「批量像素」）
- [ ] 已跑 **PFG**（§3）并写入 component-stack「族判定」行
- [ ] F 层（TDF/ICM/CEP/分页集成方式）**已闭合或列为本包唯一目标**
- [ ] 若 GAP/PIXEL_DEBT 标 TDF 债 → **本包禁止** 只改分页/色值/:deep
```

```
SFO-POST（标 L4=✅ 前）:
- [ ] F 层 component-stack 相关行 ✅
- [ ] G 层 L4 表 **React/Vue Computed 实测**（非 class→px）
- [ ] dev 打开本页路由冒烟（无 check:parity 时 **强制**）
- [ ] 用户反馈「更不像」→ 本页 **强制回退 🔧**（见 §6）
```

**层序**：

| 顺序 | 层 | 内容 | 本阶段可否只做此项 |
|------|-----|------|-------------------|
| 1 | **F** | DOM 族、分页集成、图标栈、图表引擎 | ✅ 整包可做 TDF |
| 2 | **G** | TCP/SPP/CHC/BCP | 仅当 F✅ |
| 3 | **ILP** | 交互清单 | 与 G 同包，不单独标 ✅ |

---

## 3. 族判定树（PFG · Parity Family Gate）

**写第一个样式/模板改动之前必跑**（30 秒）：

```text
读 React page 入口
├─ import Table from 'antd-table' / antd Table + pagination={{...}}
│   └─ **族 A：antd 表内集成**
│       Vue：原生 <table> + 表底 footer 区；分页形态对齐 antd（可 el-pagination，但须对照 React 集成位置）
│       禁止：套用 shadcn 底栏 ghost 分页（PGN-shadcn）
│       禁止：未换 DOM 族只改 el-pagination background
├─ import { Table } from '@/components/ui/table' + 底栏自定义 Button 分页
│   └─ **族 B：shadcn 表 + 底栏分页**
│       Vue：原生 <table> + 自定义 footer（见 PGN 仅族 B）
│       禁止：el-table；禁止 antd 外置 jumper 布局硬套
└─ 无表（纯表单/404）
    └─ **族 C**：按页面壳，跳过 TDF/PGN 表规则
```

**落盘**：`ui-parity/<Page>-component-stack.md` 须含：

```markdown
## 族判定（PFG）
- 族：A | B | C
- React 信号：（粘贴 import 一行）
- 本包 F 层目标：（如 TDF el-table→native）
- 本包 **禁止**：（如「仅改 pagination background」）
```

**含 Modal/Drawer 内表时**：另读 [`heterogeneous_subtree_family_parity.md`](heterogeneous_subtree_family_parity.md)，在 IST inventory 或 component-stack 填 **IST-PFG** 行（节点级族可与页级不同）。

---

## 4. 分册 ≠ 必改清单（反模式 SFO-1）

| 分册 | 触发条件 | **禁止** |
|------|----------|----------|
| **PGN** | React **族 B** 底栏 shadcn Button 分页 | 在 **族 A** antd 页去 `background` |
| **TDF colgroup** | React antd/shadcn 表且 Vue 为 el-table | 在 **族 B** 无 colgroup 的 React 上硬编码列宽 |
| **GLU** | 页内有 `className` 覆盖全局类 | 未 grep 页内即套 `.ksp-*` |
| **GCC** | G 层闭合 | F 未闭合时填 Δ=0 |

**纪律**：分册是 **「命中则 Read + 对照 React 再改」**，不是 **「命中则改 Vue」**。

---

## 5. 单页一包（反模式 SFO-2）

| 禁止 | 必须 |
|------|------|
| 一轮对话改 ≥2 页「像素」 | `UI_PARITY_REWORK_PLAN` **一次只推进 #N** |
| 多页共用一个 L4 表 | 每页独立 `*-l4-frame-table.md` |
| 未等用户确认即标多页 🔧→✅ | 每页 OPS 结束出 **单页门禁**（`ops_page_gate_template.md`） |

**convert 带债优先**：`PIXEL_DEBT_TO_STAGE4` / GAP 标 TDF 的页 **必须先 F 层 OPS**，不得与「仅 G 层」页混批。

---

## 6. 实证闭合（反模式 SFO-3）

| 条件 | 要求 |
|------|------|
| 有 `npm run check:parity` | 通过 + dev 冒烟 |
| **无** check:parity | **禁止** AUTOPARITY 自动标 ✅；须 dev 目视 + 用户「单页通过」 |
| 写了 L4 Computed | 须来自 DevTools，禁止 class→px 填 Δ=0 |

**用户反馈「更不像」**：立即 `UI_REACT_PARITY_GAP` 该页 🔧；写 `ui-parity/UI_PARITY_INCIDENT_*.md`；**回滚或 F 层返工**，禁止在同一轮叠加 G 层修补。

---

## 7. 与 convert 衔接

| convert 遗留 | ui-parity 动作 |
|--------------|----------------|
| `el-table` + antd 源 | **SFO 第一包 = TDF**（整表替换），禁止先 PGN |
| IST 深路径 stub | 回 convert 或 ui-parity 整子树 OPS（SSG） |
| `ist-ok` / `tdf-ok` 未标 | 阶段 3 不应闭合；ui-parity 不得「抛光」 |

---

## 8. 分册索引

| 关联 | 文件 |
|------|------|
| 单页 OPS | [`ui_parity_one_page_pack.md`](ui_parity_one_page_pack.md) |
| F/G 双维 | [`l4_dual_layer_closure.md`](l4_dual_layer_closure.md) |
| TDF | [`table_dom_family_parity.md`](table_dom_family_parity.md) |
| PGN（仅族 B） | [`pagination_parity.md`](pagination_parity.md) |
| AUTOPARITY | [`../orchestrator/automated_parity_gate.md`](../orchestrator/automated_parity_gate.md) |
| convert IST | [`../convert/interaction_subtree_parity.md`](../convert/interaction_subtree_parity.md) |
| HFSS / IST-PFG | [`heterogeneous_subtree_family_parity.md`](heterogeneous_subtree_family_parity.md) |
