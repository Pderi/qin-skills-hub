# 项目文件模板

> 版本: 2.1.0 | 依赖: ksp-spec, ksp-utils

本文档包含标准Vue3项目骨架中每个文件的完整模板内容。所有模板均严格遵循编码规范（单引号、无分号、2空格缩进）。

**v2.0 新增模板**：
- README.md — 项目自述文件（技术栈、快速开始、项目结构、开发规范）
- CHANGELOG.md — 更新日志（版本历史、新增/待办）
- CONTRIBUTING.md — 贡献指南（编码规范、命名、Prettier、提交规范）

**v2.1 变更**：
- vite.config.ts — 使用 `import.meta.url` 替代 `__dirname`（ESM兼容）
- package.json — 新增 `type-check` 脚本，支持 `customDependencies`/`customDevDependencies` 合并
- src/utils/request.ts — `apiCnfig` 拼写修正为 `apiConfig`，简化响应处理逻辑
- src/components/index.ts — 组件按 PascalCase 注册（`my-component.vue` → `MyComponent`）
- src/config/index.ts — 动态 `projectName` 标题替代硬编码"合规管理系统"
- src/views/layout/header.vue — 动态 `projectName` 标题
- index.html — 动态 `projectName` 标题
- 新增 `.editorconfig`、`.env.development`、`.env.production` 模板
- 新增 `src/hooks/` 目录（composables）

---

## 1. package.json

```json
{
  "name": "{projectName}",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "type-check": "vue-tsc --noEmit",
    "lint": "eslint . --ext .vue,.js,.jsx,.cjs,.mjs,.ts,.tsx,.cts,.mts --fix --ignore-path .gitignore",
    "format": "prettier --write src/"
  },
  "dependencies": {
    "vue": "^3.4.0",
    "vue-router": "^4.3.0",
    "pinia": "^2.1.0",
    "element-plus": "^2.7.0",
    "@element-plus/icons-vue": "^2.3.0",
    "axios": "^1.7.0",
    "dayjs": "^1.11.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.4.0",
    "vite-plugin-external": "^4.0.0",
    "vite-plugin-html": "^3.2.0",
    "vite-plugin-svg-icons": "^2.0.0",
    "typescript": "^5.5.0",
    "vue-tsc": "^2.0.0",
    "less": "^4.2.0",
    "@types/node": "^20.0.0",
    "eslint": "^8.57.0",
    "@vue/eslint-config-typescript": "^13.0.0",
    "@vue/eslint-config-prettier": "^9.0.0",
    "eslint-plugin-vue": "^9.27.0",
    "prettier": "^3.3.0"
  }
}
```

> 注意：Element Plus / Axios / Pinia / Vue Router等可能由CDN外置，不在dependencies中。此为初始模板，实际以build/cdn.ts为准。

---

## 2. vite.config.ts

```ts
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vitePluginExternal from 'vite-plugin-external'
import { createHtmlPlugin } from 'vite-plugin-html'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import { fileURLToPath, URL } from 'node:url'
import cdn from './build/cdn'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())

  return {
    base: './',
    plugins: [
      vue(),
      vitePluginExternal({ externals: cdn.externals }),
      createHtmlPlugin({
        inject: {
          data: {
            cdnJs: cdn.js,
            cdnCss: cdn.css
          }
        }
      }),
      createSvgIconsPlugin({
        symbolId: 'icon-[name]',
        iconDirs: [fileURLToPath(new URL('./src/svg-icon', import.meta.url))]
      })
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        KspBasePlus: fileURLToPath(new URL('./src/ksp-shims/KspBasePlus.ts', import.meta.url)),
        ksaComponents: fileURLToPath(new URL('./src/ksp-shims/ksaComponents.ts', import.meta.url))
      }
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL || 'http://localhost:8080',
          changeOrigin: true
        }
      }
    }
  }
})
```

---

## 3. tsconfig.json

> **v2.2**：根配置合并包含 `vite.config.ts` 与 `build/**/*.ts`，**不再**使用对 `tsconfig.node.json` 的 `references`，以避免 `vue-tsc` 报 TS6306/TS6310（composite / noEmit 与工程引用冲突）。`paths` 中与 Vite 别名一致地声明 `KspBasePlus`、`ksaComponents`，保证 `vue-tsc` 能解析裸模块导入。

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "paths": {
      "@/*": ["./src/*"],
      "KspBasePlus": ["./src/ksp-shims/KspBasePlus.ts"],
      "ksaComponents": ["./src/ksp-shims/ksaComponents.ts"]
    },
    "types": ["vite/client", "node"]
  },
  "include": [
    "src/**/*.ts",
    "src/**/*.tsx",
    "src/**/*.vue",
    "src/vite-env.d.ts",
    "vite.config.ts",
    "build/**/*.ts"
  ]
}
```

---

## 4. .prettierrc

```json
{
  "printWidth": 120,
  "singleQuote": true,
  "semi": false,
  "trailingComma": "none",
  "arrowParens": "avoid",
  "tabWidth": 2,
  "useTabs": false,
  "endOfLine": "lf"
}
```

---

## 5. .eslintrc.cjs

```js
/* eslint-env node */
module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2021: true
  },
  extends: [
    'eslint:recommended',
    'plugin:vue/vue3-recommended',
    '@vue/eslint-config-typescript',
    '@vue/eslint-config-prettier/skip-formatting'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  rules: {
    'vue/multi-word-component-names': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off'
  }
}
```

---

## 6. .gitignore

```
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
.DS_Store

# Local env files
.env.local
.env.*.local

# Editor directories and files
.idea
.vscode
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# Build output
dist
dist-ssr

# Auto-generated
*.local
src/svg-icon/*/iconfont.js
```

---

## 7. index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/config.js"></script>
    <% for (var i in cdnCss) { %>
    <link rel="stylesheet" href="<%= cdnCss[i] %>" />
    <% } %>
    <title>{projectName}</title>
  </head>
  <body>
    <div id="app"></div>
    <% for (var i in cdnJs) { %>
    <script src="<%= cdnJs[i] %>"></script>
    <% } %>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

---

## 8. src/main.ts

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import App from './App.vue'
import { registerComponents } from './components'
import KspBasePlus from 'KspBasePlus'
import ksaComponents from 'ksaComponents'
import lib from './lib'
import { initRouterHooks } from './router/hooks'

dayjs.locale('zh-cn')

const app = createApp(App)

app.use(ElementPlus, { locale: zhCn })

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

registerComponents(app)

app.use(KspBasePlus, lib)
app.use(ksaComponents)

KspBasePlus.init().then(() => {
  app.mount('#app')
  initRouterHooks()
})
```

---

## 9. src/lib.ts

```ts
import routers from './router'
import store from './store'

export default {
  routers,
  store
}
```

---

## 10. src/router/index.ts

```ts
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

## 11. src/router/hooks.ts

```ts
import { router } from 'KspBasePlus'

export function initRouterHooks() {
  router.beforeEach((to, _from, next) => {
    // 路由守卫逻辑
    next()
  })
}
```

---

## 12. src/store/index.ts

```ts
import type { Definition } from 'pinia'

const storeModules = import.meta.glob('./modules/*.ts', { eager: true })

const modules: Record<string, Definition<Record<string, unknown>, Record<string, (...args: unknown[]) => unknown>, Record<string, unknown>>> = {}

for (const filePath in storeModules) {
  const moduleName = filePath.replace(/^\.\/modules\/(.*)\.\w+$/, '$1')
  const moduleDefault = (storeModules[filePath] as Record<string, unknown>).default
  if (moduleDefault) {
    modules[moduleName] = moduleDefault as Definition<Record<string, unknown>, Record<string, (...args: unknown[]) => unknown>, Record<string, unknown>>
  }
}

export default modules
```
  if (moduleDefault) {
    modules[moduleName] = moduleDefault
  }
}

export default modules
```

---

## 13. src/utils/request.ts

```ts
import axios from 'axios'
import { ElMessage } from 'element-plus'

const SUCCESS_CODE = ['000000']

const service = axios.create({
  baseURL: window.tplSysConfig?.serviceApi || '/api',
  timeout: 30000
})

service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data
    if (SUCCESS_CODE.includes(res.code)) {
      return res
    }
    const showError = (response.config as Record<string, unknown>)?.apiConfig
      ? !((response.config as { apiConfig: { showError: boolean } }).apiConfig.showError === false)
      : true
    if (showError) {
      ElMessage.error(res.message || '请求失败')
    }
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  error => {
    if (error.response?.status === 401) {
      const gotoUrl = window.tplSysConfig?.gotoUrl || '/login'
      window.location.href = gotoUrl
      return Promise.reject(error)
    }
    ElMessage.error(error.message || '网络异常')
    return Promise.reject(error)
  }
)

export default service
```

---

## 14. src/utils/index.ts

```ts
export function parseTime(time: Date | string | number, format?: string): string {
  if (!time) return ''
  const d = new Date(time)
  const formatObj: Record<string, number> = {
    y: d.getFullYear(),
    m: d.getMonth() + 1,
    d: d.getDate(),
    h: d.getHours(),
    i: d.getMinutes(),
    s: d.getSeconds()
  }
  const fmt = format || '{y}-{m}-{d} {h}:{i}:{s}'
  return fmt.replace(/\{([ymdhis])+\}/g, (result, key) => {
    const value = formatObj[key]
    return value < 10 ? `0${value}` : String(value)
  })
}

export function debounce<T extends (...args: unknown[]) => unknown>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout> | null = null
  return ((...args: unknown[]) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }) as T
}

export function getUrlParam(name: string): string | null {
  const url = new URL(window.location.href)
  return url.searchParams.get(name)
}
```

---

## 15. src/api/index.ts

```ts
const api = {
  serviceApi: window.tplSysConfig?.serviceApi || '/api',
  serviceAuth: window.tplSysConfig?.serviceAuth || '/auth',
  serviceFlow: window.tplSysConfig?.serviceFlow || '/flow',
  serviceFile: window.tplSysConfig?.serviceFile || '/file'
}

export interface ApiResponse<T = unknown> {
  code: string
  message: string
  data: T
}

export interface PageResult<T = unknown> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

export default api
```

---

## 16. src/config/index.ts

```ts
const config: Record<string, Record<string, string>> = {
  development: {
    baseUrl: 'http://localhost:3000',
    baseApi: '/api',
    title: '{projectName}'
  },
  staging: {
    baseUrl: '',
    baseApi: '/api',
    title: '{projectName}(测试)'
  },
  production: {
    baseUrl: '',
    baseApi: '/api',
    title: '{projectName}'
  }
}

export default config[import.meta.env.MODE] || config.development
```

---

## 17. src/components/index.ts

```ts
import type { App } from 'vue'

const components = import.meta.glob('./*.vue', { eager: true })

function toPascalCase(str: string): string {
  return str
    .replace(/[-_.](\w)/g, (_, c) => c.toUpperCase())
    .replace(/^(\w)/, (_, c) => c.toUpperCase())
}

export function registerComponents(app: App): void {
  for (const filePath in components) {
    const fileName = filePath.replace(/^\.\/(.*)\.\w+$/, '$1')
    const componentName = toPascalCase(fileName)
    const component = (components[filePath] as Record<string, unknown>).default
    if (component) {
      app.component(componentName, component as ReturnType<ObjectConstructor['constructor']>)
    }
  }
}
```

---

## 18. src/App.vue

```vue
<template>
  <router-view />
</template>

<script setup lang="ts">
// 根组件
</script>

<style lang="less">
@import '@/assets/base.css';
</style>
```

---

## 19. src/views/layout/index.vue

```vue
<template>
  <div class="layout-container">
    <div class="layout-header">
      <layout-header />
    </div>
    <div class="layout-main">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import LayoutHeader from './header.vue'
</script>

<style lang="less" scoped>
.layout-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.layout-header {
  flex-shrink: 0;
}

.layout-main {
  flex: 1;
  overflow: auto;
  padding: 16px;
}
</style>
```

---

## 20. src/views/layout/header.vue

```vue
<template>
  <div class="layout-header-inner">
    <span class="title">{projectName}</span>
  </div>
</template>

<script setup lang="ts">
// 布局头部
</script>

<style lang="less" scoped>
.layout-header-inner {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid #e8e8e8;

  .title {
    font-size: 18px;
    font-weight: 600;
  }
}
</style>
```

---

## 21. src/assets/base.css

```css
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  width: 100%;
  height: 100%;
}
```

---

## 22. build/cdn.ts

```ts
const cdn = {
  externals: {
    vue: 'Vue',
    'vue-router': 'VueRouter',
    // Pinia 不设为 external：CDN IIFE 依赖全局 VueDemi，且与 import { createPinia } 外置映射易白屏；由 Vite 从 node_modules 打包更稳
    axios: 'axios',
    'element-plus': 'ElementPlus',
    dayjs: 'dayjs'
  },
  js: [
    'https://cdn.jsdelivr.net/npm/vue@3.4.0/dist/vue.global.prod.min.js',
    'https://cdn.jsdelivr.net/npm/vue-router@4.3.0/dist/vue-router.global.prod.min.js',
    'https://cdn.jsdelivr.net/npm/axios@1.7.0/dist/axios.min.js',
    'https://cdn.jsdelivr.net/npm/element-plus@2.7.0/dist/index.full.min.js',
    'https://cdn.jsdelivr.net/npm/dayjs@1.11.0/dayjs.min.js'
  ],
  css: [
    'https://cdn.jsdelivr.net/npm/element-plus@2.7.0/dist/index.css'
  ]
}

export default cdn
```

---

## 23. public/config.js

```js
window.sysConfig = function (key) {
  var config = {
    baseUrl: '',
    cacheKey: 'ksp_cache',
    server: '',
    setting: {
      layout: 'left',
      theme: 'light',
      defaultMenu: { name: 'Dashboard', path: '/dashboard' }
    }
  }
  return config[key]
}

window.tplSysConfig = {
  serviceApi: '/api',
  serviceAuth: '/auth',
  serviceFlow: '/flow',
  serviceFile: '/file',
  gotoUrl: '/login'
}

window.loginBg = []
```

---

## 24. src/vite-env.d.ts

```ts
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  sysConfig: (key: string) => string | Record<string, unknown>
  tplSysConfig: {
    serviceApi: string
    serviceAuth: string
    serviceFlow: string
    serviceFile: string
    gotoUrl: string
  }
  loginBg: string[]
}
```

---

## 25. README.md（v2.0新增）

````markdown
# {projectName}

> 基于 Vue3 标准骨架自动生成

## 技术栈

- **Vue** ^3.4.0 — 渐进式JavaScript框架
- **Vue Router** ^4.3.0 — 官方路由管理器
- **Pinia** ^2.1.0 — 直观的状态管理
- **Element Plus** ^2.7.0 — 企业级UI组件库
- **Vite** ^5.4.0 — 下一代前端构建工具
- **TypeScript** ^5.5.0 — JavaScript超集

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 项目结构

```
src/
├── api/           # API接口定义
├── assets/        # 静态资源
├── components/    # 公共组件
├── config/        # 配置文件
├── router/        # 路由配置
├── store/         # Pinia状态管理
├── utils/         # 工具函数
└── views/         # 页面视图
    └── layout/    # 布局组件
```

## 开发规范

本项目严格遵循 Vue3 编码规范，详见 [CONTRIBUTING.md](./CONTRIBUTING.md)
````

---

## 26. CHANGELOG.md（v2.0新增）

````markdown
# {projectName} 更新日志

## [0.1.0] - {date}

### 新增
- 基于 Vue3 标准骨架初始化项目
- 标准目录结构：api/components/config/router/store/utils/views
- Element Plus 组件库集成
- Pinia 状态管理
- Axios 请求封装
- CDN 外部依赖配置
- ESLint + Prettier 代码规范

### 待办
- 从 React 源项目迁移业务页面和组件
````

---

## 27. CONTRIBUTING.md（v2.0新增）

````markdown
# {projectName} 贡献指南

## 编码规范

### 强制规则

1. **SFC 结构顺序**：`<template>` → `<script setup lang="ts">` → `<style lang="less" scoped>`
2. **使用 Composition API**：禁止 Options API
3. **TypeScript 严格模式**：禁止 `any`
4. **命名规范**：组件 PascalCase，目录 kebab-case，composable `useXxx`
5. **导入顺序**：vue → vue-router → pinia → third-party → @/alias → relative → type
6. **样式**：`<style lang="less" scoped>`，类名 kebab-case

### Prettier 配置

```json
{ "printWidth": 120, "singleQuote": true, "semi": false, "trailingComma": "none", "tabWidth": 2 }
```

### 提交规范

- `feat:` 新功能
- `fix:` 修复
- `refactor:` 重构
- `style:` 样式调整
- `docs:` 文档更新
````

---

## 28. .editorconfig（v2.1新增）

```ini
root = true

[*]
charset = utf-8
indent_style = space
indent_size = 2
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
```

---

## 29. .env.development（v2.1新增）

```bash
# 开发环境变量
VITE_API_BASE_URL=http://localhost:8080
```

---

## 30. .env.production（v2.1新增）

```bash
# 生产环境变量
VITE_API_BASE_URL=
```
