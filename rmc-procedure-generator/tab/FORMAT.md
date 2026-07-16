# .tab 表定义文件格式规范

## 文件命名

```
t_<表名小写>.tab
```

例：`t_rmc_client_rating.tab` 对应表 `RMD.T_RMC_CLIENT_RATING`

## 文件格式

每个 `.tab` 文件包含以下三部分：

```
-- ============================================================
-- 表名:   RMD.T_RMC_XXX
-- 说明:   中文表说明
-- ============================================================
-- COLUMN_NAME     DATA_TYPE           NULLABLE  DEFAULT     COMMENT
-- ------------------------------------------------------------
PK_ID           VARCHAR2(80)        NOT NULL              主键
BUSI_DATE       VARCHAR2(8)                               业务日期(YYYYMMDD)
CLIENT_ID       VARCHAR2(80)                              客户编号
COLUMN_NAME     NUMBER(18,2)                              金额（保留2位小数）
RATE_FIELD      NUMBER(5,4)                               百分率（落库为小数，如0.12表示12%）
STATUS          VARCHAR2(20)        DEFAULT '0'           状态码
CREATE_USER     VARCHAR2(80)                              创建人
CREATE_TIME     DATE                                     创建时间
UPDATE_USER     VARCHAR2(80)                              修改人
UPDATE_TIME     DATE                                     修改时间
REMARK          VARCHAR2(500)                             备注
```

## 字段说明

| 列 | 含义 | 是否必填 |
|----|------|---------|
| COLUMN_NAME | 列名（大写） | 是 |
| DATA_TYPE | Oracle 数据类型及精度 | 是 |
| NULLABLE | 是否可空（NOT NULL 或留空） | 否 |
| DEFAULT | 默认值 | 否 |
| COMMENT | 中文注释 | 是 |

## AI 使用规则

1. 生成代码时，**必须**优先读取 `tab/` 下的表定义获取字段名和类型
2. 如无对应 `.tab` 文件，在代码注释中标注 `-- 待确认: 表名/字段名` 
3. `_A` 的 INSERT 列必须与 `.tab` 中定义一致（排除数据库自动生成的列）
4. `_Q` 的 SELECT 列应从 `.tab` 中选取，并附加中文行尾注释
5. 百分率字段在 `.tab` 中标注 `NUMBER(5,4)` 等，落库为小数，查询时乘以 100

## 标准审计字段

所有 RMD 业务表必须包含以下审计列（无需在 `.tab` 中重复声明，默认存在）：

| 列名 | 类型 | 说明 |
|------|------|------|
| CREATE_USER | VARCHAR2(80) | 创建人，INSERT 时取 I_USER |
| CREATE_TIME | DATE | 创建时间，INSERT 时取 SYSDATE |
| UPDATE_USER | VARCHAR2(80) | 修改人，INSERT/UPDATE 时取 I_USER |
| UPDATE_TIME | DATE | 修改时间，UPDATE 时取 SYSDATE |
