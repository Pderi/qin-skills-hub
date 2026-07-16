# 结构化规范模块说明

> 版本: 2.2.0 | 来源: ksp-spec.ts

本文档说明 `getSpecModule()` 返回的 10 个结构化规范模块。

---

## 模块列表

| 模块 | 类型 | 说明 |
|------|------|------|
| `codeStyle` | `CodeStyleSpec` | Prettier + ESLint 配置，缩进/引号/分号/尾随逗号等规则 |
| `naming` | `NamingSpec` | 组件/函数/变量/布尔/常量/路由键/props/emit/样式类名命名 |
| `techStack` | `TechStackSpec` | 必须/禁止使用的框架和库，CDN外置依赖，导入顺序 |
| `directory` | `DirectorySpec` | 标准目录结构树（含hooks/、svg-icon/）、每个目录职责、文件放置位置 |
| `component` | `ComponentSpec` | SFC结构顺序、script setup语法、Props/Emits类型安全 |
| `api` | `ApiSpec` | request使用规范、API文件放置、拦截器约定、SUCCESS_CODE |
| `store` | `StoreSpec` | useStore用法、内置模块(user/permission/app)、扩展模块编写 |
| `route` | `RouteSpec` | 路由表格式、layout.name="main"约束、路由守卫 |
| `style` | `StyleSpec` | scoped+Less、全局样式位置、主题/变量、类名kebab-case |
| `migration` | `MigrationSpec` | 7步迁移流程、步骤输入输出、质量门禁 |

---

## v2.0 新增验证规则

`validateCode()` 中 v2.0 新增的检测项：

| 检测项 | 严重度 | 规则ID |
|--------|--------|--------|
| Store模块名与内置模块冲突（user/permission/app） | error | store/naming-conflict |
| layout.name 不为 "main" | error | route/layout-name |
| ApiResponse 字段与拦截器不一致（data/result混用） | warning | api/field-mismatch |
| `: any` / `as any` 类型使用 | warning | type/no-any |
| `declare const window: any` | warning | type/declaration |

---

## v2.1 新增/修复验证规则

`validateCode()` 中 v2.1 的变更：

| 检测项 | 严重度 | 变更类型 | 说明 |
|--------|--------|----------|------|
| SFC顺序检测 | error | 🐛修复 | 修复 `-1` 边界bug：当缺少某个标签时不再误报 |
| defineProps运行时声明 | warning | 🐛修复 | 修复检测逻辑：`defineProps<{...}>()` 不再误报，仅 `defineProps({...})` 报warning |
| defineEmits数组声明 | warning | ✨新增 | 检测 `defineEmits([...])` 运行时声明 |
| ESM `__dirname` 使用 | error | ✨新增 | ESM中不可使用`__dirname`，应使用`import.meta.url` |
| RouteRecordRaw[]格式 | warning | ✨新增 | 检测路由表使用了非规范格式 |
| 导入顺序 | warning | ✨新增 | Vue核心/框架导入应在API导入之前 |
| JSON格式验证 | error | ✨新增 | `type='json'` 时验证JSON语法 |
| Markdown标题检查 | warning | ✨新增 | `type='markdown'` 时检查文档是否包含标题 |
| 双引号检测 | warning | 🐛修复 | 改进：排除import语句后再检测双引号 |
| KspConfig.excludedRules | - | ✨新增 | `validateCode()` 现在支持 `config` 参数，被排除的规则不再报告 |
| KspConfig.customRules | - | ✨新增 | 自定义验证规则现在会追加到检测结果中 |

---

## v2.2 新增/修复验证规则

`validateCode()` 中 v2.2 的变更：

| 检测项 | 严重度 | 变更类型 | 说明 |
|--------|--------|----------|------|
| `import axios` 误报修复 | error | 🐛修复 | 排除 `src/utils/request` 和 `src/api/` 文件中的合法 axios 导入，仅对业务代码报错 |
| `<script setup>` 缺少 `lang="ts"` | warning | ✨新增 | 检测 `<script setup>` 未添加 `lang="ts"` |
| 尾随逗号（trailingComma） | warning | ✨新增 | 检测对象/数组末尾的多余逗号，与 `trailingComma: "none"` 一致 |
| 箭头函数单参数括号 | warning | ✨新增 | 检测单参数箭头函数使用括号 `(x) => {}`，与 `arrowParens: "avoid"` 一致 |
| 样式类名 kebab-case | warning | ✨新增 | 检测 `<style>` 中的类名是否为 kebab-case，排除 Less 变量/mixins |
| SKILL.md 新增 Code Generation Guardrails | - | ✨新增 | 添加"代码生成强制约束"段，12条硬约束+10条软约束，确保其他 Skill 生成代码时严格遵守规范 |

---

## v2.1 新增命名转换工具函数

| 函数 | 输入 → 输出 | 示例 |
|------|-------------|------|
| `toPascalCase(str)` | 任意 → PascalCase | `my-component` → `MyComponent` |
| `toCamelCase(str)` | 任意 → camelCase | `my-component` → `myComponent` |
| `toKebabCase(str)` | 任意 → kebab-case | `MyComponent` → `my-component` |
| `toScreamingSnakeCase(str)` | 任意 → SCREAMING_SNAKE_CASE | `myComponent` → `MY_COMPONENT` |
| `camelToPascalCase(str)` | camelCase → PascalCase | `myComponent` → `MyComponent` |
| `pascalToCamelCase(str)` | PascalCase → camelCase | `MyComponent` → `myComponent` |
| `convertNaming(name, format)` | 任意 → 指定格式 | 通用转换入口 |