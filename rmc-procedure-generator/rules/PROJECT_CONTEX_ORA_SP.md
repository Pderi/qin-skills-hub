# 工程上下文与 AI 编码规范 (Project Context)

## 1. 技术栈 (Technology Stack)
- **核心框架:** Oracle PL/SQL（`CREATE OR REPLACE PROCEDURE`），目标库用户/方案示例：`RMC@ORCL_CS`；业务表多在 **`RMD`** 方案下。
- **状态管理:** 不适用（数据库端过程式逻辑，无前端状态库）。
- **样式/UI库:** 不适用。
- **构建/工具:** 以 **SQL\*Plus / SQLcl 风格脚本** 部署为主；根目录 `vldata.sql` 通过 `@@*.prc` 顺序编译大量过程；过程源文件扩展名为 **`.prc`**，文件末尾保留 **`/`** 作为脚本块结束符。
- **公共类型:** 查询类过程使用 **`WOLF.TYPES.CURSORTYPE`** 作为 `REF CURSOR` 出参类型。

## 2. 工程结构 (Project Structure)
- **根目录 `*.prc`:** 几乎全部业务代码为扁平存放的存储过程源文件，按 **功能编号 + 操作后缀** 拆分，无 `src/` 式分层。
- **`vldata.sql`:** 部署/导出主清单：`set define off`、`spool`、`prompt`、`@@<文件名>.prc` 依次创建过程（可据此确认依赖顺序与对象清单）。示例见 `tools/vldata.sql.example`。
- **命名前缀含义:**
  - **`P_RMC{6位功能号}_{后缀}`:** 标准业务过程；`{功能号}` 与注释块中 `func_remark`（如 `RMC100110`）对应。
  - **后缀惯例:** `_A` 新增、`_U` 修改、`_D` 删除、`_Q` 分页/条件查询；部分模块另有 **`_BEFORE` / `_AFTER`**（批处理前后置，如清理中间表、提交前准备）。
  - **`PS_RMC{功能号}`:** 单文件聚合的统计/报表生成类过程（无 `_A/_U` 拆分时使用）。
  - 少量 **`P_COPY_*`**、**`P_RMC*` + 复合英文名**（如 `review_task`、`submit_task`）表示跨步骤或工作流型过程，仍遵循 `O_RETURN_MSG` / `O_RETURN_CODE` 约定。

## 3. 编码规范 (Coding Guidelines)
- **命名惯例:**
  - 过程对象名: **`RMC.P_RMCNNNNNN_X`**，与文件名 **`p_rmcNNNNNN_x.prc`** 对应（文件系统多为小写，库内标识大写）。
  - 入参: **`I_` + 大写蛇形**（如 `I_BUSI_DATE`、`I_PROJECT_NAME`）；出参: **`O_` + 大写蛇形**（如 `O_RETURN_CODE`）；游标出参常用 **`RT_CURSOR`**。
  - 过程内变量: **`V_` 前缀**（如 `V_PK_ID`、`V_ERROR_MSG`）；业务临时变量可用 **`V_` / `v_`** 混用，新代码建议统一 **`V_`** 与类型 **`NUMBER`/`VARCHAR2`** 大写 以接近现有主体风格。
  - 表别名: 简短小写（如 `t`、`t2`）。
- **文件头注释块（Wolf 模板）:** 过程体开头保留 **`--#################################################################################`** 包围的元数据区：`--copyright wolf 1.0`、`--func_create_begin` … `--func_create_end`，填写 **`--func_name`（中文功能说明）**、**`--func_remark`（功能号）**、**`--create_date`** 等；**`BEFORE` 类空模板** 中可出现全大写关键字占位，与带业务注释的文件并存，新增时以**有业务说明的写法**为准。
- **类型规范:** 参数与列以 **`VARCHAR2` / `NUMBER` / `INTEGER`** 为主；主键常用 **`VARCHAR2(80)`**，赋值 **`V_PK_ID := SYS_GUID()`**。
- **异步处理:** 不适用；过程内以 **`COMMIT`/`ROLLBACK`** 管理事务。
- **返回值约定:** 成功统一 **`O_RETURN_CODE := 0`**、**`O_RETURN_MSG := '执行成功'`**；异常时 **`O_RETURN_CODE`** 为 **`SQLCODE`** 或业务 **`GO_ERROR` 分支的 -1**，**`O_RETURN_MSG`** 承载 **`SQLERRM`** 或自定义 **`V_ERROR_MSG`**。
- **异常处理:** 声明 **`GO_ERROR EXCEPTION`**，**`EXCEPTION` 段**中 **`WHEN GO_ERROR`** 与 **`WHEN OTHERS`** 均 **`ROLLBACK`**，并回写 **`O_RETURN_*`**（与现有 `_A/_U/_D/_Q` 保持一致）。
- **百分率与小数:** 界面或入参多为 **百分比数值**；**落库时除以 100**（如 `_A`/`_U` 中 `*_RATE / 100`），**查询时在 SELECT 中乘以 100** 还原显示，避免重复造不一致换算。
- **查询过滤:** 可选条件采用 **`(I_XXX IS NULL OR 列 = / LIKE I_XXX)`** 模式；模糊查询使用 **`LIKE '%' || I_NAME || '%'`**。
- **分页（`_Q`）:** 常见模式为 **`I_PAGE_NUM` / `I_PAGE_SIZE`（默认 0）**、**`O_TOTAL_COUNT`**；**`I_PAGE_NUM < 1`** 时单独 `COUNT`，列表用 **`ROWNUM AS RN`** 与 **`WHERE (I_PAGE_SIZE = 0 OR (RN > I_PAGE_NUM AND RN <= I_PAGE_NUM + I_PAGE_SIZE))`** 控制窗口（与现有过程对齐后再改）。
- **样式写法:** 不适用；SQL 关键字现有代码中 **`SELECT/INTO/FROM`** 等大小写混用，**新增建议关键字大写、缩进与现网 `_Q/_A` 范例对齐**。

## 4. 核心架构模式 (Architectural Patterns)
- **数据写入:** **`_A`**：`SYS_GUID()` → **`INSERT INTO RMD.T_...`**，审计字段 **`CREATE_USER`/`UPDATE_USER`** 等多来自 **`I_USER`**；部分模块对 **`I_PROCESS_CODE`/`I_SCHEME_ID`** 使用 **`NVL(..., '0')`**，**`HANDLE_DATE`/`HANDLE_STATUS`** 等与流程相关字段在插入时赋默认值（参见 `P_RMC100200_A`）。
- **数据查询:** **`_Q`**：`OPEN RT_CURSOR FOR SELECT ...`，列表字段带中文行尾注释；需要总数时分支统计 **`O_TOTAL_COUNT`**。
- **数据维护:** **`_U`** 按 **`PK_ID`**（或业务主键）更新，并刷新 **`UPDATE_USER`/`UPDATE_TIME := SYSDATE`**；**`_D`** 按模块使用 **`DELETE`** 或 **`INSTR` 拼接逗号分隔列表** 实现批量按名称删除（如酒店板块示例），修改删除语义前需确认调用方约定。
- **批处理:** **`_BEFORE`** 常做 **`DELETE` 中间表/IMP 表** 等；**`_AFTER`** 用于后置汇总或状态推进（依具体模块而定）。
- **复杂报表:** **`PS_*`** 过程内多段 **`SELECT ... INTO`**、日期边界用 **`TRUNC(TO_DATE(...), 'Q')`、`ADD_MONTHS`、`LAST_DAY`** 等计算季度区间。
- **异常与日志:** 无统一日志表模式在样例中强制出现；错误以 **`O_RETURN_MSG`** 传出为主。需要可追溯日志时应在需求中明确表结构，避免擅自引入未约定方案。

## 5. 最佳实践与禁忌 (Best Practices)
- ✅ **推荐做法 (PREFER):**
    - 新过程沿用 **`GO_ERROR` + `WHEN OTHERS` + `ROLLBACK` + `O_RETURN_*`** 标准尾部。
    - 新增/修改与 **`RMD`** 表字段一一对应，**注释与 `INSERT` 列顺序** 保持可读；**主键** 优先 **`SYS_GUID()`** 与现有表一致。
    - **查询出参** 分页过程使用 **`WOLF.TYPES.CURSORTYPE`**，与现有 **`P_RMC* _Q`** 一致。
    - 可选筛选统一用 **`IS NULL OR`**，避免隐式依赖空字符串。
    - 部署变更同步维护 **`vldata.sql`** 中的 **`@@`** 引用与 `prompt` 说明，便于环境可重复执行。
- ❌ **禁止/避免 (AVOID):**
    - 不要在成功路径随意去掉 **`COMMIT`**，或与现有调用方假设的自动提交行为不一致（若改为仅 `ROLLBACK` 不提交，需全局评估）。
    - 不要省略 **`EXCEPTION`** 或改为 **`RAISE`** 而不回写 `O_RETURN_*`**，以免调用方（Java/中间件）无法解析结果。
    - 避免在过程内硬编码与 **`func_remark` 不一致** 的功能号或表名；跨模块复制时务必替换 **表名、列名、功能号**。
    - **禁止**在未确认的情况下改变 **`O_RETURN_CODE` 成功值**（非 0）或 **`O_RETURN_MSG`** 成功文案（依赖方可能判断字符串）。
    - 避免混用多种分页语义；若需 `OFFSET/FETCH`，须与现有 `ROWNUM` 方案及 Oracle 版本统一。

## 6. 代码范例 (Golden Snippets)

### 6.1 标准新增过程骨架（`_A`）

```sql
CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_A(
    I_BUSI_DATE    IN VARCHAR2,
    I_USER           IN VARCHAR2,
    O_RETURN_MSG     OUT VARCHAR2,
    O_RETURN_CODE    OUT INTEGER) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_id
  --version
  --func_name            <中文说明-新增>
  --func_remark          RMCXXXXXX
  --create_date          YYYYMMDD
  --create_programer
  --modify_remark
  --func_create_end
  --#################################################################################
  -- 系统变量
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
  V_PK_ID      VARCHAR2(80);
  --#################################################################################
  --业务变量
  --#################################################################################
BEGIN
  V_PK_ID := SYS_GUID();

  INSERT INTO RMD.T_<TABLE_NAME>
    (PK_ID,
     BUSI_DATE,
     CREATE_USER,
     UPDATE_USER)
  VALUES
    (V_PK_ID,
     I_BUSI_DATE,
     I_USER,
     I_USER);

  O_RETURN_CODE := 0;
  O_RETURN_MSG  := '执行成功';
  COMMIT;
EXCEPTION
  WHEN GO_ERROR THEN
    V_ERROR_CODE  := -1;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
  WHEN OTHERS THEN
    V_ERROR_CODE  := SQLCODE;
    V_ERROR_MSG   := SQLERRM;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
END;
/
```

### 6.2 标准分页查询过程骨架（`_Q`）

```sql
CREATE OR REPLACE PROCEDURE RMC.P_RMCXXXXXX_Q(
    RT_CURSOR      OUT WOLF.TYPES.CURSORTYPE,
    I_BUSI_DATE    VARCHAR2,
    I_PAGE_NUM     IN NUMBER DEFAULT 0,
    I_PAGE_SIZE    IN NUMBER DEFAULT 0,
    O_TOTAL_COUNT  OUT INTEGER,
    O_RETURN_MSG   OUT VARCHAR2,
    O_RETURN_CODE  OUT INTEGER) IS
  --#################################################################################
  --copyright wolf 1.0
  --func_create_begin
  --func_name            <中文说明-查询>
  --func_remark          RMCXXXXXX
  --func_create_end
  --#################################################################################
  GO_ERROR EXCEPTION;
  V_ERROR_MSG  VARCHAR2(1000);
  V_ERROR_CODE INTEGER;
BEGIN
  IF I_PAGE_NUM < 1 THEN
    SELECT COUNT(1)
      INTO O_TOTAL_COUNT
      FROM RMD.T_<TABLE_NAME> t
     WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE);
  END IF;

  OPEN RT_CURSOR FOR
    SELECT *
      FROM (SELECT t.PK_ID,
                   t.BUSI_DATE,
                   ROWNUM AS RN
              FROM RMD.T_<TABLE_NAME> t
             WHERE (I_BUSI_DATE IS NULL OR t.BUSI_DATE = I_BUSI_DATE)
             ORDER BY t.BUSI_DATE DESC)
     WHERE (I_PAGE_SIZE = 0 OR
           (RN > I_PAGE_NUM AND RN <= I_PAGE_NUM + I_PAGE_SIZE));

  O_RETURN_CODE := 0;
  O_RETURN_MSG  := '执行成功';
  COMMIT;
EXCEPTION
  WHEN GO_ERROR THEN
    V_ERROR_CODE  := -1;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
  WHEN OTHERS THEN
    V_ERROR_CODE  := SQLCODE;
    V_ERROR_MSG   := SQLERRM;
    O_RETURN_CODE := V_ERROR_CODE;
    O_RETURN_MSG  := V_ERROR_MSG;
    ROLLBACK;
END;
/
```

---

**说明:** 本仓库以 **Oracle 存储过程 + `vldata.sql` 批量安装** 为主；若后续在同目录增加 Java/前端工程，应在本文件中 **增补对应章节** 或拆分子文档，避免与 PL/SQL 约定混淆。
