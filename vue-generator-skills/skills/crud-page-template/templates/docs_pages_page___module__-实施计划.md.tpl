# page-__module__ 实施计划

## 实现目标

- 基于统一 CRUD 模板完成页面开发
- 保持与现有系统 UI/交互风格一致
- 提供分页、查询、重置、创建、编辑、删除、导出能力

## 改动文件

- `src/types/__module__.ts`
- `src/api/modules/__module__.ts`
- `src/stores/__module__.ts`
- `src/views/__module__/__Module__View.vue`
- `src/views/__module__/schema.ts`
- `src/router/index.ts`（按需）

## 核心步骤

1. 定义类型与分页协议
2. 完成 API mock 与导出接口
3. 完成 store（列表、弹窗、toast、导出）
4. 完成页面视图与表单交互
5. 联调路由与菜单入口
6. 构建验证并更新文档

## 风险与回退

- 风险：字段配置不完整导致页面/接口不匹配
- 回退：先以 schema 默认字段跑通，再补齐业务字段

## 验证方式

- 手工验证：查询/重置/分页/增删改/导出
- 技术验证：`npm run build`
- 文档验证：同步更新 `docs/进度追踪.md`、`memory.md`、`error.md`
