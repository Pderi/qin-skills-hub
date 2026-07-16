> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Spec（编码规范）

# Spec - Vue3 编码规范唯一来源

## Overview

React→Vue3 转换体系的规范权威来源。将《VUE3_CODING_GUIDELINES_ksp.md》完整嵌入，并提供结构化的机器可读数据。所有其他转换 Skill都依赖此Skill获取规范并强制执行。

**核心原则**：100%自包含，不依赖任何外部文件或服务。原始规范文档一字不差地嵌入，结构化数据从原始文档提取，确保两者完全一致。

### 目标 Vue 工程的 UI 与宿主（与根目录规范一致）

与仓库根目录 **`VUE3_CODING_GUIDELINES_ksp.md` §1** 及嵌入正文一致，**目标侧**约定为：

| 类别 | 必须使用 |
|------|----------|
| 宿主 | **KspBasePlus**（路由、`init()`、`useStore` 等） |
| UI 组件库 | **Element Plus**（CDN + 中文 locale + **`@element-plus/icons-vue`**） |
| 业务组件封装 | **ksaComponents**（须在 **KspBasePlus** **之后** `app.use`） |

**`main.ts` 注册顺序**等细则仍以嵌入规范与 **`getSpecModule('techStack')` / `getSpecModule('component')`** 为准（常见检查项：**ElementPlus → KspBasePlus → ksaComponents** 不得打乱）。

**迁移含义**：源 React 工程若使用 MUI、Radix、Ant Design 等其它 UI 栈，转换产出须**改写为** Element Plus + ksaComponents 下的实现；不得在目标工程中把异栈 UI 库当作**主依赖**落库，除非项目**显式变更规范**并同步更新本 Skill 与嵌入的规范全文。

## When to Use

- 执行React→Vue3转换时，需要查询命名规范、目录结构、组件规范等
- 需要验证生成的代码是否符合编码规范
- 需要获取标准的Prettier/ESLint配置
- 需要了解路由表格式、Store扩展方式、API调用规范、**目标 UI 栈（Element Plus + ksaComponents）**
- 需要获取完整的迁移流程规范
- 其他转换 Skill在执行任务时，应引用此Skill获取规范定义

## API

此Skill通过 `scripts/ksp-spec.ts` 提供以下API：

### 获取原始规范文本
```typescript
getRawSpec(docName: 'coding' | 'all'): string
```
返回完整的原始Markdown规范文档文本，一字不差。

### 获取完整结构化规范
```typescript
getFullSpec(): KspSpec
```
返回所有模块的结构化规范对象。

### 获取指定模块规范
```typescript
getSpecModule(moduleName: SpecModule): SpecModuleData
```
`SpecModule` 可选值：`'codeStyle' | 'naming' | 'techStack' | 'directory' | 'component' | 'api' | 'store' | 'route' | 'style' | 'migration'`

### 验证代码是否符合规范
```typescript
validateCode(code: string, type: 'vue' | 'typescript' | 'json' | 'markdown', config?: KspConfig): ValidationResult
```
对代码进行静态规范检查，返回违规项列表。v2.1新增：支持 `KspConfig` 参数，`excludedRules` 和 `customRules` 现在生效。

### 获取Prettier配置
```typescript
getPrettierConfig(): PrettierConfig
```

### 获取ESLint核心规则
```typescript
getEslintConfig(): EslintConfig
```

### 命名格式转换（v2.1新增）
```typescript
convertNaming(name: string, targetFormat: 'PascalCase' | 'camelCase' | 'kebab-case' | 'SCREAMING_SNAKE_CASE'): string
toPascalCase(str: string): string
toCamelCase(str: string): string
toKebabCase(str: string): string
toScreamingSnakeCase(str: string): string
camelToPascalCase(str: string): string
pascalToCamelCase(str: string): string
```
根据命名规范进行格式转换，支持驼峰、帕斯卡、短横线、全大写下划线之间的互转。

## Structured Spec Modules

| 模块 | 涵盖内容 |
|------|---------|
| codeStyle | Prettier配置、ESLint规则、缩进/引号/分号/尾随逗号等 |
| naming | 组件/函数/变量/布尔/常量/路由键/props/emit/样式类名命名规范 |
| techStack | **Element Plus + ksaComponents + KspBasePlus**、禁止项、CDN 外置依赖、`main.ts` 注册与导入顺序 |
| directory | 标准目录结构、每个目录职责、文件放置位置 |
| component | SFC结构顺序、script setup语法、Props/Emits类型安全、全局组件注册 |
| api | request使用规范、API文件放置、拦截器约定、业务码/错误处理 |
| store | useStore用法、业务状态模块编写、框架内置state保护、命名冲突检测 |
| route | 路由表格式、layout.name约束、路由守卫、禁止createRouter |
| style | scoped+Less、全局样式位置、主题/变量使用 |
| migration | 完整迁移流程、阶段输入输出、质量门禁 |

## Resources

### scripts/
- `ksp-spec.ts` - 完整的TypeScript规范数据源，包含：
  - 原始规范文档全文嵌入
  - 10个结构化规范模块数据
  - 所有API函数实现
  - 代码验证逻辑

### references/
- `coding_guidelines_raw.md` - 原始规范文档完整内容，供需要直接阅读时参考

## Integration with Other Skills

### 与 ksp-utils 的关系

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ 其他转换Skill
```

- **ksp-spec**：唯一规范来源，提供结构化规范数据和验证规则
- **ksp-utils**：规范驱动的工具库，从ksp-spec获取配置和规则，提供可执行的函数：
  - `KspValidator` 模块：**`validateKspCode()` 内部委托 `ksp-spec` 的 `validateCode()`**，与规范脚本保持单一事实来源一致；另支持基于正则的 `customRules`（pattern）及少量文档已述、尚未并入 `validateCode` 的补充项（见 `ksp-utils.ts` 注释）。
  - `Formatter` 模块：**`Formatter.config` / 格式化使用 `ksp-spec` 的 `getPrettierConfig()`**（运行时拉取，避免与 `CODE_STYLE_SPEC.prettier` 漂移）
  - `Common` 模块：命名转换函数与 ksp-spec 的 `getSpecModule('naming')` 保持一致
  - `FormatterWithSpec.formatWithKspSpec()`：格式化+验证一体化，确保输出代码符合ksp-spec规范

### 与 ksp-verifier 的关系

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ ksp-verifier（验证引擎）──→ 转换执行Skill
```

- **ksp-verifier**：三级验证引擎，调用ksp-spec的`validateCode()`执行规范合规性验证（Level 1的4项验证之一）
- ksp-verifier将ksp-spec的规范规则与语义一致性、静态语法、DOM快照验证组合为完整的组件级验证

### 其他Skill使用规范的模式（强制执行）

> **Cursor 等价**：整合后 **只 @ `react-to-vue3`**，并读本包 [`references/spec/README.md`](README.md)（原 `ksp-spec`）。

1. **【强制】先调用 `use_skill("ksp-spec")`** — 加载编码规范
2. **【强制】读取ksp-spec的规范文件** — 读取 `scripts/ksp-spec.ts` 或 `references/coding_guidelines_raw.md`，获取完整规范数据
3. **【强制】再调用 `use_skill("ksp-utils")`** — 加载规范驱动的工具库
4. **【强制】再调用 `use_skill("ksp-verifier")`** — 加载三级验证引擎
5. 调用 `getSpecModule('naming')` 获取命名规范，确保转换后的标识符符合编码规范
6. 调用 `getSpecModule('component')` 获取组件规范，确保SFC结构正确
7. 调用 `getSpecModule('route')` 获取路由规范，确保路由表格式正确
8. 调用 `validateCode()` 验证生成的代码是否符合所有编码规范
9. 调用 `getPrettierConfig()` 获取格式化配置，确保输出代码风格一致

**注意：必须按 ksp-spec → ksp-utils → ksp-verifier 的顺序加载，这是强制的前置依赖关系，不可跳过。**

## React 源真值（与 Guardrails 的关系 · P0）

迁移场景：**React 源行为** > 本 Skill 模板推断。Guardrails 管 **Vue 落盘形式**（路由表、`request`、SFC 顺序），**不授权**删减 React 已有按钮/列/弹窗或改用简化 mock。

写码前须已读对应 React `sourceFile` 全文；`apiCnfig` 等与 **源码字面一致**（见下文易错点）。

---

## Code Generation Guardrails（代码生成强制约束）

> **所有迁移 Skill 在生成/修改代码时，必须严格遵守以下约束。违反任何一条即为规范违规，必须在代码提交前修复。**

### 硬约束（ERROR 级别，违反即阻断）

| # | 规则 | 正确做法 | 错误做法 |
|---|------|---------|---------|
| G1 | **禁止 `createRouter`** | 使用 路由表对象 `export default { layout: {...}, PageName: {...} }` | `createRouter({ routes: [...] })` |
| G2 | **禁止 `import axios`（业务代码）** | `import requestAuto from '@/utils/request'` | `import axios from 'axios'` 在 views/components 中 |
| G3 | **禁止 `window.alert/confirm`** | `ElMessage.error()` / `ElMessageBox.confirm()` | `window.alert('失败')` |
| G4 | **SFC 顺序**：template → script setup → style | `<template>` 在最前，`<style>` 在最后 | script 在 template 前面 |
| G5 | **样式必须 `scoped`** | `<style lang="less" scoped>` | `<style lang="less">` 无 scoped |
| G6 | **`layout.name` 必须为 `"main"`** | `layout: { name: 'main', ... }` | `layout: { name: 'MainLayout', ... }` |
| G7 | **路由表键必须 PascalCase** | `Dashboard: { path: '/dashboard', ... }` | `dashboard: { path: '/dashboard', ... }` |
| G8 | **Store 模块命名禁止与内置冲突** | 扩展模块命名避开 `user`/`permission`/`app` | `export default { state: () => ({}), name: 'user' }` |
| G9 | **禁止 ESM 中使用 `__dirname`** | `fileURLToPath(new URL('./xxx', import.meta.url))` | `path.resolve(__dirname, 'xxx')` |
| G10 | **API 接口必须放在 `src/api/`** | 业务接口文件在 `src/api/*.ts` | 在 views 中内联接口调用逻辑 |
| G11 | **main.ts 注册顺序禁止打乱** | ElementPlus → KspBasePlus → ksaComponents | ksaComponents 在 KspBasePlus 之前 |
| G12 | **禁止 `declare const window: any`** | 扩展 `Window` 接口 | `declare const window: any` |

### 软约束（WARNING 级别，应尽量遵守）

| # | 规则 | 正确做法 | 错误做法 |
|---|------|---------|---------|
| W1 | **使用 `<script setup lang="ts">`** | Composition API + 类型声明 | `<script>` Options API（存量允许） |
| W2 | **`defineProps`/`defineEmits` 用类型声明** | `defineProps<{ count: number }>()` | `defineProps({ count: Number })` |
| W3 | **样式使用 `lang="less"`** | `<style lang="less" scoped>` | `<style scoped>` 纯 CSS |
| W4 | **避免 `any` 类型** | `Record<string, unknown>` 或明确 interface | `: any` / `as any` |
| W5 | **单引号、无分号、无尾随逗号** | `const name = 'test'` | `const name = "test";` |
| W6 | **布尔变量 `is/has/should` 前缀** | `isLoading` | `loading`（布尔语境下） |
| W7 | **样式类名 kebab-case** | `.page-wrap` | `.pageWrap` / `.page_wrap` |
| W8 | **导入顺序**：Vue → 框架 → 第三方 → API → Store → Utils → Components → 相对路径 | 按层级排列 import | API import 在 Vue import 之前 |
| W9 | **异步优先 `async/await` + `try/catch`** | `async function load() { try { ... } catch { ... } }` | `.then().catch()` 链式 |
| W10 | **常量 SCREAMING_SNAKE_CASE** | `SUCCESS_CODE` | `successCode` |

### 关键模板（生成代码时必须使用对应模板）

<details>
<summary>📌 Vue SFC 模板（§5.1）</summary>

```vue
<template>
  <div class="page-wrap">
    <el-card>
      <!-- 保持模板扁平 -->
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const loading = ref(false)

async function load() {
  loading.value = true
  try {
    // await callApi()
  } catch {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}
</script>

<style lang="less" scoped>
.page-wrap {
  padding: 16px;
}
</style>
```
</details>

<details>
<summary>📌 API 调用模板（§7.2）</summary>

```ts
import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'

interface Row {
  id: number
  name: string
}

export function getList(params: Record<string, unknown>): Promise<ApiResponse<PageResult<Row>>> {
  return requestAuto({
    url: `${api.serviceApi}/list`,
    method: 'get',
    params
  })
}
```
</details>

<details>
<summary>📌 路由表模板（§9）</summary>

```ts
// src/router/index.ts
export default {
  layout: {
    path: '/main',
    name: 'main',
    component: () => import('@/views/layout/index.vue')
  },
  Dashboard: {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/dashboard/index.vue')
  }
}
```
</details>

<details>
<summary>📌 Store 模块模板（§8）</summary>

```ts
// src/store/modules/<name>.ts
export default {
  state: () => ({
    name: 'demo'
  }),
  actions: {
    setName(name: string) {
      this.name = name
    }
  }
}
```
</details>

<details>
<summary>📌 main.ts 注册顺序（§10.3）</summary>

```
1. createApp(App)
2. app.use(ElementPlus, { locale })
3. 注册 Element Plus Icons
4. registerComponents(app)
5. app.use(KspBasePlus, lib) — lib含routers与store
6. app.use(ksaComponents)
7. KspBasePlus.init() → app.mount('#app') → initRouterHooks()
```
</details>

### ⚠️ 易错点提醒

1. **`apiCnfig` 而非 `apiConfig`**：源码中拼写为 `apiCnfig`（少了一个 `o`），生成代码时必须与源码保持一致
2. **`ApiResponse.data` 而非 `.result`**：拦截器返回 `{ code, message, data }`，避免 `data/result` 混用
3. **Pinia CDN 外置**：不在 `package.json` dependencies 中，通过 `build/cdn.ts` + `index.html` 注入
4. **`ksaComponents` 必须在 `KspBasePlus` 之后 `app.use`**：顺序不可颠倒
5. **路由守卫在 `src/router/hooks.ts`**：`import { router } from 'KspBasePlus'`，不在 `index.ts` 中
