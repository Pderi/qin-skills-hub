# 业务页面一键生成请求模板

## 极简版（推荐 — 单页面）

```text
请用 vue-page-orchestrator 生成【模块名】页面。
需求：{一句话描述功能}。
主题：{theme-a/theme-b，可不填}。
```

> **硬性前置要求：**
> - Agent 必须先读取 `vue-style-system/default-style-spec.md` 规范文件
> - Agent 必须按 `vue-style-system/style-regression-checklist.md` 回归验收
> - 若信息不足，Agent 必须先补问再开发
> - 若当前目录尚未搭建 Vue 工程，Agent 必须先完成脚手架初始化再开发

## 标准版（单页面 — 信息更全）

```text
请用 vue-page-orchestrator 按规范生成业务页面。
模块名：{如 合同管理}
页面类型：{CRUD / dashboard / detail}
功能点：{查询、分页、新增、编辑、删除、导出}
字段：{查询字段、表格列、表单字段}
数据阶段：{mock / 对接后端}
主题：{theme-a / theme-b}
```

## 需求文档驱动版（大型需求 — 多页面）

当用户有一份完整的需求设计文档，包含多个模块/页面时使用此模板：

```text
请用 vue-page-orchestrator 读取需求设计文档并按规范逐页生成。
文档位置：{docs/xxx-design.md 或文件路径}
主题：{theme-a/theme-b，可不填}
数据阶段：{mock / 对接后端，可不填}

要求：
1. 先解析需求文档，生成执行计划（docs/execution-plan.md）
2. 逐页开发，每页完成后验证构建
3. 全部完成后做风格回归验收
```

> **Agent 处理流程（自动执行，无需用户指定）：**
> 1. Phase 0: 读取需求文档 → 生成执行计划 → 用户确认
> 2. Phase 1: 检查脚手架（缺失则搭建）
> 3. Phase 2: 逐页开发（一次一个页面，完成验证后再做下一个）
> 4. Phase 3: 全局风格回归 + 构建验收
>
> **详见：** `requirement-analysis-guide.md`

## 继续未完成任务版（中断恢复）

当之前的多页开发被中断，需要从断点继续时：

```text
请用 vue-page-orchestrator 继续未完成的任务。
```

> **Agent 处理流程（自动执行）：**
> 1. 读取 `docs/execution-plan.md` 检查进度状态
> 2. 找到第一个 ⬜/❌/🔄 状态的页面
> 3. 从该页面继续逐页开发
> 4. 全部完成后做全局验收

## 示例

### 单页面示例

```text
请用 vue-page-orchestrator 按规范生成业务页面。
模块名：供应商管理
页面类型：CRUD
功能点：查询、分页、新增、编辑、删除、导出
字段：名称、编码、联系人、风险等级、状态、更新时间
数据阶段：mock
主题：theme-a
```

### 大型需求文档示例

```text
请用 vue-page-orchestrator 读取需求设计文档并按规范逐页生成。
文档位置：docs/债务融资模块设计文档.md
```
