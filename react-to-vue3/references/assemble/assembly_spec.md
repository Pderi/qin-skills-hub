# Auto Assembler - 组装规格详细说明

> 版本: 3.0.0 | 依赖: ksp-spec、ksp-utils、ksp-verifier | 分类: Migration/Assemble

本文档提供 `ksp-auto-assembler` 组装器中所有操作的精确规则、边界条件、编码规范对齐策略和冲突解决规则。

**v2.0 企业级新增**：
- 嵌套路由：多级 `src/views/` 目录自动生成 children 嵌套结构
- 动态路由：`[param]` 目录约定自动生成 `:param` 动态路由
- 循环依赖检测：DFS 图遍历检测导入循环引用
- traceId 全链路追踪 + 组装日志自动生成
- 文件操作前备份（`.assembler-backups/`）
- ksp.config.json 自定义配置
- 路由守卫自动检测与增强生成

**v3.0 样式完整性验证（像素级对齐关键）**：
- 样式扫描与聚合（scanAndAggregateStyles）：扫描所有组件 `<style>` 块，提取 CSS 变量、@media、::v-deep 信息
- CSS 变量迁移（migrateCssVariables）：**仅**在尚无 theme 真值时创建 `css-vars.css`；已有 `T-S-GLOBAL` / `.dark {` 分块时 **禁止覆盖**（v3.0.1）
- 样式隔离验证（validateStyleIsolation）：确保所有组件 `<style scoped>`，检测潜在样式泄漏
- 响应式布局验证（validateResponsiveLayout）：确保 media query 断点完整迁移
- Element 属性对齐验证（validateElementPropAlignment）：React Element UI → Vue Element Plus 属性/事件映射检查
- 全局样式完整性（validateGlobalStyleIntegrity）：base.css/element-plus 样式导入/残留 antd 检查

---

## 0. fix 与 assemble 职责边界（v2.0）

| 事项 | fix | assemble |
|------|-----|----------|
| TypeScript / G1–G12 | ✅ | — |
| 路由表 / defaultMenu | — | ✅ |
| 跨模块 `@/` import | — | ✅ |
| `lib.ts` 聚合 | — | ✅ |
| Modal 业务 DOM | — | ui-parity 返工 |

fix 阶段 **禁止** 为过关而删业务控件；assemble **禁止** 覆盖 ui-parity 已写入的 `css-vars.css` theme 真值。

---

## 1. 路由组装规格

### 1.1 路由表格式（强制）

路由表必须是 `export default {}` 对象格式，**禁止** `RouteRecordRaw[]` + `createRouter` 格式。

```typescript
// ✅ 正确格式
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

// ❌ 禁止格式
const routes: RouteRecordRaw[] = [...]
const router = createRouter({ routes })
```

### 1.2 Layout配置（硬约束）

- `layout.name` 必须为 `'main'`（硬性规范，不可改为其他值）
- `layout.path` 推荐为 `'/main'`
- `layout.component` 必须为 `() => import('@/views/layout/index.vue')`

### 1.3 业务路由键命名规则

- 路由键必须为 **PascalCase**（与 `public/config.js` 中 `defaultMenu.name` 保持一致）
- 路由键与 `name` 属性保持一致
- `path` 使用 **kebab-case**（如 `/order-list`）

### 1.4 路由path推导规则

| 组件路径 | 推导path | 推导name | 推导key |
|---------|----------|----------|---------|
| `src/views/dashboard/index.vue` | `/dashboard` | `Dashboard` | `Dashboard` |
| `src/views/order-list/index.vue` | `/order-list` | `OrderList` | `OrderList` |
| `src/views/user/profile/index.vue` | `/user/profile` | `UserProfile` | `UserProfile` |

### 1.5 嵌套路由处理

- `src/views/layout/` 下的组件不生成业务路由，仅用于layout配置
- 子目录下的 `index.vue` 作为独立路由
- 如果存在 `children` 目录，将其作为嵌套路由处理

### 1.6 边界条件

- **无页面组件**：如果 `src/views/` 下除了layout没有其他页面，路由表仍需包含layout配置
- **重复path**：如果多个组件推导出相同path，以更深层级为准，添加父路径前缀
- **非法文件名**：如果组件文件名不符合PascalCase，自动修正路由键

---

## 2. API接口组装规格

### 2.1 API调用识别规则

扫描以下模式识别API调用：
- `import axios from 'axios'` + `axios.get/post/put/delete`
- `import request from '...'` + `request({...})`
- `fetch(url, options)`
- `axios.create()` 创建的实例调用

### 2.2 API模块划分规则

| 划分依据 | 模块名 | 文件路径 |
|---------|--------|---------|
| 同一serviceApi前缀 | 按业务域划分 | `src/api/{domain}.ts` |
| 同一页面/功能域 | 按功能域划分 | `src/api/{feature}.ts` |
| 无明确归属 | 归入common | `src/api/common.ts` |

**模块名规则**：
- 使用 **kebab-case**（如 `user-management.ts`）
- 避免过长，控制在3个词以内
- 同一service的接口尽量放在同一模块

### 2.3 API调用转换规则

**硬约束**：所有业务CRUD必须经 `@/utils/request`，禁止在views/components中直接 `import axios`。

| 原始调用 | 转换后 |
|---------|--------|
| `axios.get('/api/list', { params })` | `requestAuto({ url: \`${api.serviceApi}/list\`, method: 'get', params })` |
| `axios.post('/api/save', data)` | `requestAuto({ url: \`${api.serviceApi}/save\`, method: 'post', data })` |
| `axios.put('/api/update', data)` | `requestAuto({ url: \`${api.serviceApi}/update\`, method: 'put', data })` |
| `axios.delete('/api/remove')` | `requestAuto({ url: \`${api.serviceApi}/remove\`, method: 'delete' })` |
| `fetch('/api/data')` | `requestAuto({ url: \`${api.serviceApi}/data\`, method: 'get' })` |

### 2.4 URL前缀映射

| 原始URL模式 | service 前缀 | 导入 |
|------------|----------------|------|
| `/api/...` | `api.serviceApi` | `import api from '@/api'` |
| `/auth/...` | `api.serviceAuth` | `import api from '@/api'` |
| `/flow/...` | `api.serviceFlow` | `import api from '@/api'` |
| `/file/...` | `api.serviceFile` | `import api from '@/api'` |
| 其他/不确定 | `api.serviceApi`（默认） | `import api from '@/api'` |

### 2.5 类型定义生成规则

每个API函数生成对应的入参和出参interface：

```typescript
// 入参：使用Record<string, unknown>或具体interface
interface GetListParams {
  page: number
  pageSize: number
  keyword?: string
}

// 出参：统一使用ApiResponse<T>或ApiResponse<PageResult<T>>
export function getList(params: GetListParams): Promise<ApiResponse<PageResult<Row>>>
```

**类型推断规则**：
- GET请求参数标记为 `params`
- POST/PUT请求参数标记为 `data`
- 响应类型尽量使用 `ApiResponse<T>` 包装
- 分页接口使用 `ApiResponse<PageResult<T>>`
- 无法推断具体类型时使用 `Record<string, unknown>`

### 2.6 src/api/index.ts 类型导出

确保 `src/api/index.ts` 包含以下类型定义和导出：

```typescript
export interface ApiResponse<T> {
  code: string
  message: string
  data: T
}

export interface PageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}
```

---

## 3. 全局状态组装规格

### 3.1 Store模块格式（强制）

Store 模块必须是默认导出对象格式，**禁止** `defineStore` 独立导出（需保证通过lib.ts被框架注册）。

```typescript
// ✅ 正确格式
export default {
  state: () => ({
    name: 'value'
  }),
  actions: {
    setName(name: string) {
      this.name = name
    }
  }
}

// ❌ 禁止格式
export const useXxxStore = defineStore('xxx', { ... })
```

### 3.2 命名冲突检测

**框架内置Store名**：`user`、`permission`、`app`（由框架提供）

- 检测业务模块命名是否与内置冲突
- 冲突时自动添加业务前缀（如 `bizUser`）
- 输出冲突警告到组装日志

### 3.3 Store模块文件生成规则

- 文件名：**kebab-case**（如 `order-list.ts`）
- 放置路径：`src/store/modules/`
- 自动被 `src/store/index.ts` glob聚合

### 3.4 状态识别来源

| React来源 | Vue3映射 | Store归属 |
|-----------|---------|----------|
| `useContext(GlobalState)` | `useStore('module')` | 按业务域归入对应模块 |
| `Redux store` | `useStore('module')` | 按reducer拆分模块 |
| `MobX observable` | `useStore('module')` | 按store类拆分模块 |
| 组件间共享props drilling | `useStore('module')` | 按共享状态域拆分模块 |

### 3.5 store/index.ts glob聚合

```typescript
// src/store/index.ts
const modules = import.meta.glob('./modules/*.ts', { eager: true })
export default Object.keys(modules).reduce((acc, key) => {
  const name = key.match(/\.\/modules\/(.+)\.ts/)?.[1]
  if (name) {
    acc[name] = (modules[key] as Record<string, unknown>).default
  }
  return acc
}, {} as Record<string, unknown>)
```

---

## 4. 全局组件注册规格

### 4.1 组件扫描规则

- 扫描 `src/components/` 下所有 `.vue` 文件
- 不扫描子目录（全局组件扁平放置）
- 不包含 `index.ts` 本身

### 4.2 注册代码格式

```typescript
import type { App } from 'vue'

const components = import.meta.glob('./*.vue', { eager: true })

export function registerComponents(app: App) {
  for (const path in components) {
    const name = path.match(/\.\/(\w+)\.vue/)?.[1]
    if (name) {
      app.component(name, (components[path] as Record<string, unknown>).default)
    }
  }
}
```

### 4.3 命名规范

- 组件文件名必须是 **PascalCase**（如 `FontSvgIcon.vue`）
- 注册名与文件名一致
- 如发现非PascalCase文件名，自动重命名并更新引用

---

## 5. 入口文件补齐规格

### 5.1 main.ts 注册顺序（禁止随意调整）

```
1. createApp(App)
2. app.use(ElementPlus, { locale })
3. 注册Element Plus Icons
4. registerComponents(app)
5. app.use(KspBasePlus, lib)
6. app.use(ksaComponents)
7. KspBasePlus.init() → app.mount('#app') → initRouterHooks()
```

### 5.2 lib.ts 框架初始化逻辑

```typescript
import routers from '@/router'
import store from '@/store'

export default {
  routers,
  store
}
```

### 5.3 校验项

- `src/api/index.ts`：必须包含 `ApiResponse<T>` 和 `PageResult<T>` 类型定义
- `src/store/index.ts`：必须包含 glob 聚合逻辑
- `src/router/index.ts`：必须是 export default 对象格式，layout.name 为 'main'
- `src/main.ts`：注册顺序严格遵循 §10
- `src/lib.ts`：必须导出 `{ routers, store }`

---

## 6. 依赖与引用修复规格

### 6.1 导入路径修复规则

| 原始导入 | 修复后 | 规则 |
|---------|--------|------|
| `import X from '../components/X'` | `import X from '@/components/X.vue'` | 相对→@/别名 |
| `import X from '../../utils/request'` | `import requestAuto from '@/utils/request'` | 相对→@/别名 |
| `import X from './Y'` (组件) | `import X from './Y.vue'` | 添加.vue扩展名 |
| `import axios from 'axios'` | `import requestAuto from '@/utils/request'` | 禁止API替换 |
| `import { ref } from 'vue'` | 不变 | Vue核心导入保留 |

### 6.2 导入顺序规则

1. Vue核心（`vue`、`vue-router`等）
2. 第三方库（`element-plus`、`dayjs`等）
3. `@/` 别名路径
4. 相对路径

### 6.3 禁止API替换清单

| 禁止API | 替换为 |
|---------|--------|
| `import axios from 'axios'` | `import requestAuto from '@/utils/request'` |
| `window.alert(...)` | `ElMessage.warning(...)` |
| `window.confirm(...)` | `ElMessageBox.confirm(...)` |
| `createRouter(...)` | 删除（使用路由表） |

### 6.4 清理规则

- 删除未使用的 `import` 语句
- 合并来自同一模块的多次导入
- 删除重复导入

---

## 7. 冲突解决规则

### 7.1 文件已存在

- 如果目标文件已存在且有内容，**不覆盖**，而是合并
- 合并策略：保留已有内容，追加新增内容
- 产生冲突时记录到日志，等待人工确认

### 7.2 命名冲突

- Store模块名与内置冲突：自动添加前缀
- 路由键重复：添加父路径前缀
- API函数名重复：添加模块名前缀

### 7.3 类型推断不确定

- 使用 `Record<string, unknown>` 作为兜底类型
- 在日志中标记为"需要人工确认"
- 不使用 `any`
