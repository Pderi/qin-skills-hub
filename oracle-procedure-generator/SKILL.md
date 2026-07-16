---
name: oracle-procedure-generator
description: Use when generating Oracle stored procedures for AML monitoring systems, when user mentions fund monitoring or trade monitoring, or when creating design documents and code for AMLCONFIG procedures.
---

# Oracle Stored Procedure Generator

## Overview

Generates design documents and Oracle stored procedures for AML (Anti-Money Laundering) monitoring systems. **MUST classify as "资金类" or "交易类" FIRST**, then load corresponding knowledge base files before writing ANY code.

## When to Use

- User asks to create AML monitoring stored procedure
- User mentions "资金类" (fund-related) or "交易类" (trade-related) monitoring
- User needs design document for Oracle procedure
- Keywords: 资金流水, 银证转账, 交易监控, 交割, 可疑行为监控

## Critical Rules (Baseline Failures Prevention)

### MUST DO - Before Writing ANY Code

1. **Classify First**
   - 资金类: 资金流水, 银证转账, 资金内转 → Use `hist.t_fundjour`, `hist.t_banktransfer`
   - 交易类: 交割, 证券交易, 股票买卖 → Use `hist.t_deliver`

2. **Load Knowledge Base (ALL FOUR) - Read COMPLETELY**
   ```
   [rules]    → {skill-dir}/rules/资金类.md OR 交易类.md
   [tab]      → {skill-dir}/tab/*.tab (required tables)
   [template] → {skill-dir}/template/资金类.prc OR 交易类.prc
   [demo]     → {skill-dir}/demo/*资金类*.prc OR *交易类*.prc
   ```
   
   > **Note**: `{skill-dir}` = `.cursor/skills/oracle-procedure-generator/`
   
   **[rules] 必读章节（不可跳过）**：
   - 二、需求分析阶段 → 需求文档规范
   - 三、设计阶段 → 设计文档规范、源数据表选取规则
   - 五、代码实现阶段 → 存储过程规范、代码实现要点
   
   **禁止选择性阅读**："文件太长只看部分" = 遗漏关键规则

3. **Verify Table Structures**
   - Every table name MUST match [tab] files exactly
   - Every field name MUST match [tab] definitions exactly
   - NO guessing table/field names

### Red Flags - STOP Immediately

If you find yourself thinking:
- "我可以凭经验写" → STOP. Read [tab] files first.
- "时间紧迫，先出一版" → STOP. Follow complete process.
- "表名后面可以改" → STOP. Verify with [tab] NOW.
- "规范不影响功能" → STOP. Rules exist for system integration.
- "只改最明显的部分" → STOP. Follow ALL rules.
- "先完成再完美" → STOP. Do it right the first time.
- "文件太长只看关键部分" → STOP. Read 必读章节 completely.
- "设计文档按自己方式写" → STOP. Follow [rules] 设计文档规范.
- "Checklist 是建议" → STOP. Checklist is MANDATORY.

### Rationalization Table

| Excuse | Reality |
|--------|---------|
| "时间紧迫，先出一版" | Wrong code costs more time to fix. Read knowledge base first (30 min saves hours). |
| "我有经验，可以凭记忆写" | Memory fails. Field names like `deal_balance` vs `deal_amount` matter. Verify. |
| "业务逻辑对就行" | Missing logs, exception handling = system integration failure. |
| "删除已有工作太浪费" | Fixing non-compliant code costs more. Start correctly. |
| "快速浏览前几行就够了" | Critical fields often in middle/end. Read COMPLETE files. |
| "文件太长只看关键部分" | "关键部分" is your guess. 必读章节 are defined - read them ALL. |
| "设计文档格式不重要" | [rules] defines exact structure. Non-compliant docs get rejected. |
| "Checklist只是建议" | Checklist is MANDATORY. Every unchecked item = potential failure. |

## Procedure Structure (from [template])

```sql
CREATE OR REPLACE PROCEDURE AMLCONFIG.P_[功能编号](
    I_BUSI_DATE   IN varchar2,      -- 业务日期 (NOT p_busi_date)
    O_RETURN_MSG  OUT VARCHAR2,     -- 返回消息 (NOT p_return_msg)
    O_RETURN_CODE OUT INTEGER       -- 返回码 INTEGER (NOT NUMBER)
) IS
  -- Standard header (from [template])
  -- Standard variables: v_op_object, v_busi_date, v_us_rmb, v_hk_rmb...
  -- Standard flow: init → config → extract → process → results
  -- Standard logging: amldata.t_exec_log after EACH step
  -- Standard exception: wolf.p_error_log
```

## Required Steps (from [rules])

1. **Init**: `v_busi_date := i_busi_date;`
2. **Exchange rates**: `v_us_rmb := wolf.f_get_moneyrate(v_busi_date, '1', '0');`
3. **Config from tables**: `amlconfig.t_exp_func_conf`, `amlconfig.t_rst_threshold_common`
4. **Date calculation**: `wolf.f_get_tradedate()` (NOT simple subtraction)
5. **Data extraction**: Join with `sett.t_cif_client_info`, `sett.t_pub_branch`, `amlconfig.t_busi_flag`
6. **Currency conversion**: `abs(occur_balance) * decode(money_type, '1', v_us_rmb, '2', v_hk_rmb, 1)`
7. **Client filtering**: White list, cancelled clients check
8. **Threshold matching**: From `amlconfig.t_rst_threshold`
9. **Exemption check**: NOT EXISTS on historical alerts
10. **Results**: Generate `t_rst_XXX_t` (summary) and `t_rst_XXX_d` (detail)
11. **Logging**: Insert to `amldata.t_exec_log` after EACH delete/insert

## Quick Reference

### 资金类 Source Tables
| Purpose | Table |
|---------|-------|
| Fund journal | `hist.t_fundjour` |
| Bank transfer | `hist.t_banktransfer` |
| Client info | `sett.t_cif_client_info` |
| Branch | `sett.t_pub_branch` |
| Bank account | `sett.t_nor_bankaccount` |

### 交易类 Source Tables
| Purpose | Table |
|---------|-------|
| Delivery | `hist.t_deliver` |
| Stock info | `sett.t_pub_stock` |
| Client info | `sett.t_cif_client_info` |
| Branch | `sett.t_pub_branch` |

### Config Tables (Both Types)
| Purpose | Table |
|---------|-------|
| Function config | `amlconfig.t_exp_func_conf` |
| Common threshold | `amlconfig.t_rst_threshold_common` |
| Client threshold | `amlconfig.t_rst_threshold` |
| Business flag | `amlconfig.t_busi_flag` |
| White list | `amldata.t_white_list` |
| Exec log | `amldata.t_exec_log` |

## Design Document Structure (from [rules])

**MANDATORY** - Follow [rules] 设计文档规范 exactly:

1. **概述**: 系统名称、功能名称、功能编号、功能概述
2. **算法逻辑**: 监控维度、可疑行为定义、处理流程(mermaid)、核心处理逻辑
3. **表结构设计**: 源数据表(from [tab])、结果表、临时表、阈值配置表
4. **表血缘关系**: 使用mermaid语法绘制数据流转图

**禁止自定义格式** - 设计文档格式不是建议，是规范要求。

## Output Checklist (MANDATORY)

**Every item MUST be checked before delivering. No exceptions.**

- [ ] Classified as 资金类 or 交易类
- [ ] Read ALL [rules] for the type
- [ ] Verified ALL table names against [tab]
- [ ] Verified ALL field names against [tab]
- [ ] Used [template] structure exactly
- [ ] Compared with [demo] example
- [ ] Parameter names: I_BUSI_DATE, O_RETURN_MSG, O_RETURN_CODE
- [ ] Standard header comments included
- [ ] Standard variables defined
- [ ] Exchange rate conversion included
- [ ] wolf.f_get_tradedate() for date calculation
- [ ] Execution logging after EACH step
- [ ] wolf.p_error_log in exception handler
- [ ] Generated both summary table (_t) and detail table (_d)

## Common Mistakes (from Baseline Testing)

| Mistake | Correct |
|---------|---------|
| `p_busi_date` | `I_BUSI_DATE` |
| `p_return_code OUT NUMBER` | `O_RETURN_CODE OUT INTEGER` |
| `busi_date VARCHAR2(8)` | `v_busi_date CHAR(8)` |
| `fund_journal` | `hist.t_fundjour` |
| `t_trade` | `hist.t_deliver` |
| Date - 10 | `wolf.f_get_tradedate(v_busi_date, 1-10)` |
| Missing exec_log | Insert after EVERY delete/insert |
| Hard-coded thresholds | Get from `t_rst_threshold` |
