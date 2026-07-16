# Vue 3 + KspBasePlus 项目编码规范

> **适用范围**：基于 **KspBasePlus 框架**（**KspBasePlus** + **ksaComponents**）的 Vue3 工程。  
> **目标**：与 CDN 外置、运行时配置、路由/状态约定对齐，保证团队与 AI 产出代码可维护、可集成。  
> **优先级**：**本规范** ＞ 通用 Vue3 习惯；若与纯 Vue 脚手架惯例冲突，以 **本文件** 为准。

---

## 1. 技术栈（必须遵守）

- **框架**：Vue 3（**优先 Composition API + `<script setup lang="ts">`**；存量可为 Options API，单文件内保持一致）
- **宿主**：**KspBasePlus**（路由实例、**`init()`**、**`useStore`**、可选 **`request`**）
- **构建**：Vite（**`type: module`**，`vite.config.ts` 配置 **`@` → `src`**、**`base: './'`**、代理、`vite-plugin-external`、`vite-plugin-html`、`vite-plugin-svg-icons`）
- **路由模式**：由 **KspBasePlus** 创建与管理；业务侧只维护 **路由表对象**（见 §9），**禁止**自行改为标准 `createRouter` + `routes` 数组脱离约定
- **状态管理**：**Pinia** 随 CDN 外置；业务扩展在 **`src/store/modules/*.ts`** 聚合到 **`lib.ts`**；页面中优先 **`const xxx = useStore('user')`**（来自 **KspBasePlus**），与框架内置 **user / permission** 等并存
- **HTTP**：
  - **【推荐】** 业务接口：统一使用 **`src/utils/request.ts`** 创建的实例（如 **`import requestAuto from '@/utils/request'`**），**禁止**在页面/业务组件中直接 **`import axios`** 发业务请求
  - **【限场景】** **`KspBasePlus` 的 `request`**：尽量仅用于 **ksauth** 等与框架深度耦合的接口（参见 **`src/api/demo.ts`** 注释）
- **UI**：**Element Plus**（CDN + 中文 locale + **`@element-plus/icons-vue`**）、**ksaComponents**（须在 **`KspBasePlus` 之后** `app.use`）
- **日期**：**dayjs**（**`main.ts`** 已设 **`zh-cn`**，与 Element Plus 一致）
- **类型**：TypeScript **`strict`**；**`src/api/index.ts`** 提供 **`ApiResponse<T>`**、**`PageResult<T>`** 等；CDN 模块用 **`src/vite-env.d.ts` / `src/global.d.ts`** 声明
- **样式**：**Less**，组件内 **`<style scoped lang="less">`**；全局 **`src/assets/base.css`**
- **图标**：**`src/svg-icon`** + **`vite-plugin-svg-icons`**，`symbolId` 为 **`icon-[name]`**；封装组件如 **`FontSvgIcon.vue`**
- **代码格式**：以模板 **`.prettierrc`** 为准（如 **`printWidth: 120`**、**无分号**、**单引号**、**`trailingComma: 'none'`**、**`arrowParens: 'avoid'`**）；**ESLint + husky** 若未接入则逐步对齐，**新增代码**须与 Prettier 一致

> **说明**：**Element Plus / Axios / Pinia / Vue Router** 等可能**不在** `package.json` 的 dependencies 中，而由 **`build/cdn.ts`** + **`index.html`** 注入；新增依赖前需确认是否与 **外置策略** 冲突。

---

## 2. 目录结构与分层职责（标准模板）

```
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
```

**分层职责**

- **`views`**：页面编排；调用 **`api`**、**`useStore`**；不写与 UI 无关的复杂领域逻辑（可下沉 **utils** / **api**）
- **`views/layout`**：壳布局（顶栏、侧栏、**`router-view`**）；侧栏与 **`router.getRoutes()`** + 本地 **`@/router`** 导出对象对齐（见 **PROJECT_CONTEXT**）
- **`components`**：可复用 UI；通过 **props / emit** 通信；**尽量不直接调 api**（业务组件若调用须注释说明）
- **`api`**：仅 HTTP 调用与类型；**必须**走 **`@/utils/request`**（推荐）；**禁止**在视图里散落裸 axios
- **`store/modules`**：扩展全局状态；**禁止**与 框架内置 store 命名冲突；通过 **`useStore('模块名')`** 访问
- **`utils/request.ts`**：鉴权头、**`SUCCESS_CODE`**、**`apiCnfig.showError`**、401 / **`tplSysConfig.gotoUrl`** 等横切逻辑

---

## 3. 命名规范（必须遵守）

| 类型 | 格式 | 示例 | 说明 |
| :--- | :--- | :--- | :--- |
| 组件文件 / 标签名 | PascalCase | `FontSvgIcon.vue` | 与 **`components/index.ts`** 注册名一致 |
| 同目录局部子组件 | 小写可选 | `header.vue` | 如 **`LayoutHeader`** 引用 **`./header.vue`** |
| 函数 / 变量 | camelCase | `getEmailList`, `menuTree` | |
| 布尔 | is/has/should | `isLoading` | |
| 常量 | SCREAMING_SNAKE_CASE | `SUCCESS_CODE` | |
| **路由表键** | **PascalCase** | `Dashboard`, `OrderList` | 与 **`public/config.js`** 中 **`defaultMenu.name`** 等保持一致 |
| **layout** | 固定 | **`name: 'main'`** | **不可**改为其他值（除非明确知悉 目标约束） |
| props | camelCase | `userId` | |
| emit | 类型安全 + 模板 kebab-case | `defineEmits<{ (e: 'update:visible', v: boolean): void }>()` | |
| 样式类名 | kebab-case | `page-wrap` | |

---

## 4. 代码风格（Prettier + 团队习惯）

- **缩进**：2 空格
- **引号**：单引号
- **分号**：不使用（与模板 **`.prettierrc`** 一致）
- **尾随逗号**：**`none`**（与模板一致；若合并分支以项目 **`.prettierrc`** 为准）
- **箭头函数参数**：单参数 **避免括号**（**`arrowParens: 'avoid'`**）
- **单行长度**：建议 ≤ **120**（`printWidth`）
- **SFC 顺序**：**`template` → `script setup` → `style scoped lang="less"`**
- **注释**：文件头可用 koroFileHeader；复杂函数补充说明；**超过约 10 行的函数建议有注释**
- **UI 反馈**：**禁止** `window.alert` / `window.confirm`；使用 **`ElMessage` / `ElMessageBox`**
- **异步**：优先 **`async/await`** + **`try/catch`** 或接口返回的 **`catch`**

---

## 5. Vue 组件规范

### 5.1 推荐结构（`<script setup lang="ts">`）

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

### 5.2 与框架交互

- 路由：**`import { router } from 'KspBasePlus'`**（仅布局/守卫等需要时）；不要在业务页重复造路由实例
- 状态：**`import { useStore } from 'KspBasePlus'`**，如 **`useStore('user')`**
- **keep-alive**：依赖 **`route.meta.keepAlive`**，且与 **`public/config.js`** 中 **`usePageCache`**、路由 **`name`** 配置一致

### 5.3 页面（`views`）

- 职责：组合布局子组件、调 **`api`**、**`useStore`**、处理查询参数
- 避免：大段数据处理留在视图；可抽 **`utils`** 或 **`api` 层**纯函数

### 5.4 全局组件（`components`）

- 放在 **`src/components/*.vue`** 即参与 **`import.meta.glob`** 自动注册
- 命名与文件名 **PascalCase** 一致，便于模板中使用

---

## 6. TypeScript 与类型安全

- **`strict: true`**，启用未使用变量/参数检查（见 **`tsconfig.app.json`**）
- **避免 `any`**：API 入参可用 **`Record<string, unknown>`** 或明确 **interface**；与 CDN 边界可用窄化声明
- **全局类型**：**`ApiResponse<T>`**、**`PageResult<T>`** 定义在 **`src/api/index.ts`**；扩展 **`Window`** 优于 **`declare const window: any`**
- **组件**：**`defineProps<{ ... }>()`**、**`defineEmits<{ ... }>()`**

---

## 7. API 与 `request` 规范

### 7.1 服务前缀（`src/api/index.ts`）

- 从 **`window.tplSysConfig`** 读取 **`serviceApi` / `serviceAuth` / `serviceFlow` / `serviceFile`**，缺省使用内置默认路径
- 业务 URL 使用 **`api.serviceApi + '/xxx'`** 等形式

### 7.2 推荐调用方式（与 `src/api/demo.ts` 一致）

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

### 7.3 拦截器约定（`src/utils/request.ts`）

- **成功业务码**：**`SUCCESS_CODE`**（如 **`['000000']`**），与后端契约一致方可调整
- **成功时 resolve 形态**：**`{ code, message, data }`**，其中 **`data`** 来自 **`respData.data`**
- **类型 `ApiResponse` 若使用 `result` 字段**：须与后端及拦截器字段对齐，避免 **`data` / `result`** 混用导致类型与运行时脱节
- **关闭单次错误提示**：请求 config 上设置 **`apiCnfig: { showError: false }`**（**注意拼写与源码一致**）
- **401 / 会话超时**：与 **`tplSysConfig.gotoUrl`** 等联动，勿在页面重复实现一套

### 7.4 限场景：`KspBasePlus.request`

- 仅用于 **ksauth** 等与框架强绑定接口；可使用 **`moreData.loadOption`** 做区域 Loading  
- 参考 **`src/api/demo.ts`** 中 **`getUserInfo`**

**硬约束**

- ✅ 业务 CRUD：**必须** 经 **`@/utils/request`**
- ❌ **禁止** 在 **`views` / `components`** 直接 **`import axios`** 调用业务接口

---

## 8. Store（Pinia / 扩展模块）

- **框架内置**：**user、permission、app** 等由框架提供，通过 **`useStore('user')`** 等访问
- **业务扩展**：在 **`src/store/modules/<name>.ts`** 导出默认对象（**`state` 函数 + `actions`**），由 **`store/index.ts`** **glob** 聚合进 **`lib.ts`**
- **示例**（片段，与模板 **`demo.ts`** 模块风格一致）：

```ts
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

- **禁止**：在组件中直接篡改框架内置 state；扩展模块命名勿与框架核心模块冲突

> 若团队在新项目中统一使用 **`defineStore`**，须保证仍能通过 **`lib.ts`** 被 框架注册，**不得**破坏 **`KspBasePlus`** 初始化参数形状。

---

## 9. 路由规范（KspBasePlus）

- **路由表文件**：**`src/router/index.ts`** **默认导出对象**，包含：
  - **`layout`**：**`path`**（推荐 **`/main`**）、**`name: 'main'`**、**`component: () => import('@/views/layout/index.vue')`**
  - 业务页：**PascalCase 键**，如 **`Dashboard`**：**`path` / `name` / `component`**
- **守卫**：**`src/router/hooks.ts`** 内 **`import { router } from 'KspBasePlus'`**，编写 **`beforeEach`**
- **禁止**：改为 **`RouteRecordRaw[]` + `createRouter`** 且未按框架接入

```ts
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
```

---

## 10. 配置与启动顺序

### 10.1 运行时（`public/config.js`）

- **`sysConfig(key)`**：**`baseUrl`**、**`cacheKey`**、**`server`**、**`setting`**（布局、主题、**`defaultMenu`** 等）
- **`window.tplSysConfig`**：各微服务 **API 前缀**、**`gotoUrl`** 等
- **`window.loginBg`**：登录页背景图数组

### 10.2 构建时 / 环境（`src/config/index.ts`）

- 按 **`import.meta.env.MODE`**（**development / staging / production**）设置 **`baseUrl`**、**`baseApi`**
- **`title`** 默认「合规管理系统」（可被环境对象覆盖）

### 10.3 `main.ts` 注册顺序（禁止随意调整）

1. **`createApp(App)`**
2. **`app.use(ElementPlus, { locale })`**
3. **注册 Element Plus Icons**
4. **`registerComponents(app)`**
5. **`app.use(KspBasePlus, lib)`** — **`lib`** 含 **`routers`** 与 **`store`**
6. **`app.use(ksaComponents)`**
7. **`KspBasePlus.init()`** → **`app.mount('#app')`** → **`initRouterHooks()`**

---

## 11. 样式规范

- **组件**：**`scoped` + Less**；变量可在块内用 **Less 变量**
- **全局**：**`src/assets/base.css`**
- **主题 / 尺寸**：优先走 **`public/config.js`** 中 **`setting`** 与 框架能力，避免硬编码与框架行为冲突
- **表格 / 表单**：**Element Plus** 栅格与 **`el-card`** 包裹，注意 **`layout`** 内容区 **`overflow`** 与最小高度（见 **`views/layout/index.vue`**）

---

## 12. 错误处理与日志

- **HTTP / 业务码错误**：**`request.ts`** 统一 **`ElMessage`**；页面仅需特殊分支时再捕获
- **401**：统一超时/跳转逻辑；勿在各页复制
- **Vue 渲染错误**：可选 **`app.config.errorHandler`** 上报
- **`console`**：开发可用；生产是否剔除视构建配置而定

---

## 13. 提交前自检清单（AI 检查点）

- [ ] 新业务接口是否放在 **`src/api`** 且使用 **`@/utils/request`**？
- [ ] 是否避免在 **`views` / `components`** 直接 **`axios`**？
- [ ] 路由是否以 **路由对象表** 扩展，**`layout.name`** 仍为 **`main`**？
- [ ] **`main.ts`** 是否未打乱 **ElementPlus → KspBasePlus → ksaComponents** 顺序？
- [ ] **`apiCnfig` / `SUCCESS_CODE`** 是否与现网契约一致？
- [ ] **Props/Emits** 是否有 TypeScript 类型？
- [ ] 样式是否 **`scoped`**，类名 **kebab-case**？
- [ ] 是否遵循 **`.prettierrc`**（单引号、无分号、**`trailingComma: none`** 等）？
- [ ] 侧栏菜单与 **`router.getRoutes()` + localRoutes** 是否仍对齐（若修改布局）？

---

## 14. 规范执行保障

- **代码评审**：将 **路由 / lib 注入 / request 契约** 列为必查项
- **渐进采用**：存量代码不强制一次性改写；**新增与改动**须遵守本规范
