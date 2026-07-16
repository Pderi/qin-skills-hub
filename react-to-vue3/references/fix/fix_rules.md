# Auto Fixer - 自动修复规则定义

> 版本: 2.0.0 | 依赖: ksp-spec、ksp-utils | 分类: Migration/Fix

本文档提供 `ksp-auto-fixer` 修复器中所有自动修复规则的精确定义，包含每类错误的检测方法、修复策略、边界条件和修复优先级。

**v2.0 企业级新增**：
- any类型检测（`: any` 和 `as any`）
- 函数参数类型缺失检测
- 修复后自动验证（SFC结构+括号平衡+禁止API检查）
- 批量修复同类错误（按类别分组一次处理）
- 修复结果缓存（LRU 50条，5分钟TTL）
- traceId全链路追踪 + 修复日志自动生成
- 文件备份机制（`.fixer-backups/`）
- 安全代码风格修复（仅处理`<script>`区域）

---

## 1. 修复优先级

修复按以下优先级顺序执行，高优先级的问题先修复：

| 优先级 | 类别 | 说明 |
|--------|------|------|
| P0 | 语法转换 | 影响代码可运行性的语法错误 |
| P0 | SFC结构 | 影响组件解析的结构错误 |
| P1 | 导入路径 | 影响模块加载的路径错误 |
| P1 | 事件绑定 | 影响功能正确性的事件映射错误 |
| P1 | Vue指令 | 影响模板渲染的指令错误 |
| P2 | 命名规范 | 编码规范要求但不影响运行 |
| P2 | 代码风格 | 编码规范要求但不影响运行 |
| P3 | 样式类名 | 最佳实践建议 |

---

## 2. 命名问题修复规则

### 2.1 组件名非PascalCase

**检测方法**：
- 文件名不符合PascalCase（如 `userList.vue` → `UserList.vue`）
- `<script setup>` 中的组件名定义不符合PascalCase

**修复策略**：
```typescript
// 使用 KspValidator.getKspNamingFunction('component') 修正
const toComponentName = getKspNamingFunction('component')
const fixed = toComponentName('user-list') // → 'UserList'
```

**边界条件**：
- 不重命名layout子组件（如 `header.vue` 属于规范允许的小写局部子组件）
- 不重命名 `index.vue`（标准页面入口文件名）
- 重命名文件时需同步更新所有引用

### 2.2 变量/函数名非camelCase

**检测方法**：
- `const` / `let` / `function` 声明的名称包含下划线或全大写

**修复策略**：
```typescript
const toFunction = getKspNamingFunction('function')
const fixed = toFunction('get_user_list') // → 'getUserList'
```

**边界条件**：
- 不修改Pinia store的state属性名（可能影响 useStore访问）
- 不修改Props名（可能影响父组件传递）
- 不修改与后端API字段对应的变量名

### 2.3 样式类名非kebab-case

**检测方法**：
- `class="..."` 或 `:class="..."` 中包含camelCase或PascalCase类名

**修复策略**：
```typescript
const toStyleClass = getKspNamingFunction('styleClass')
const fixed = toStyleClass('PageWrap') // → 'page-wrap'
```

**边界条件**：
- 不修改Element Plus等第三方组件的类名
- 不修改与CSS框架绑定的类名
- 同时需更新 `<style>` 中对应的类选择器

### 2.4 布尔变量缺少is/has前缀

**检测方法**：
- 布尔类型变量（`ref<boolean>`、`const x: boolean`）不以 is/has/should 开头

**修复策略**：
```typescript
const toBoolean = getKspNamingFunction('boolean')
const fixed = toBoolean('loading') // → 'isLoading'
```

**边界条件**：
- 不修改Props中的布尔变量（受父组件约束）
- 同步更新模板中的引用（如 `v-if="loading"` → `v-if="isLoading"`）

### 2.5 常量非SCREAMING_SNAKE_CASE

**检测方法**：
- 使用 `const` 声明且值为字面量（数字/字符串），变量名非大写

**修复策略**：
```typescript
const toConstant = getKspNamingFunction('constant')
const fixed = toConstant('successCode') // → 'SUCCESS_CODE'
```

**边界条件**：
- 不修改导出的常量（可能影响外部引用）
- 区分"常量"与"只读变量"（函数返回值不算常量）

---

## 3. 代码风格修复规则

### 3.1 格式化修复

所有代码风格问题统一通过 `Formatter.formatWithKspSpec()` 修复，包括：

| 问题 | 编码规范 | Prettier配置 |
|------|---------|-------------|
| 缩进 | 2空格 | `tabWidth: 2` |
| 引号 | 单引号 | `singleQuote: true` |
| 分号 | 不使用 | `semi: false` |
| 尾随逗号 | none | `trailingComma: 'none'` |
| 箭头函数参数 | 单参数避免括号 | `arrowParens: 'avoid'` |
| 单行长度 | ≤120 | `printWidth: 120` |

**修复策略**：
```typescript
const { formatted, validation } = await Formatter.formatWithKspSpec(code, filePath)
```

**边界条件**：
- 不格式化非代码内容（如注释中的代码片段）
- 不格式化第三方代码块
- 格式化后需重新验证

---

## 4. 导入路径修复规则

### 4.1 相对路径→@/别名

**检测方法**：
- `from '../...'` 或 `from './...'` 且目标在 `src/` 内

**修复策略**：
```typescript
// 计算相对路径到@/别名的转换
// 例: from '../../components/UserList.vue' → from '@/components/UserList.vue'
```

**边界条件**：
- 只转换 `src/` 目录内的引用
- 不转换 `node_modules` 或外部包的引用
- 同目录下的组件引用（`./`）可选择保留或转换

### 4.2 缺少.vue扩展名

**检测方法**：
- `from '@/views/dashboard/index'` 缺少 `.vue`

**修复策略**：
- 自动添加 `.vue` 扩展名
- 仅对 `@/views/` 和 `@/components/` 下的导入添加

**边界条件**：
- 不对 `.ts` 文件添加 `.vue`
- 不对已有扩展名的导入重复添加

### 4.3 导入顺序不规范

**检测方法**：导入语句未按 编码规范顺序排列

**规范导入顺序**：
1. Vue核心（`vue`、`vue-router`）
2. 第三方库（`element-plus`、`dayjs`）
3. `@/` 别名路径
4. 相对路径

**修复策略**：
```typescript
// 按规范顺序重新排序import语句
// 每组之间保留一个空行
```

### 4.4 未使用的导入

**检测方法**：导入的符号在文件中未使用

**修复策略**：
- 自动删除未使用的导入语句
- 类型导入（`import type`）同样检测

**边界条件**：
- 不删除组件导入（即使模板中未显式引用，Vue SFC编译器可能需要）
- 不删除可能被副作用使用的导入

### 4.5 重复导入

**检测方法**：同一模块被多次导入

**修复策略**：
```typescript
// 合并为单次导入
// import { ref } from 'vue'
// import { computed } from 'vue'
// →
// import { ref, computed } from 'vue'
```

---

## 5. 语法转换修复规则

### 5.1 禁止 `import axios`

**检测方法**：`import axios from 'axios'` 或 `import { ... } from 'axios'`

**修复策略**：
```typescript
// 替换为标准请求方式
// import axios from 'axios' → import requestAuto from '@/utils/request'
// axios.get(url) → requestAuto({ url, method: 'get' })
// axios.post(url, data) → requestAuto({ url, method: 'post', data })
```

**边界条件**：
- 替换后需确认 `@/utils/request` 文件存在
- 需同步修改调用方式

### 5.2 禁止 `window.alert/confirm`

**检测方法**：`window.alert(...)` 或 `window.confirm(...)`

**修复策略**：
```typescript
// window.alert('msg') → ElMessage.warning('msg')
// window.confirm('msg') → ElMessageBox.confirm('msg')
```

**边界条件**：
- 需确保 `ElMessage` / `ElMessageBox` 已导入
- `ElMessageBox.confirm` 参数签名与 `window.confirm` 不同，需调整

### 5.3 禁止 `createRouter`

**检测方法**：`createRouter({ routes })`

**修复策略**：
- 删除 `createRouter` 调用
- 生成路由表对象格式（`export default { layout, ... }`）
- 路由守卫迁移到 `src/router/hooks.ts`

---

## 6. SFC结构修复规则

### 6.1 SFC部分顺序

**检测方法**：`<style>` 在 `<script>` 前，或 `<script>` 在 `<template>` 前

**标准顺序**：
1. `<template>`
2. `<script setup lang="ts">`
3. `<style scoped lang="less">`

**修复策略**：重新排列SFC各部分

### 6.2 缺少 `lang="ts"`

**检测方法**：`<script setup>` 无 `lang="ts"` 属性

**修复策略**：`<script setup>` → `<script setup lang="ts">`

### 6.3 缺少 `scoped` + `lang="less"`

**检测方法**：`<style>` 无 `scoped` 或 `lang="less"` 属性

**修复策略**：`<style>` → `<style scoped lang="less">`

**边界条件**：
- 如果已有 `lang="scss"` 等其他预处理器，不替换
- 如果明确需要全局样式（如layout），保留无 `scoped`

---

## 7. Vue指令修复规则

### 7.1 `v-bind:` 简写

**检测方法**：模板中使用 `v-bind:xxx`

**修复策略**：`v-bind:xxx` → `:xxx`

### 7.2 `v-on:` 简写

**检测方法**：模板中使用 `v-on:xxx`

**修复策略**：`v-on:xxx` → `@xxx`

### 7.3 `v-for` 缺少 `:key`

**检测方法**：`v-for` 指令无配对的 `:key`

**修复策略**：
```html
<!-- 无key -->
<div v-for="item in list">
<!-- 添加key -->
<div v-for="item in list" :key="item.id">
```

**边界条件**：
- 优先使用 `item.id`，无id时使用 `item` 本身或索引
- 使用索引作为key时记录警告

---

## 8. 事件绑定修复规则

### 8.1 React事件→Vue事件

**检测方法**：模板或代码中使用React风格事件名

| React | Vue3 |
|-------|------|
| `onClick` | `@click` |
| `onChange` | `@change` 或 `v-model` |
| `onSubmit` | `@submit` |
| `onInput` | `@input` 或 `v-model` |
| `onFocus` | `@focus` |
| `onBlur` | `@blur` |
| `onKeyDown` | `@keydown` |
| `onKeyUp` | `@keyup` |
| `onMouseEnter` | `@mouseenter` |
| `onMouseLeave` | `@mouseleave` |

**修复策略**：替换为Vue3事件绑定语法

**边界条件**：
- `onChange` → 优先使用 `v-model`（如果是表单元素）
- 事件处理函数签名需适配Vue3参数（如 `@click` 传入 `MouseEvent`）

---

## 9. 样式类名修复规则

### 9.1 `className` → `class`

**检测方法**：模板中使用 `className` 属性

**修复策略**：`className="xxx"` → `class="xxx"`

### 9.2 动态类名语法

**检测方法**：`:class` 绑定语法错误

**修复策略**：
```html
<!-- 错误 -->
<div :class="{ active: isActive, 'text-bold': isBold }">
<!-- 规范推荐（更清晰） -->
<div :class="[isActive && 'active', isBold && 'text-bold']">
```

**边界条件**：
- 对象语法也是合法的，不强制转换
- 仅修复语法错误，不强制统一写法

---

## 10. 修复失败标记规则

以下情况标记为"修复失败"，需人工处理：

1. **3次重试后仍有问题**：修复→验证→不通过，重复3次
2. **修复可能引入新问题**：修改后新增了其他错误
3. **无法确定修复方案**：多种修复方式，无法自动选择
4. **修复可能破坏业务逻辑**：涉及运行时行为的变更
5. **类型推断不确定**：无法确定正确的类型标注
