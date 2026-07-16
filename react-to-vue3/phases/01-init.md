> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 01 — Init（项目初始化）

# Project Initializer - 项目骨架初始化器

## AI 为主 · 脚本为辅（P0）

**脚本生成 标准骨架；智能体按需调整**（CDN 策略、别名、缺页）。init 不写业务页，但应知晓 React 入口样式，供后续 convert/ui-parity 对照。

## React 源真值（P0 · init 边界）

init **不写**业务 SFC。若 React 有 `Layout.tsx` / `theme.css`，convert 阶段须以 **React 壳** 替换 `views/layout`，勿长期保留与 React 冲突的双顶栏骨架（在 analyze `TARGET_*` 留痕）。

## 间距壳层基础（P0 · SSS · init 边界）

init 须生成 **全局页壳**（见 [`spacing_shell_system.md`](../references/shared/spacing_shell_system.md) §4）：

| 文件 | 要求 |
|------|------|
| `src/assets/ksp-global.css` | `:root` 含 `--ksp-page-padding` 等 spacing 变量占位；`h1–h4, p { margin: 0 }` |
| `src/assets/page-layout.css` | `.page-wrap` / `.page-card` / `.page-header` / `.page-title` / `.page-subtitle` |
| `src/main.ts` | 顺序：`element-plus/dist/index.css` → `ksp-global.css` → `page-layout.css` → **`data-table.css`** |

**禁止**在 init 各业务页 placeholder 内写页壳 padding。analyze 产出 `SPACING_TOKEN_MAP.md` 后，**foundation 批**将变量对齐 React 真值。

留痕：`proj-context/init/SPACING_SHELL_FOUNDATION.md`（列出已生成文件与默认 token）。

## 原生 table 表头（P0 · TDF §2.2 · init 边界）

init 须生成 **全局 table 字重**（与 SSS 并列，禁止各页 scoped 覆盖）：

| 文件 | 要求 |
|------|------|
| `src/assets/data-table.css` | `.data-table thead th`、`.inner-table thead th` → **`font-weight: 700`**（裸 React `<th>` 无 `font-normal` 时） |
| `src/main.ts` | 在 `page-layout.css` **之后** 引入 `data-table.css` |

**禁止** P1 页 scoped 写 `thead th { font-weight: 400 }`。若 React 用 shadcn `TableHead`（`font-medium`）→ foundation 批按 TDF §2 改为 **500** 并留痕。

留痕：`proj-context/init/DATA_TABLE_FOUNDATION.md`（可选，与 SPACING 合并亦可）。

## Overview

React→Vue3 迁移流水线的**第一阶段（初始化阶段）**专用Skill。自动创建符合编码规范的Vue3+TypeScript项目完整骨架，生成标准目录、配置文件、基础框架文件，无需人工干预。

**核心原则**：
- **100%规范驱动**：目录结构、配置模板全部从ksp-spec获取，禁止硬编码写死规范
- **零业务代码**：只生成纯净标准项目骨架，不做多余业务代码
- **强制格式化**：所有生成文件自动格式化，对齐ksp-spec的Prettier规范
- **并发安全**：实例级状态管理，多次调用互不干扰

## 骨架硬约束与回归点（v2.2，模板层已固化）

以下问题曾在「仅生成模板」场景反复出现，初始化器**必须在模板中同时满足**，并由默认 **npm install + vite build** 门禁兜底：

| 主题 | 约束 |
|------|------|
| vite-plugin-external | 仅使用**默认导出**：`import vitePluginExternal from 'vite-plugin-external'`，调用 `vitePluginExternal({ externals: cdn.externals })`；禁止具名 `viteExternalsPlugin`（v4 包无此导出）。 |
| KspBasePlus / ksaComponents | 裸模块名必须由 **Vite `resolve.alias`** 与 **tsconfig `paths`** 同时指向 `src/ksp-shims/*`，且与 `main.ts`、`router/hooks.ts` 一并生成。 |
| 路由与视图 | `src/router/index.ts` 中任意 `import()` 的 Vue 文件必须在 **同一批次** 生成（含 `src/views/dashboard/index.vue`）。 |
| Pinia 与 CDN | **禁止**将 `pinia` 写入 `cdn.externals` 或 `cdn.js`；Pinia 仅由 **Vite 打包**（避免 CDN IIFE 依赖 `VueDemi` 及 `createPinia` 外置映射导致白屏）。 |
| Vue / Router 与 dev | **`npm run dev` 禁止**注入 `vue.global.prod.min.js` / `vue-router.global.prod` 且 **禁止**对 `vue`/`vue-router` 做 external；仅 **`vite build`** 启用 `useCdn`（`command === 'build'`）+ `vite-plugin-external` + `index.html` CDN 脚本（否则 Vite HMR 报 `__VUE_HMR_RUNTIME__ is not defined` 白屏）。 |
| TypeScript 工程 | **单根** `tsconfig.json`：`include` 含 `vite.config.ts`、`build/**/*.ts`；**不要** `references`→`tsconfig.node.json`，否则 `vue-tsc` 报 TS6306/TS6310。 |
| 初始化门禁 | 默认在生成文件后执行 `npm install` 与 `npx vite build`；离线/无网在 `ksp.config.json` 设 `skipPostInitInstallBuild: true` 跳过，并须自行补跑构建自检。 |

### ksp-spec 代码生成强制约束（模板与脚本须一致）

骨架中生成的 `main.ts`、`router/*`、`request.ts`、`build/cdn.ts` 等须同时满足 ksp-spec `SKILL.md` **「Code Generation Guardrails」**（G1–G12 硬约束 + W1–W10 软约束）与 **「⚠️ 易错点提醒」**。与上表「骨架硬约束」的关系：**骨架表**侧重初始化器历史回归项；**Guardrails** 为全流水线代码生成权威清单——二者冲突时以 **ksp-spec** 为准。

**易错点核对**：`apiCnfig` 拼写、`ApiResponse.data`、Pinia 外置策略（须与 ksp-spec/initializer 约定一致）、`ksaComponents` 注册顺序、路由守卫在 `src/router/hooks.ts`。

## Mandatory Pre-load（强制前置加载）

> **Cursor 等价**：下文 `use_skill("…")` 与 **只 @ `react-to-vue3`** 并按 `phases/01-init.md` 加载等价。

**⚠️ 此Skill被调用前，必须按顺序加载以下Skill。这是强制要求，不可跳过。**

执行流程：
1. **【强制】调用 `use_skill("ksp-spec")`** — 加载编码规范
2. **【强制】读取ksp-spec的规范文件** — 读取 `scripts/ksp-spec.ts`，获取 `DIRECTORY_SPEC`、`CODE_STYLE_SPEC` 等结构化规范
3. **【强制】调用 `use_skill("ksp-utils")`** — 加载工具库（FileSystem/Formatter/Logger等）
4. **【强制】读取ksp-utils的工具文件** — 读取 `scripts/ksp-utils.ts`
5. **【强制】调用 `use_skill("ksp-verifier")`** — 加载验证引擎（初始化完成后执行阶段验证）
6. **【强制】调用 `use_skill("ksp-project-initializer")`** — 加载本初始化器
7. **【按需】** 读取 `scripts/ksp-project-initializer.ts` — 生成骨架 API；init 后调整由 AI 按项目决定（见文首 P0）

## When to Use

- 启动迁移流水线，需要先创建目标Vue3项目骨架
- 需要快速生成符合标准的Vue3+TS项目目录和配置
- 迁移流水线初始化阶段（Phase: Init）
- 需要了解标准项目应该包含哪些目录和文件

## Core Functionality

### 1. 自动创建标准目录结构

从ksp-spec的 `DIRECTORY_SPEC.entries` 读取标准目录列表，逐一创建：

```
vue3-proj/
├── build/
│   └── cdn.ts
├── public/
│   └── config.js
├── src/
│   ├── api/
│   │   └── index.ts
│   ├── assets/
│   │   └── base.css
│   ├── components/
│   │   └── index.ts
│   ├── config/
│   │   └── index.ts
│   ├── hooks/
│   │   └── .gitkeep
│   ├── ksp-shims/
│   │   ├── KspBasePlus.ts
│   │   └── ksaComponents.ts
│   ├── router/
│   │   ├── index.ts
│   │   └── hooks.ts
│   ├── store/
│   │   ├── index.ts
│   │   └── modules/
│   ├── utils/
│   │   ├── request.ts
│   │   └── index.ts
│   ├── views/
│   │   ├── layout/
│   │   └── dashboard/
│   ├── svg-icon/
│   │   └── .gitkeep
│   ├── App.vue
│   ├── lib.ts
│   └── main.ts
├── index.html
├── vite.config.ts
├── package.json
├── tsconfig.json
├── .prettierrc
├── .eslintrc.cjs
├── .editorconfig
├── .env.development
├── .env.production
└── .gitignore
```

### 2. 自动生成标准配置文件

| 文件 | 内容来源 | 说明 |
|------|---------|------|
| package.json | ksp-spec techStack + 默认脚本命令 + ksp.config.json自定义依赖 | type:module, scripts: dev/build/preview/type-check, 标准依赖 |
| vite.config.ts | ksp-spec techStack 构建配置 | `import.meta.url` 别名；**vite-plugin-external 使用默认导出** `vitePluginExternal({ externals })`；`KspBasePlus`/`ksaComponents` → `src/ksp-shims/*` |
| tsconfig.json | TypeScript strict 配置 | 单根 `include` 含 `vite.config.ts`/`build/**/*.ts`；`paths` 含 `@`、`KspBasePlus`、`ksaComponents`；**无** `references`→`tsconfig.node.json`（避免 vue-tsc TS6306/TS6310） |
| .prettierrc | ksp-spec `getPrettierConfig()` | printWidth:120, singleQuote, semi:false, trailingComma:none |
| .eslintrc.cjs | ksp-spec `getEslintConfig()` | 标准ESLint + Vue + TS规则 |
| .editorconfig | 编辑器统一配置 | utf-8, 2空格, lf换行 |
| .env.development | Vite开发环境变量 | VITE_API_BASE_URL |
| .env.production | Vite生产环境变量 | VITE_API_BASE_URL |
| .gitignore | Node/Vite/IDE标准忽略项 | node_modules, dist, .local, *.log等 |

### 3. 自动生成框架必需基础文件

| 文件 | 说明 |
|------|------|
| src/main.ts | 注册顺序严格遵循ksp-spec §10：createApp → ElementPlus → Icons → components → KspBasePlus → ksaComponents → init → mount → hooks |
| src/lib.ts | { routers, store } 传入KspBasePlus |
| src/router/index.ts | 路由表（export default对象），含layout和示例Dashboard |
| src/store/index.ts | glob聚合modules（Pinia Definition类型） |
| src/utils/request.ts | Axios封装（SUCCESS_CODE、apiConfig、401处理） |
| src/api/index.ts | api前缀 + ApiResponse/PageResult类型定义 |
| build/cdn.ts | CDN externals 清单；**不把 Pinia** 放入 `externals` 与 `cdn.js`（避免 CDN IIFE 依赖 VueDemi 及 `createPinia` 外置白屏）；Pinia 由 Vite 从 `node_modules` 打包 |
| public/config.js | 运行时配置（sysConfig、tplSysConfig） |
| src/App.vue | 根组件 |
| src/views/layout/index.vue | 布局壳 |
| src/views/layout/header.vue | 布局头部（动态 projectName 标题） |
| src/views/dashboard/index.vue | 与路由表一致的示例页，防止动态 import 缺文件 |
| src/ksp-shims/KspBasePlus.ts | 本地宿主占位：根据 `lib.routers` 创建 Router+Pinia，导出 `router`/`useStore`，与 `main.ts`、hooks 对齐 |
| src/ksp-shims/ksaComponents.ts | 本地业务组件库占位（空插件，保证 `app.use` 顺序） |
| src/components/index.ts | 全局组件注册（PascalCase 转换） |

### 4. 初始化完成后的验证

初始化完成后，自动交由ksp-verifier执行初始化阶段验证（`verifyStage('初始化')`），输出验证报告并等待人工确认。

## Input Parameters

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| targetPath | string | 是 | — | 目标Vue3项目根目录路径 |
| projectName | string | 否 | 目录名 | 项目名称 |
| skipPostInitInstallBuild | boolean | 否 | false | 为 `true` 时跳过初始化末尾的 `npm install` + `vite build` 门禁（离线/CI）；跳过后须自行构建验证 |

## Output

```typescript
interface InitResult {
  success: boolean
  targetPath: string
  dirStructure: string[]    // 创建的目录列表
  createdFiles: string[]    // 创建的文件列表
  message: string           // 结果描述
  /** v2.1: 全链路追踪ID */
  traceId: string
  /** v2.1: 操作日志 */
  logs: string[]
  /** v2.1: 环境检查结果 */
  envCheck?: EnvironmentCheck
  /** v2.1: git是否已初始化 */
  gitInitialized?: boolean
  /** v2.2: npm install + vite build 门禁 */
  postInitGate?: { skipped: boolean; passed?: boolean; detail: string }
}

## Code Style Requirements（强制遵守）

1. **严格遵循Vue3 编码规范**：单引号、无分号、2空格缩进
2. **使用TypeScript严格类型**，禁止any
3. **所有复杂结构用interface定义**
4. **所有文件创建、目录创建统一调用ksp-utils的FileSystem模块**
5. **目录模板、配置模板全部从ksp-spec获取**，禁止硬编码写死规范
6. **SFC顺序**：template → script setup → style scoped lang="less"

## Execution Workflow（执行流程）

```
0. v2.1 环境预检
   ├── Node.js version check (>= 18.0.0)
   ├── npm version check (>= 9.0.0)
   └── git availability check

0.5 v2.1 加载自定义配置
   └── ksp.config.json → InitConfig（支持嵌套和顶层两种结构）

1. 读取ksp-spec规范
   ├── getSpecModule('directory') → 标准目录结构
   ├── getSpecModule('techStack') → 技术栈和CDN配置
   ├── getPrettierConfig() → Prettier配置
   └── getEslintConfig() → ESLint配置

2. 创建目录结构
   ├── FileSystem.ensureDir() 逐一创建每个目录
   ├── 合并 customDirectories（ksp.config.json）
   └── 空目录添加 .gitkeep

3. 生成配置文件
   ├── package.json（依赖从techStack获取 + customDependencies/customDevDependencies）
   ├── vite.config.ts（ESM兼容：import.meta.url替代__dirname）
   ├── tsconfig.json
   ├── .prettierrc（从getPrettierConfig()序列化）
   ├── .eslintrc.cjs
   ├── .editorconfig（新增）
   ├── .env.development（新增）
   ├── .env.production（新增）
   └── .gitignore

4. 生成框架基础文件
   ├── src/main.ts（注册顺序从ksp-spec §10获取）
   ├── src/ksp-shims/KspBasePlus.ts、ksaComponents.ts（与 Vite/tsconfig 别名一致）
   ├── src/lib.ts
   ├── src/router/index.ts、hooks.ts
   ├── src/store/index.ts（Pinia Definition类型）
   ├── src/utils/request.ts（apiConfig修正拼写）
   ├── src/api/index.ts
   ├── src/components/index.ts（PascalCase组件注册）
   ├── src/config/index.ts（动态projectName标题）
   ├── build/cdn.ts（不含 pinia CDN）
   ├── public/config.js
   ├── src/views/layout/index.vue、header.vue
   ├── src/views/dashboard/index.vue
   └── customFiles（ksp.config.json自定义文件）

4b. v2.2 构建门禁（除非 skipPostInitInstallBuild 或 npm 不可用）
   ├── npm install
   └── npx vite build（失败则 init 返回 success: false，便于在目标目录排查）

5. v2.1 生成项目文档
   ├── README.md (getReadmeTemplate)
   ├── CHANGELOG.md (getChangelogTemplate)
   └── CONTRIBUTING.md (getContributingTemplate)

6. v2.1 Git 初始化
   ├── git init
   └── git commit -m "chore: Vue3 项目初始化"

7. 输出初始化结果 + traceId日志

8. 执行ksp-verifier阶段验证
   └── verifyStageWithHumanGate('初始化') → 输出报告 → 等待人工确认
```

## API

此Skill通过 `scripts/ksp-project-initializer.ts` 提供以下API：

```typescript
// 初始化标准项目骨架
initKspProject(targetPath: string, projectName?: string): Promise<InitResult>

// 仅创建目录结构
createKspDirectories(targetPath: string, config?: InitConfig): Promise<string[]>

// 仅生成配置文件
generateConfigFiles(targetPath: string, projectName: string, config?: InitConfig): Promise<string[]>

// 仅生成框架基础文件
generateFrameworkFiles(targetPath: string, projectName: string, config?: InitConfig): Promise<string[]>

// 获取标准目录列表（从ksp-spec读取）
getKspDirectoryList(): string[]

// 获取必需文件列表（从ksp-spec读取）
getKspRequiredFiles(): string[]

// v2.1: 环境预检
checkEnvironment(): Promise<EnvironmentCheck>

// v2.1: 加载 ksp.config.json（支持嵌套和顶层两种结构）
loadInitConfig(targetPath: string): Promise<InitConfig>

// v2.1: Git初始化
initGitRepo(targetPath: string, projectName: string, skipGitInit?: boolean): Promise<{ success: boolean; message: string }>

// v2.1: 文档模板
getReadmeTemplate(projectName: string): string
getChangelogTemplate(projectName: string): string
getContributingTemplate(projectName: string): string
```

### 类型定义
```typescript
interface InitResult {
  success: boolean
  targetPath: string
  dirStructure: string[]    // 实际创建的目录列表
  createdFiles: string[]    // 创建的文件列表
  message: string           // 结果描述
  /** v2.1 */
  traceId: string
  logs: string[]
  envCheck?: EnvironmentCheck
  gitInitialized?: boolean
  /** v2.2 */
  postInitGate?: { skipped: boolean; passed?: boolean; detail: string }
}

interface EnvironmentCheck {
  nodeOk: boolean
  nodeVersion: string
  npmOk: boolean
  npmVersion: string
  gitOk: boolean
  gitVersion: string
  allPassed: boolean
  warnings: string[]
}

interface InitConfig {
  projectName?: string
  includeDevcontainer?: boolean
  skipGitInit?: boolean
  /** v2.2：为 true 时跳过 npm install + vite build 门禁 */
  skipPostInitInstallBuild?: boolean
  customDependencies?: Record<string, string>
  customDevDependencies?: Record<string, string>
  customDirectories?: string[]
  customFiles?: Array<{ path: string; template: string }>
}
```

## Resources

### scripts/
- `ksp-project-initializer.ts` - 完整的TypeScript初始化引擎实现。智能体在执行初始化任务时应读取此文件获取实现细节。

### references/
- `file_templates.md` - 所有生成文件的完整模板内容，包含每个文件的精确代码和注释说明

## Integration with Other Skills

### 依赖链

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ ksp-verifier（验证引擎）──→ ksp-project-initializer（初始化器）
```

- **ksp-spec**：唯一规范来源，目录结构从`DIRECTORY_SPEC`获取，配置从`CODE_STYLE_SPEC`/`TECH_STACK_SPEC`获取
- **ksp-utils**：工具库，使用`FileSystem.ensureDir()`创建目录、`FileSystem.writeFile()`写入文件、`Formatter.formatCode()`格式化代码
- **ksp-verifier**：验证引擎，初始化完成后执行`verifyStageWithHumanGate('初始化')`进行阶段验证
- **ksp-project-initializer**：初始化器，作为迁移流水线第一阶段执行

### 强制使用模式

1. **【强制】** `use_skill("ksp-spec")` → 读取规范文件
2. **【强制】** `use_skill("ksp-utils")` → 读取工具库文件
3. **【强制】** `use_skill("ksp-verifier")` → 读取验证引擎文件
4. **【强制】** `use_skill("ksp-project-initializer")` → 读取初始化器文件
5. 调用 `initKspProject(targetPath, projectName)` 创建项目骨架
6. **【强制】** 初始化完成后，调用 `verifyStageWithHumanGate('初始化')` → 输出验证报告 → **暂停等待人工确认**
7. 人工确认通过后，初始化阶段完成，可进入分析阶段
