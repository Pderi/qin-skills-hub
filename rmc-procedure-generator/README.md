# RMC 风控存储过程生成器

基于 Cursor/CodeBuddy Skill 机制，为 RMC 风控系统自动生成符合规范的 Oracle 存储过程代码。

## 项目结构

```
rmc-procedure-generator/
├── SKILL.md                     # Skill 主文件（触发条件、分类判定、Checklist）
├── PROJECT_CONTEX_ORA_SP.md     # 核心工程上下文（架构、设计决策、代码范例）
├── README.md                    # 本文件
├── vldata.sql.example           # 部署主清单示例
├── check_prc.py                 # .prc 文件规范校验脚本
├── tab/                         # 表结构定义（AI 生成代码前必读）
│   ├── FORMAT.md                # .tab 文件格式规范
│   ├── t_rmc_client_rating.tab  # 客户风险评级表
│   ├── t_rmc_risk_rule.tab      # 评分规则配置表
│   ├── t_client_info.tab        # 客户基础信息表
│   ├── t_rmc_rating_history.tab # 评级变更历史表
│   ├── t_rmc_monitor_result.tab # 交易监控结果表
│   ├── t_rmc_monitor_detail.tab # 交易监控明细表
│   ├── t_rmc_monitor_summary.tab# 监控汇总表
│   ├── t_rmc_alert.tab          # 风险预警表
│   ├── t_rmc_alert_rule.tab     # 预警规则配置表
│   ├── t_rmc_alert_log.tab      # 预警操作日志表
│   └── t_rmc_stats_risk.tab     # 风险指标统计表
├── rules/                       # 开发规范
│   ├── 通用规范.md              # 命名、参数、返回值、异常处理、分页等（唯一权威源）
│   ├── 客户评级类.md            # 评分计算、评级调整、变更历史
│   ├── 交易监控类.md            # 规则匹配、限额检查、批量监控
│   ├── 预警管理类.md            # 预警生成、分派、处置、升级
│   └── 统计报表类.md            # 聚合统计、时间区间、同比环比
├── template/                    # 代码模板（7 个完整模板）
│   ├── 新增模板_A.prc
│   ├── 修改模板_U.prc
│   ├── 删除模板_D.prc
│   ├── 查询模板_Q.prc
│   ├── 批处理前置模板_BEFORE.prc
│   ├── 批处理后置模板_AFTER.prc
│   └── 统计报表模板_PS.prc
├── tools/                       # 工具脚本
│   ├── check_prc.py             # .prc 文件规范校验脚本
│   └── vldata.sql.example       # 部署主清单示例
└── demo/                        # 示例代码（7 个完整示例）
    ├── P_RMC100200_A(客户评级类).prc
    ├── P_RMC100200_U(客户评级类).prc
    ├── P_RMC100200_D(客户评级类).prc
    ├── P_RMC100200_Q(客户评级类).prc
    ├── P_RMC100300_BEFORE_AFTER(交易监控类).prc
    ├── P_RMC100400_U(预警管理类).prc
    └── PS_RMC100500(统计报表类).prc
```

## 快速开始

### 安装 Skill

将本项目目录放置到 Cursor/CodeBuddy 的 skills 路径下：

```
.cursor/skills/rmc-procedure-generator/
```

或通过 Cursor/CodeBuddy 设置中的 Skills 配置添加。

### 使用方式

安装后，在 Cursor/CodeBuddy 对话中直接描述你的风控开发需求即可。Skill 会自动：

1. **分类判定** — 根据需求关键词自动识别分类（客户评级/交易监控/预警管理/统计报表）
2. **加载规范** — 读取表定义、编码规范和代码模板
3. **生成代码** — 输出符合 RMC 标准的存储过程代码

### 示例对话

| 你说的 | Skill 做的事 |
|--------|-------------|
| 帮我写一个客户风险评分的新增和查询存储过程 | 生成 `_A` 和 `_Q` 两个过程 |
| 交易监控的批处理怎么写 | 生成 `_BEFORE` + `_AFTER` 模式 |
| 预警处置的修改过程 | 生成 `_U` 过程，含状态校验和日志 |
| 月度风险指标统计报表 | 生成 `PS_` 过程，含时间区间计算 |
| 帮我写 P_RMC100500 的增删改查 | 生成 `_A`/`_U`/`_D`/`_Q` 四个过程 |
| 给 P_RMC100200_A 加一个评分来源字段 | 增量修改，同步更新 INSERT 列和 VALUES |

## 业务分类说明

| 分类 | 适用场景 | 典型关键词 |
|------|---------|-----------|
| **客户评级类** | 风险评分计算、评级调整、客户画像 | 客户评级、风险评分、评级调整 |
| **交易监控类** | 异常交易检测、限额管理、大额交易 | 交易监控、限额、大额交易 |
| **预警管理类** | 预警生成与分派、处置流程、升级 | 预警、告警、预警处置、预警关闭 |
| **统计报表类** | 风险指标统计、监管报表、趋势分析 | 统计、报表、汇总、分析 |

> 跨分类时，以核心业务对象为主分类，操作模式（CRUD/批处理/统计）为辅助。详见 `SKILL.md` 中的模糊场景决策指南。

## 代码规范要点

### 命名规则

```
过程名:   RMC.P_RMC{6位功能号}_{后缀}
文件名:   p_rmc{6位功能号}_{后缀}.prc
入参:     I_ 前缀（如 I_BUSI_DATE）
出参:     O_ 前缀（如 O_RETURN_CODE）
变量:     V_ 前缀（如 V_PK_ID）
```

### 操作后缀

| 后缀 | 含义 | 典型模式 |
|------|------|---------|
| `_A` | 新增 | INSERT + SYS_GUID() 主键 |
| `_U` | 修改 | UPDATE + SYSDATE 刷新 |
| `_D` | 删除 | DELETE（物理删除或逻辑删除） |
| `_Q` | 查询 | CURSORTYPE + ROWNUM 分页 |
| `_BEFORE` | 批处理前置 | 清理中间表 |
| `_AFTER` | 批处理后置 | 汇总统计 |
| `PS_` | 统计报表 | 多段聚合 + 时间区间 |

### 返回值约定

- 成功：`O_RETURN_CODE := 0`，`O_RETURN_MSG := '执行成功'`
- 业务错误：`O_RETURN_CODE := -1`
- 系统错误：`O_RETURN_CODE := SQLCODE`

### 标准审计字段

所有 RMD 业务表默认包含：`CREATE_USER`、`CREATE_TIME`、`UPDATE_USER`、`UPDATE_TIME`

### 异常处理（每个过程必须包含）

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

## 工程工具

### .prc 文件校验

```bash
# 检查单个文件
python tools/check_prc.py path/to/file.prc

# 检查目录下所有 .prc 文件
python tools/check_prc.py .
```

校验项包括：GO_ERROR 声明、WHEN OTHERS 异常处理、返回值、ROLLBACK、Wolf 文件头、SYS_GUID()、ROWNUM 分页等。

### 部署清单维护

新增过程后，参考 `vldata.sql.example` 格式在 `vldata.sql` 中添加条目：

```sql
prompt >>> 编译 P_RMCXXXXXX_A (中文说明)
@@p_rmcxxxxxx_a.prc
```

### 表结构定义

在 `tab/` 目录下添加 `.tab` 文件来定义新表结构，格式参考 `tab/FORMAT.md`。AI 生成代码时会自动读取这些定义来确认字段名和类型。

## 与 AML Skill 的区别

| 维度 | AML 存储过程 | RMC 风控存储过程 |
|------|-------------|-----------------|
| Schema | `AMLCONFIG` | `RMC`（业务表在 `RMD`） |
| 操作模式 | 单过程 | `_A`/`_U`/`_D`/`_Q` 拆分 |
| 查询返回 | 结果表 | `WOLF.TYPES.CURSORTYPE` |
| 分页方式 | 无 | `ROWNUM` + `I_PAGE_NUM`/`I_PAGE_SIZE` |
| 日志要求 | `amldata.t_exec_log` 强制 | `O_RETURN_MSG` 返回 |
| 文件头 | 标准注释 | Wolf 模板（`copyright wolf 1.0`） |

## 自定义扩展

### 补充表结构

在 `tab/` 目录添加 `.tab` 表定义文件：

```
tab/
├── t_new_table.tab       # 新表定义
└── ...
```

`.tab` 文件格式详见 `tab/FORMAT.md`。

### 补充示例

在 `demo/` 文件夹添加更多实际业务场景的 `.prc` 示例，AI 生成代码时会参考这些示例保持风格一致。命名规范：`P_RMC{功能号}_{后缀}({分类}).prc`

### 补充分类

如需新增业务分类：

1. 在 `rules/` 下新增 `{分类名}.md` 规范文件
2. 在 `tab/` 下补充对应表定义
3. 在 `SKILL.md` 的分类表中添加对应条目
4. 按需在 `template/` 和 `demo/` 中补充模板和示例

## 技术要求

- Oracle PL/SQL
- SQL*Plus / SQLcl 部署
- `WOLF.TYPES.CURSORTYPE` 公共类型
- `vldata.sql` 批量编译清单
