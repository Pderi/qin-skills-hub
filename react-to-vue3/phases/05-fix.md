> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 05 — Fix（错误修复）

# Auto Fixer - 自动修复器

## AI 为主 · 脚本为辅（P0）

**智能体解读未收敛项并决定改法；脚本循环只做形式修复（命名/import/SFC 顺序等）。** 涉业务 DOM/文案/列数 → **先打开 React `sourceFile` 对照**，再改 Vue。

| **脚本（辅）** | **AI（主）** |
|---------------|-------------|
| `autoFixViolations`、格式化、重验 | 业务缺失 → **回 convert** 对照 React；不在 fix 重写页面 |

### 脚本不可用时的正式路径（v2.0）

若 `ksp-auto-fixer` / `ksp-utils` **无法 import**（Skill 包未 vend 依赖）：

1. **禁止**反复调脚本撞墙；改用 **Agent 手工扫描**（与 `manual-fix-list` 模板同结构）。
2. **fix 只做**：TS 编译错误、G1–G12 硬约束、SFC 顺序/scoped、`window.alert`/`axios` 业务层残留。
3. **不做**：路由表、`public/config.js`、跨模块 `@/` 聚合、Modal 业务 DOM → 归 **assemble** 或 **ui-parity 返工**。
4. 报告须写：`fixMethod: agent-manual | autoFixProject`；`npm run type-check` + `build` 为必验项。

### 与 assemble 职责边界（v2.0）

| 归属 fix | 归属 assemble |
|----------|---------------|
| TS/类型、G1–G12、禁止 API | 路由表 vs React `app.tsx` |
| SFC 结构、未使用 import（单文件） | `public/config.js` defaultMenu |
| `utils/request` 封装层可保留 axios | 跨 views 的 `@/` import 统一 |
| 写 `manual-fix-list.md` | `lib.ts` / API 模块聚合 |

## React 源真值（P0 · 修复不得偏离 React）

| 允许 | 禁止 |
|------|------|
| 形式修复（引号、import、`className`→`class`、`axios`→`request` 等） | 为过关 **删** 按钮/列/弹窗、改业务文案、用 mock 替代源 `initialXxx` |
| 修复后相对 React **行为不变** | 未读 React 就简化模板 |

**冲突以 React 为准**；与 React 可见行为冲突的改法 **禁止**。

## Overview

React→Vue3 迁移流水线的**第四阶段（修复阶段）**核心执行单元（与 **`phases/00-orchestrator.md` 阶段表** 序号一致：ui-parity 之后、assemble 之前；总控顺序为 convert → ui-parity → fix → assemble）。在所有组件转换完成后、项目组装前执行。自动扫描所有转换后的Vue3组件和TypeScript文件，修复95%的常见错误。对本轮未收敛的问题生成**待收敛清单（AI可迭代）**，用于继续由 AI 分批处理；仅在确需业务决策时再请求人工介入。

**核心原则**：
- **React 行为不变**：自动修复仅服务 **形式合规**；与 React 冲突的改法 **禁止**（见上文 P0）
- **最大化自动修复**：覆盖常见**形式**错误的 95% 以上，减少人工干预
- **安全修复**：每次修复后自动验证，修复失败则回滚，不引入新问题
- **可追溯**：每个修复操作生成完整日志，所有修改可回溯
- **迭代收敛**：3 次仍失败且涉业务 → 待收敛清单 + **建议回 convert 并对照 React 源**

## Mandatory Pre-load（强制前置加载）

> **Cursor 等价**：下文 `use_skill("…")` 与 **只 @ `react-to-vue3`** 并按 `phases/05-fix.md` 加载等价。

**⚠️ 此Skill被调用前，必须按顺序加载以下Skill。这是强制要求，不可跳过。**

执行流程：
1. **【强制】调用 `use_skill("ksp-spec")`** — 加载编码规范
2. **【强制】读取ksp-spec的规范文件** — 读取 `scripts/ksp-spec.ts`，获取 `COMPONENT_SPEC`、`NAMING_SPEC`、`CODE_STYLE_SPEC`、`STYLE_SPEC` 等结构化规范
3. **【强制】调用 `use_skill("ksp-utils")`** — 加载工具库（FileSystem/Formatter/Logger/KspValidator等）
4. **【强制】读取ksp-utils的工具文件** — 读取 `scripts/ksp-utils.ts`
5. **【强制】调用 `use_skill("ksp-verifier")`** — 加载验证引擎（修复完成后执行阶段验证）
6. **【强制】调用 `use_skill("ksp-auto-fixer")`** — 加载本修复器
7. **【按需】** 读取 `scripts/ksp-auto-fixer.ts` — 形式修复 API；业务问题由 AI 对照 React 处理（见文首 P0）

## When to Use

- 迁移流水线第四阶段（修复阶段），所有组件转换完成后需要修复常见错误
- 需要自动修复命名不规范、代码风格、导入路径、语法转换等常见问题
- 需要生成本轮未收敛问题清单，并引导后续由 AI 继续迭代
- 需要统计修复成功率并生成修复总结报告
- 在ksp-atomic-converter完成转换后、ksp-auto-assembler组装前使用

## Core Functionality

### 1. 全项目错误扫描

- 递归扫描 `src/` 下所有 `.vue` 和 `.ts` 文件
- 调用 `ksp-spec.validateCode()` 获取所有规范错误
- 调用 `KspValidator.validateKspCode()` 获取代码违规项
- 调用 `KspValidator.validateKspNaming()` 获取命名违规项
- 调用 `KspValidator.validateKspPath()` 获取路径违规项
- 调用 `KspValidator.validateSfcStructure()` 获取SFC结构违规项
- 扫描所有导入导出错误（缺失引用、循环引用、未使用导入）

### 2. 自动修复引擎

对每个错误尝试自动修复，最多重试 `maxRetries` 次（默认3次）。修复完成后自动格式化代码并重新验证。

#### 支持自动修复的常见错误

| 错误类别 | 具体问题 | 修复策略 |
|---------|---------|---------|
| 命名不规范 | 组件名非PascalCase | `KspValidator.getKspNamingFunction('component')` 自动修正 |
| 命名不规范 | 变量/函数名非camelCase | `KspValidator.getKspNamingFunction('function')` 自动修正 |
| 命名不规范 | 样式类名非kebab-case | `KspValidator.getKspNamingFunction('styleClass')` 自动修正 |
| 命名不规范 | 布尔变量无is/has前缀 | `replaceInScriptOnly` 安全替换（排除注释/字符串/模板） |
| 命名不规范 | 常量非SCREAMING_SNAKE_CASE | `replaceInScriptOnly` 安全替换 |
| 代码风格 | 缩进非2空格 | `fixCodeStyleIssueSync` 自动格式化（仅script区域） |
| 代码风格 | 使用双引号 | `replaceDoubleQuotesInScript` 安全替换（排除注释/字符串/模板属性） |
| 代码风格 | 使用分号 | `replaceInSafeZones` 安全移除（排除注释/字符串） |
| 导入路径 | 相对路径应为@/别名 | 基于文件路径自动计算@/别名路径 |
| 导入路径 | 组件导入缺少.vue扩展名 | 自动添加.vue扩展名 |
| 导入路径 | 导入顺序不规范 | `fixImportOrder` 按Vue→第三方→@/→相对排序 |
| 导入路径 | 未使用的导入 | 自动删除（精确匹配，不误删组件导入） |
| 导入路径 | 重复导入 | 自动合并同模块的多次导入 |
| 语法转换 | `import axios from 'axios'` | 替换为 `import requestAuto from '@/utils/request'` |
| 语法转换 | `axios.get/post(...)` | `replaceAxiosCalls` 括号匹配转换（支持嵌套对象参数） |
| 语法转换 | `window.alert(...)` | 替换为 `ElMessage.warning(...)` + 自动注入导入 |
| 语法转换 | `window.confirm(...)` | 替换为 `ElMessageBox.confirm(...)` + 自动注入导入 |
| SFC结构 | `className` → `class` | 模板中React风格className替换为Vue的class |
| SFC结构 | SFC部分顺序错误 | 重排为 template → script setup → style scoped |
| SFC结构 | 缺少 `lang="ts"` | 自动添加 `lang="ts"` |
| SFC结构 | 缺少 `scoped` + `lang="less"` | 自动添加 `<style scoped lang="less">` |
| Vue指令 | `v-bind:xxx` 简写 | 替换为 `:xxx` |
| Vue指令 | `v-on:xxx` 简写 | 替换为 `@xxx` |
| Vue指令 | `v-for` 缺少 `:key` | 自动添加 `:key`（支持解构和tuple语法） |
| 事件绑定 | `onClick` → `@click` | 模板中React事件替换为Vue事件绑定 |
| 事件绑定 | React事件处理函数名 | 检测并建议重命名 |
| 样式类名 | class动态绑定写法错误 | 修正为 `:class` 正确语法 |
| 样式类名 | class静态绑定非kebab-case | 同步替换style和template中的类名 |

#### 自动修复流程

```
1. 扫描文件 → 发现问题列表
2. 对每个问题：
   ├── 尝试自动修复（第1次）
   ├── 格式化代码（Formatter.formatWithKspSpec）
   ├── 重新验证（validateCode）
   ├── 如果仍有问题 → 重试（最多maxRetries次）
   └── maxRetries次仍失败 → 标记为"本轮未收敛（AI可继续处理）"
3. 生成修复结果和待收敛清单（AI可迭代）
```

### 3. 待收敛清单生成（核心功能）

对3次自动修复失败的问题，生成专门的待收敛清单报告：

- **按严重程度分级**：
  - 🔴 **阻断性问题**：导致项目无法编译或运行的问题
  - 🟡 **严重问题**：影响功能正确性或规范合规性的问题
  - 🟢 **警告问题**：代码质量或最佳实践问题

- **每个问题包含**：
  - 文件路径（相对于项目根目录）
  - 行号范围
  - 问题描述
  - 严重程度
  - AI可继续处理（是/否）
  - 建议执行方（AI / Human / Pair）
  - 下一步最小动作
  - 详细的修复建议（包含代码示例）
  - 自动修复尝试记录（为什么失败）

- **报告保存路径**：`{contextPath}/fix/manual-fix-list.md`（v2.4+；读取时回退根目录存量）

- **报告格式**：严格按照 `references/manual_fix_list_template.md` 模板生成

### 4. 修复结果统计

- 统计总问题数、已自动修复数、本轮未收敛数
- 统计 AI 可继续处理占比（AI actionable ratio）
- 计算修复成功率：`fixedIssues / totalIssues * 100%`
- 按错误类别统计修复情况
- 生成修复总结报告

## Input Parameters

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| targetPath | string | 是 | — | 目标Vue3项目根路径 |
| contextPath | string | 否 | `{targetPath}/proj-context`（省略时由脚本解析为**目标工程根**下 `proj-context`） | 工程上下文目录 |
| maxRetries | number | 否 | 3 | 每个问题最大重试次数 |

## Output

```typescript
interface FixResult {
  success: boolean
  targetPath: string
  totalIssues: number
  fixedIssues: number
  manualIssues: number
  fixSuccessRate: string
  manualFixListPath: string
  message: string
  /** v2.0: 全链路追踪ID */
  traceId: string
  /** v2.0: 操作日志 */
  logs: string[]
  /** v2.0: 按类别统计 */
  categoryBreakdown: CategorySummary[]
  /** v2.0: 缓存统计 */
  cacheStats: { hits: number; misses: number }
}
```

## Code Style Requirements（强制遵守）

> **⚠️ 修复/改写代码时必须严格遵守 ksp-spec `SKILL.md` 中「Code Generation Guardrails」（12 条硬约束 + 10 条软约束）与「⚠️ 易错点提醒」。以下为与本阶段最相关的强制核对清单；与规范原文冲突时以 ksp-spec 为准。**

1. **严格遵循Vue3 编码规范**：单引号、无分号、2空格缩进、trailingComma: 'none'
2. **使用TypeScript严格模式**，禁止使用any，所有变量和函数都有明确类型
3. **复杂结构统一用interface定义**
4. **所有文件操作统一调用ksp-utils的API**（FileSystem/Formatter模块）
5. **所有修复规则从ksp-spec获取**，禁止硬编码
6. **所有日志通过ksp-utils.logger记录**
7. **产出代码必须可直接运行**、无语法错误、无规范违规

### 硬约束 G1–G12（修复后须满足；与 ksp-spec 一致）

| 约束ID | 规则摘要 |
|--------|----------|
| **G1** | 禁止 `createRouter`；路由表为 `export default { layout, PageName, ... }` |
| **G2** | 业务代码禁止 `import axios`；使用 `@/utils/request` |
| **G3** | 禁止 `window.alert/confirm`；用 `ElMessage` / `ElMessageBox` |
| **G4** | SFC 顺序：template → script setup → style |
| **G5** | 样式必须 `scoped`（通常 `<style lang="less" scoped>`） |
| **G6** | `layout.name` 必须为 `"main"` |
| **G7** | 路由表键 PascalCase |
| **G8** | Store 模块名禁止与内置冲突（`user`/`permission`/`app`） |
| **G9** | 禁止 ESM 中 `__dirname`；用 `import.meta.url` 方案 |
| **G10** | API 接口须在 `src/api/` |
| **G11** | `main.ts`：ElementPlus → KspBasePlus → ksaComponents 顺序不可打乱 |
| **G12** | 禁止 `declare const window: any` |

### ⚠️ 易错点（写入 `manual-fix-list` / 修复说明时须对齐 ksp-spec）

1. **`apiCnfig` 而非 `apiConfig`**：与源码/规范拼写一致
2. **`ApiResponse.data`**：拦截器为 `{ code, message, data }`，勿与 `.result` 混用
3. **Pinia CDN 外置**：由 `build/cdn.ts` + `index.html` 注入，勿误改 `package.json` 策略与 ksp-spec 冲突
4. **`ksaComponents` 在 `KspBasePlus` 之后** `app.use`
5. **路由守卫**：`src/router/hooks.ts`，`import { router } from 'KspBasePlus'`，勿塞入错误入口

**软约束 W1–W10**：全文见 ksp-spec；修复时优先满足硬约束，再收敛软约束告警。

## 分析产物强制输入（P0）

修复阶段不得推翻分析阶段已约定的映射与交互。进入本阶段前须读取：

| 文件 | 用途 |
|------|------|
| `TARGET_PROJECT_CONTEXT.md` | 目标映射与 Guardrails 对齐 |
| `INTERACTION_ANALYSIS.md` | 未闭合的交互/状态机/表单项 |
| `UI_PARITY_RISKS.md` | 未闭合的视觉阻断项 |
| `migrate-task.md` | 任务级 acceptanceCriteria，避免修坏已验收项 |
| `CONVERSION_GAP_REPORT.md` / 各组件 gap（若有） | convert/ui-parity 遗留 |

## Execution Workflow（执行流程）

```
1. 参数校验与上下文加载
   ├── 校验targetPath存在且是项目根目录
   ├── 加载工程上下文（SOURCE/TARGET_PROJECT_CONTEXT.md）
   ├── 加载分析产物（INTERACTION_ANALYSIS、UI_PARITY_RISKS、migrate-task 要点）
   └── 加载ksp-spec规范

2. 全项目错误扫描
   ├── 递归扫描src/下所有.vue和.ts文件
   ├── 对每个文件调用validateKspCode() → 规范错误
   ├── 对每个文件调用validateKspNaming() → 命名错误
   ├── 对每个文件调用validateSfcStructure() → SFC结构错误
   ├── 扫描导入导出错误
   └── 汇总所有问题列表

3. 自动修复引擎执行
   ├── 按文件分组问题
   ├── 对每个文件的每个问题：
   │   ├── 判断是否可自动修复
   │   ├── 可修复 → 执行修复 → 格式化 → 重新验证
   │   ├── 验证通过 → 标记为"已修复"
   │   ├── 验证未通过 → 重试（最多maxRetries次）
   │   └── maxRetries次仍失败 → 标记为"本轮未收敛（AI可继续处理）"
   ├── 记录修复日志
   └── 汇总修复结果

4. 待收敛清单生成
   ├── 收集所有"本轮未收敛"的问题
   ├── 按严重程度分级
   ├── 计算 AI 可继续处理占比并标注建议执行方
   ├── 生成每个问题的详细修复建议
   ├── 按模板格式生成报告
   ├── 保存到contextPath/manual-fix-list.md
   └── 如果存在阻断性问题 → 先请求人工确认业务方向，再由 AI 继续迭代

5. 修复结果统计
   ├── 统计总问题数、已修复数、本轮未收敛数
   ├── 计算修复成功率
   ├── 计算 AI 可继续处理比例
   ├── 按错误类别统计
   └── 生成修复总结报告

6. 阶段验证（由外部编排调用）
   └── verifyStageWithHumanGate('修复') → 输出报告 → 暂停等待人工确认
```

## API

此Skill通过 `scripts/ksp-auto-fixer.ts` 提供以下API：

### 核心入口
```typescript
// 执行全项目自动修复
autoFixProject(targetPath: string, contextPath?: string, maxRetries?: number): Promise<FixResult>
```

### 错误扫描
```typescript
// 扫描全项目错误
scanAllErrors(targetPath: string): Promise<ScanResult>
// 扫描单文件错误
scanFileErrors(filePath: string, targetPath: string): FileIssue[]
// 扫描导入错误
scanImportErrors(targetPath: string): ImportIssue[]
```

### 自动修复
```typescript
// 自动修复单文件的指定问题
fixFileIssues(filePath: string, issues: FileIssue[], maxRetries?: number): Promise<FileFixResult>
// 自动修复命名问题（支持布尔变量前缀、常量SCREAMING_SNAKE_CASE）
fixNamingIssue(code: string, issue: FileIssue): FixAttemptResult
// 自动修复代码风格问题（安全替换双引号/分号，仅操作script区域）
fixCodeStyleIssue(code: string, filePath: string): Promise<FixAttemptResult>
// 自动修复导入问题（相对路径→@/别名、缺少.vue、重复、排序、未使用）
fixImportIssue(code: string, issue: FileIssue): FixAttemptResult
// 自动修复语法转换问题（axios替换支持嵌套对象参数）
fixSyntaxIssue(code: string, issue: FileIssue): FixAttemptResult
// 自动修复SFC结构问题（含className→class替换）
fixSfcStructureIssue(code: string, issue: FileIssue): FixAttemptResult
// 自动修复Vue指令问题（v-for :key支持解构和tuple语法）
fixDirectiveIssue(code: string, issue: FileIssue): FixAttemptResult
// 自动修复事件绑定问题（React→Vue事件映射）
fixEventBindingIssue(code: string, issue: FileIssue): FixAttemptResult
```

### 待收敛清单（AI可迭代）
```typescript
// 生成待收敛清单（兼容历史文件名 manual-fix-list.md）
generateManualFixList(manualIssues: ManualIssue[], contextPath: string): Promise<string>
// 按严重程度分级
classifyBySeverity(issues: FileIssue[]): ClassifiedIssues
// 生成单个问题的修复建议
generateFixSuggestion(issue: FileIssue): FixSuggestion
```

### 修复统计
```typescript
// 生成修复总结报告
generateFixSummary(result: FixResult): string
// 按类别统计
summarizeByCategory(issues: FileIssue[]): CategorySummary[]
```

### 类型定义
```typescript
interface FixResult {
  success: boolean
  targetPath: string
  totalIssues: number
  fixedIssues: number
  manualIssues: number
  fixSuccessRate: string
  manualFixListPath: string
  message: string
  /** v2.0: 全链路追踪ID */
  traceId: string
  /** v2.0: 操作日志 */
  logs: string[]
  /** v2.0: 按类别统计 */
  categoryBreakdown: CategorySummary[]
  /** v2.0: 缓存统计 */
  cacheStats: { hits: number; misses: number }
}

interface ScanResult {
  success: boolean
  totalFiles: number
  totalIssues: number
  fileIssues: FileIssueMap
  message: string
}

interface FileIssue {
  filePath: string
  lineNumber: number
  columnNumber: number
  category: IssueCategory
  severity: IssueSeverity
  description: string
  ruleId: string
  autoFixable: boolean
  fixSuggestion: string | null
}

type IssueCategory =
  | 'naming'        // 命名不规范
  | 'codeStyle'     // 代码风格
  | 'import'        // 导入路径
  | 'syntax'        // 语法转换
  | 'sfcStructure'  // SFC结构
  | 'directive'     // Vue指令
  | 'eventBinding'   // 事件绑定
  | 'styleClass'    // 样式类名
  | 'type'          // 类型错误
  | 'other'         // 其他

type IssueSeverity = 'blocker' | 'critical' | 'warning'

interface FileIssueMap {
  [filePath: string]: FileIssue[]
}

interface FileFixResult {
  filePath: string
  totalIssues: number
  fixedIssues: number
  manualIssues: number
  fixAttempts: FixAttempt[]
}

interface FixAttempt {
  issue: FileIssue
  attemptCount: number
  success: boolean
  fixApplied: string | null
  failureReason: string | null
}

interface FixAttemptResult {
  success: boolean
  fixedCode: string | null
  fixDescription: string | null
  failureReason: string | null
}

interface ManualIssue {
  filePath: string
  lineNumber: number
  category: IssueCategory
  severity: IssueSeverity
  description: string
  fixSuggestion: FixSuggestion
  failedAttempts: FixAttempt[]
}

interface FixSuggestion {
  title: string
  description: string
  beforeCode: string
  afterCode: string
  steps: string[]
}

interface ClassifiedIssues {
  blockers: ManualIssue[]
  criticals: ManualIssue[]
  warnings: ManualIssue[]
}

interface ImportIssue {
  filePath: string
  importPath: string
  issueType: 'missing' | 'unused' | 'duplicate' | 'wrong-path' | 'wrong-order'
  description: string
}

interface CategorySummary {
  category: IssueCategory
  total: number
  fixed: number
  manual: number
  fixRate: string
}
```

## Resources

### scripts/
- `ksp-auto-fixer.ts` - 完整的TypeScript修复引擎实现，包含：错误扫描、自动修复引擎、待收敛清单生成（AI可迭代）、修复统计。智能体在执行修复任务时应读取此文件获取实现细节。

### references/
- `fix_rules.md` - 完整的自动修复规则定义，包含每类错误的检测方法、修复策略、边界条件、修复优先级
- `manual_fix_list_template.md` - 待收敛清单（AI可迭代）报告模板定义（文件名为兼容历史保留）

## Integration with Other Skills

### 依赖链

```
ksp-spec（规范源）──→ ksp-utils（工具库）──→ ksp-verifier（验证引擎）──→ ksp-auto-fixer（修复器）
```

- **ksp-spec**：唯一规范来源，验证规则从`validateCode()`获取，命名规范从`getSpecModule('naming')`获取，修复模板从各规范模块获取
- **ksp-utils**：工具库，使用`FileSystem.readFile()`读取文件、`FileSystem.writeFileSafe()`写入文件、`Formatter.formatWithKspSpec()`格式化代码、`KspValidator`各验证函数扫描问题
- **ksp-verifier**：验证引擎，修复完成后调用`verifyStageWithHumanGate('修复')`执行阶段验证

### 前置条件

此Skill执行前，必须确保：
1. `ksp-project-initializer` 已完成初始化阶段
2. `ksp-intelligent-analyzer` 已完成分析阶段
3. `ksp-atomic-converter` 已完成所有组件转换
4. 转换阶段的验证报告已通过人工确认

### 后续步骤

此Skill完成后：
1. 如果存在阻断性问题 → 输出待收敛清单 → **先确认业务方向，再由 AI 继续迭代**
2. 如果无阻断性问题 → 调用ksp-verifier执行修复阶段验证（`verifyStageWithHumanGate('修复')`）
3. 人工确认通过后，可进入组装阶段

### 强制使用模式

1. **【强制】** `use_skill("ksp-spec")` → 读取规范文件
2. **【强制】** `use_skill("ksp-utils")` → 读取工具库文件
3. **【强制】** `use_skill("ksp-verifier")` → 读取验证引擎文件
4. **【强制】** `use_skill("ksp-auto-fixer")` → 读取修复器文件
5. 调用 `autoFixProject(targetPath, contextPath, maxRetries)` 执行自动修复
6. 如果存在阻断性问题 → 展示待收敛清单并请求业务确认 → **确认后继续由 AI 迭代处理**
7. **【强制】** 修复完成后，调用 `verifyStageWithHumanGate('修复')` → 输出验证报告 → **暂停等待人工确认**
8. 人工确认通过后，修复阶段完成，可进入组装阶段
