/**
 * KSP Spec - Vue3 编码规范唯一来源
 * @version 2.2.0
 * @author KSP AI Team
 *
 * 将《VUE3_CODING_GUIDELINES_ksp.md》完整嵌入，并提供结构化的机器可读数据。
 * 所有其他转换 Skill都依赖此模块获取规范并强制执行。
 *
 * 核心原则：
 * - 100%自包含，不依赖任何外部文件或服务
 * - 原始规范文档一字不差地嵌入
 * - 结构化数据从原始文档提取，确保两者完全一致
 * - 2.0企业级增强：统一错误体系(KspError)、统一返回类型(KspSkillResult)、
 *   全链路追踪(traceId)、自定义配置支持(ksp.config.json)
 * - 2.2增强：validateCode修复(import axios误报)、新增检测(lang="ts"/尾随逗号/箭头参数括号/样式类名kebab-case)、
 *   SKILL.md新增Code Generation Guardrails（代码生成强制约束）
 * - 2.1增强：validateCode bug修复(SFC顺序/defineProps/双引号)、
 *   KspConfig集成(excludedRules/customRules生效)、深度拷贝保护、
 *   新增检测项(__dirname/路由表/导入顺序)、命名转换工具函数、
 *   目录规范同步(hooks/svg-icon)、配置合并(深合并)
 */

import * as path from 'path'
import * as fs from 'fs'

// ============================================================================
// 类型定义
// ============================================================================

/** 规范模块名称 */
type SpecModule =
  | 'codeStyle'
  | 'naming'
  | 'techStack'
  | 'directory'
  | 'component'
  | 'api'
  | 'store'
  | 'route'
  | 'style'
  | 'migration'

/** 文档名称 */
type DocName = 'coding' | 'all'

/** Prettier 配置 */
interface PrettierConfig {
  printWidth: number
  singleQuote: boolean
  semi: boolean
  trailingComma: string
  arrowParens: string
  tabWidth: number
  useTabs: boolean
  endOfLine: string
}

/** ESLint 核心规则 */
interface EslintRule {
  rule: string
  value: string | number | boolean | readonly string[]
  description: string
}

interface EslintConfig {
  parser: string
  parserOptions: Record<string, unknown>
  extends: readonly string[]
  rules: readonly EslintRule[]
}

/** 命名规范条目 */
interface NamingRule {
  type: string
  format: string
  example: string
  kspNote: string
}

/** 命名规范详情 */
interface NamingSpec {
  rules: readonly NamingRule[]
  /** 禁止使用的命名模式 */
  forbidden: readonly string[]
  /** 特殊约束 */
  constraints: readonly string[]
}

/** 技术栈条目 */
interface TechItem {
  name: string
  usage: string
  version?: string
  note?: string
}

/** 技术栈规范 */
interface TechStackSpec {
  /** 必须使用 */
  required: readonly TechItem[]
  /** 禁止使用 */
  forbidden: readonly TechItem[]
  /** CDN外置依赖 */
  cdnExternals: readonly TechItem[]
  /** 导入顺序要求 */
  importOrder: readonly string[]
}

/** 目录条目 */
interface DirectoryEntry {
  path: string
  description: string
  responsibility: string
  required: boolean
}

/** 目录结构规范 */
interface DirectorySpec {
  tree: string
  entries: readonly DirectoryEntry[]
  layerResponsibilities: readonly { layer: string; responsibility: string }[]
}

/** 组件规范 */
interface ComponentSpec {
  /** SFC部分顺序 */
  sfcOrder: readonly string[]
  /** script setup 语法要求 */
  scriptSetupRequirements: readonly string[]
  /** Props规范 */
  propsRules: readonly string[]
  /** Emits规范 */
  emitsRules: readonly string[]
  /** 全局组件注册方式 */
  globalComponentRegistration: readonly string[]
  /** 页面组件和公共组件区别 */
  pageVsCommon: readonly string[]
  /** 与KSP交互方式 */
  kspInteraction: readonly string[]
  /** 推荐组件模板 */
  componentTemplate: string
}

/** API规范 */
interface ApiSpec {
  /** 必须使用的请求方式 */
  requiredRequestMethod: string
  /** 禁止使用的请求方式 */
  forbiddenRequestMethods: readonly string[]
  /** API文件放置位置 */
  apiFileLocation: string
  /** API文件命名规范 */
  apiFileNaming: string
  /** 服务前缀来源 */
  servicePrefixSource: string
  /** 成功业务码 */
  successCodes: readonly string[]
  /** 拦截器约定 */
  interceptorRules: readonly string[]
  /** 错误处理约定 */
  errorHandlingRules: readonly string[]
  /** 推荐API调用模板 */
  apiCallTemplate: string
}

/** Store规范 */
interface StoreSpec {
  /** 必须使用的Store方式 */
  requiredStoreMethod: string
  /** 框架内置模块 */
  builtInModules: readonly string[]
  /** 业务扩展模块编写规范 */
  extensionModuleRules: readonly string[]
  /** 禁止操作 */
  forbidden: readonly string[]
  /** 业务模块模板 */
  moduleTemplate: string
}

/** 路由规范 */
interface RouteSpec {
  /** 路由表文件位置 */
  routeTableFile: string
  /** 路由表格式 */
  routeTableFormat: string
  /** layout约束 */
  layoutConstraints: readonly string[]
  /** 路由键命名 */
  routeKeyNaming: string
  /** 路由守卫位置 */
  guardLocation: string
  /** 禁止操作 */
  forbidden: readonly string[]
  /** 路由表模板 */
  routeTableTemplate: string
}

/** 样式规范 */
interface StyleSpec {
  /** 组件样式要求 */
  componentStyle: string
  /** 全局样式位置 */
  globalStyleLocation: string
  /** 主题和变量使用 */
  themeAndVariables: readonly string[]
  /** 类名规范 */
  classNameFormat: string
  /** UI反馈规范 */
  uiFeedbackRules: readonly string[]
}

/** 迁移步骤 */
interface MigrationStep {
  step: number
  name: string
  description: string
  input: string
  output: string
  qualityGate: readonly string[]
}

/** 迁移流程规范 */
interface MigrationSpec {
  steps: readonly MigrationStep[]
  generalPrinciples: readonly string[]
}

/** 代码风格规范 */
interface CodeStyleSpec {
  prettier: PrettierConfig
  eslint: EslintConfig
  rules: readonly { rule: string; value: string; description: string }[]
}

/** 完整编码规范 */
interface KspSpec {
  codeStyle: CodeStyleSpec
  naming: NamingSpec
  techStack: TechStackSpec
  directory: DirectorySpec
  component: ComponentSpec
  api: ApiSpec
  store: StoreSpec
  route: RouteSpec
  style: StyleSpec
  migration: MigrationSpec
}

/** 验证结果 */
interface ValidationViolation {
  rule: string
  message: string
  severity: 'error' | 'warning'
  line?: number
  suggestion?: string
}

interface ValidationResult {
  valid: boolean
  violations: readonly ValidationViolation[]
  summary: string
}

// ============================================================================
// 1. 原始规范文档嵌入（一字不差）
// ============================================================================

const RAW_CODING_GUIDELINES = `# Vue 3 + KspBasePlus 项目编码规范

> **适用范围**：基于 **KspBasePlus 框架**（**KspBasePlus** + **ksaComponents**）的 Vue3 工程。  
> **目标**：与 CDN 外置、运行时配置、路由/状态约定对齐，保证团队与 AI 产出代码可维护、可集成。  
> **优先级**：**本规范** ＞ 通用 Vue3 习惯；若与纯 Vue 脚手架惯例冲突，以 **本文件** 为准。

---

## 1. 技术栈（必须遵守）

- **框架**：Vue 3（**优先 Composition API + \`<script setup lang="ts">\`**；存量可为 Options API，单文件内保持一致）
- **宿主**：**KspBasePlus**（路由实例、**\`init()\`**、**\`useStore\`**、可选 **\`request\`**）
- **构建**：Vite（**\`type: module\`**，\`vite.config.ts\` 配置 **\`@\` → \`src\`**、**\`base: './'\`**、代理、\`vite-plugin-external\`、\`vite-plugin-html\`、\`vite-plugin-svg-icons\`）
- **路由模式**：由 **KspBasePlus** 创建与管理；业务侧只维护 **路由表对象**（见 §9），**禁止**自行改为标准 \`createRouter\` + \`routes\` 数组脱离约定
- **状态管理**：**Pinia** 随 CDN 外置；业务扩展在 **\`src/store/modules/*.ts\`** 聚合到 **\`lib.ts\`**；页面中优先 **\`const xxx = useStore('user')\`**（来自 **KspBasePlus**），与框架内置 **user / permission** 等并存
- **HTTP**：
  - **【推荐】** 业务接口：统一使用 **\`src/utils/request.ts\`** 创建的实例（如 **\`import requestAuto from '@/utils/request'\`**），**禁止**在页面/业务组件中直接 **\`import axios\`** 发业务请求
  - **【限场景】** **\`KspBasePlus\` 的 \`request\`**：尽量仅用于 **ksauth** 等与框架深度耦合的接口（参见 **\`src/api/demo.ts\`** 注释）
- **UI**：**Element Plus**（CDN + 中文 locale + **\`@element-plus/icons-vue\`**）、**ksaComponents**（须在 **\`KspBasePlus\` 之后** \`app.use\`）
- **日期**：**dayjs**（**\`main.ts\`** 已设 **\`zh-cn\`**，与 Element Plus 一致）
- **类型**：TypeScript **\`strict\`**；**\`src/api/index.ts\`** 提供 **\`ApiResponse<T>\`**、**\`PageResult<T>\`** 等；CDN 模块用 **\`src/vite-env.d.ts\` / \`src/global.d.ts\`** 声明
- **样式**：**Less**，组件内 **\`<style scoped lang="less">\`**；全局 **\`src/assets/base.css\`**
- **图标**：**\`src/svg-icon\`** + **\`vite-plugin-svg-icons\`**，\`symbolId\` 为 **\`icon-[name]\`**；封装组件如 **\`FontSvgIcon.vue\`**
- **代码格式**：以模板 **\`.prettierrc\`** 为准（如 **\`printWidth: 120\`**、**无分号**、**单引号**、**\`trailingComma: 'none'\`**、**\`arrowParens: 'avoid'\`**）；**ESLint + husky** 若未接入则逐步对齐，**新增代码**须与 Prettier 一致

> **说明**：**Element Plus / Axios / Pinia / Vue Router** 等可能**不在** \`package.json\` 的 dependencies 中，而由 **\`build/cdn.ts\`** + **\`index.html\`** 注入；新增依赖前需确认是否与 **外置策略** 冲突。

---

## 2. 目录结构与分层职责（标准模板）

\`\`\`
vue3-proj/
├── build/
│   └── cdn.ts                 # CDN externals 清单（name / var / path / css）
├── public/
│   └── config.js              # 运行时 sysConfig、tplSysConfig、loginBg 等
├── index.html                 # 注入 config.js、CDN、入口 module
├── vite.config.ts
└── src/
    ├── api/
    │   ├── index.ts           # api 前缀 + ApiResponse / PageResult 类型
    │   └── *.ts               # 按业务拆分的接口函数（如 demo.ts）
    ├── assets/
    │   └── base.css           # 全局基础样式
    ├── components/
    │   ├── index.ts           # import.meta.glob('./*.vue') 全局注册
    │   └── *.vue
    ├── config/
    │   └── index.ts           # 按 MODE 的 baseUrl / baseApi / title
    ├── router/
    │   ├── index.ts           # 路由表（export default 对象）
    │   └── hooks.ts           # 从 KspBasePlus 取 router，注册 beforeEach 等
    ├── store/
    │   ├── index.ts           # glob 聚合 modules
    │   └── modules/*.ts       # 扩展 Pinia 风格模块（供 lib 注入）
    ├── utils/
    │   ├── request.ts         # Axios 封装（SUCCESS_CODE、apiCnfig、401…）
    │   └── index.ts           # parseTime、debounce、getUrlParam 等
    ├── views/
    │   ├── layout/            # layout：index.vue + header.vue
    │   └── <feature>/index.vue
    ├── App.vue
    ├── lib.ts                 # { routers, store } 传入 KspBasePlus
    └── main.ts                # 注册顺序见 §10
\`\`\`

**分层职责**

- **\`views\`**：页面编排；调用 **\`api\`**、**\`useStore\`**；不写与 UI 无关的复杂领域逻辑（可下沉 **utils** / **api**）
- **\`views/layout\`**：壳布局（顶栏、侧栏、**\`router-view\`**）；侧栏与 **\`router.getRoutes()\`** + 本地 **\`@/router\`** 导出对象对齐（见 **PROJECT_CONTEXT**）
- **\`components\`**：可复用 UI；通过 **props / emit** 通信；**尽量不直接调 api**（业务组件若调用须注释说明）
- **\`api\`**：仅 HTTP 调用与类型；**必须**走 **\`@/utils/request\`**（推荐）；**禁止**在视图里散落裸 axios
- **\`store/modules\`**：扩展全局状态；**禁止**与 框架内置 store 命名冲突；通过 **\`useStore('模块名')\`** 访问
- **\`utils/request.ts\`**：鉴权头、**\`SUCCESS_CODE\`**、**\`apiCnfig.showError\`**、401 / **\`tplSysConfig.gotoUrl\`** 等横切逻辑

---

## 3. 命名规范（必须遵守）

| 类型 | 格式 | 示例 | 说明 |
| :--- | :--- | :--- | :--- |
| 组件文件 / 标签名 | PascalCase | \`FontSvgIcon.vue\` | 与 **\`components/index.ts\`** 注册名一致 |
| 同目录局部子组件 | 小写可选 | \`header.vue\` | 如 **\`LayoutHeader\`** 引用 **\`./header.vue\`** |
| 函数 / 变量 | camelCase | \`getEmailList\`, \`menuTree\` | |
| 布尔 | is/has/should | \`isLoading\` | |
| 常量 | SCREAMING_SNAKE_CASE | \`SUCCESS_CODE\` | |
| **路由表键** | **PascalCase** | \`Dashboard\`, \`OrderList\` | 与 **\`public/config.js\`** 中 **\`defaultMenu.name\`** 等保持一致 |
| **layout** | 固定 | **\`name: 'main'\`** | **不可**改为其他值（除非明确知悉 目标约束） |
| props | camelCase | \`userId\` | |
| emit | 类型安全 + 模板 kebab-case | \`defineEmits<{ (e: 'update:visible', v: boolean): void }>()\` | |
| 样式类名 | kebab-case | \`page-wrap\` | |

---

## 4. 代码风格（Prettier + 团队习惯）

- **缩进**：2 空格
- **引号**：单引号
- **分号**：不使用（与模板 **\`.prettierrc\`** 一致）
- **尾随逗号**：**\`none\`**（与模板一致；若合并分支以项目 **\`.prettierrc\`** 为准）
- **箭头函数参数**：单参数 **避免括号**（**\`arrowParens: 'avoid'\`**）
- **单行长度**：建议 ≤ **120**（\`printWidth\`）
- **SFC 顺序**：**\`template\` → \`script setup\` → \`style scoped lang="less"\`**
- **注释**：文件头可用 koroFileHeader；复杂函数补充说明；**超过约 10 行的函数建议有注释**
- **UI 反馈**：**禁止** \`window.alert\` / \`window.confirm\`；使用 **\`ElMessage\` / \`ElMessageBox\`**
- **异步**：优先 **\`async/await\`** + **\`try/catch\`** 或接口返回的 **\`catch\`**

---

## 5. Vue 组件规范

### 5.1 推荐结构（\`<script setup lang="ts">\`）

\`\`\`vue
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
\`\`\`

### 5.2 与框架交互

- 路由：**\`import { router } from 'KspBasePlus'\`**（仅布局/守卫等需要时）；不要在业务页重复造路由实例
- 状态：**\`import { useStore } from 'KspBasePlus'\`**，如 **\`useStore('user')\`**
- **keep-alive**：依赖 **\`route.meta.keepAlive\`**，且与 **\`public/config.js\`** 中 **\`usePageCache\`**、路由 **\`name\`** 配置一致

### 5.3 页面（\`views\`）

- 职责：组合布局子组件、调 **\`api\`**、**\`useStore\`**、处理查询参数
- 避免：大段数据处理留在视图；可抽 **\`utils\`** 或 **\`api\` 层**纯函数

### 5.4 全局组件（\`components\`）

- 放在 **\`src/components/*.vue\`** 即参与 **\`import.meta.glob\`** 自动注册
- 命名与文件名 **PascalCase** 一致，便于模板中使用

---

## 6. TypeScript 与类型安全

- **\`strict: true\`**，启用未使用变量/参数检查（见 **\`tsconfig.app.json\`**）
- **避免 \`any\`**：API 入参可用 **\`Record<string, unknown>\`** 或明确 **interface**；与 CDN 边界可用窄化声明
- **全局类型**：**\`ApiResponse<T>\`**、**\`PageResult<T>\`** 定义在 **\`src/api/index.ts\`**；扩展 **\`Window\`** 优于 **\`declare const window: any\`**
- **组件**：**\`defineProps<{ ... }>()\`**、**\`defineEmits<{ ... }>()\`**

---

## 7. API 与 \`request\` 规范

### 7.1 服务前缀（\`src/api/index.ts\`）

- 从 **\`window.tplSysConfig\`** 读取 **\`serviceApi\` / \`serviceAuth\` / \`serviceFlow\` / \`serviceFile\`**，缺省使用内置默认路径
- 业务 URL 使用 **\`api.serviceApi + '/xxx'\`** 等形式

### 7.2 推荐调用方式（与 \`src/api/demo.ts\` 一致）

\`\`\`ts
import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'

interface Row {
  id: number
  name: string
}

export function getList(params: Record<string, unknown>): Promise<ApiResponse<PageResult<Row>>> {
  return requestAuto({
    url: \\\`\\\${api.serviceApi}/list\\\`,
    method: 'get',
    params
  })
}
\`\`\`

### 7.3 拦截器约定（\`src/utils/request.ts\`）

- **成功业务码**：**\`SUCCESS_CODE\`**（如 **\`['000000']\`**），与后端契约一致方可调整
- **成功时 resolve 形态**：**\`{ code, message, data }\`**，其中 **\`data\`** 来自 **\`respData.data\`**
- **类型 \`ApiResponse\` 若使用 \`result\` 字段**：须与后端及拦截器字段对齐，避免 **\`data\` / \`result\`** 混用导致类型与运行时脱节
- **关闭单次错误提示**：请求 config 上设置 **\`apiCnfig: { showError: false }\`**（**注意拼写与源码一致**）
- **401 / 会话超时**：与 **\`tplSysConfig.gotoUrl\`** 等联动，勿在页面重复实现一套

### 7.4 限场景：\`KspBasePlus.request\`

- 仅用于 **ksauth** 等与框架强绑定接口；可使用 **\`moreData.loadOption\`** 做区域 Loading  
- 参考 **\`src/api/demo.ts\`** 中 **\`getUserInfo\`**

**硬约束**

- ✅ 业务 CRUD：**必须** 经 **\`@/utils/request\`**
- ❌ **禁止** 在 **\`views\` / \`components\`** 直接 **\`import axios\`** 调用业务接口

---

## 8. Store（Pinia / 扩展模块）

- **框架内置**：**user、permission、app** 等由框架提供，通过 **\`useStore('user')\`** 等访问
- **业务扩展**：在 **\`src/store/modules/<name>.ts\`** 导出默认对象（**\`state\` 函数 + \`actions\`**），由 **\`store/index.ts\`** **glob** 聚合进 **\`lib.ts\`**
- **示例**（片段，与模板 **\`demo.ts\`** 模块风格一致）：

\`\`\`ts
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
\`\`\`

- **禁止**：在组件中直接篡改框架内置 state；扩展模块命名勿与框架核心模块冲突

> 若团队在新项目中统一使用 **\`defineStore\`**，须保证仍能通过 **\`lib.ts\`** 被 框架注册，**不得**破坏 **\`KspBasePlus\`** 初始化参数形状。

---

## 9. 路由规范（KspBasePlus）

- **路由表文件**：**\`src/router/index.ts\`** **默认导出对象**，包含：
  - **\`layout\`**：**\`path\`**（推荐 **\`/main\`**）、**\`name: 'main'\`**、**\`component: () => import('@/views/layout/index.vue')\`**
  - 业务页：**PascalCase 键**，如 **\`Dashboard\`**：**\`path\` / \`name\` / \`component\`**
- **守卫**：**\`src/router/hooks.ts\`** 内 **\`import { router } from 'KspBasePlus'\`**，编写 **\`beforeEach\`**
- **禁止**：改为 **\`RouteRecordRaw[]\` + \`createRouter\`** 且未按框架接入

\`\`\`ts
// src/router/index.ts（示例片段）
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
\`\`\`

---

## 10. 配置与启动顺序

### 10.1 运行时（\`public/config.js\`）

- **\`sysConfig(key)\`**：**\`baseUrl\`**、**\`cacheKey\`**、**\`server\`**、**\`setting\`**（布局、主题、**\`defaultMenu\`** 等）
- **\`window.tplSysConfig\`**：各微服务 **API 前缀**、**\`gotoUrl\`** 等
- **\`window.loginBg\`**：登录页背景图数组

### 10.2 构建时 / 环境（\`src/config/index.ts\`）

- 按 **\`import.meta.env.MODE\`**（**development / staging / production**）设置 **\`baseUrl\`**、**\`baseApi\`**
- **\`title\`** 默认「合规管理系统」（可被环境对象覆盖）

### 10.3 \`main.ts\` 注册顺序（禁止随意调整）

1. **\`createApp(App)\`**
2. **\`app.use(ElementPlus, { locale })\`**
3. **注册 Element Plus Icons**
4. **\`registerComponents(app)\`**
5. **\`app.use(KspBasePlus, lib)\`** — **\`lib\`** 含 **\`routers\`** 与 **\`store\`**
6. **\`app.use(ksaComponents)\`**
7. **\`KspBasePlus.init()\`** → **\`app.mount('#app')\`** → **\`initRouterHooks()\`**

---

## 11. 样式规范

- **组件**：**\`scoped\` + Less**；变量可在块内用 **Less 变量**
- **全局**：**\`src/assets/base.css\`**
- **主题 / 尺寸**：优先走 **\`public/config.js\`** 中 **\`setting\`** 与 框架能力，避免硬编码与框架行为冲突
- **表格 / 表单**：**Element Plus** 栅格与 **\`el-card\`** 包裹，注意 **\`layout\`** 内容区 **\`overflow\`** 与最小高度（见 **\`views/layout/index.vue\`**）

---

## 12. 错误处理与日志

- **HTTP / 业务码错误**：**\`request.ts\`** 统一 **\`ElMessage\`**；页面仅需特殊分支时再捕获
- **401**：统一超时/跳转逻辑；勿在各页复制
- **Vue 渲染错误**：可选 **\`app.config.errorHandler\`** 上报
- **\`console\`**：开发可用；生产是否剔除视构建配置而定

---

## 13. 提交前自检清单（AI 检查点）

- [ ] 新业务接口是否放在 **\`src/api\`** 且使用 **\`@/utils/request\`**？
- [ ] 是否避免在 **\`views\` / \`components\`** 直接 **\`axios\`**？
- [ ] 路由是否以 **路由对象表** 扩展，**\`layout.name\`** 仍为 **\`main\`**？
- [ ] **\`main.ts\`** 是否未打乱 **ElementPlus → KspBasePlus → ksaComponents** 顺序？
- [ ] **\`apiCnfig\` / \`SUCCESS_CODE\`** 是否与现网契约一致？
- [ ] **Props/Emits** 是否有 TypeScript 类型？
- [ ] 样式是否 **\`scoped\`**，类名 **kebab-case**？
- [ ] 是否遵循 **\`.prettierrc\`**（单引号、无分号、**\`trailingComma: none\`** 等）？
- [ ] 侧栏菜单与 **\`router.getRoutes()\` + localRoutes** 是否仍对齐（若修改布局）？

---

## 14. 规范执行保障

- **代码评审**：将 **路由 / lib 注入 / request 契约** 列为必查项
- **渐进采用**：存量代码不强制一次性改写；**新增与改动**须遵守本规范` as string

// ============================================================================
// 2. 结构化规范数据
// ============================================================================

/** 代码风格规范数据 */
const CODE_STYLE_SPEC: CodeStyleSpec = {
  prettier: {
    printWidth: 120,
    singleQuote: true,
    semi: false,
    trailingComma: 'none',
    arrowParens: 'avoid',
    tabWidth: 2,
    useTabs: false,
    endOfLine: 'lf',
  },
  eslint: {
    parser: '@typescript-eslint/parser',
    parserOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      ecmaFeatures: { jsx: true },
    },
    extends: [
      'eslint:recommended',
      'plugin:@typescript-eslint/recommended',
      'plugin:vue/vue3-recommended',
      'prettier',
    ],
    rules: [
      { rule: 'vue/multi-word-component-names', value: 'off', description: 'KSP允许单词组件名(如Layout)' },
      { rule: '@typescript-eslint/no-explicit-any', value: 'warn', description: '避免any，使用Record<string,unknown>或interface' },
      { rule: '@typescript-eslint/no-unused-vars', value: ['error', { argsIgnorePattern: '^_' }], description: '未使用变量报错，_前缀参数除外' },
      { rule: 'no-console', value: 'warn', description: '生产环境应剔除console' },
      { rule: 'vue/require-default-prop', value: 'off', description: 'TypeScript类型即文档，无需默认值' },
      { rule: 'vue/no-v-html', value: 'off', description: 'KSP场景下允许v-html' },
    ],
  },
  rules: [
    { rule: '缩进', value: '2空格', description: 'tabWidth: 2, useTabs: false' },
    { rule: '引号', value: '单引号', description: 'singleQuote: true' },
    { rule: '分号', value: '不使用', description: 'semi: false' },
    { rule: '尾随逗号', value: 'none', description: 'trailingComma: "none"' },
    { rule: '箭头函数参数', value: '单参数避免括号', description: 'arrowParens: "avoid"' },
    { rule: '单行长度', value: '≤120', description: 'printWidth: 120' },
    { rule: 'SFC顺序', value: 'template → script setup → style scoped', description: '必须严格遵守' },
    { rule: '注释', value: '复杂函数须补充说明', description: '超过约10行的函数建议有注释' },
    { rule: 'UI反馈', value: 'ElMessage/ElMessageBox', description: '禁止window.alert/window.confirm' },
    { rule: '异步', value: 'async/await + try/catch', description: '优先使用' },
  ],
}

/** 命名规范数据 */
const NAMING_SPEC: NamingSpec = {
  rules: [
    { type: '组件文件/标签名', format: 'PascalCase', example: 'FontSvgIcon.vue', kspNote: '与components/index.ts注册名一致' },
    { type: '同目录局部子组件', format: '小写可选', example: 'header.vue', kspNote: '如LayoutHeader引用./header.vue' },
    { type: '函数/变量', format: 'camelCase', example: 'getEmailList, menuTree', kspNote: '' },
    { type: '布尔值', format: 'is/has/should前缀', example: 'isLoading', kspNote: '' },
    { type: '常量', format: 'SCREAMING_SNAKE_CASE', example: 'SUCCESS_CODE', kspNote: '' },
    { type: '路由表键', format: 'PascalCase', example: 'Dashboard, OrderList', kspNote: '与public/config.js中defaultMenu.name等保持一致' },
    { type: 'layout', format: '固定name: "main"', example: "name: 'main'", kspNote: '不可改为其他值（除非明确知悉目标约束）' },
    { type: 'props', format: 'camelCase', example: 'userId', kspNote: '' },
    { type: 'emit', format: '类型安全+模板kebab-case', example: "defineEmits<{ (e: 'update:visible', v: boolean): void }>()", kspNote: '' },
    { type: '样式类名', format: 'kebab-case', example: 'page-wrap', kspNote: '' },
  ],
  forbidden: [
    '拼音命名',
    '单字母变量（循环计数器除外）',
    '与KSP内置store同名的扩展模块（user/permission/app）',
  ],
  constraints: [
    '路由表键必须为PascalCase，与public/config.js中defaultMenu.name一致',
    'layout的name必须为"main"，不可修改',
    '组件文件名必须为PascalCase，与components/index.ts注册名一致',
    '常量必须使用SCREAMING_SNAKE_CASE',
    '布尔变量必须使用is/has/should前缀',
  ],
}

/** 技术栈规范数据 */
const TECH_STACK_SPEC: TechStackSpec = {
  required: [
    { name: 'Vue 3', usage: 'Composition API + <script setup lang="ts">', note: '存量可为Options API，单文件内保持一致' },
    { name: 'KspBasePlus', usage: '路由实例、init()、useStore、可选request' },
    { name: 'Vite', usage: '构建工具，type: module', note: '@→src, base:"./", vite-plugin-external/html/svg-icons' },
    { name: 'Pinia', usage: '状态管理，CDN外置', note: '业务扩展在src/store/modules/*.ts聚合到lib.ts' },
    { name: 'Element Plus', usage: 'UI框架，CDN+中文locale', note: '@element-plus/icons-vue，须在KspBasePlus之后app.use(ksaComponents)' },
    { name: 'ksaComponents', usage: 'KSP业务组件库', note: '须在KspBasePlus之后app.use' },
    { name: 'dayjs', usage: '日期处理', note: 'main.ts已设zh-cn' },
    { name: 'TypeScript', usage: 'strict模式', note: 'src/api/index.ts提供ApiResponse<T>/PageResult<T>' },
    { name: 'Less', usage: '样式预处理', note: '<style scoped lang="less">' },
    { name: 'vite-plugin-svg-icons', usage: 'SVG图标', note: 'symbolId为icon-[name]' },
  ],
  forbidden: [
    { name: 'createRouter + routes数组', usage: '路由模式', note: '禁止自行改为标准createRouter脱离KSP约定' },
    { name: 'import axios（业务接口）', usage: 'HTTP请求', note: '禁止在views/components直接import axios调用业务接口' },
    { name: 'window.alert / window.confirm', usage: 'UI反馈', note: '必须使用ElMessage/ElMessageBox' },
    { name: 'any类型', usage: 'TypeScript', note: '使用Record<string,unknown>或明确interface替代' },
    { name: 'declare const window: any', usage: 'CDN边界类型', note: '扩展Window优于declare const window: any' },
  ],
  cdnExternals: [
    { name: 'vue', usage: 'Vue 3核心', note: 'CDN外置，不在package.json dependencies中' },
    { name: 'vue-router', usage: 'Vue Router', note: 'CDN外置，由KSP创建和管理路由实例' },
    { name: 'pinia', usage: 'Pinia状态管理', note: 'CDN外置' },
    { name: 'axios', usage: 'HTTP客户端', note: 'CDN外置，通过@/utils/request封装使用' },
    { name: 'element-plus', usage: 'Element Plus', note: 'CDN外置+中文locale' },
    { name: 'dayjs', usage: '日期库', note: 'CDN外置' },
    { name: 'echarts', usage: '图表库', note: 'CDN外置（如有）' },
  ],
  importOrder: [
    '1. Vue核心（vue, vue-router）',
    '2. 框架（KspBasePlus）',
    '3. 第三方库（element-plus, dayjs等）',
    '4. @/api（接口）',
    '5. @/store（状态）',
    '6. @/utils（工具）',
    '7. @/components（组件）',
    '8. ./相对路径（局部组件、类型）',
  ],
}

/** 目录结构规范数据 */
const DIRECTORY_SPEC: DirectorySpec = {
  tree: `vue3-proj/
├── build/
│   └── cdn.ts
├── public/
│   └── config.js
├── index.html
├── vite.config.ts
└── src/
    ├── api/
    │   ├── index.ts
    │   └── *.ts
    ├── assets/
    │   └── base.css
    ├── components/
    │   ├── index.ts
    │   └── *.vue
    ├── config/
    │   └── index.ts
    ├── hooks/
    │   └── *.ts
    ├── router/
    │   ├── index.ts
    │   └── hooks.ts
    ├── store/
    │   ├── index.ts
    │   └── modules/*.ts
    ├── svg-icon/
    │   └── *.svg
    ├── utils/
    │   ├── request.ts
    │   └── index.ts
    ├── views/
    │   ├── layout/
    │   └── <feature>/index.vue
    ├── App.vue
    ├── lib.ts
    └── main.ts`,
  entries: [
    { path: 'build/cdn.ts', description: 'CDN externals清单', responsibility: '管理CDN外置依赖的name/var/path/css配置', required: true },
    { path: 'public/config.js', description: '运行时配置', responsibility: 'sysConfig、tplSysConfig、loginBg等运行时配置', required: true },
    { path: 'src/api/index.ts', description: 'API前缀+类型定义', responsibility: 'api前缀(serviceApi等) + ApiResponse/PageResult类型', required: true },
    { path: 'src/api/*.ts', description: '业务接口文件', responsibility: '按业务拆分的接口函数，必须使用@/utils/request', required: true },
    { path: 'src/assets/base.css', description: '全局基础样式', responsibility: '全局CSS样式', required: true },
    { path: 'src/components/index.ts', description: '全局组件注册', responsibility: 'import.meta.glob("./*.vue")自动注册', required: true },
    { path: 'src/components/*.vue', description: '公共组件', responsibility: '可复用UI组件，通过props/emit通信', required: true },
    { path: 'src/hooks/', description: 'Composables/Hooks', responsibility: '可复用组合式函数，如useTable、usePermission等', required: false },
    { path: 'src/config/index.ts', description: '构建时配置', responsibility: '按MODE设置baseUrl/baseApi/title', required: true },
    { path: 'src/router/index.ts', description: '路由表', responsibility: 'export default对象，包含layout和业务页路由', required: true },
    { path: 'src/router/hooks.ts', description: '路由守卫', responsibility: '从KspBasePlus取router，注册beforeEach', required: false },
    { path: 'src/store/index.ts', description: 'Store聚合', responsibility: 'glob聚合modules到lib.ts', required: true },
    { path: 'src/store/modules/*.ts', description: '业务状态模块', responsibility: '扩展Pinia风格模块，供lib注入', required: false },
    { path: 'src/utils/request.ts', description: 'Axios封装', responsibility: '鉴权头、SUCCESS_CODE、apiCnfig（⚠️源码拼写，非apiConfig）、401处理等横切逻辑', required: true },
    { path: 'src/utils/index.ts', description: '通用工具函数', responsibility: 'parseTime、debounce、getUrlParam等', required: true },
    { path: 'src/views/layout/', description: '布局', responsibility: '壳布局：顶栏、侧栏、router-view', required: true },
    { path: 'src/views/<feature>/index.vue', description: '业务页面', responsibility: '页面编排，调api、useStore', required: false },
    { path: 'src/svg-icon/', description: 'SVG图标目录', responsibility: '存放SVG图标文件，通过vite-plugin-svg-icons注册', required: true },
    { path: 'src/App.vue', description: '根组件', responsibility: '应用入口组件', required: true },
    { path: 'src/lib.ts', description: 'KSP注入配置', responsibility: '{ routers, store }传入KspBasePlus', required: true },
    { path: 'src/main.ts', description: '应用入口', responsibility: '注册顺序见§10', required: true },
  ],
  layerResponsibilities: [
    { layer: 'views', responsibility: '页面编排；调用api、useStore；不写与UI无关的复杂领域逻辑（可下沉utils/api）' },
    { layer: 'views/layout', responsibility: '壳布局（顶栏、侧栏、router-view）；侧栏与router.getRoutes()+本地@/router导出对象对齐' },
    { layer: 'components', responsibility: '可复用UI；通过props/emit通信；尽量不直接调api（业务组件若调用须注释说明）' },
    { layer: 'api', responsibility: '仅HTTP调用与类型；必须走@/utils/request；禁止在视图里散落裸axios' },
    { layer: 'store/modules', responsibility: '扩展全局状态；禁止与KSP内置store命名冲突；通过useStore("模块名")访问' },
    { layer: 'utils/request.ts', responsibility: '鉴权头、SUCCESS_CODE、apiCnfig.showError（⚠️源码拼写，非apiConfig）、401/tplSysConfig.gotoUrl等横切逻辑' },
  ],
}

/** 组件规范数据 */
const COMPONENT_SPEC: ComponentSpec = {
  sfcOrder: ['template', 'script setup', 'style scoped lang="less"'],
  scriptSetupRequirements: [
    '必须使用<script setup lang="ts">',
    '使用Composition API（ref, reactive, computed, watch等）',
    '单文件内API风格保持一致（Composition或Options，不混用）',
    'defineProps使用类型声明语法：defineProps<{ ... }>()',
    'defineEmits使用类型声明语法：defineEmits<{ ... }>()',
  ],
  propsRules: [
    '必须使用defineProps<{ ... }>()类型声明',
    'props命名使用camelCase',
    '避免使用any类型，使用Record<string,unknown>或明确interface',
  ],
  emitsRules: [
    '必须使用defineEmits<{ ... }>()类型声明',
    '模板中使用kebab-case触发事件',
    '示例：defineEmits<{ (e: "update:visible", v: boolean): void }>()',
  ],
  globalComponentRegistration: [
    '放在src/components/*.vue即参与import.meta.glob自动注册',
    '命名与文件名PascalCase一致，便于模板中使用',
    'components/index.ts使用import.meta.glob("./*.vue")全局注册',
  ],
  pageVsCommon: [
    '页面组件（views）：组合布局子组件、调api、useStore、处理查询参数',
    '公共组件（components）：可复用UI，通过props/emit通信，尽量不直接调api',
    '业务组件若调用api须注释说明原因',
    '页面避免大段数据处理，可抽utils或api层纯函数',
  ],
  kspInteraction: [
    '路由：import { router } from "KspBasePlus"（仅布局/守卫等需要时）',
    '状态：import { useStore } from "KspBasePlus"，如useStore("user")',
    'keep-alive：依赖route.meta.keepAlive，且与public/config.js中usePageCache、路由name配置一致',
  ],
  componentTemplate: `<template>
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
</style>`,
}

/** API规范数据 */
const API_SPEC: ApiSpec = {
  requiredRequestMethod: 'src/utils/request.ts创建的实例（import requestAuto from "@/utils/request"）',
  forbiddenRequestMethods: [
    '在views/components中直接import axios调用业务接口',
    '在视图中散落裸axios请求',
  ],
  apiFileLocation: 'src/api/',
  apiFileNaming: '按业务拆分，如demo.ts',
  servicePrefixSource: '从window.tplSysConfig读取serviceApi/serviceAuth/serviceFlow/serviceFile',
  successCodes: ['000000'],
  interceptorRules: [
    '成功业务码SUCCESS_CODE（如["000000"]），与后端契约一致方可调整',
    '成功时resolve形态：{ code, message, data }，其中data来自respData.data',
    'ApiResponse若使用result字段：须与后端及拦截器字段对齐，避免data/result混用',
    '关闭单次错误提示：请求config上设置apiCnfig: { showError: false }（⚠️注意：源码拼写为apiCnfig非apiConfig，与源码保持一致）',
    '401/会话超时：与tplSysConfig.gotoUrl等联动，勿在页面重复实现一套',
  ],
  errorHandlingRules: [
    'HTTP/业务码错误：request.ts统一ElMessage；页面仅需特殊分支时再捕获',
    '401统一超时/跳转逻辑，勿在各页复制',
    'Vue渲染错误：可选app.config.errorHandler上报',
    'console开发可用，生产是否剔除视构建配置而定',
  ],
  apiCallTemplate: `import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'

interface Row {
  id: number
  name: string
}

export function getList(params: Record<string, unknown>): Promise<ApiResponse<PageResult<Row>>> {
  return requestAuto({
    url: \`\${api.serviceApi}/list\`,
    method: 'get',
    params
  })
}`,
}

/** Store规范数据 */
const STORE_SPEC: StoreSpec = {
  requiredStoreMethod: 'import { useStore } from "KspBasePlus"，如useStore("user")',
  builtInModules: ['user', 'permission', 'app'],
  extensionModuleRules: [
    '在src/store/modules/<name>.ts导出默认对象（state函数+actions）',
    '由store/index.ts glob聚合进lib.ts',
    '使用useStore("模块名")访问',
    '若使用defineStore，须保证仍能通过lib.ts被框架注册',
    '不得破坏KspBasePlus初始化参数形状',
  ],
  forbidden: [
    '在组件中直接篡改框架内置state（user/permission/app）',
    '扩展模块命名与框架核心模块冲突',
    '破坏KspBasePlus初始化参数形状',
  ],
  moduleTemplate: `export default {
  state: () => ({
    name: 'demo'
  }),
  actions: {
    setName(name: string) {
      this.name = name
    }
  }
}`,
}

/** 路由规范数据 */
const ROUTE_SPEC: RouteSpec = {
  routeTableFile: 'src/router/index.ts',
  routeTableFormat: '默认导出对象（export default {...}），非RouteRecordRaw[]数组',
  layoutConstraints: [
    'layout.path推荐/main',
    'layout.name必须为"main"，不可改为其他值',
    'layout.component必须为() => import("@/views/layout/index.vue")',
  ],
  routeKeyNaming: 'PascalCase，与public/config.js中defaultMenu.name等保持一致',
  guardLocation: 'src/router/hooks.ts，import { router } from "KspBasePlus"，编写beforeEach',
  forbidden: [
    '改为RouteRecordRaw[] + createRouter且未按KSP接入',
    '修改layout.name为非"main"的值',
    '在业务页重复创建路由实例',
  ],
  routeTableTemplate: `export default {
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
}`,
}

/** 样式规范数据 */
const STYLE_SPEC: StyleSpec = {
  componentStyle: '<style scoped lang="less">，必须scoped + Less',
  globalStyleLocation: 'src/assets/base.css',
  themeAndVariables: [
    '变量可在style块内用Less变量',
    '主题/尺寸优先走public/config.js中setting与KSP能力',
    '避免硬编码与框架行为冲突',
    '表格/表单使用Element Plus栅格与el-card包裹',
    '注意layout内容区overflow与最小高度',
  ],
  classNameFormat: 'kebab-case，如page-wrap',
  uiFeedbackRules: [
    '禁止window.alert/window.confirm',
    '必须使用ElMessage/ElMessageBox',
  ],
}

/** 迁移流程规范数据 */
const MIGRATION_SPEC: MigrationSpec = {
  steps: [
    {
      step: 1,
      name: '项目结构初始化',
      description: '创建标准目录结构，配置Vite、TypeScript、CDN外置等基础设施',
      input: 'React项目源码',
      output: '符合目录规范的Vue3项目骨架',
      qualityGate: ['目录结构完整', 'Vite配置正确（@→src, base:"./"）', 'CDN外置配置就绪', 'tsconfig strict模式开启'],
    },
    {
      step: 2,
      name: '路由转换',
      description: '将React Router路由配置转换为路由表对象格式',
      input: 'React Router配置',
      output: 'src/router/index.ts（路由表）+ src/router/hooks.ts（守卫）',
      qualityGate: ['路由表为export default对象', 'layout.name为"main"', '路由键为PascalCase', '无createRouter调用'],
    },
    {
      step: 3,
      name: '状态管理转换',
      description: '将React状态管理（Redux/Zustand/Context）转换为Store 模块',
      input: 'React状态管理代码',
      output: 'src/store/modules/*.ts（业务Store模块）',
      qualityGate: ['使用state函数+actions格式', '不与内置store命名冲突', '通过useStore访问'],
    },
    {
      step: 4,
      name: 'API层转换',
      description: '将React API调用转换为@/utils/request封装的接口函数',
      input: 'React API调用代码',
      output: 'src/api/*.ts（业务接口文件）+ src/api/index.ts（类型定义）',
      qualityGate: ['使用@/utils/request', '无直接import axios', 'ApiResponse/PageResult类型完整'],
    },
    {
      step: 5,
      name: '组件转换',
      description: '将React组件转换为Vue3 SFC（script setup + Composition API）',
      input: 'React组件源码',
      output: 'Vue3 SFC组件（template + script setup + style scoped）',
      qualityGate: ['SFC顺序正确', '使用defineProps/defineEmits类型声明', '样式scoped + Less', '类名kebab-case'],
    },
    {
      step: 6,
      name: '样式转换',
      description: '将CSS/SCSS/styled-components转换为Less + scoped样式',
      input: 'React样式代码',
      output: '组件内<style scoped lang="less"> + 全局base.css',
      qualityGate: ['所有组件使用scoped', '使用Less预处理', '类名kebab-case', '无styled-components'],
    },
    {
      step: 7,
      name: '集成验证',
      description: '验证所有转换后的代码符合编码规范，确保应用可正常运行',
      input: '转换后的Vue3项目',
      output: '可运行的Vue3应用',
      qualityGate: ['main.ts注册顺序正确', 'lib.ts注入routers和store', '所有自检清单通过', '无规范违规项'],
    },
  ],
  generalPrinciples: [
    'KSP与本规范 ＞ 通用Vue3习惯',
    '若与纯Vue脚手架惯例冲突，以本文件为准',
    '存量代码不强制一次性改写；新增与改动须遵守本规范',
    '渐进采用：将KSP路由/lib注入/request契约列为必查项',
  ],
}

// ============================================================================
// 3. 完整编码规范聚合
// ============================================================================

const FULL_SPEC: KspSpec = {
  codeStyle: CODE_STYLE_SPEC,
  naming: NAMING_SPEC,
  techStack: TECH_STACK_SPEC,
  directory: DIRECTORY_SPEC,
  component: COMPONENT_SPEC,
  api: API_SPEC,
  store: STORE_SPEC,
  route: ROUTE_SPEC,
  style: STYLE_SPEC,
  migration: MIGRATION_SPEC,
}

// ============================================================================
// 4. API函数实现
// ============================================================================

/**
 * 获取完整的原始规范文档文本
 * @param docName 文档名称：'coding' 返回编码规范 | 'all' 返回所有文档
 * @returns 原始Markdown文本
 */
function getRawSpec(docName: DocName = 'coding'): string {
  // 当前只有一份编码规范文档；'all' 在未来扩展时返回全部拼接
  return RAW_CODING_GUIDELINES
}

/**
 * 获取完整的结构化规范对象
 * @returns KspSpec 完整规范数据
 */
function getFullSpec(): KspSpec {
  return FULL_SPEC
}

/**
 * 获取指定模块的结构化规范
 * @param moduleName 模块名称
 * @returns 对应模块的规范数据
 */
function getSpecModule(moduleName: SpecModule): CodeStyleSpec | NamingSpec | TechStackSpec | DirectorySpec | ComponentSpec | ApiSpec | StoreSpec | RouteSpec | StyleSpec | MigrationSpec {
  const moduleMap: Record<SpecModule, unknown> = {
    codeStyle: CODE_STYLE_SPEC,
    naming: NAMING_SPEC,
    techStack: TECH_STACK_SPEC,
    directory: DIRECTORY_SPEC,
    component: COMPONENT_SPEC,
    api: API_SPEC,
    store: STORE_SPEC,
    route: ROUTE_SPEC,
    style: STYLE_SPEC,
    migration: MIGRATION_SPEC,
  }
  return moduleMap[moduleName]
}

/**
 * 通用分号检测（提取为复用函数，避免Vue/TS中重复实现）
 */
function checkSemicolons(code: string, violations: ValidationViolation[]): void {
  const lines = code.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (
      !trimmed
      || trimmed.startsWith('//')
      || trimmed.startsWith('*')
      || trimmed.startsWith('/*')
      || trimmed.includes('for (')
      || trimmed === '}'
      || trimmed === '};'
      || /^[{}]\s*;?\s*$/.test(trimmed)
    ) {
      continue
    }
    if (trimmed.endsWith(';')) {
      violations.push({
        rule: '代码风格',
        message: '不应使用分号（Prettier配置semi: false）',
        severity: 'warning',
        line: i + 1,
        suggestion: '移除分号，与.prettierrc一致',
      })
      break // 只报告第一个
    }
  }
}

/**
 * 验证代码是否符合编码规范
 * @param code 待验证的代码
 * @param type 代码类型：'vue' | 'typescript' | 'json' | 'markdown'
 * @param config 可选的自定义配置（支持excludedRules/customRules）
 * @returns 验证结果
 */
function validateCode(
  code: string,
  type: 'vue' | 'typescript' | 'json' | 'markdown',
  config?: KspConfig
): ValidationResult {
  const violations: ValidationViolation[] = []

  // ── 通用检查 ──────────────────────────────────────

  if (code.includes('window.alert') || code.includes('window.confirm')) {
    violations.push({
      rule: 'UI反馈',
      message: '禁止使用window.alert/window.confirm',
      severity: 'error',
      suggestion: '使用ElMessage/ElMessageBox替代',
    })
  }

  // 检测业务代码中直接 import axios（排除 @/utils/request 自身和 api/ 目录文件）
  const isRequestFile = code.includes('src/utils/request') || /\brequest\.ts\b/.test(code)
  const isApiFile = /(?:api|src\/api)/.test(code)
  if (code.includes('import axios') && !isRequestFile && !isApiFile) {
    violations.push({
      rule: 'API请求',
      message: '禁止在业务代码中直接import axios调用业务接口',
      severity: 'error',
      suggestion: '使用import requestAuto from "@/utils/request"',
    })
  }

  if (code.includes('createRouter')) {
    violations.push({
      rule: '路由规范',
      message: '禁止使用createRouter，应使用路由表对象',
      severity: 'error',
      suggestion: '使用src/router/index.ts的export default对象格式',
    })
  }

  // v2.1: 检测 ESM 中使用 __dirname（应使用 import.meta.url）
  if (/__dirname/.test(code) && !/import\.meta\.url/.test(code)) {
    violations.push({
      rule: 'ESM兼容',
      message: 'ESM模块中不可使用__dirname（type:module项目）',
      severity: 'error',
      suggestion: '使用 fileURLToPath(new URL("./xxx", import.meta.url)) 替代 path.resolve(__dirname, "xxx")',
    })
  }

  // 类型检查
  const anyPattern = /:\s*any\b|<any>|as\s+any\b/
  if (anyPattern.test(code)) {
    violations.push({
      rule: '类型安全',
      message: '避免使用any类型',
      severity: 'warning',
      suggestion: '使用Record<string, unknown>或明确interface替代',
    })
  }

  // ── Vue SFC检查 ──────────────────────────────────

  if (type === 'vue') {
    // 检查SFC顺序（修复v2.0的-1边界bug：所有索引必须有效（>=0）才比较）
    const templateIdx = code.indexOf('<template')
    const scriptIdx = code.indexOf('<script')
    const styleIdx = code.indexOf('<style')

    if (templateIdx !== -1 && scriptIdx !== -1 && templateIdx > scriptIdx) {
      violations.push({
        rule: 'SFC顺序',
        message: 'template必须在script之前',
        severity: 'error',
        suggestion: '调整SFC顺序为：template → script setup → style scoped',
      })
    }
    if (scriptIdx !== -1 && styleIdx !== -1 && scriptIdx > styleIdx) {
      violations.push({
        rule: 'SFC顺序',
        message: 'script必须在style之前',
        severity: 'error',
        suggestion: '调整SFC顺序为：template → script setup → style scoped',
      })
    }

    // 检查scoped样式
    if (code.includes('<style') && !code.includes('scoped')) {
      violations.push({
        rule: '样式规范',
        message: '组件样式必须使用scoped',
        severity: 'error',
        suggestion: '使用<style scoped lang="less">',
      })
    }

    // 检查Less
    if (code.includes('<style') && !code.includes('lang="less"')) {
      violations.push({
        rule: '样式规范',
        message: '组件样式必须使用Less预处理',
        severity: 'warning',
        suggestion: '使用<style scoped lang="less">',
      })
    }

    // 检查script setup + lang="ts"（v2.2: 同时检查 setup 和 lang="ts"）
    if (code.includes('<script') && !code.includes('setup')) {
      violations.push({
        rule: '组件规范',
        message: '推荐使用<script setup lang="ts">',
        severity: 'warning',
        suggestion: '将<script>改为<script setup lang="ts">',
      })
    }
    if (code.includes('<script setup') && !code.includes('lang="ts"')) {
      violations.push({
        rule: '组件规范',
        message: '<script setup>必须添加lang="ts"（KSP要求TypeScript strict模式）',
        severity: 'warning',
        suggestion: '将<script setup>改为<script setup lang="ts">',
      })
    }

    // 检查defineProps类型声明（修复v2.0逻辑bug：defineProps()运行时声明 vs defineProps<>()类型声明）
    // 运行时声明：defineProps({ ... }) — 有圆括号直接跟花括号
    // 类型声明：defineProps<{ ... }>() — 先尖括号再圆括号
    const definePropsRuntimeMatch = code.match(/\bdefineProps\s*\(\s*\{/)
    if (definePropsRuntimeMatch) {
      violations.push({
        rule: 'Props类型',
        message: 'defineProps应使用类型声明语法（defineProps<{}>()）而非运行时声明',
        severity: 'warning',
        suggestion: '使用defineProps<{ ... }>()替代运行时声明',
      })
    }

    // v2.1: 检查defineEmits类型声明
    const defineEmitsRuntimeMatch = code.match(/\bdefineEmits\s*\(\s*\[/)
    if (defineEmitsRuntimeMatch) {
      violations.push({
        rule: 'Emits类型',
        message: 'defineEmits应使用类型声明语法而非运行时数组声明',
        severity: 'warning',
        suggestion: '使用defineEmits<{ (e: "event"): void }>()替代数组声明',
      })
    }

    // 检查Store命名冲突（在store/modules文件中）
    if (/store[\\/]modules/.test(code) || code.includes('state: () =>')) {
      const builtInModules = ['user', 'permission', 'app']
      for (const mod of builtInModules) {
        const namedExportRegex = new RegExp(`export\\s+default\\s*\\{[^}]*name\\s*:\\s*['"]${mod}['"]`, 'm')
        if (namedExportRegex.test(code)) {
          violations.push({
            rule: 'Store规范',
            message: `Store模块名称"${mod}"与KSP内置store冲突`,
            severity: 'error',
            suggestion: `避免使用"${mod}"作为扩展模块名，KSP已内置${builtInModules.join('/')}`,
          })
        }
      }
    }

    // 检查路由表 layout.name 约束
    if (code.includes("name: 'main'") || code.includes('name: "main"')) {
      // Pass: layout.name is correct
    } else if (code.includes('layout:') && code.includes('name:')) {
      const layoutNameMatch = code.match(/layout:\s*\{[^}]*name:\s*['"](\w+)['"]/)
      if (layoutNameMatch && layoutNameMatch[1] !== 'main') {
        violations.push({
          rule: '路由规范',
          message: `layout.name必须为"main"，当前为"${layoutNameMatch[1]}"`,
          severity: 'error',
          suggestion: '将layout.name改为"main"（除非明确知悉目标约束）',
        })
      }
    }

    // 检查 ApiResponse data/result 字段混用
    if (code.includes('ApiResponse') && code.includes('.result') && !code.includes('.data')) {
      violations.push({
        rule: 'API规范',
        message: 'ApiResponse使用result字段但拦截器可能返回data字段，存在data/result混用风险',
        severity: 'warning',
        suggestion: '确保ApiResponse字段与拦截器返回字段（data）一致',
      })
    }

    // v2.1: 检查路由表格式（RouteRecordRaw[] vs KSP对象格式）
    if (code.includes('RouteRecordRaw') && code.includes('routes')) {
      violations.push({
        rule: '路由规范',
        message: '检测到RouteRecordRaw[]格式，路由表应使用export default对象格式',
        severity: 'warning',
        suggestion: '参考路由表模板：export default { layout: {...}, PageName: {...} }',
      })
    }

    // v2.1: 检查导入顺序（简化版：vue/vue-router应在最前面）
    const scriptSection = code.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? ''
    if (scriptSection) {
      const importLines = scriptSection.split('\n').filter((l) => l.trim().startsWith('import '))
      const vueImportIdx = importLines.findIndex((l) => /from\s+['"]vue['"]/.test(l))
      const kspImportIdx = importLines.findIndex((l) => /from\s+['"]KspBasePlus['"]/.test(l))
      const apiImportIdx = importLines.findIndex((l) => /from\s+['"]@\/api/.test(l))

      if (vueImportIdx !== -1 && apiImportIdx !== -1 && apiImportIdx < vueImportIdx) {
        violations.push({
          rule: '导入顺序',
          message: 'Vue核心导入应在API导入之前（规范导入顺序：Vue → 框架 → 第三方 → API → Store → Utils）',
          severity: 'warning',
          suggestion: '调整import顺序，将vue/vue-router放在最前面',
        })
      }
      if (kspImportIdx !== -1 && apiImportIdx !== -1 && apiImportIdx < kspImportIdx) {
        violations.push({
          rule: '导入顺序',
          message: '框架导入应在API导入之前',
          severity: 'warning',
          suggestion: '调整import顺序：KspBasePlus应在@/api之前',
        })
      }
    }

    // 通用分号检测
    checkSemicolons(code, violations)

    // v2.1: 检查双引号（改进版：排除import语句中的双引号）
    if (scriptSection) {
      const nonImportLines = scriptSection
        .split('\n')
        .filter((l) => !l.trim().startsWith('import '))
        .join('\n')
      const doubleQuotePattern = /(?:^|[=(:,\s])"([^"\\]*(?:\\.[^"\\]*)*)"/
      if (doubleQuotePattern.test(nonImportLines)) {
        violations.push({
          rule: '代码风格',
          message: '应使用单引号（Prettier配置singleQuote: true）',
          severity: 'warning',
          suggestion: '将双引号替换为单引号',
        })
      }

      // v2.2: 检查尾随逗号（trailingComma: 'none'）
      const trailingCommaPattern = /,(\s*[}\])])/g
      const trailingCommaMatches: number[] = []
      let tcMatch: RegExpExecArray | null
      const nonImportScript = scriptSection
        .split('\n')
        .filter((l) => !l.trim().startsWith('import '))
        .join('\n')
      while ((tcMatch = trailingCommaPattern.exec(nonImportScript)) !== null) {
        trailingCommaMatches.push(tcMatch.index)
      }
      if (trailingCommaMatches.length > 0) {
        violations.push({
          rule: '代码风格',
          message: `检测到 ${trailingCommaMatches.length} 处尾随逗号（Prettier配置trailingComma: "none"）`,
          severity: 'warning',
          suggestion: '移除对象/数组/参数末尾的逗号',
        })
      }

      // v2.2: 检查箭头函数单参数括号（arrowParens: 'avoid'）
      const arrowWithParens = scriptSection.match(/\b=>\s*\(\s*\w+\s*\)\s*[{]/)
      if (arrowWithParens) {
        violations.push({
          rule: '代码风格',
          message: '单参数箭头函数应避免括号（Prettier配置arrowParens: "avoid"）',
          severity: 'warning',
          suggestion: '将(x) => {} 改为 x => {}',
        })
      }
    }

    // v2.2: 检查样式类名 kebab-case
    const styleSection = code.match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1] ?? ''
    if (styleSection) {
      // 匹配 CSS 类选择器（.className 形式），排除 Less 变量（@xxx）和 Less mixins
      const classMatches = styleSection.matchAll(/\.([a-zA-Z_][\w-]*)/g)
      const nonKebabClasses: string[] = []
      for (const match of classMatches) {
        const className = match[1]
        // 跳过纯数字、下划线开头的 Less 内部类
        if (/^\d/.test(className) || className.startsWith('_')) continue
        // 检测是否为非 kebab-case（含大写字母即视为 camelCase/PascalCase）
        if (/[A-Z]/.test(className)) {
          nonKebabClasses.push(className)
        }
      }
      if (nonKebabClasses.length > 0) {
        violations.push({
          rule: '样式规范',
          message: `样式类名应使用kebab-case：${nonKebabClasses.map((c) => `.${c}`).join(', ')}`,
          severity: 'warning',
          suggestion: `改为kebab-case，如：${nonKebabClasses.map((c) => `.${toKebabCase(c)}`).join(', ')}`,
        })
      }
    }
  }

  // ── TypeScript检查 ───────────────────────────────

  if (type === 'typescript') {
    if (code.includes('declare const window: any')) {
      violations.push({
        rule: '类型安全',
        message: '禁止declare const window: any',
        severity: 'warning',
        suggestion: '扩展Window接口优于declare const window: any',
      })
    }

    // v2.1: 检测 defineProps/defineEmits 运行时声明
    const definePropsRuntimeMatch = code.match(/\bdefineProps\s*\(\s*\{/)
    if (definePropsRuntimeMatch) {
      violations.push({
        rule: 'Props类型',
        message: 'defineProps应使用类型声明语法',
        severity: 'warning',
        suggestion: '使用defineProps<{ ... }>()替代运行时声明',
      })
    }

    // v2.1: 检测 ESM __dirname
    if (/__dirname/.test(code) && !/import\.meta\.url/.test(code)) {
      violations.push({
        rule: 'ESM兼容',
        message: 'ESM模块中不可使用__dirname',
        severity: 'error',
        suggestion: '使用 fileURLToPath(new URL("./xxx", import.meta.url)) 替代',
      })
    }

    // 通用分号检测
    checkSemicolons(code, violations)
  }

  // ── JSON检查 ─────────────────────────────────────

  if (type === 'json') {
    try {
      JSON.parse(code)
    } catch {
      violations.push({
        rule: 'JSON格式',
        message: 'JSON格式无效',
        severity: 'error',
        suggestion: '修复JSON语法错误',
      })
    }
  }

  // ── Markdown检查 ─────────────────────────────────

  if (type === 'markdown') {
    const lines = code.split('\n')
    const hasTitle = lines.some((l) => /^#{1,6}\s/.test(l))
    if (code.length > 100 && !hasTitle) {
      violations.push({
        rule: 'Markdown格式',
        message: '较长的Markdown文档应包含标题',
        severity: 'warning',
        suggestion: '在文档开头添加 # 标题',
      })
    }
  }

  // ── 应用 KspConfig 自定义规则 ─────────────────────

  if (config) {
    if (config.excludedRules && config.excludedRules.length > 0) {
      const excludedSet = new Set(config.excludedRules)
      for (let i = violations.length - 1; i >= 0; i--) {
        if (excludedSet.has(violations[i].rule)) {
          violations.splice(i, 1)
        }
      }
    }
    if (config.customRules && config.customRules.length > 0) {
      violations.push(...config.customRules)
    }
  }

  const hasErrors = violations.some((v) => v.severity === 'error')
  const errorCount = violations.filter((v) => v.severity === 'error').length
  const warnCount = violations.filter((v) => v.severity === 'warning').length

  return {
    valid: !hasErrors,
    violations,
    summary: hasErrors
      ? `发现 ${errorCount} 个错误, ${warnCount} 个警告`
      : violations.length > 0
        ? `通过，但有 ${warnCount} 个警告`
        : '通过，无违规项',
  }
}

/**
 * 获取标准Prettier配置
 * @returns Prettier配置对象
 */
function getPrettierConfig(): PrettierConfig {
  // 深拷贝防止外部篡改原始数据
  return JSON.parse(JSON.stringify(CODE_STYLE_SPEC.prettier)) as PrettierConfig
}

/**
 * 获取KSP核心ESLint配置
 * @returns ESLint配置对象
 */
function getEslintConfig(): EslintConfig {
  // 深拷贝防止外部篡改原始数据（rules/parserOptions为嵌套引用）
  return JSON.parse(JSON.stringify(CODE_STYLE_SPEC.eslint)) as EslintConfig
}

// ============================================================================
// 5. 提交前自检清单
// ============================================================================

const CHECKLIST: readonly string[] = [
  '新业务接口是否放在src/api且使用@/utils/request？',
  '是否避免在views/components直接axios？',
  '路由是否以KSP对象表扩展，layout.name仍为main？',
  'main.ts是否未打乱ElementPlus → KspBasePlus → ksaComponents顺序？',
  'apiCnfig/SUCCESS_CODE是否与现网契约一致？（⚠️注意：源码拼写为apiCnfig非apiConfig）',
  'Props/Emits是否有TypeScript类型？',
  '样式是否scoped，类名kebab-case？',
  '是否遵循.prettierrc（单引号、无分号、trailingComma:none等）？',
  '侧栏菜单与router.getRoutes()+localRoutes是否仍对齐（若修改布局）？',
]

/**
 * 获取提交前自检清单
 * @returns 自检清单项数组
 */
function getChecklist(): readonly string[] {
  return CHECKLIST
}

/**
 * 获取main.ts注册顺序
 * @returns 注册步骤数组
 */
function getMainTsRegistrationOrder(): readonly string[] {
  return [
    '1. createApp(App)',
    '2. app.use(ElementPlus, { locale })',
    '3. 注册 Element Plus Icons',
    '4. registerComponents(app)',
    '5. app.use(KspBasePlus, lib) — lib含routers与store',
    '6. app.use(ksaComponents)',
    '7. KspBasePlus.init() → app.mount("#app") → initRouterHooks()',
  ]
}

// ============================================================================
// 2.0 企业级增强 - 共享类型与错误体系
// ============================================================================

/** 编码规范版本信息 */
interface SpecVersion {
  major: number
  minor: number
  patch: number
  label?: string
  toString(): string
}

/** KSP错误码枚举 */
enum KspErrorCode {
  // 通用错误 1xxx
  UNKNOWN = 1000,
  INVALID_PARAMETER = 1001,
  FILE_NOT_FOUND = 1002,
  FILE_READ_ERROR = 1003,
  FILE_WRITE_ERROR = 1004,
  DIRECTORY_CREATE_ERROR = 1005,
  PERMISSION_DENIED = 1006,
  TIMEOUT = 1007,
  CANCELLED = 1008,
  // 规范错误 2xxx
  SPEC_VIOLATION = 2000,
  NAMING_VIOLATION = 2001,
  PATH_VIOLATION = 2002,
  CODE_STYLE_VIOLATION = 2003,
  SFC_STRUCTURE_VIOLATION = 2004,
  IMPORT_ORDER_VIOLATION = 2005,
  // 转换错误 3xxx
  PARSE_ERROR = 3000,
  CONVERSION_ERROR = 3001,
  MAPPING_ERROR = 3002,
  TEMPLATE_GENERATION_ERROR = 3003,
  SCRIPT_GENERATION_ERROR = 3004,
  STYLE_GENERATION_ERROR = 3005,
  // 验证错误 4xxx
  VALIDATION_ERROR = 4000,
  VERIFICATION_FAILED = 4001,
  BUILD_FAILED = 4002,
  RUNTIME_ERROR = 4003,
  TYPE_ERROR = 4004,
  SEMANTIC_MISMATCH = 4005,
  DOM_MISMATCH = 4006,
  // 组装错误 5xxx
  ASSEMBLY_ERROR = 5000,
  ROUTE_ERROR = 5001,
  API_ERROR = 5002,
  STORE_ERROR = 5003,
  COMPONENT_REGISTER_ERROR = 5004,
  ENTRY_FILE_ERROR = 5005,
  IMPORT_FIX_ERROR = 5006,
  CIRCULAR_DEPENDENCY = 5007,
  // 修复错误 6xxx
  FIX_ERROR = 6000,
  FIX_FAILED_MAX_RETRIES = 6001,
  FIX_VERIFICATION_FAILED = 6002,
  MANUAL_FIX_REQUIRED = 6003,
  // 流水线错误 7xxx
  PIPELINE_ERROR = 7000,
  PHASE_FAILED = 7001,
  HUMAN_GATE_REJECTED = 7002,
  ENV_CHECK_FAILED = 7003,
  PHASE_PREREQUISITE_NOT_MET = 7004,
  CHECKPOINT_NOT_FOUND = 7005,
}

/** KSP自定义错误类 - 所有Skill统一使用的错误类型 */
class KspError extends Error {
  readonly code: KspErrorCode
  readonly context: Readonly<Record<string, unknown>>
  readonly traceId: string
  readonly filePath?: string
  readonly lineNumber?: number
  readonly suggestion?: string
  readonly timestamp: string

  constructor(options: {
    message: string
    code: KspErrorCode
    context?: Record<string, unknown>
    traceId?: string
    filePath?: string
    lineNumber?: number
    suggestion?: string
    cause?: Error
  }) {
    super(options.message, { cause: options.cause })
    this.name = 'KspError'
    this.code = options.code
    this.context = Object.freeze({ ...options.context })
    this.traceId = options.traceId ?? generateTraceId()
    this.filePath = options.filePath
    this.lineNumber = options.lineNumber
    this.suggestion = options.suggestion
    this.timestamp = new Date().toISOString()
  }

  /** 结构化输出 */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      traceId: this.traceId,
      filePath: this.filePath,
      lineNumber: this.lineNumber,
      suggestion: this.suggestion,
      context: this.context,
      timestamp: this.timestamp,
    }
  }

  /** 人类可读输出 */
  toString(): string {
    const parts = [
      `[KspError:${this.code}] ${this.message}`,
      `  traceId: ${this.traceId}`,
    ]
    if (this.filePath) parts.push(`  file: ${this.filePath}`)
    if (this.lineNumber) parts.push(`  line: ${this.lineNumber}`)
    if (this.suggestion) parts.push(`  fix: ${this.suggestion}`)
    return parts.join('\n')
  }
}

/** 统一Skill返回类型 - 所有Skill的输出必须遵循此结构 */
interface KspSkillResult<T = unknown> {
  /** 是否成功 */
  success: boolean
  /** 错误码，0=成功，非0=错误 */
  code: number
  /** 结果描述 */
  message: string
  /** 返回数据 */
  data?: T
  /** 错误列表 */
  errors?: KspError[]
  /** 警告列表 */
  warnings?: string[]
  /** 执行耗时(ms) */
  duration: number
  /** 全链路追踪ID */
  traceId: string
}

/** 自定义规范配置（ksp.config.json） */
interface KspConfig {
  /** 规范版本覆盖 */
  specVersion?: string
  /** 自定义命名规则映射（context → format） */
  customNaming?: Record<string, string>
  /** 自定义目录映射（KSP目录 → 用户目录） */
  customDirectories?: Record<string, string>
  /** 排除的规则ID */
  excludedRules?: string[]
  /** 自定义验证规则 */
  customRules?: ValidationViolation[]
  /** 自定义Prettier配置覆盖 */
  prettierOverride?: Partial<PrettierConfig>
  /** 自定义API服务前缀 */
  customApiServices?: Record<string, string>
  /** 是否启用严格模式（默认true） */
  strictMode?: boolean
  /** 并行处理最大并发数 */
  maxConcurrency?: number
  /** 缓存目录 */
  cacheDir?: string
}

// ============================================================================
// 2.0 企业级增强 - 工厂函数
// ============================================================================

/** 生成全局唯一追踪ID */
function generateTraceId(): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).substring(2, 8)
  return `ksp-${ts}-${rand}`
}

/** 创建KspError的便捷工厂函数 */
function createKspError(options: {
  message: string
  code: KspErrorCode
  filePath?: string
  lineNumber?: number
  suggestion?: string
  context?: Record<string, unknown>
  traceId?: string
}): KspError {
  return new KspError(options)
}

/** 创建成功结果 */
function createSuccessResult<T>(
  data: T,
  message = '操作成功',
  traceId?: string,
  warnings?: string[],
  duration = 0
): KspSkillResult<T> {
  return {
    success: true,
    code: 0,
    message,
    data,
    warnings,
    duration,
    traceId: traceId ?? generateTraceId(),
  }
}

/** 创建失败结果 */
function createErrorResult(
  errors: KspError[],
  message = '操作失败',
  traceId?: string,
  duration = 0
): KspSkillResult {
  return {
    success: false,
    code: errors[0]?.code ?? KspErrorCode.UNKNOWN,
    message,
    errors,
    duration,
    traceId: traceId ?? generateTraceId(),
  }
}

/** 当前规范版本 */
const SPEC_VERSION: SpecVersion = {
  major: 2,
  minor: 2,
  patch: 0,
  label: 'enterprise',
  toString() {
    const base = `${this.major}.${this.minor}.${this.patch}`
    return this.label ? `${base}-${this.label}` : base
  },
}

/** 获取规范版本 */
function getSpecVersion(): SpecVersion {
  return { ...SPEC_VERSION, toString: SPEC_VERSION.toString }
}

/** 默认KspConfig */
const DEFAULT_KSP_CONFIG: KspConfig = {
  strictMode: true,
  maxConcurrency: 4,
  cacheDir: './.ksp-cache',
}

/** 深合并配置 */
function deepMergeConfig(base: KspConfig, override: Partial<KspConfig>): KspConfig {
  return {
    ...base,
    ...override,
    // 数组/对象字段需要特殊处理
    customNaming: override.customNaming ?? base.customNaming,
    customDirectories: override.customDirectories ?? base.customDirectories,
    excludedRules: override.excludedRules ?? base.excludedRules,
    customRules: override.customRules ?? base.customRules,
    prettierOverride: override.prettierOverride ?? base.prettierOverride,
    customApiServices: override.customApiServices ?? base.customApiServices,
  }
}

/** 加载自定义配置（ksp.config.json） */
function loadKspConfig(projectPath: string): KspConfig {
  const configPath = path.join(projectPath, 'ksp.config.json')
  try {
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf-8')
      const parsed = JSON.parse(content) as Partial<KspConfig>
      return deepMergeConfig(DEFAULT_KSP_CONFIG, parsed)
    }
  } catch {
    // 配置加载失败时静默返回默认值
  }
  return { ...DEFAULT_KSP_CONFIG }
}

/** 验证规范完整性（v2.1: 增强版，检查模块内容完整性） */
function validateSpecIntegrity(): ValidationResult {
  const violations: ValidationViolation[] = []
  const requiredModules: SpecModule[] = [
    'codeStyle', 'naming', 'techStack', 'directory',
    'component', 'api', 'store', 'route', 'style', 'migration',
  ]
  for (const mod of requiredModules) {
    try {
      const result = getSpecModule(mod)
      if (!result) {
        violations.push({
          rule: 'spec-integrity',
          message: `规范模块 "${mod}" 缺失或为空`,
          severity: 'error',
        })
        continue
      }
      // v2.1: 深入检查关键数组字段非空
      const resultObj = result as Record<string, unknown>
      const arrayFields = Object.entries(resultObj).filter(
        ([, v]) => Array.isArray(v)
      )
      for (const [field, arr] of arrayFields) {
        if ((arr as unknown[]).length === 0) {
          violations.push({
            rule: 'spec-integrity',
            message: `规范模块 "${mod}.${field}" 为空数组`,
            severity: 'warning',
            suggestion: `检查 "${mod}" 模块的 "${field}" 字段是否缺少数据`,
          })
        }
      }
    } catch (err) {
      violations.push({
        rule: 'spec-integrity',
        message: `规范模块 "${mod}" 加载异常: ${(err as Error).message}`,
        severity: 'error',
      })
    }
  }

  // v2.1: 检查原始文档嵌入完整性
  if (!RAW_CODING_GUIDELINES || RAW_CODING_GUIDELINES.length < 100) {
    violations.push({
      rule: 'spec-integrity',
      message: '原始规范文档(RAW_CODING_GUIDELINES)未正确嵌入或过短',
      severity: 'error',
    })
  }

  return {
    valid: violations.filter((v) => v.severity === 'error').length === 0,
    violations,
    summary: violations.length === 0
      ? `所有${requiredModules.length}个规范模块完整无误`
      : `${violations.length}个问题：${violations.map((v) => v.message).join('; ')}`,
  }
}

// ============================================================================
// v2.1 新增 - 命名格式转换工具函数
// ============================================================================

/** camelCase → PascalCase */
function camelToPascalCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/** PascalCase → camelCase */
function pascalToCamelCase(str: string): string {
  return str.charAt(0).toLowerCase() + str.slice(1)
}

/** kebab-case / snake_case / PascalCase → camelCase */
function toCamelCase(str: string): string {
  return str
    .replace(/[-_](\w)/g, (_, c) => c.toUpperCase())
    .replace(/^(\w)/, (_, c) => c.toLowerCase())
}

/** kebab-case / camelCase / snake_case → PascalCase */
function toPascalCase(str: string): string {
  return str
    .replace(/[-_](\w)/g, (_, c) => c.toUpperCase())
    .replace(/^(\w)/, (_, c) => c.toUpperCase())
}

/** camelCase / PascalCase → kebab-case */
function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

/** camelCase / PascalCase → SCREAMING_SNAKE_CASE */
function toScreamingSnakeCase(str: string): string {
  return toKebabCase(str).replace(/-/g, '_').toUpperCase()
}

/**
 * 根据命名规范自动转换命名格式
 * @param name 待转换的名称
 * @param targetFormat 目标格式：'PascalCase' | 'camelCase' | 'kebab-case' | 'SCREAMING_SNAKE_CASE'
 * @returns 转换后的名称
 */
function convertNaming(name: string, targetFormat: 'PascalCase' | 'camelCase' | 'kebab-case' | 'SCREAMING_SNAKE_CASE'): string {
  switch (targetFormat) {
    case 'PascalCase':
      return toPascalCase(name)
    case 'camelCase':
      return toCamelCase(name)
    case 'kebab-case':
      return toKebabCase(name)
    case 'SCREAMING_SNAKE_CASE':
      return toScreamingSnakeCase(name)
    default:
      return name
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 类型
  type SpecModule,
  type DocName,
  type PrettierConfig,
  type EslintConfig,
  type EslintRule,
  type NamingRule,
  type NamingSpec,
  type TechItem,
  type TechStackSpec,
  type DirectoryEntry,
  type DirectorySpec,
  type ComponentSpec,
  type ApiSpec,
  type StoreSpec,
  type RouteSpec,
  type StyleSpec,
  type MigrationStep,
  type MigrationSpec,
  type CodeStyleSpec,
  type KspSpec,
  type ValidationViolation,
  type ValidationResult,
  // 2.0企业级类型
  type SpecVersion,
  type KspConfig,
  type KspSkillResult,
  // API函数
  getRawSpec,
  getFullSpec,
  getSpecModule,
  validateCode,
  getPrettierConfig,
  getEslintConfig,
  getChecklist,
  getMainTsRegistrationOrder,
  // 原始文档
  RAW_CODING_GUIDELINES,
  // 结构化数据
  CODE_STYLE_SPEC,
  NAMING_SPEC,
  TECH_STACK_SPEC,
  DIRECTORY_SPEC,
  COMPONENT_SPEC,
  API_SPEC,
  STORE_SPEC,
  ROUTE_SPEC,
  STYLE_SPEC,
  MIGRATION_SPEC,
  CHECKLIST,
  // 2.0企业级增强
  KspErrorCode,
  KspError,
  generateTraceId,
  createKspError,
  createSuccessResult,
  createErrorResult,
  getSpecVersion,
  loadKspConfig,
  validateSpecIntegrity,
  SPEC_VERSION,
  // v2.1新增：命名转换工具函数
  camelToPascalCase,
  pascalToCamelCase,
  toCamelCase,
  toPascalCase,
  toKebabCase,
  toScreamingSnakeCase,
  convertNaming,
  DEFAULT_KSP_CONFIG,
}
