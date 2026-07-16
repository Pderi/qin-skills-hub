# Parity 事故复盘 — 元数据页（FieldType / DataDict / Domain）

> **Skill 维护用 canonical 教训**；目标工程留痕见 `{target}/proj-context/ui-parity/UI_PARITY_INCIDENT_*.md`。

---

## 事故时间线

| 轮次 | 范围 | 现象 | 状态 |
|------|------|------|------|
| R1 | Domain + FieldType + DataDict | 批量改分页/colgroup | 回滚 |
| R2 | DataDict | TDF 主表 | 待确认 |
| R3～R3c | FieldType 主表 | 抛光越改越不像 | 回滚至 convert 基线 |
| R5 | Domain | 族 B 单页 OPS | 用户通过 |
| R6 | FieldType IST 关联查询 | 弹窗内表视觉差距大 | HFSS 修复 |

---

## 根因树（从底到表）

```text
L0 完成定义错位
└─ Agent 闭合绑定产物勾选/build，用户绑定同屏感知
   ├─ L1 页级 PFG 粒度不足（HFSS）
   │  └─ Dialog 壳 + AntdTable 内表未单独 IST-PFG
   ├─ L2 ist-ok 语义过窄
   │  └─ SFC 存在 ≠ 子树 F 层闭合
   ├─ L3 深路径无强制目视
   │  └─ AUTOPARITY/build 不覆盖 Modal 内表
   └─ L4 分册误执行为必改清单（SFO-1）
      └─ 未 RST 对照即改 pagination/colgroup
```

---

## 族判定备忘（勿混用）

| 页 / 节点 | 族 | 分页形态 |
|-----------|-----|----------|
| FieldTypePage 主表 | A antd | 外置 el-pagination + background + 共 N 条 |
| FieldTypeRelationModal 内表 | **A antd**（非页壳 shadcn） | 同上，在 modal 底栏 |
| DataDictPage | A antd | 同 FieldType 主表 |
| DomainRulePage | B shadcn | 自定义底栏，禁止 antd PGN |

---

## Skill 对策映射

| 根因 | 对策文档 |
|------|----------|
| L0 | SFO §1、§6 实证闭合 |
| L1 | **HFSS** `heterogeneous_subtree_family_parity.md` |
| L2 | IST §IST-TDF、`interaction_subtree_parity` IST-PFG 列 |
| L3 | IST 冒烟 + **RIP** 交互清单 | [`react_interaction_inventory_protocol.md`](../ui-parity/react_interaction_inventory_protocol.md) |
| L4 | SFO §4 分册≠必改 |

---

## Agent 自检（ui-parity 每页）

- [ ] 页级 PFG 已写 component-stack
- [ ] IST inventory 含 **IST-PFG** 列且含表节点已填
- [ ] 含表 IST 节点 **tdf-ok** 独立于主表
- [ ] 用户反馈深路径前，未标页级 ✅
- [ ] 用户说「更不像」→ incident + 回滚，禁止 G 层堆叠
- [ ] **RIP/AV-ILP**：`interaction-checklist` 从 React 提取 + `ilp-verify-report` 迹线；禁止无证据 ☑ AV（RIP-5）
- [ ] 页级 passed：AV-ILP 全绿 + `check:parity`（AUTOPARITY）或用户 **`单页通过 {PageKey}`**
