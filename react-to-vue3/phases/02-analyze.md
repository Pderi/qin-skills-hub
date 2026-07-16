> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 02 — Analyze（智能分析）

# Intelligent Analyzer - 源项目智能分析器（v3.8）

## 禁止偷懒 · 质量硬约束（P0 · 最高优先级）

> **必读**：[`references/analyze_execution_constraints.md`](../references/analyze/analyze_execution_constraints.md)

| 禁止 | 必须 |
|------|------|
| 文件齐、内容薄（200 行 BASELINE 冒充完成） | 实测行数 ≥ 底线后再标 PASS |
| high 页 bullet 摘要代替十节表 | 按 template **内联** B.1～B.9，**≥80 行/节** |
| 只做 UI 不做 INTERACTION（C0c） | C0 + C0c + C0b **并列完成** |
| 未读旧稿就当「从 0 完成」 | 本次精读 React + `validation-report` **填度量表** |
| 上下文不够仍交付终稿 | **明示未完成清单**，禁止宣称 analyze 完成 |

**命中 LAZY-1～LAZY-10 → analyze 不通过**（见 execution_constraints）。

## AI 为主 · 脚本为辅（P0）

**智能体默认精读 React 源并审定契约；`analyzeProject()` 仅可选**（落盘全量骨架 + manifest）。未跑脚本时须 **同等完成** analyze 产物，禁止只交口头结论。

| **AI（主）** | **脚本（辅）** |
|-------------|----------------|
| 精读 `pages/*.tsx` + Layout；编写 `migrate-task-approved`、矩阵、弹窗/菜单表 | `analyzeProject()` 加速初稿 |
| 审定列、路径、验收条 | suggested 列 **不得**替代 AI 审定 |

## React 源真值（P0 · 分析是摘录，不是臆造）

analyze 是对 React 的 **结构化摘录**（附行号/文案），**禁止臆造**菜单/弹窗/按钮。与 React 全文矛盾 → **改 analyze**；下游 convert **永远以 React 为准**。

## Overview

React→Vue3 迁移流水线的**第二阶段（分析阶段）**专用Skill。自动扫描源React项目，智能识别所有页面、组件、API调用、路由配置、状态管理方案，生成双工程上下文文件和标准化迁移任务列表，为后续转换阶段提供精确的迁移蓝图。

**核心原则**：
- **全面扫描**：递归扫描源项目所有.jsx/.tsx文件，不遗漏任何架构元素
- **规范驱动**：目标项目上下文从ksp-spec获取，确保与编码规范完全一致
- **脚本 + AI 审定增补（v3.4）**：`analyzeProject()` 产出**全量骨架** + `analyze-artifact-manifest.json` 行数基线；智能体按 [`references/README.md`](../references/analyze/README.md) **阶段 C 只插入、不缩短**（详见 [`README.md`](../references/analyze/README.md)）
- **智能分析**：识别业务页/壳/弹窗/路由真值，生成可分批、可验收的 `migrate-task`
- **交互深度**：v3.0 九维交互 + **弹窗总表 + 行号级关键路径**（业务页不得空写「无显著交互」）
- **视觉前置**：UI 基线须**可量化表**（排版/间距/尺寸），禁止「待补充」终稿
- **可追溯性**：所有分析结果生成标准化报告，支持审计和回溯

## 必读参考（v3.8 阅读顺序）

| 顺序 | 文件 | 用途 |
|:----:|------|------|
| 0 | **[`analyze_execution_constraints.md`](../references/analyze/analyze_execution_constraints.md)** | **禁止偷懒 · 行数实测 · LAZY 阻断** |
| 1 | [`README.md`](../references/analyze/README.md) | 五阶段 A→E |
| 2 | **[`stage_b_source_reading.md`](../references/analyze/stage_b_source_reading.md)** | **阶段 B 核心**（六步精读 + 阅读闭包） |
| 3 | **[`templates.md`](../references/analyze/templates.md)** | **C0 版式**（Part A/B 十节） |
| 4 | [`ui_baseline.md`](../references/analyze/ui_baseline.md) | **C0 UI 合并** |
| 4b | [`interaction_analysis_merge.md`](../references/analyze/ui_baseline.md) | **C0c 交互合并**（九维 §2.x） |
| 5 | [`README.md`](../references/analyze/README.md) | 各产物底线 |
| 6 | [`page_reading_notes_template.md`](../references/analyze/templates.md) / [`page_reading_ledger_template.md`](../references/analyze/templates.md) | B 阶段留痕 |
| 7 | [`augment_blocks.md`](../references/analyze/README.md) | 阶段 C 插入块 |
| 8 | [`migrate_task_approved_template.md`](../references/analyze/templates.md) | 审定册（含 T-FOUNDATION-STYLE） |
| 9 | [`analyze_quality_gate.md`](../references/analyze/README.md) | 阶段 D（§0 先验 B 台账） |

> **v3.8**：新增 **禁止偷懒** 硬约束（LAZY-1～10）；validation 必附行数实测表。  
> **v3.7**：C0 + C0c 并列；UI 十节内联 high ≥80 行/页、全文 ≥1000 行。v3.6：B 硬门禁 + T-FOUNDATION-STYLE。

## 产出文档质量标准（P0，v3.8）

> **单一真相**：`analyze_execution_constraints.md` + `templates.md` + `README.md` + **阶段 B 台账** + manifest 行数门禁。  
> **未完成度量表 → 禁止** 请用户确认 analyze。

| 产物 | 脚本通常给出 | 阶段 B | 阶段 C 必须 |
|------|--------------|--------|-------------|
| `PAGE_READING_LEDGER.md` | — | **全页 done** | 存在 |
| `page-notes/*.md` | — | §4～§6 填完 | 合并进 UI/INTERACTION |
| `SOURCE_*` / `TARGET_*` | 骨架 | 菜单/路由真值 | 插入 §1.1/1.2、§4.1 |
| `KSP_PATH_MATRIX.md` | suggested | Section 路径 | 审定列 |
| `migrate-task-approved.md` | — | 弹窗/工具栏摘录 | **含 T-FOUNDATION-STYLE** |
| `INTERACTION_ANALYSIS.md` | §2 脚本噪声 | §3 交互 | **C0c** §1.4 + 业务页 §2 九维（[`interaction_analysis_merge.md`](../references/analyze/ui_baseline.md)） |
| `UI_PARITY_*.md` | 常含空表 | §4～§9 | **C0 按 template 内联**至 `UI_PARITY_BASELINE.md`（high ≥80 行/节） |
| `SPACING_TOKEN_MAP.md` | — | Layout + 页入口 `p-*`/`py-*` | **mandatory**；见 [`spacing_shell_system.md`](../references/shared/spacing_shell_system.md) §3 |
| `validation-report-analyze.md` | — | — | v3.5 自检全 ✅ |

**任务拆分硬规则（避免低质量 task 列表）**：

- ❌ 勿将 `App.tsx` / `routes.tsx` 标为 `page` 且 `targetFile=router/index.ts`（路由聚合属 assemble；壳用 `layout` task）  
- ❌ 勿为 `components/ui/*`（shadcn 基座）逐文件建高优先级 task（默认 **skip**，改由 Element Plus 能力覆盖，在 TARGET §5 说明）  
- ✅ 每个业务 `pages/*.tsx`：`dependencies` 含其 Dialog/Chart 子组件 task；`acceptanceCriteria` 引用 `INTERACTION` 与 `UI_PARITY` 具体行

## Mandatory Pre-load（强制前置加载）

> **Cursor 等价**：下文 `use_skill("…")` 与 **只 @ `react-to-vue3`** 并按 `phases/` 加载等价。

**⚠️ 此Skill被调用前，必须按顺序加载以下Skill。这是强制要求，不可跳过。**

执行流程：
1. **【强制】调用 `use_skill("ksp-spec")`** — 加载编码规范
2. **【强制】读取ksp-spec的规范文件** — 读取 `scripts/ksp-spec.ts`，获取 `DIRECTORY_SPEC`、`TECH_STACK_SPEC`、`NAMING_SPEC` 等结构化规范
3. **【强制】调用 `use_skill("ksp-utils")`** — 加载工具库（FileSystem/Formatter/Logger等）
4. **【强制】读取ksp-utils的工具文件** — 读取 `scripts/ksp-utils.ts`
5. **【强制】调用 `use_skill("ksp-verifier")`** — 加载验证引擎（分析完成后执行阶段验证）
6. **【强制】调用 `use_skill("ksp-intelligent-analyzer")`** — 加载本分析器
7. **【按需】** 读取 `scripts/ksp-intelligent-analyzer.ts` — 查 API/类型；**主路径**为精读 React 源 + 按 `README.md` 审定落盘（`analyzeProject()` 可选）

## 与 ksp-spec 规范对齐（分析阶段强制）

本阶段**不直接批量生成业务 SFC**，但须在 **`TARGET_PROJECT_CONTEXT.md`**、任务拆分与风险说明中**显式对齐** ksp-spec `SKILL.md` 的 **「Code Generation Guardrails」** 与 **「⚠️ 易错点提醒」**，使后续转换/组装智能体有据可依。分析输出中涉及「目标侧应如何实现」的表述，不得与下列硬约束矛盾：

| 约束ID | 规则摘要 |
|--------|----------|
| **G1** | 目标路由为 路由表对象格式，禁止引导使用 `createRouter` |
| **G2** | 目标 API 调用统一 `@/utils/request`，禁止业务侧 `import axios` |
| **G3** | 禁止 `window.alert/confirm` 方案 |
| **G4** | SFC 顺序 template → script setup → style |
| **G5** | 样式 `scoped` + `lang="less"`（按规范） |
| **G6** | `layout.name` 为 `"main"` |
| **G7** | 路由键 PascalCase |
| **G8** | Store 模块名避开内置保留 |
| **G9** | ESM 不使用 `__dirname` |
| **G10** | 接口定义归集 `src/api/` |
| **G11** | `main.ts` 注册顺序：ElementPlus → KspBasePlus → ksaComponents |
| **G12** | 禁止 `declare const window: any` |

**易错点须写入目标上下文或迁移注意事项**：`apiCnfig` 拼写、`ApiResponse.data`、Pinia CDN 外置、`ksaComponents` 在 KspBasePlus 之后、路由守卫在 `src/router/hooks.ts`。

## 目录映射（v3.2 — AI 审定路径，P0）

> **规范真值**：仓库根 **`VUE3_CODING_GUIDELINES_ksp.md` §2**（目录树 + 分层职责）；机器可读补充见 **`ksp-spec`** `DIRECTORY_SPEC`（含 `hooks/`、`svg-icon/` 等）。  
> **原则**：`targetFile` 由 **AI 在 analyze 审定** 后写入 `migrate-task.md`；脚本 `getPageTargetPath` 等 **仅作 suggested**，不得替代 AI 决策。

### AI 必做（闭合 analyze 前）

1. 读取 React 源树、`routes`、import 图、目标工程 `src/router` / 存量目录。
2. 生成 **`{targetPath}/proj-context/analyze/KSP_PATH_MATRIX.md`**（模板：`references/ksp_path_matrix_template.md`）。
3. 将矩阵 **审定列** 写入 **`migrate-task-approved.md`** 每条 task 的 `targetFile`（**勿**用 30 条覆盖 `migrate-task.md` 全量 75 条）。
4. 在 `migrate-task.md` **文首**插入指向 approved 的说明（见 `augment_blocks.md`）；更新 `TARGET_PROJECT_CONTEXT.md` §4/§5，与矩阵一致。

### 硬边界（与指南 §2 一致，脚本 `validateKspPath` 可验）

| 类型 | 审定路径 |
|------|----------|
| 业务页 | `src/views/<feature>/index.vue` |
| 壳布局 | `src/views/layout/`（`index.vue` 等） |
| 公共组件 | `src/components/**/*.vue` |
| API | `src/api/*.ts` |
| 禁止（新文件） | `src/app/**`、扁平 `src/views/Foo.vue` |

**软决策（写进 pathRationale）**：`<feature>` 与路由 path 对齐；页面 vs 组件归属；`legacy-coexist` 下沿用存量路径。

**流程细则**：`../references/convert/ksp_path_mapping.md` v2.0。

**产出检查**：

- [ ] `KSP_PATH_MATRIX.md` 存在且每待迁文件一行
- [ ] `migrate-task-approved.md` 每条 `targetFile` = 矩阵审定列
- [ ] `migrate-task.md` 保留脚本全量 task 块（文首已链 approved）
- [ ] greenfield 策略下无未解释的 `src/app/` 新路径

## When to Use

- 迁移流水线第二阶段（分析阶段），需要对源React项目进行全面扫描和分析
- 需要生成源项目和目标项目的双工程上下文文件
- 需要自动拆分迁移任务并生成标准化任务列表
- 需要评估迁移风险，识别高风险组件
- 需要了解源React项目的完整架构和依赖关系
- 在ksp-project-initializer完成初始化后，进入分析阶段时使用

## Core Functionality

### v3.0 交互逻辑深度分析（核心升级）

**问题**：v2.x仅做了结构扫描（什么组件、什么路由、什么API），对原React页面的**交互逻辑细节**几乎没有分析——事件处理器链、数据流、条件渲染、UI状态机、副作用详情、表单交互、组件通信、导航细节、动画过渡等全部缺失，导致后续转换阶段无法精确还原交互行为。

**方案**：v3.0新增8大交互维度深度分析，为每个页面生成完整的交互逻辑画像：

| 交互维度 | v2.x | v3.0 | 输出 |
|----------|------|------|------|
| 事件处理器 | 仅统计`onClick`等计数 | **事件处理器链**：onClick→handler→state变化→副作用 | `EventHandlerChain[]` |
| 数据流 | 仅识别state类型 | **数据流追踪**：API→state→computed→template完整路径 | `DataFlowTrace[]` |
| 条件渲染 | 无 | **条件渲染逻辑**：show/hide条件、分支内容、依赖state | `ConditionalRenderLogic[]` |
| UI状态 | 无 | **UI状态机**：loading/success/error/empty/visible/hidden状态转换 | `UiStateMachine[]` |
| 副作用 | 仅统计useEffect计数 | **副作用详情**：依赖数组、清理函数类型、执行操作 | `SideEffectDetail[]` |
| 表单 | 无 | **表单交互**：字段名、类型、校验规则、提交/重置处理器 | `FormInteraction[]` |
| 组件通信 | 仅识别引用关系 | **组件通信图**：props/callback/Context传递链 | `ComponentCommunication[]` |
| 导航 | 仅识别路由路径 | **导航交互**：编程式导航、路由守卫、参数传递 | `NavigationInteraction[]` |
| 动画 | 无 | **动画/过渡**：CSS transition/animation、动画库 | `AnimationTransition[]` |
| 复杂度 | 仅代码行数评分 | **交互复杂度评分**：综合9大维度 | `interactionComplexityScore` |
| 关键路径 | 无 | **关键交互路径摘要**：事件→API/导航/状态变更完整链路 | `criticalPaths[]` |

**新增报告**：`INTERACTION_ANALYSIS.md`（全局概览 + 逐页面9维度详细分析 + 迁移映射规则表）

### 1. 源项目智能扫描

- 递归扫描源项目所有.jsx/.tsx文件，自动排除node_modules、dist、build等目录
- 识别项目技术栈：React版本、TypeScript使用情况、状态管理方案、UI库、构建工具
- 提取所有第三方依赖，生成依赖清单
- 识别项目目录结构，生成目录树

### 2. 架构元素智能识别

| 识别目标 | 识别策略 | 输出 |
|----------|----------|------|
| 页面组件 | 路由映射文件引用的组件；pages/views目录下的组件 | 页面列表（路径、组件名、路由信息） |
| 公共组件 | components目录下的组件；被多个页面/组件引用的组件 | 组件列表（路径、组件名、引用关系） |
| 业务组件 | 非公共目录下但被其他组件引用的组件 | 组件列表（路径、组件名、引用关系） |
| API调用 | fetch/axios/request调用；api目录下的接口定义 | API列表（路径、方法、URL、参数） |
| 路由配置 | react-router配置文件；Route组件 | 路由列表（路径、组件、参数、嵌套关系） |
| 状态管理 | useState/useContext/Redux/Zustand/MobX使用 | 状态列表（类型、文件、变量名、作用域） |
| 全局样式 | 全局CSS/Less/Sass文件；CSS-in-JS | 样式列表（类型、文件、方案） |

### 3. 双工程上下文生成

#### SOURCE_PROJECT_CONTEXT.md

包含源项目完整架构描述：
- 项目概述（名称、技术栈、规模）
- 目录结构树
- 技术栈详情（框架版本、UI库、状态管理、构建工具、第三方依赖）
- 页面列表（路径、组件名、路由信息）
- 组件列表（分类：页面组件/公共组件/业务组件，引用关系图）
- API列表（路径、方法、URL、参数、响应类型）
- 路由列表（路径、组件、参数、嵌套关系）
- 状态管理列表（类型、文件、变量名、作用域）
- 样式方案列表（类型、文件、方案）

#### TARGET_PROJECT_CONTEXT.md

基于编码规范生成目标项目架构描述：
- 项目概述（名称、标准技术栈、规模映射）
- 标准目录结构树（从ksp-spec DIRECTORY_SPEC获取）
- 技术栈详情（从ksp-spec TECH_STACK_SPEC获取）
- 页面映射表（React页面 → Vue3页面，路径转换规则）
- 组件映射表（React组件 → Vue3组件，命名转换规则）
- API映射表（React API调用 → Vue3 request调用，规范转换规则）
- 路由映射表（React Router → 路由表，格式转换规则）
- 状态管理映射表（React状态 → Pinia Store，迁移策略）
- 样式映射表（React样式方案 → 目标样式规范，迁移策略）
- 迁移注意事项

上下文文件自动保存到 **`{targetPath}/proj-context/analyze/`**（与 `ksp-migrate-manager` v2.4 分阶段布局一致；见 `references/orchestrator/proj_context_layout.md`）。**禁止**再写入 `proj-context/` 根目录（编排文件除外）。下游读取须 **优先 `analyze/`、回退根目录存量**。

### 4. 标准化迁移任务拆分

- 按组件粒度拆分迁移任务，每个任务对应一个React组件
- 自动分析任务依赖关系，生成最优执行顺序（被依赖的组件优先转换）
- 为每个任务分配优先级：高（页面组件、被多组件依赖）、中（业务组件）、低（独立组件）
- 自动估算每个任务的预计完成时间（基于组件行数和复杂度）
- 生成migrate-task.md：包含分阶段任务列表、每个任务的输入输出、验收标准（**须满足阶段 3 batch 拆分契约**，见下）

### 5. 迁移风险评估

自动识别高风险组件，标记条件：
- 包含复杂业务逻辑（行数>300、嵌套层级>5）
- 使用高阶组件（HOC、renderProps、forwardRef）
- 包含自定义Hook
- 使用第三方库特殊用法（非标准API）
- 涉及复杂状态管理（Redux中间件、Context嵌套）
- 使用CSS-in-JS方案（需额外转换策略）

### 6. UI Parity（视觉一致性）基线与任务分层（v2.3：可量化排版/间距）

- 自动识别页面布局骨架（grid/flex/sidebar/card/table）
- 自动识别图表类型（line/pie/bar/svg）
- **逐页提取可量化视觉指标**（v2.3）：
  - **排版**：Tailwind `text-*` / `font-*` / `leading-*` / `tracking-*` 与 inline `fontSize` 等（含参考 px）
  - **间距**：`p-*` / `m-*` / `gap-*` / `space-*` 与 inline `padding` / `margin` / `gap`
  - **尺寸**：`w-*` / `h-*` / min-max 与 inline 宽高
  - 颜色、圆角、阴影（分表）
- **全局样式扫描**：`index.css` / `theme` 等中的 CSS 变量与排版/间距规则
- 为每个页面生成对齐目标（high/medium/low）与四层任务：
  - L1 功能对齐
  - L2 结构对齐
  - L3 视觉对齐
  - L4 像素微调
- 生成三份报告：
  - `UI_PARITY_BASELINE.md`
  - `UI_PARITY_TASKS.md`
  - `UI_PARITY_RISKS.md`

## Input Parameters

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| sourcePath | string | 是 | — | 源React项目根目录路径 |
| targetPath | string | 是 | — | 目标Vue3项目根目录路径 |
| exclude | string[] | 否 | ["node_modules", "dist", "build", ".git"] | 要排除的文件/目录列表 |

## Output

```typescript
interface AnalyzeResult {
  success: boolean
  sourcePath: string
  targetPath: string
  pagesFound: number
  componentsFound: number
  apisFound: number
  routesFound: number
  tasksGenerated: number
  highRiskComponents: string[]
  contextPath: string
  taskListPath: string
  message: string
  /** 2.0新增 */
  duration: number
  traceId: string
  complexityScore: number
  estimatedHours: number
  warnings?: string[]
  logs?: AnalyzeLog[]
  cacheStats?: { hits: number; misses: number; size: number }
  uiParityBaselinePath?: string
  uiParityTasksPath?: string
  uiParityRisksPath?: string
  /** v3.0 交互分析报告路径 */
  interactionAnalysisPath?: string
}
```

## Code Style Requirements（强制遵守）

1. **严格遵循Vue3 编码规范**：单引号、无分号、2空格缩进、trailingComma: 'none'
2. **使用TypeScript严格模式**，禁止使用any，所有变量和函数都有明确类型
3. **所有文件操作统一调用ksp-utils的API**（FileSystem/PathUtil模块）
4. **所有规范相关的配置全部从ksp-spec获取**，禁止硬编码
5. **所有日志通过ksp-utils.logger记录**
6. **生成的所有Markdown报告格式统一、结构清晰**

## Execution Workflow（执行流程）

```
1. 参数校验
   ├── 校验sourcePath存在且是React项目
   ├── 校验targetPath存在且已初始化（项目骨架已创建）
   └── 合并exclude列表

2. 读取ksp-spec规范
   ├── getSpecModule('directory') → 标准目录结构
   ├── getSpecModule('techStack') → 标准技术栈
   ├── getSpecModule('naming') → 命名规范
   └── getSpecModule('component') → 组件规范

3. 源项目智能扫描
   ├── FileSystem.readDirRecursive() 递归扫描所有.jsx/.tsx文件
   ├── 识别技术栈（读取package.json、tsconfig.json、配置文件）
   ├── 提取第三方依赖清单
   └── 生成项目目录结构树

4. 架构元素智能识别
   ├── 识别页面组件（扫描路由配置、pages/views目录）
   ├── 识别公共组件和业务组件（扫描components目录、引用关系）
   ├── 提取API调用（正则匹配fetch/axios/request调用）
   ├── 识别路由配置（扫描react-router配置）
   ├── 识别状态管理（扫描useState/useContext/Redux/Zustand等）
   └── 识别全局样式和样式方案

5. 双工程上下文生成
   ├── 生成 SOURCE_PROJECT_CONTEXT.md
   ├── 生成 TARGET_PROJECT_CONTEXT.md（基于ksp-spec规范）
   └── 保存到 `{targetPath}/proj-context/` 目录

6. 标准化迁移任务拆分
   ├── 按组件粒度拆分任务
   ├── 分析依赖关系，拓扑排序生成执行顺序
   ├── 分配优先级和估算时间
   └── 生成 migrate-task.md

7. 迁移风险评估
   ├── 识别高风险组件
   ├── 生成风险评估报告
   └── 标记需要人工重点关注的部分

8. v3.0 交互逻辑深度分析
   ├── 分析事件处理器链（onClick→handler→state变更→副作用）
   ├── 追踪数据流（API→state→computed→template）
   ├── 提取条件渲染逻辑（show/hide条件、UI分支）
   ├── 识别UI状态机（loading/success/error/empty/visible/hidden）
   ├── 分析副作用详情（useEffect依赖数组、清理函数、订阅模式）
   ├── 提取表单交互（字段、校验规则、提交/重置）
   ├── 构建组件通信图（props/callback/Context传递链）
   ├── 识别导航交互（编程式导航、路由守卫、参数传递）
   ├── 检测动画/过渡（CSS transition/animation、动画库）
   ├── 计算交互复杂度评分
   ├── 提取关键交互路径
   └── 生成 `INTERACTION_ANALYSIS.md`

9. 阶段 A：脚本落盘（`analyzeProject()`）
   ├── `proj-context/analyze/*` 全量稿
   ├── `analyze-artifact-manifest.json`（行数基线）
   └── `README.md`（双册说明）

10. 阶段 B：精读每个业务 `pages/*.tsx` + Layout（弹窗/菜单/行号）

11. 阶段 C：审定增补（`README.md`，只增不删）
   ├── `KSP_PATH_MATRIX.md` + `migrate-task-approved.md`（convert 主源）
   ├── 插入 SOURCE §1.1/1.2、TARGET §4.1/6.1、INTERACTION §1.3/1.4
   ├── `migrate-task.md` 文首链 approved；**禁止**删 T001–T075 块
   └── UI_PARITY 仅修正注释，禁止删逐页表

12. 阶段 D：质量门禁（`analyze_quality_gate.md` + `validateAnalyzeArtifactQuality()`）

13. 阶段 E：`verifyStageWithHumanGate('分析')` → 总控门禁话术（含 @ `react-to-vue3`）
```

> **细则**：[`references/README.md`](../references/analyze/README.md)

## API

此Skill通过 `scripts/ksp-intelligent-analyzer.ts` 提供以下API：

### 核心入口
```typescript
// 执行完整的源项目分析流程
analyzeProject(sourcePath: string, targetPath: string, exclude?: string[]): Promise<AnalyzeResult>

// v3.4：阶段 D 行数 + approved 存在性自检
validateAnalyzeArtifactQuality(analyzeDir: string): { ok: boolean; failures: string[]; ratios: ... }
```

### 源项目扫描
```typescript
// 递归扫描源项目所有源码文件
scanSourceFiles(sourcePath: string, exclude: string[]): SourceScanResult
// 识别项目技术栈
identifyTechStack(sourcePath: string): TechStackInfo
// 提取第三方依赖清单（含Vue3等价物映射）
extractDependencies(sourcePath: string): DependencyList
```

### 架构元素识别
```typescript
// 识别所有页面组件
identifyPages(sourcePath: string, files: SourceFile[]): PageInfo[]
// 识别所有组件（公共+业务）
identifyComponents(sourcePath: string, files: SourceFile[]): ComponentInfo[]
// 提取所有API调用
extractApiCalls(sourcePath: string, files: SourceFile[]): ApiInfo[]
// 识别路由配置（支持React Router v5/v6及配置式路由）
identifyRoutes(sourcePath: string, files: string[]): RouteInfo[]
// 识别状态管理
identifyStateManagement(sourcePath: string, files: SourceFile[]): StateInfo[]
// 识别样式方案（CSS-in-JS/CSS Modules/Less/Sass等）
identifyStyles(sourcePath: string, styleFiles: string[]): StyleInfo[]
```

### 上下文生成
```typescript
// 生成源项目上下文文件
generateSourceContext(sourcePath: string, analysis: ProjectAnalysis): string
// 生成目标项目上下文文件（基于编码规范）
generateTargetContext(targetPath: string, analysis: ProjectAnalysis): string
```

### 任务拆分
```typescript
// 拆分迁移任务
generateMigrationTasks(analysis: ProjectAnalysis): MigrationTask[]
// 分析任务依赖关系，生成执行顺序（拓扑排序）
analyzeTaskDependencies(tasks: MigrationTask[]): MigrationTask[]
// 生成迁移任务列表文件
generateTaskList(tasks: MigrationTask[]): string

// 生成 UI 一致性基线
generateUiParityBaseline(uiParity: UiParityAnalysis): string
// 生成 UI 对齐任务清单
generateUiParityTasks(uiParity: UiParityAnalysis): string
// 生成 UI 风险清单
generateUiParityRisks(uiParity: UiParityAnalysis): string
```

### 风险评估
```typescript
// 评估迁移风险
assessMigrationRisk(analysis: ProjectAnalysis): RiskAssessment
// 生成风险评估报告
generateRiskReport(risk: RiskAssessment): string
```

### 2.0新增
```typescript
// 检测重复代码（Jaccard系数）
detectDuplicateCode(filePaths: string[], threshold?: number): Array<{ files: string[]; similarity: number }>
// 评估迁移难度
assessDifficulty(complexityScore: number): 'easy' | 'medium' | 'hard'
// 计算复杂度评分
calculateComplexity(lineCount: number, stateCount: number, hooksCount: number, usesHoc: boolean, usesForwardRef: boolean): number
// 估算工时
estimateHours(tasks: MigrationTask[]): number
```

### v3.0 交互逻辑深度分析
```typescript
// 分析事件处理器链（onClick→handler→state变更→副作用）
analyzeEventHandlers(content: string, fileName: string): EventHandlerChain[]
// 分析数据流追踪（API→state→computed→template）
analyzeDataFlows(content: string, fileName: string): DataFlowTrace[]
// 分析条件渲染逻辑（show/hide条件、UI分支）
analyzeConditionalRenders(content: string, fileName: string): ConditionalRenderLogic[]
// 分析UI状态机（loading/success/error/empty/visible/hidden）
analyzeUiStateMachines(content: string, fileName: string): UiStateMachine[]
// 分析副作用详情（useEffect依赖数组、清理函数、订阅模式）
analyzeSideEffects(content: string, fileName: string): SideEffectDetail[]
// 分析表单交互（字段、校验规则、提交/重置）
analyzeFormInteractions(content: string, fileName: string): FormInteraction[]
// 分析组件通信图（props/callback/Context传递链）
analyzeComponentCommunications(content: string, fileName: string): ComponentCommunication[]
// 分析导航交互（编程式导航、路由守卫、参数传递）
analyzeNavigationInteractions(content: string, fileName: string): NavigationInteraction[]
// 分析动画/过渡（CSS transition/animation、动画库）
analyzeAnimations(content: string, fileName: string): AnimationTransition[]
// 分析单个页面的完整交互逻辑
analyzePageInteractions(content: string, fileName: string, filePath: string): PageInteractionAnalysis
// 分析项目所有页面的交互逻辑
analyzeProjectInteractions(pages: PageInfo[], fileContentCache: Map<string, string>): ProjectInteractionAnalysis
// 生成交互分析报告（INTERACTION_ANALYSIS.md）
generateInteractionAnalysisReport(interactionAnalysis: ProjectInteractionAnalysis): string
// 计算交互复杂度评分 (0-100)
calculateInteractionComplexity(analysis: PageInteractionAnalysis): number
// 提取关键交互路径
extractCriticalPaths(analysis: PageInteractionAnalysis): string[]
```

### 类型定义
```typescript
interface AnalyzeResult {
  success: boolean
  sourcePath: string
  targetPath: string
  pagesFound: number
  componentsFound: number
  apisFound: number
  routesFound: number
  tasksGenerated: number
  highRiskComponents: string[]
  contextPath: string
  taskListPath: string
  message: string
  duration: number
  traceId: string
  complexityScore: number
  estimatedHours: number
  warnings?: string[]
  logs?: AnalyzeLog[]
  cacheStats?: { hits: number; misses: number; size: number }
}

interface SourceScanResult {
  totalFiles: number
  jsxFiles: string[]
  tsxFiles: string[]
  tsFiles: string[]
  styleFiles: string[]
  configFiles: string[]
  otherFiles: string[]
}

interface TechStackInfo {
  reactVersion: string
  typescript: boolean
  stateManagement: 'useState' | 'useContext' | 'redux' | 'zustand' | 'mobx' | 'other'
  uiLibrary: string
  buildTool: 'webpack' | 'vite' | 'cra' | 'other'
  routerLibrary: string
  cssSolution: 'css-modules' | 'css-in-js' | 'sass' | 'less' | 'plain-css' | 'other'
  testFramework: string
}

interface DependencyList {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  vueEquivalents: Record<string, string | null>
  noEquivalent: string[]
}

interface SourceFile {
  path: string
  relativePath: string
  ext: string
  size: number
  content: string
}

interface PageInfo {
  name: string
  filePath: string
  routePath: string
  routeParams: string[]
  hasSubRoutes: boolean
  importedBy: string[]
  componentCount: number
  lineCount: number
}

interface ComponentInfo {
  name: string
  filePath: string
  type: 'page' | 'common' | 'business' | 'layout'
  importedBy: string[]
  imports: string[]
  hooks: string[]
  propsCount: number
  stateCount: number
  lineCount: number
  isClassComponent: boolean
  usesHoc: boolean
  usesRenderProps: boolean
  usesForwardRef: boolean
}

interface ApiInfo {
  name: string
  filePath: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'UNKNOWN'
  url: string
  params: string[]
  responseType: string
  callerFiles: string[]
}

interface RouteInfo {
  path: string
  component: string
  componentName: string
  filePath: string
  params: string[]
  nested: RouteInfo[]
  guards: string[]
  isLazy: boolean
}

interface StateInfo {
  type: 'useState' | 'useContext' | 'redux' | 'zustand' | 'mobx' | 'other'
  filePath: string
  name: string
  scope: 'local' | 'context' | 'global'
  usageCount: number
}

interface StyleInfo {
  type: 'css-modules' | 'css-in-js' | 'sass' | 'less' | 'plain-css' | 'other'
  filePath: string
  isGlobal: boolean
  preprocessor: string | null
}

interface ProjectAnalysis {
  sourcePath: string
  techStack: TechStackInfo
  dependencies: DependencyList
  pages: PageInfo[]
  components: ComponentInfo[]
  apis: ApiInfo[]
  routes: RouteInfo[]
  states: StateInfo[]
  styles: StyleInfo[]
  highRiskComponents: ComponentInfo[]
  circularDependencies: string[][]
  duplicateCode: Array<{ files: string[]; similarity: number }>
  complexityDistribution: { easy: number; medium: number; hard: number }
  estimatedTotalHours: number
  scannedAt: string
}

interface MigrationTask {
  id: string
  name: string
  type: 'page' | 'component' | 'api' | 'route' | 'store' | 'style'
  sourceFile: string
  targetFile: string
  priority: 'high' | 'medium' | 'low'
  dependencies: string[]
  estimatedMinutes: number
  input: string
  output: string
  acceptanceCriteria: string[]
  riskLevel: 'high' | 'medium' | 'low'
  riskNotes: string[]
}

interface RiskAssessment {
  highRiskComponents: ComponentInfo[]
  highRiskApis: ApiInfo[]
  highRiskPatterns: string[]
  overallRisk: 'high' | 'medium' | 'low'
  recommendations: string[]
}

interface AnalyzeLog {
  timestamp: string
  phase: string
  message: string
  level: 'info' | 'warn' | 'error'
  duration?: number
}
```

### v3.0 交互逻辑类型定义
```typescript
/** 事件处理器链 */
interface EventHandlerChain {
  element: string          // JSX元素或组件名
  event: string            // 事件名
  handler: string          // 处理函数名或内联表达式
  handlerType: 'inline' | 'method' | 'arrow' | 'bound'
  triggers: string[]      // 触发的状态变更
  sideEffects: string[]    // 触发的副作用
}

/** 数据流追踪 */
interface DataFlowTrace {
  source: 'api' | 'props' | 'state' | 'context' | 'computed'
  sourceName: string
  intermediates: string[]
  consumer: string
  consumerType: 'render' | 'prop' | 'event' | 'style' | 'condition'
}

/** 条件渲染逻辑 */
interface ConditionalRenderLogic {
  condition: string
  type: 'ternary' | 'logical-and' | 'if-else' | 'switch'
  trueBranch: string
  falseBranch: string
  dependsOn: string[]
}

/** UI状态机 */
interface UiStateMachine {
  states: string[]
  currentStateVar: string
  transitions: Array<{ from: string; to: string; trigger: string }>
}

/** 副作用详情 */
interface SideEffectDetail {
  type: 'useEffect' | 'useLayoutEffect' | 'useCallback' | 'useMemo'
  dependencies: string[]
  hasCleanup: boolean
  cleanupType?: 'timer' | 'subscription' | 'event-listener' | 'abort-controller' | 'other'
  sideEffectActions: string[]
}

/** 表单交互 */
interface FormInteraction {
  formElement: string
  fields: Array<{ name: string; type: string; validation?: string[]; valueBinding: string }>
  submission: { handler: string; method: string; apiEndpoint?: string }
  resetHandler?: string
}

/** 组件通信 */
interface ComponentCommunication {
  direction: 'parent-to-child' | 'child-to-parent' | 'sibling' | 'cross-tree'
  mechanism: 'props' | 'callback' | 'context' | 'event-bus' | 'state-management'
  props?: Array<{ name: string; type: string }>
  callback?: { name: string; parameters: string[] }
  contextName?: string
}

/** 导航交互 */
interface NavigationInteraction {
  type: 'link' | 'programmatic' | 'redirect' | 'guard'
  target: string
  trigger: string
  params?: string[]
  guard?: string
}

/** 动画/过渡 */
interface AnimationTransition {
  element: string
  type: 'css-transition' | 'css-animation' | 'js-animation' | 'library'
  trigger: string
  property?: string
  duration?: string
  library?: string
}

/** 页面交互分析结果 */
interface PageInteractionAnalysis {
  pageName: string
  filePath: string
  eventHandlers: EventHandlerChain[]
  dataFlows: DataFlowTrace[]
  conditionalRenders: ConditionalRenderLogic[]
  uiStateMachines: UiStateMachine[]
  sideEffects: SideEffectDetail[]
  formInteractions: FormInteraction[]
  componentCommunications: ComponentCommunication[]
  navigationInteractions: NavigationInteraction[]
  animations: AnimationTransition[]
  interactionComplexityScore: number
  criticalPaths: string[]
}

/** 项目交互分析汇总 */
interface ProjectInteractionAnalysis {
  pages: PageInteractionAnalysis[]
  globalEventHandlerSummary: Record<string, number>
  globalDataFlowSummary: DataFlowTrace[]
  crossPageDependencies: string[][]
  interactionComplexityDistribution: { low: number; medium: number; high: number }
}
```

## Resources

### scripts/
- `ksp-intelligent-analyzer.ts` - 完整的TypeScript分析引擎实现，包含：源项目扫描、架构元素识别、双工程上下文生成、迁移任务拆分、风险评估、v3.0交互逻辑深度分析。智能体在执行分析任务时应读取此文件获取实现细节。

### references/
- **`README.md`** — **v3.4 五阶段 A→E（智能体主流程）**
- **`analyze_quality_gate.md`** — 阶段 D 放行清单 + validation 模板
- **`README.md`** — 各文件章节底线与闭合检查
- **`augment_blocks.md`** — 文首/§ 插入块（禁止整文件 Write）
- **`migrate_task_approved_template.md`** — convert 主源 task 块模板
- `analysis_spec.md` — 识别策略、正则、脚本层规格
- `ksp_path_matrix_template.md` — 路径矩阵模板
- 阶段 3 batch：`../references/orchestrator/convert_batch_workflow.md`

## Integration with Other Skills

### 依赖链

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ ksp-verifier（验证引擎）──→ ksp-intelligent-analyzer（分析器）
```

- **ksp-spec**：唯一规范来源，目标项目上下文从`DIRECTORY_SPEC`、`TECH_STACK_SPEC`、`NAMING_SPEC`、`COMPONENT_SPEC`获取
- **ksp-utils**：工具库，使用`FileSystem.readDirRecursive()`扫描文件、`FileSystem.writeFileSafe()`写入上下文文件、`Formatter.formatCode()`格式化代码
- **ksp-verifier**：验证引擎，分析完成后执行`verifyStageWithHumanGate('分析')`进行阶段验证
- **ksp-intelligent-analyzer**：分析器，作为迁移流水线第二阶段执行

### 前置条件

此Skill执行前，必须确保：
1. `ksp-project-initializer` 已完成初始化阶段（目标项目骨架已创建）
2. 初始化阶段的验证报告已通过人工确认

### migrate-task 与阶段 3 batch 计划（字段契约）

**convert 步骤 1 唯一输入**：`migrate-task-approved.md` + `KSP_PATH_MATRIX.md`（全量 `migrate-task.md` 仅作检索，含 ui/* 勿全部 convert）。`migration-plan.json` 可与全量稿同源，但 batch 计划须以 **approved** 任务 ID 为准。每个审定任务 **必须** 含：

| 字段 | 必填 | 说明 |
|------|:----:|------|
| `id` | ✅ | 稳定任务 ID（如 `T001`），供 `CONVERT_BATCH_PLAN` 引用 |
| `type` | ✅ | `page` \| `component` \| `layout` \| `route` \| `api` \| `store` \| `style` \| `util` |
| `sourceFile` / `targetFile` | ✅ | **相对路径**；`targetFile` = 矩阵 **审定列** |
| `kspRouteKey` | ✅（page/layout） | 路由表 PascalCase 键，与矩阵「路由键」表一致 |
| `suggestedBatchTier` | ✅ | `P2-layout` \| `P0` \| `P1` \| `P2-tail`（供 convert 分批） |
| `dependencies` | ✅ | 依赖 taskId 数组，无则 `[]`；page 须含其 Dialog/Chart 子 task |
| `parityLevelTarget` | ✅（page） | `high` \| `medium` \| `low` |
| `acceptanceCriteria` | ✅ | **≥4 条可勾选**具体项（禁仅一句「视觉验收」泛化描述） |
| `modalInventory` | ✅（page） | 子组件/弹窗表（见 output_document_spec §5） |
| `toolbarActions` | 推荐（page） | 主按钮/链接文案与行为 |

**Markdown 块结构**（推荐，便于 convert 人工读）：`源文件摘要` → `子组件与弹窗清单` → `工具栏与主操作` → `acceptanceCriteria` → `riskNotes`。

分析阶段 **不生成** `CONVERT_BATCH_PLAN.md`（由阶段 3 步骤 1 根据本文件自动生成）。

### 下游消费契约（分析产物 = 后续阶段硬输入）

分析阶段写入 `{targetPath}/proj-context/` 的文件 **不是归档**，而是阶段 3–6 生成/修改代码的**强制依赖**。与本包 `react-to-vue3`「分析产物依赖契约」一致：

| 产物 | 主要消费者 | 契约要求 |
|------|------------|----------|
| **`migrate-task-approved.md`** + `KSP_PATH_MATRIX.md` | [`phases/03-convert.md`](../phases/03-convert.md) | 25–40 条审定任务；每 page ≥4 条验收 + 弹窗表；`targetFile`=矩阵审定列 |
| `migrate-task.md`（全量） | 检索/对照 | 脚本扫描稿，**非** convert 逐条执行源 |
| `migration-plan.json` | 编排/工具 | 可与全量同源；convert batch 以 approved 为准 |
| `INTERACTION_ANALYSIS.md` | `ksp-atomic-converter`、`ksp-auto-fixer` | 逐页面 9 维交互；convert 不得在无对应节时臆造事件/状态机 |
| `SOURCE_PROJECT_CONTEXT.md` / `TARGET_PROJECT_CONTEXT.md` | convert、fix、assemble | 双工程映射与 目标约束的唯一叙述源（与 ksp-spec Guardrails 一致） |
| `UI_PARITY_BASELINE.md` / `UI_PARITY_TASKS.md` / `UI_PARITY_RISKS.md` | `ksp-ui-react-parity`、fix | ui-parity 按 L1–L4 任务执行；阻断项须在 risks 中可查 |

**分析阶段完成标准（除验证报告外）**：

1. 阶段 A–D 完成：`analyze-artifact-manifest` 行数 ≥90%、`migrate-task-approved.md` 存在；  
2. [`README.md`](../references/analyze/README.md) §10 闭合检查 **全部 ✅**；  
3. [`analyze_quality_gate.md`](../references/analyze/README.md) 与 `validation-report-analyze.md` 文档质量自检 **无 ❌**；  
否则不得进入 convert。

### AI 执行规范（分析阶段强制，v3.4）

1. **五阶段顺序**：严格 `README.md` A→E；阶段 C 前不得请用户确认。  
2. **先脚本后增补**：`analyzeProject()` 后对照 manifest；**仅** `StrReplace`/插入（`augment_blocks.md`）；禁止 `Write` 缩短全文。  
3. **双册分离**：全量留在 `migrate-task.md`；审定写入 **`migrate-task-approved.md`**。  
4. **精读业务页**：每个 `pages/*.tsx` + `Layout.tsx` 全文至少读一次。  
5. **路径审定**：矩阵审定列 = approved.`targetFile`；greenfield 禁止 `src/app/**`。  
6. **过滤噪声**：`components/ui/*` 不进 approved（见硬规则）。  
7. **阶段 D**：跑 `validateAnalyzeArtifactQuality(analyzeDir)` + 质量门禁清单。  
8. **UI 表非空**：high 页 BASELINE 排版/间距各 ≥3 行（脚本表保留）。  
9. **阶段 E**：更新 `validation-report-analyze.md` 后 `verifyStage`；门禁话术须 @ `react-to-vue3`。

### 后续步骤

此Skill完成后：
1. 自动交由 ksp-verifier 执行分析阶段验证  
2. 人工确认分析报告后，可进入转换阶段（转换智能体须先读取 **`migrate-task-approved.md`**、`KSP_PATH_MATRIX.md`、`INTERACTION_ANALYSIS.md`）

### 强制使用模式

1. **【强制】** `use_skill("ksp-spec")` → 读取规范文件
2. **【强制】** `use_skill("ksp-utils")` → 读取工具库文件
3. **【强制】** `use_skill("ksp-verifier")` → 读取验证引擎文件
4. **【强制】** `use_skill("ksp-intelligent-analyzer")` → 读取分析器文件
5. 调用 `analyzeProject(sourcePath, targetPath, exclude)` 执行源项目分析
6. **【强制】** 分析完成后，调用 `verifyStageWithHumanGate('分析')` → 输出验证报告 → **暂停等待人工确认**
7. 人工确认通过后，分析阶段完成，可进入转换阶段
