---
name: rmc-procedure-generator
description: Use when generating Oracle stored procedures for RMC risk control systems, when user mentions CRUD operations, batch processing, risk rating, trade monitoring, or alert management. Supports _A(add)/_U(update)/_D(delete)/_Q(query)/_BEFORE/_AFTER(batch)/_PS(report) pattern.
---

# RMC Oracle 存储过程生成器

## Overview

为 RMC 风控系统生成 Oracle 存储过程代码和设计文档。基于 `_A/_U/_D/_Q/_BEFORE/_AFTER/_PS` 操作模式，遵循 Wolf 模板规范和 RMC 编码标准。

## When to Use

- 用户要求创建风控系统的存储过程
- 用户提到客户评级、交易监控、预警管理、统计报表
- 用户需要 CRUD 操作过程（`_A`/`_U`/`_D`/`_Q`）
- 用户需要批量处理或统计报表过程（`_BEFORE`/`_AFTER`/`_PS`）
- 用户需要修改已有存储过程（增减字段、调整逻辑）
- 关键词：风控指标、风险评级、交易监控、预警、合规检查、统计报表

## Critical Rules - Before Writing ANY Code

### 1. MUST Classify First

根据业务需求判断分类，然后加载对应知识库：

| 分类 | 触发关键词 | 典型功能 |
|------|-----------|---------|
| **客户评级类** | 客户评级、风险评分、评级调整、客户画像 | 客户风险等级计算、评级变更记录 |
| **交易监控类** | 交易监控、异常交易、限额管理、大额交易 | 交易异常检测、限额检查 |
| **预警管理类** | 预警、告警、预警处置、预警生成、预警关闭 | 预警生成与分派、预警处置流程 |
| **统计报表类** | 统计、报表、汇总、分析、导出 | 风险指标统计、监管报表 |

#### 模糊场景决策指南

当需求跨分类时，按以下规则判定主分类：

| 需求描述 | 主分类 | 辅助模式 | 判定理由 |
|---------|--------|---------|---------|
| "预警结果统计报表" | 预警管理类 | `PS_` 辅助 | 核心业务是预警，统计只是呈现方式 |
| "交易监控规则配置" | 交易监控类 | `_A/_U/_D/_Q` | 规则是监控的一部分，CRUD 是操作模式 |
| "客户评级月度统计" | 客户评级类 | `PS_` 辅助 | 核心业务是评级，统计是附加需求 |
| "大额交易预警生成" | 交易监控类 | 预警管理作参考 | 主流程是交易扫描，预警是输出形式 |
| "风险趋势月报" | 统计报表类 | 多数据源 | 核心是跨维度聚合，无单一业务主表 |
| "预警处置流程" | 预警管理类 | `_U` + 日志 | 核心是状态流转，修改只是操作手段 |

> **原则：看核心业务对象是什么，统计/CRUD 只是操作模式。**

### 2. MUST Load Knowledge Base (Complete Reading Required)

**🔴 最高优先级（必须最先读取，完整阅读，不可跳过任何章节）：**

```
[PROJECT_CONTEX_ORA_SP.md]  → 核心工程上下文（技术栈、架构模式、最佳实践、代码范例）
```

> 工程架构和设计决策的权威来源。

**然后按顺序读取：**

```
[rules/通用规范.md]       → 全局编码规范（命名、类型、返回值、异常处理、分页等唯一权威源）
[rules/{分类}.md]         → 对应分类的详细规则
[tab/{表名}.tab]          → 表结构定义（确认字段名和类型）
[template/]               → 代码模板（_A/_U/_D/_Q/_BEFORE/_AFTER/_PS）
[demo/]                   → 示例代码
```

**必读章节（不可跳过）**：
- `PROJECT_CONTEX_ORA_SP.md` → 全部内容
- 通用规范 → 全部内容
- 对应分类规范 → 全部内容
- 对应 `.tab` 文件 → 确认字段列表

### 3. MUST Verify Table & Field Names

- 所有表名必须在 `RMD` schema 下
- 生成代码前**必须**读取 `tab/` 下的 `.tab` 文件确认字段名和类型
- 如无对应 `.tab` 定义，需在代码注释中标注 `-- 待确认: 表名/字段名`

### Red Flags - STOP Immediately

- "我可以凭经验写" → STOP. 遵循规范和模板。
- "参数名不重要" → STOP. 必须使用 `I_`/`O_`/`V_` 前缀。
- "异常处理后面再加" → STOP. `GO_ERROR` + `WHEN OTHERS` 是强制要求。
- "主键随便用个序列" → STOP. 统一使用 `SYS_GUID()`。
- "分页用 OFFSET/FETCH" → STOP. 统一使用 `ROWNUM` 方案。
- "O_RETURN_CODE 成功用 1" → STOP. 成功固定为 `0`。
- "这个字段名我猜一个" → STOP. 必须查 `.tab` 文件，无则标注待确认。

## Procedure Naming Convention

```
RMC.P_RMC{6位功能号}_{后缀}
```

| 后缀 | 含义 | 说明 |
|------|------|------|
| `_A` | 新增 | INSERT 操作 |
| `_U` | 修改 | UPDATE 操作 |
| `_D` | 删除 | DELETE 操作 |
| `_Q` | 查询 | 分页查询，返回 `CURSORTYPE` |
| `_BEFORE` | 批处理前置 | 清理中间表等准备操作 |
| `_AFTER` | 批处理后置 | 汇总统计等收尾操作 |
| `PS_` | 统计报表 | 聚合计算类过程 |

## Standard Parameters

```sql
-- 新增/修改/删除
(
    I_BUSI_DATE    IN VARCHAR2,       -- 业务日期
    I_USER         IN VARCHAR2,       -- 操作用户
    O_RETURN_MSG   OUT VARCHAR2,      -- 返回消息
    O_RETURN_CODE  OUT INTEGER        -- 返回码
)

-- 查询
(
    RT_CURSOR      OUT WOLF.TYPES.CURSORTYPE,  -- 结果游标
    I_BUSI_DATE    IN VARCHAR2,                 -- 业务日期（可选过滤）
    I_PAGE_NUM     IN NUMBER DEFAULT 0,         -- 页码（从1开始）
    I_PAGE_SIZE    IN NUMBER DEFAULT 0,         -- 每页条数（0=不分页）
    O_TOTAL_COUNT  OUT INTEGER,                 -- 总记录数
    O_RETURN_MSG   OUT VARCHAR2,                -- 返回消息
    O_RETURN_CODE  OUT INTEGER                  -- 返回码
)

-- 批处理前置/后置
(
    I_BUSI_DATE    IN VARCHAR2,       -- 业务日期
    O_RETURN_MSG   OUT VARCHAR2,      -- 返回消息
    O_RETURN_CODE  OUT INTEGER        -- 返回码
)
```

## Standard Code Patterns

### Return Values
- 成功：`O_RETURN_CODE := 0`，`O_RETURN_MSG := '执行成功'`
- 业务错误：`O_RETURN_CODE := -1`，`O_RETURN_MSG := V_ERROR_MSG`
- 系统错误：`O_RETURN_CODE := SQLCODE`，`O_RETURN_MSG := SQLERRM`

### Exception Handling (MANDATORY)
```sql
GO_ERROR EXCEPTION;
-- ...
EXCEPTION
  WHEN GO_ERROR THEN
    O_RETURN_CODE := -1;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
  WHEN OTHERS THEN
    O_RETURN_CODE := SQLCODE;
    O_RETURN_MSG  := SQLERRM;
    ROLLBACK;
```

### Pagination Pattern (_Q)
```sql
IF I_PAGE_NUM < 1 THEN
  SELECT COUNT(1) INTO O_TOTAL_COUNT FROM ... ;
END IF;

OPEN RT_CURSOR FOR
  SELECT * FROM (
    SELECT ..., ROWNUM AS RN FROM ... ORDER BY ...
  ) WHERE (I_PAGE_SIZE = 0 OR (RN > I_PAGE_NUM AND RN <= I_PAGE_NUM + I_PAGE_SIZE));
```

### Optional Filter Pattern
```sql
WHERE (I_XXX IS NULL OR t.COLUMN = I_XXX)
  AND (I_NAME IS NULL OR t.NAME LIKE '%' || I_NAME || '%')
```

### File Header (Wolf Template)
```sql
--#################################################################################
--copyright wolf 1.0
--func_create_begin
--func_name            <中文功能说明>
--func_remark          RMCXXXXXX
--create_date          YYYYMMDD
--func_create_end
--#################################################################################
```

## Multi-File Consistency Rules (生成多文件时必须遵守)

当同一功能号生成多个操作过程（如 `_A/_U/_D/_Q` 四件套）时，必须保证以下一致性：

| 检查项 | 要求 |
|--------|------|
| **表名一致** | 同功能号的所有过程引用同一个 `RMD.T_<TABLE_NAME>` |
| **功能号一致** | `func_remark` 与过程名中的功能号必须相同 |
| **字段子集关系** | `_U` 的 SET 列 ⊆ `_A` 的 INSERT 列（排除 `PK_ID`）；`_Q` 的过滤字段 ⊆ `_A` 的业务字段 |
| **审计字段对齐** | `_A` 含 `CREATE_USER`/`UPDATE_USER`；`_U` 含 `UPDATE_USER`/`UPDATE_TIME` |
| **百分率方向** | `_A/_U` 中 `*_RATE / 100` 落库；`_Q` 中 `*_RATE * 100` 还原显示 |
| **参数名对应** | `_U/_D` 通过 `I_PK_ID` 定位，`I_PK_ID` 须与 `_A` 中 `V_PK_ID` 赋值来源一致 |
| **过滤条件同步** | `_Q` 的 WHERE 条件与 `_A` 的业务逻辑使用的筛选口径一致 |

## Incremental Modification Guide (修改已有过程)

当用户要求修改已有过程（如"给 P_RMC100200_A 加一个字段"）时：

1. **先读取** 对应 `.tab` 文件确认当前字段列表
2. **_A 追加字段**：在 INSERT 的列列表和 VALUES 中同步追加，保持列-值对齐
3. **_U 追加字段**：在 UPDATE SET 子句中追加，并在参数列表中增加对应 `I_` 入参
4. **_Q 追加字段**：在 SELECT 列中追加（含中文行尾注释），如需过滤则增加 `IS NULL OR` 条件和入参
5. **_D 一般无需改动**，除非删除逻辑依赖新字段
6. **同步检查**：修改后验证多文件一致性规则是否仍满足
7. **func_remark 不变**：修改已有过程不改变功能号，但可在 `modify_remark` 行记录修改说明

## Output Checklist (MANDATORY)

- [ ] **已完整读取 `PROJECT_CONTEX_ORA_SP.md`**
- [ ] 已分类（客户评级类/交易监控类/预警管理类/统计报表类）
- [ ] 已完整读取通用规范 + 对应分类规范
- [ ] 已读取 `tab/` 下的表定义，字段名已确认
- [ ] 过程名符合 `RMC.P_RMC{6位功能号}_{后缀}` 格式
- [ ] 入参使用 `I_` 前缀，出参使用 `O_` 前缀
- [ ] 变量使用 `V_` 前缀
- [ ] 主键使用 `SYS_GUID()`
- [ ] 包含 Wolf 文件头注释块，字段填写规范
- [ ] 包含 `GO_ERROR` + `WHEN OTHERS` 异常处理
- [ ] 成功返回 `O_RETURN_CODE := 0`
- [ ] `_Q` 查询使用 `WOLF.TYPES.CURSORTYPE` + `ROWNUM` 分页
- [ ] `_A` 操作包含 `CREATE_USER`/`UPDATE_USER` 审计字段
- [ ] `_U` 操作刷新 `UPDATE_TIME := SYSDATE`
- [ ] 文件末尾保留 `/` 作为编译结束符
- [ ] 百分率字段落库除以 100，查询时乘以 100
- [ ] 多文件生成时，表名、功能号、字段子集关系一致
- [ ] 修改已有过程时，INSERT/UPDATE/SELECT 列同步更新

## Common Mistakes

| 错误写法 | 正确写法 |
|---------|---------|
| `p_busi_date` | `I_BUSI_DATE` |
| `O_RETURN_CODE OUT NUMBER` | `O_RETURN_CODE OUT INTEGER` |
| `O_RETURN_CODE := 1` (成功) | `O_RETURN_CODE := 0` |
| 自定义序列主键 | `SYS_GUID()` |
| `OFFSET/FETCH` 分页 | `ROWNUM` 分页 |
| 省略 `EXCEPTION` | `GO_ERROR` + `WHEN OTHERS` |
| `COMMIT` 放在异常处理后 | `COMMIT` 放在 `BEGIN...EXCEPTION` 之间的成功路径 |
| 跨模块复制不换表名 | 替换所有表名、列名、功能号 |
| 未读 rules/PROJECT_CONTEX_ORA_SP.md 就写代码 | **必须先读完再写** |
| 猜测字段名 | 查 `.tab` 文件，无则标注 `-- 待确认` |
| `_A` 加了字段但 `_Q` 没同步 SELECT | 多文件一致性检查 |
