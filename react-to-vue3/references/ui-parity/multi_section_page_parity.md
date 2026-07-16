# 多 Section / Tab 页面闭合规程（Multi-Section Page Parity, MSP）

> 适用于：单路由下 **页头 + Tab + 条件 Section × N + 共用底部块**（如 `UsageDetailPage`、`带产品线 Tab 的详情页`）。

## 1. React 真值结构（必须先画栈）

从页面入口 `.tsx` **全文**列出渲染树，示例：

```text
UsageDetailPage
├─ PageHeaderSection          （全 Tab 共用）
├─ ProductTabSection          （activeTab 状态）
├─ [activeTab === A] → LiveUsageSection
├─ [activeTab === B] → QaUsageSection
├─ [activeTab === C] → TextAuditUsageSection
└─ SubAccountUsageSection     （全 Tab 共用，与 Tab 无关）
```

**禁止**：只读 `UsageDetailPage.tsx` 50 行而不读各 `*Section.tsx`。

## 2. Vue 对照要求

| 检查 | 要求 |
|------|------|
| 栈深度与顺序 | 与 React §1 一致（`gap-6` 等在页根或 section 上对齐） |
| 条件渲染 | 每个 Tab 对应**独立 SFC** 或清晰子组件，等价 `v-if` / `v-else-if` |
| 共用块 | 子账号表、页头等**不得**误放进某一 Tab 的 `v-if` 内 |
| Section 内子树 | 该 Section 在 React 中的**全部** Card/Chart/Table 须在 Vue 同 Section 存在 |

## 3. 逐 Tab L4（强制，不可只验默认 Tab）

对 **每一个** `activeTab` 枚举值执行：

1. dev 切换到该 Tab  
2. 列出该 Tab 在 React 的 **Section 文件名** 与 Vue **组件路径**  
3. 填 **该 Tab 专属** 行进 `ui-parity/<Page>-l4-frame-table.md`（可加后缀 `-live` / `-qa` / `-audit`）  
4. 填 **该 Tab 专属** 交互项进 `interaction-checklist`（图表 tooltip、排行表等）  
5. 目视：Tab 下**不是**只剩共用底部表

### 3.1 用量页三 Tab 速查（真值锚点）

| Tab key | React Section | 有无 ECharts | Vue 组件 |
|---------|---------------|:------------:|----------|
| `live_monitor` | `LiveUsageSection` | 否（Progress） | `LiveUsage.vue`（五卡须 **CPG-G** `metric-leading`） |
| `compliance_qa` | `QaUsageSection` | **280px 柱图** | `QaUsage.vue` |
| `text_audit` | `TextAuditUsageSection` | **320px 双序列** | `TextAuditUsage.vue` |

**共用**：`SubAccountUsageSection` → `SubAccountUsage.vue`（三 Tab 底部均显示）。

## 4. 页级共用区（三 Tab 都要看一眼）

即使只改某一 Tab，闭合**整页** L4 前仍须验收：

- `PageHeaderSection`：标题区 + 顶栏导出（BCP/CHC/ICM）
- `ProductTabSection`：TabsList **满宽 grid 三等分**（禁止 `el-tabs`；禁止条满宽钮缩左）— **须在 convert 按** [`page_patterns.md`](../../references/convert/page_patterns.md) **CPG-F 落盘**，ui-parity 只精修 Δpx
- `SubAccountUsageSection`：搜索、导出、多级表头、分页文案（ILP + 表格视觉）

## 5. 反模式（MSP）

| ID | 反模式 |
|----|--------|
| MSP-1 | 只改 `LiveUsage`，合规/文本 Tab 仍为 convert 占位 |
| MSP-2 | 切到合规 Tab 只见 `SubAccountUsage`（中间 Section 未渲染或高度为 0） |
| MSP-3 | 把 Qa 内「排行表」与底部「子账号表」混为一张表 |
| MSP-4 | 页 L4=✅ 但任 Tab 无独立框体表行 |
| MSP-5 | ProductTab 在 ui-parity 才改布局；convert 阶段已误译 `sm:inline-flex`（应回 **ksp-atomic-converter** CPG-F） |

## 6. 产物

| 文件 | 内容 |
|------|------|
| `ui-parity/<Page>-section-stack.md` | §1 React 渲染栈 + Vue 映射表 |
| `ui-parity/<Page>-l4-frame-table.md` | 每 Tab 关键框体 + 共用区 |
| `ui-parity/<Page>-interaction-checklist.md` | 每 Tab 交互（ILP） |

三份齐全且通过 → 该页 **L4=✅**。
