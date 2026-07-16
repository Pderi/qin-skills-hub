# UI Parity 页面队列（用户进度板）

> Agent 在 **进入阶段 4** 时从 `UI_PARITY_REWORK_PLAN` / `UI_REACT_PARITY_GAP` / 路由表生成；**每完成一页 OPS 更新「状态」与「用户本页动作」**。  
> 对话中须引用本表 **当前行 + N/Total**，见 [`ui_parity_user_guide.md`](ui_parity_user_guide.md)。

| 序 | PageKey | 中文名 | dev 路由 | L4 | 用户本页动作 | 备注 |
|:--:|---------|--------|----------|:--:|--------------|------|
| 0 | Layout | 侧栏与壳层 | `/main/performance-detail`（任业务页验壳） | ⏸ | 首包建议目视侧栏菜单 | G.20 / F.18 |
| 1 | PerformanceDetail | 绩效考核明细 | `/main/performance-detail` | ⏸ | AUTOPARITY：无问题则无需回复 | |
| 2 | PerformanceSummary | 绩效考核汇总 | `/main/performance-summary` | ⏸ | | |
| 3 | PartTimeEvaluation | 兼职合规风控 | `/main/part-time-evaluation` | ⏸ | | |
| 4 | BranchManagerEvaluation | 分支机构专职 | `/main/branch-manager-evaluation` | ⏸ | | |
| 5 | HeadquartersManagerEvaluation | 总部专职 | `/main/hq-manager-evaluation` | ⏸ | | |
| 6 | PerformanceArchive | 绩效档案 | `/main/performance-archive` | ⏸ | | |
| 7 | ContractArchive | 合约档案 | `/main/contract-archive` | ⏸ | | |
| 8 | AnnualStatistics | 年度统计 | `/main/annual-statistics` | ⏸ | | |

**图例**：L4 — ⏸ 待做 · 🔧 进行中 · ✅ 已闭合 · ⚠️ 待用户确认

**AUTOPARITY**：默认开；用户本页动作列在闭合后改为「—（已完成）」。
