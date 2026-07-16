> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 06 — Assemble（项目组装）

# Auto Assembler - 项目自动组装器

## AI 为主 · 脚本为辅（P0）

**智能体写路由/API/入口前须对照 React；脚本只做扫描聚合与校验信号。** `scanAndAggregateStyles` 等 **禁止**覆盖 ui-parity 已写入的 theme 真值。

| **AI（主）** | **脚本（辅）** |
|-------------|----------------|
| 写/改 `router/index.ts`、`main.ts`、API 模块；对照 React `routes` + `SOURCE_*` | 样式扫描、依赖检查、报告格式 |

## React 源真值（P0 · 组装前必读）

| 必须对照 | 说明 |
|----------|------|
| React `routes.tsx` / `Layout` **menuItems** | 与 `SOURCE_PROJECT_CONTEXT` 菜单表一致 |
| 已 convert 页面 | 路由表 **注册齐全**，禁止凭 `src/views` 猜测漏项 |
| `migrate-task-approved` 的 `kspRouteKey` | 与 analyze 审定一致 |

**冲突以 React 为准**。组装 **只聚合**，不 **改写** convert 已实现的页面 DOM/业务逻辑。

## Overview

React→Vue3 迁移流水线的**第六阶段（assemble / 组装）**核心执行单元（总控顺序 6：ui-parity、fix 之后，终验之前）。在修复阶段完成后，自动完成全项目组装：路由整合、API聚合、全局状态整合、全局组件注册、入口文件补齐、样式整合、依赖修复，生成完整可运行的项目结构。

> **布局错乱说明**：用户常在 **本阶段首次 `npm run dev`** 才发现版式问题，但根因可能来自 **convert 双壳**、**ui-parity 未做集成壳验收** 或 **本阶段路由/全局样式**。须按总控「布局错乱归因矩阵」排障，并输出 `ASSEMBLE_LAYOUT_DIAGNOSIS.md`。

**核心原则**：
- **全量整合**：零遗漏地将所有分散的组件、API、状态、路由聚合为完整项目
- **规范强制**：所有产出100%符合编码规范，路由表格式、API调用方式、Store结构等严格对齐ksp-spec
- **像素级对齐**（v3.0）：样式完整性验证与聚合，确保React→Vue3迁移后视觉一致
- **可运行保证**：组装完成后项目可直接build、可直接run，无缺失引用
- **可追溯**：每个组装操作生成完整日志，所有修改可回溯

## Mandatory Pre-load（强制前置加载）

> **Cursor 等价**：下文 `use_skill("…")` 与 **只 @ `react-to-vue3`** 并按 `phases/06-assemble.md` 加载等价。

**⚠️ 此Skill被调用前，必须按顺序加载以下Skill。这是强制要求，不可跳过。**

执行流程：
1. **【强制】调用 `use_skill("ksp-spec")`** — 加载编码规范
2. **【强制】读取ksp-spec的规范文件** — 读取 `scripts/ksp-spec.ts`，获取 `ROUTE_SPEC`、`API_SPEC`、`STORE_SPEC`、`DIRECTORY_SPEC` 等结构化规范
3. **【强制】调用 `use_skill("ksp-utils")`** — 加载工具库（FileSystem/Formatter/Logger/KspValidator等）
4. **【强制】读取ksp-utils的工具文件** — 读取 `scripts/ksp-utils.ts`
5. **【强制】调用 `use_skill("ksp-verifier")`** — 加载验证引擎（组装完成后执行阶段验证）
6. **【强制】调用 `use_skill("ksp-auto-assembler")`** — 加载本组装器
7. **【按需】** 读取 `scripts/ksp-auto-assembler.ts` — 扫描/聚合 API；路由/API 写法由 AI 对照 React + `SOURCE_*` 主笔（见文首 P0）

## 与 ksp-spec Code Generation Guardrails（强制对齐）

组装阶段会**生成/改写**路由、`main.ts`、Store、API 聚合等，必须同时满足 ksp-spec `SKILL.md` 中 **「Code Generation Guardrails」**（12 硬 + 10 软）与 **「⚠️ 易错点提醒」**。下列为组装器最常触达的硬约束核对表（与规范原文一致）：

| 约束ID | 规则摘要 |
|--------|----------|
| **G1** | 禁止 `createRouter`；仅输出 路由表对象格式 |
| **G2** | 业务代码禁止 `import axios`；统一 `@/utils/request` |
| **G3** | 禁止 `window.alert/confirm` |
| **G4** | 产出或合并 SFC 时保持 template → script → style |
| **G5** | `<style>` 须 `scoped`（及 `lang="less"` 按规范） |
| **G6** | `layout.name === 'main'` |
| **G7** | 路由表键 PascalCase |
| **G8** | Store 模块名避开 `user`/`permission`/`app` |
| **G9** | 不在 ESM 模板中写 `__dirname` |
| **G10** | API 归集 `src/api/` |
| **G11** | `main.ts`：ElementPlus → KspBasePlus → ksaComponents |
| **G12** | 禁止 `declare const window: any` |

**易错点（须与 ksp-spec 一致）**：`apiCnfig` 拼写、`ApiResponse.data`、Pinia CDN 外置策略、`ksaComponents` 注册顺序、路由守卫仅在 `src/router/hooks.ts`。

## 分析产物强制输入（P0）

组装不得仅凭扫描 `src/views/` 臆造路由/API/Store。进入本阶段前须读取：

| 文件 | 用途 |
|------|------|
| `TARGET_PROJECT_CONTEXT.md` | **路由/API/Store 映射表**（主依据） |
| `SOURCE_PROJECT_CONTEXT.md` | 源侧路由、API、状态清单对照 |
| `migrate-task.md` | `type: route | api | store` 类任务及验收标准 |

`INTERACTION_ANALYSIS.md` 中导航/守卫相关条目须在 `src/router/hooks.ts` 等落盘时对齐。

## 进入 assemble 前门禁（P0）

| 条件 | 要求 |
|------|------|
| `UI_SHELL_INTEGRATION_CHECK.md` | 已存在且无非 🔴 阻断项（由 **ui-parity** 产出） |
| `UI_REACT_PARITY_GAP.md` | 维度 **F.18**（侧栏/顶栏/内容区）、**G.20**（全局）已勾选 |
| 双壳扫描 | 业务 `views/*/index.vue`（除 `layout/`）不得含 `layout-container` + 完整 Header/Sider 与 `views/layout` 重复 |

不满足时：**先回退 ui-parity 或 convert**，再执行 `assembleProject`。

## css-vars.css 保护门禁（P0 · v3.0.1）

**禁止** `migrateCssVariables` 整文件覆盖已由 **init / ui-parity** 写入的 `src/assets/css-vars.css`（含 `T-S-GLOBAL` 或 `.dark {` 分块）。

| 规则 | 说明 |
|------|------|
| **扫描** | `scanAndAggregateStyles` 仅从 `:root { }` 读取主题令牌；**不得**把 `.dark { }` 内变量扁平合并进 `:root` |
| **组件** | 仅从 SFC `<style>` 收集 `--ksp-*`、`--el-*`；禁止扫入 `--muted`、`--background` 等语义令牌 |
| **写入** | 若 `css-vars.css` 已存在且为 theme 真值 → **跳过** `migrateCssVariables` |
| **壳背景** | `layout` 主区须使用 `--ksp-surface-muted`，**禁止**依赖 `--muted`（与 shadcn `.dark` 同名易污染） |
| **验收** | assemble 后 diff `css-vars.css` 与 `.assembler-backups/css-vars.css.*.bak`；`:root --muted` 须为浅色（如 `#ececf0`），不得为 `oklch(0.269 …)` |
| **脚本门禁** | 目标工程执行 `npx tsx scripts/check-theme-integrity.mts`（未通过则禁止闭合 assemble/verify） |

> **与 ui-parity 分工**：assemble 破坏 **全局主题令牌**；仪表盘饼图/折线错位属 **反模式 3（图表 flex 壳）**，见 `ksp-ui-react-parity` `global_shell_parity.md`，勿仅用恢复 `css-vars` 处理。

**典型事故**：组装器把 `.dark` 的 `--muted: oklch(0.269…)` 写入 `:root` → `app-shell { background: var(--muted) }` 变深灰底 → 白卡片 + 重阴影像「浮在暗色上」。

## 布局集成诊断（assemble 必做）

执行组装后、阶段验证前，智能体须生成 **`{contextPath}/ASSEMBLE_LAYOUT_DIAGNOSIS.md`**，至少包含：

1. **壳对照**：React 根 Layout 文件路径 vs `src/views/layout/index.vue` 是否结构等价（flex 方向、高度链、`router-view` 位置）。  
2. **双壳检测**：列出仍含 Layout/Sider/Header/`layout-container` 的业务页路径。  
3. **路由与菜单**：`src/router/index.ts` 键名 vs `public/config.js` `defaultMenu` 抽样对照。  
4. **全局样式**：`main.ts` 中 `element-plus` / `base.css` / `css-vars.css` 导入顺序与 React 入口差异。  
5. **结论**：`primaryCausePhase` = `init|analyze|convert|ui-parity|fix|assemble` + 建议回退阶段。

**禁止**：在未写诊断报告的情况下，仅通过改 assemble 路由或全局 CSS「碰运气」修布局。

## When to Use

- 迁移流水线第五阶段（组装阶段），自动修复完成后需要整合为完整项目
- 需要将分散的页面组件自动生成标准路由表
- 需要扫描并聚合所有API接口到 `src/api/` 按模块分文件
- 需要识别全局状态并生成Pinia store模块
- 需要自动注册全局组件到 `src/components/index.ts`
- 需要补齐入口文件（main.ts、lib.ts）并规范注册顺序
- 需要修复所有组件的相对导入路径和引用问题
- **需要验证样式完整性和像素级对齐**（v3.0）

## 可选配置（ksp.config.json）

`assembleProject` 会调用 `loadAssembleConfig(targetPath)`：在 **目标 Vue 工程根** `targetPath` 下**依次**查找：

1. `ksp.config.json`
2. `.ksp/config.json`

若文件存在且含 JSON 根字段 **`assembler`**，则与脚本内默认值合并为运行时配置（类型见 `scripts/ksp-auto-assembler.ts` 中 `AssembleConfig`）。常用字段：

| 字段 | 说明 |
|------|------|
| `maxNestingDepth` | 嵌套路由最大深度 |
| `backupBeforeWrite` | 写入前是否备份原文件 |
| `detectCircularDeps` | 是否检测循环依赖 |
| `dynamicRouteNaming` | `bracket` 或 `colon`（动态路由段命名风格） |
| `skipDirectories` | 扫描时跳过的目录名列表 |

## Core Functionality

### 1. 自动路由组装

- 遍历 `src/views/` 下所有页面组件，自动生成标准路由表
- 强制 `layout.name = 'main'` 符合硬性规范（路由规范 §9）
- 自动匹配路由path、组件导入、路由名称（PascalCase键）
- 自动整理路由层级、嵌套关系
- 生成规范的 `src/router/index.ts`（export default 对象格式）
- 禁止生成 `createRouter` + `routes` 数组格式

**路由表格式**：
```typescript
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

### 2. API接口自动组装

- 扫描所有组件内的接口请求（`import axios`、`fetch`、`request`等）
- 统一归集到 `src/api/` 按业务模块分文件
- 统一替换为标准 `@/utils/request` 写法（API规范 §7）
- 生成接口类型定义（入参interface、出参 `ApiResponse<T>` / `PageResult<T>`）
- 禁止直接使用 `axios` 原生调用（硬约束）
- API前缀统一使用 `api.serviceApi` / `api.serviceAuth` 等（从 `@/api` 导入）

### 3. 全局状态组装

- 识别所有组件用到的全局状态（`useStore`、`useState`、Context等）
- 按业务模块生成Pinia store模块，放置在 `src/store/modules/`
- 遵循 `useStore` 规范写法（Store规范 §8）
- 统一导出默认对象格式（`state` 函数 + `actions`）
- 统一命名空间，禁止与框架内置store冲突（user/permission/app）
- 由 `src/store/index.ts` glob聚合到 `lib.ts`

### 4. 全局组件自动注册

- 扫描 `src/components/` 下所有公共组件
- 自动在 `src/components/index.ts` 使用 `import.meta.glob` 统一注册导出
- 页面中可直接使用，无需重复导入
- 命名与文件名PascalCase一致

### 5. 入口与核心文件补齐

- 补齐并规范 `src/main.ts` 注册顺序（配置与启动顺序 §10）
- 补齐 `src/lib.ts` 框架初始化逻辑
- 校验全局样式、全局变量、全局方法注入
- 校验 `src/api/index.ts` 类型定义完整性
- 校验 `src/store/index.ts` glob聚合完整性

### 6. 依赖与引用修复

- 自动修复所有组件相对导入路径为 `@/` 别名路径
- 统一导入顺序：Vue → 第三方 → @/ → 相对路径
- 替换所有 `import axios` 为 `import requestAuto from '@/utils/request'`
- 替换所有 `window.alert/confirm` 为 `ElMessage/ElMessageBox`
- 清理无效引用、重复导入、未使用变量
- 修复组件导入缺少 `.vue` 扩展名

### 7. 样式完整性验证与聚合（v3.0 像素级对齐关键）

**这是确保React→Vue3迁移后视觉一致性的核心步骤。**

- **样式扫描与聚合**（`scanAndAggregateStyles`）：
  - 扫描所有组件 `<style>` 块，提取 lang/scoped/CSS变量/@media/::v-deep 信息
  - 聚合所有 CSS 变量到统一映射表
  - 检测未 scoped 的样式块并警告
  - 统计全局样式文件

- **CSS变量迁移**（`migrateCssVariables`）：
  - 将分散在各组件的 CSS 变量聚合到 `src/assets/css-vars.css`
  - 生成 `:root { --var: value; }` 格式的统一变量文件
  - 确保 React 项目中的 CSS 变量/less 变量完整迁移

- **样式隔离验证**（`validateStyleIsolation`）：
  - 确保所有组件 `<style>` 都有 `scoped`
  - 检测非 scoped 样式中的宽泛选择器（潜在泄漏）
  - 输出未 scoped 组件列表和潜在泄漏风险

- **响应式布局验证**（`validateResponsiveLayout`）：
  - 确保 `@media` 断点完整迁移
  - 检测响应式 class（hidden-md/visible-lg等）对应断点是否存在
  - 统计 flex/grid/table 布局使用情况

- **Element属性对齐验证**（`validateElementPropAlignment`）：
  - 检查 React Element UI 属性是否已映射为 Vue Element Plus 属性
  - 常见差异：`bordered→border`、`onPressEnter→@keyup.enter`、`allowClear→clearable`
  - 受控模式差异：`visible→v-model`、`activeKey→model-value`

- **全局样式完整性**（`validateGlobalStyleIntegrity`）：
  - 确保 `base.css` 存在
  - 确保 main.ts 导入了 element-plus 样式
  - 检测残留的 antd 样式导入

### 8. 全局样式整合验证（v3.0）

- 验证全局样式文件完整性（base.css、element-plus样式等）
- 检查 main.ts 中的样式导入是否完整
- 检测残留的 React/antd 样式引用
- 确保 CSS 变量文件已正确导入

## Input Parameters

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| targetPath | string | 是 | — | 目标Vue3项目根路径 |
| contextPath | string | 否 | `{targetPath}/proj-context`（省略时由脚本解析为**目标工程根**下 `proj-context`） | 工程上下文目录 |

## Output

```typescript
interface AssembleResult {
  success: boolean
  targetPath: string
  routeGenerated: boolean
  apiModuleCount: number
  storeModuleCount: number
  globalComponentCount: number
  assembledFiles: string[]
  message: string
  /** v2.0: 全链路追踪ID */
  traceId: string
  /** v2.0: 组装日志 */
  logs: string[]
  /** v2.0: 嵌套路由数量 */
  nestedRouteCount?: number
  /** v2.0: 动态路由数量 */
  dynamicRouteCount?: number
  /** v2.0: 循环依赖检测结果 */
  circularDeps?: CircularDependencyResult
}
```

## Code Style Requirements（强制遵守）

1. **严格遵循Vue3 编码规范**：单引号、无分号、2空格缩进、trailingComma: 'none'
2. **使用TypeScript严格模式**，禁止使用any，所有变量和函数都有明确类型
3. **复杂结构统一用interface定义**
4. **所有文件操作统一调用ksp-utils的API**（FileSystem/Formatter模块）
5. **所有规范相关的配置全部从ksp-spec获取**，禁止硬编码
6. **所有日志通过ksp-utils.logger记录**
7. **产出代码必须可直接运行**、无语法错误、无规范违规

## Execution Workflow（执行流程）

```
1. 参数校验与上下文加载
   ├── 校验targetPath存在且是项目根目录
   ├── 加载分析产物（TARGET 映射表为主 + migrate-task 中 route/api/store 任务 + SOURCE 对照）
   └── 加载ksp-spec规范（route/api/store/directory/component模块）

2. 自动路由组装 [1/8]
   ├── 遍历src/views/下所有页面组件
   ├── 提取路由path、组件路径、路由名称
   ├── 生成layout配置（强制name: 'main'）
   ├── 生成业务路由配置（PascalCase键）
   ├── 组装完整路由表对象
   ├── 写入src/router/index.ts
   └── 格式化（Formatter.formatWithKspSpec）

3. API接口自动组装 [2/8]
   ├── 扫描所有组件内接口请求（axios/fetch/request）
   ├── 按业务模块分组归集
   ├── 替换为标准@/utils/request写法
   ├── 生成接口类型定义（入参/出参interface）
   ├── 生成src/api/下各模块文件
   ├── 更新src/api/index.ts类型导出
   └── 格式化所有API文件

4. 全局状态组装 [3/8]
   ├── 识别所有组件用到的全局状态
   ├── 按模块生成Pinia store模块
   ├── 遵循 useStore规范（默认导出对象格式）
   ├── 检测与框架内置store命名冲突
   ├── 生成src/store/modules/下各模块文件
   ├── 更新src/store/index.ts glob聚合
   └── 格式化所有store文件

5. 全局组件自动注册 [4/8]
   ├── 扫描src/components/下所有.vue文件
   ├── 生成/更新src/components/index.ts注册代码
   └── 格式化注册文件

6. 入口与核心文件补齐 [5/8]
   ├── 补齐src/main.ts注册顺序
   ├── 补齐src/lib.ts框架初始化逻辑
   ├── 校验src/api/index.ts类型定义
   ├── 校验src/store/index.ts聚合完整性
   └── 格式化所有核心文件

7. 依赖与引用修复 [6/8]
   ├── 修复所有组件相对导入路径为@/别名
   ├── 统一导入顺序（Vue → 第三方 → @/ → 相对）
   ├── 替换import axios为@/utils/request
   ├── 替换window.alert为ElMessage
   ├── 添加缺失的.vue扩展名
   ├── 清理无效/重复/未使用的导入
   └── 格式化所有修改文件

8. 样式完整性验证与聚合 [7/8]（v3.0 像素级对齐关键）
   ├── 扫描所有组件<style>块
   ├── 提取CSS变量并聚合到src/assets/css-vars.css
   ├── 验证样式隔离（所有组件scoped）
   ├── 验证响应式布局完整性（@media断点）
   ├── 验证Element属性对齐（React→Vue属性名映射）
   └── 输出样式验证报告

9. 全局样式整合验证 [8/8]（v3.0）
   ├── 验证base.css存在
   ├── 验证main.ts样式导入完整
   ├── 检测残留antd样式引用
   └── 输出全局样式验证报告

10. 组装结果输出
    ├── 记录组装日志
    ├── 生成AssembleResult
    └── 输出组装统计

11. 布局集成诊断
    ├── 生成 proj-context/ASSEMBLE_LAYOUT_DIAGNOSIS.md
    └── 若 primaryCausePhase ≠ assemble → 在报告中标明回退阶段，勿在本阶段堆叠无关修改

12. 阶段验证（由外部编排调用）
    └── verifyStageWithHumanGate('组装') → 输出报告 → 暂停等待人工确认
```

## API

此Skill通过 `scripts/ksp-auto-assembler.ts` 提供以下API：

### 核心入口
```typescript
// 执行完整的项目组装
assembleProject(targetPath: string, contextPath?: string): Promise<AssembleResult>
```

### 路由组装
```typescript
// 扫描页面组件并生成路由表
generateRouteTable(targetPath: string, contextPath?: string): Promise<RouteTableResult>
// 解析单个页面组件的路由信息
parsePageRoute(componentPath: string): RouteInfo
// 生成路由表代码
generateRouteCode(routes: RouteInfo[]): string
```

### API组装
```typescript
// 扫描所有组件的API请求并归集
scanAndAggregateApi(targetPath: string, contextPath?: string): Promise<ApiAggregateResult>
// 从组件代码提取API调用信息
extractApiCalls(componentCode: string, componentPath: string): ApiCallInfo[]
// 生成标准API模块文件
generateApiModule(moduleName: string, apiCalls: ApiCallInfo[]): ApiModuleFile
// 生成API类型定义
generateApiTypes(apiCalls: ApiCallInfo[]): string
```

### 状态组装
```typescript
// 扫描所有组件的全局状态使用并归集
scanAndAggregateStore(targetPath: string, contextPath?: string): Promise<StoreAggregateResult>
// 从组件代码提取状态使用信息
extractStateUsage(componentCode: string): StateUsageInfo[]
// 生成标准Store模块文件
generateStoreModule(moduleName: string, stateUsage: StateUsageInfo[]): StoreModuleFile
// 检测Store命名冲突
checkStoreNameConflicts(moduleName: string): ConflictCheckResult
```

### 全局组件注册
```typescript
// 扫描全局组件并生成注册代码
generateComponentRegistration(targetPath: string): Promise<ComponentRegistrationResult>
```

### 入口文件补齐
```typescript
// 补齐main.ts注册顺序
patchMainTs(targetPath: string): Promise<FilePatchResult>
// 补齐lib.ts框架初始化
patchLibTs(targetPath: string): Promise<FilePatchResult>
// 校验api/index.ts类型定义
validateApiTypes(targetPath: string): ValidationResult
// 校验store/index.ts聚合完整性
validateStoreAggregation(targetPath: string): ValidationResult
```

### 引用修复
```typescript
// 修复所有文件的导入路径和引用
fixAllImports(targetPath: string): Promise<ImportFixResult>
// 修复单文件导入
fixFileImports(filePath: string, targetPath: string): ImportFixDetail[]
// 替换禁止API调用
replaceBannedApis(code: string): string
```

### v3.0 样式完整性验证（像素级对齐关键）
```typescript
// 扫描所有组件样式并聚合信息
scanAndAggregateStyles(targetPath: string): Promise<StyleAggregateResult>
// 迁移CSS变量到统一变量文件
migrateCssVariables(targetPath: string, cssVars: Record<string, string>): Promise<CssVarMigrationResult>
// 验证样式隔离（所有组件scoped）
validateStyleIsolation(targetPath: string): StyleIsolationVerifyResult
// 验证响应式布局完整性
validateResponsiveLayout(targetPath: string): ResponsiveLayoutVerifyResult
// 验证Element Plus属性对齐
validateElementPropAlignment(targetPath: string): ElementPropAlignResult
// 验证全局样式完整性
validateGlobalStyleIntegrity(targetPath: string): Promise<ValidationResult>
```

### 类型定义
```typescript
interface AssembleResult {
  success: boolean
  targetPath: string
  routeGenerated: boolean
  apiModuleCount: number
  storeModuleCount: number
  globalComponentCount: number
  assembledFiles: string[]
  message: string
  traceId: string
  logs: string[]
  nestedRouteCount?: number
  dynamicRouteCount?: number
  circularDeps?: CircularDependencyResult
}

// v3.0 样式完整性验证类型
interface StyleBlockInfo {
  filePath: string
  lang: string
  scoped: boolean
  content: string
  lineCount: number
  hasCssVars: boolean
  hasMediaQuery: boolean
  hasDeepSelector: boolean
  importRefs: string[]
}

interface StyleAggregateResult {
  success: boolean
  totalStyleBlocks: number
  scopedStyleBlocks: number
  unscopedStyleBlocks: number
  totalCssVars: number
  extractedCssVars: Record<string, string>
  mediaQueryCount: number
  deepSelectorCount: number
  globalStyles: string[]
  componentStyles: StyleBlockInfo[]
  warnings: string[]
  message: string
}

interface CssVarMigrationResult {
  success: boolean
  totalVars: number
  migratedVars: number
  unmappedVars: string[]
  cssVarFilePath: string
  message: string
}

interface StyleIsolationVerifyResult {
  passed: boolean
  totalComponents: number
  scopedComponents: number
  unscopedComponents: string[]
  potentialLeaks: string[]
  message: string
}

interface ResponsiveLayoutVerifyResult {
  passed: boolean
  totalMediaQueries: number
  migratedMediaQueries: number
  missingMediaQueries: string[]
  flexGridUsage: { flexCount: number; gridCount: number; tableCount: number }
  message: string
}

interface ElementPropAlignResult {
  passed: boolean
  totalChecked: number
  aligned: number
  misaligned: { component: string; reactProp: string; vueProp: string; issue: string }[]
  message: string
}
```

## Resources

### scripts/
- `ksp-auto-assembler.ts` - 完整的 TypeScript 组装引擎实现，包含：路由组装、API 聚合、状态组装、全局组件注册、入口文件补齐、引用修复、**样式完整性验证**（v3.0）。智能体执行组装时应读取此文件获取实现细节。

### references/
- `assembly_spec.md` - 组装规格详细说明，包含每项组装操作的精确规则、边界条件处理、编码规范对齐策略、冲突解决规则、**样式完整性验证规格**（v3.0）

## Integration with Other Skills

### 依赖链

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ ksp-verifier（验证引擎）──→ ksp-auto-assembler（组装器）
```

- **ksp-spec**：唯一规范来源，路由格式从`ROUTE_SPEC`获取，API规范从`API_SPEC`获取，Store规范从`STORE_SPEC`获取，目录结构从`DIRECTORY_SPEC`获取
- **ksp-utils**：工具库，使用`FileSystem.readFile()`读取文件、`FileSystem.writeFileSafe()`写入文件、`Formatter.formatWithKspSpec()`格式化代码、`KspValidator.validateKspCode()`验证代码、`KspValidator.validateKspNaming()`验证命名
- **ksp-verifier**：验证引擎，组装完成后调用`verifyStageWithHumanGate('组装')`执行阶段验证；**v3.0 深度验证**（样式隔离、组件注册、导入导出链）与 assembler 的样式验证互补

### 前置条件

此Skill执行前，必须确保：
1. `ksp-project-initializer` 已完成初始化阶段
2. `ksp-intelligent-analyzer` 已完成分析阶段（生成了工程上下文和迁移任务列表）
3. `ksp-atomic-converter` 已完成所有组件转换
4. **转换**阶段的验证报告已通过人工确认
5. **`ksp-auto-fixer` 已完成**（总控阶段 4：修复），且 **`verifyStage('修复')` / 人工门禁** 已通过（与 `phases/00-orchestrator.md` 阶段表一致；若本轮跳过修复须在任务中明确记录）

### 后续步骤

此Skill完成后：
1. 调用ksp-verifier执行组装阶段验证（`verifyStageWithHumanGate('组装')`）
2. 输出组装验证报告，暂停等待人工确认
3. 人工确认通过后，可进入最终验证阶段

### 强制使用模式

1. **【强制】** `use_skill("ksp-spec")` → 读取规范文件
2. **【强制】** `use_skill("ksp-utils")` → 读取工具库文件
3. **【强制】** `use_skill("ksp-verifier")` → 读取验证引擎文件
4. **【强制】** `use_skill("ksp-auto-assembler")` → 读取组装器文件
5. 调用 `assembleProject(targetPath, contextPath)` 执行项目组装
6. **【强制】** 组装完成后，调用 `verifyStageWithHumanGate('组装')` → 输出验证报告 → **暂停等待人工确认**
7. 人工确认通过后，组装阶段完成，可进入最终验证阶段
