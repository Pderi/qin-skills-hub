# Analyze 分册库

> v2.1 合并分册。原独立文件路径见各节标题。

---

## [README.md]

# Analyze 阶段稳定产出工作流（v3.8）

> **P0**：[`analyze_execution_constraints.md`](analyze_execution_constraints.md) — **禁止偷懒**；文件存在≠完成。  
> 五阶段顺序不可跳；放行见 [`analyze_quality_gate.md`](analyze_quality_gate.md)。

---

## 阶段 A：脚本全量落盘（不可跳过）

```bash
# 在 {targetPath} 下执行（示例）
npx tsx scripts/run-analyze-once.mts
# 或：import { analyzeProject } from '.../ksp-intelligent-analyzer.ts'
```

**产出（脚本自动生成，禁止删除后只写摘要）**：

| 文件 | 角色 |
|------|------|
| `migrate-task.md` | **全量扫描稿**（通常 60–80+ task，含 ui/*） |
| `SOURCE_*` / `TARGET_*` | 双上下文 + 长映射表 |
| `INTERACTION_ANALYSIS.md` | §2 逐页表（可能含噪声/空表） |
| `UI_PARITY_*.md` | 逐页 token 初稿（**须阶段 B+C 覆盖**） |
| `migration-plan.json` | 结构化镜像 |
| `analyze-artifact-manifest.json` | 行数基线（门禁用） |
| `README.md` | 双册任务说明 |

**阶段 A 出口**：读取 `analyze-artifact-manifest.json`，确认各文件 `lineCount` ≥ 最低行数。

**阶段 A 后禁止**：直接用脚本 UI 表作为终稿进阶段 D（**LAZY-7**）。

**全阶段禁止（v3.8）**：见 `analyze_execution_constraints.md` LAZY-1～10；尤其不得在未达行数底线时宣称 analyze 完成。

---

## 阶段 B：源码精读（P0 · 核心，不可压缩）

> **权威规程**：[`stage_b_source_reading.md`](stage_b_source_reading.md)

### B.0 初始化台账

1. 创建 `proj-context/analyze/PAGE_READING_LEDGER.md`（[`page_reading_ledger_template.md`](page_reading_ledger_template.md)）  
2. 创建目录 `proj-context/analyze/page-notes/`  
3. 先完成 **全局 theme** → `page-notes/_GLOBAL_THEME.md` + 台账 `_GLOBAL_THEME` = done  

### B.1 逐页精读（每个业务页 + Layout）

对 **阅读闭包**（入口 + 全部 `*Section`/`*Modal`/`*Chart`/…）执行 **六步 B1～B6**，写入 `page-notes/{PageKey}.md`（[`page_reading_notes_template.md`](page_reading_notes_template.md)）。

| 必读 | 说明 |
|------|------|
| 页面入口 + 子文件 | 禁止只读 `*Page.tsx` |
| `Layout.tsx` | 菜单、SNP（一级 base / 二级 sm）、侧栏色 |
| `routes.tsx` | path 与菜单一致 |

### B.2 阶段 B 出口（硬门禁）

| 检查 | 要求 |
|------|------|
| `PAGE_READING_LEDGER` | 无 `pending`（`skip` 须理由） |
| 每页 `page-notes` | 含 §4 排版 ≥底线、§5 间距 ≥底线、§6 关键框体 |
| `_GLOBAL_THEME` | 已填 `--font-sans` 等，非空表 |

**未完成 B → 禁止阶段 C。**

---

## 阶段 C：审定增补（只增不删）

按 [`augment_blocks.md`](augment_blocks.md) **插入**；**先 UI 合并，再任务矩阵**。

| 顺序 | 动作 | 产出 |
|:----:|------|------|
| **C0** | 按 [`templates.md`](templates.md) **内联**合并 `page-notes` → 主文件 | `UI_PARITY_BASELINE.md`（[`ui_baseline.md`](ui_baseline.md) v3.7；high 页节 **≥80** 行） |
| **C0b** | 同步 L3/L4 引用行 | `UI_PARITY_TASKS.md`、`UI_PARITY_RISKS.md` |
| **C0c** | 按 [`interaction_analysis_page_template.md`](interaction_analysis_page_template.md) 合并 §3 → 业务页 §2.x | `INTERACTION_ANALYSIS.md`（[`interaction_analysis_merge.md`](interaction_analysis_merge.md)；**与 C0 并列必做**） |
| 1 | 编写 `KSP_PATH_MATRIX.md` | 审定列 + 路由键 + Section 组件行 |
| 2 | 编写 `migrate-task-approved.md` | **30± 条**；含 **T-FOUNDATION-STYLE（P2-layout）** |
| 3 | 插入 `SOURCE` §1.1/1.2 | 壳拓扑 + 菜单表 |
| 4 | 插入 `TARGET` §4.1/6.1 | 路由键 + 代码示例 |
| 5 | 插入 `INTERACTION` §1.3/1.4 + 更新 §2.x | 弹窗总表 + 阶段 B §3 |
| 6 | `migrate-task.md` **文首**链 approved | 保留全量正文 |

**阶段 C 禁止**：

- 删除 `migrate-task.md` 全量 task 块  
- 删除 `UI_PARITY_BASELINE` 全文后不足 1000 行（仅 **按页替换** 脚本「未检测到」块，并 **扩写** 十节）  
- high 页 C0 仅写摘要或「详见 page-notes」（BL-1）  
- 用短 INTERACTION **覆盖** §2.x 九维表  
- 全局样式 **仅** assemble、无 P2-layout foundation task  

---

## 阶段 D：质量门禁

执行 [`analyze_quality_gate.md`](analyze_quality_gate.md)：

1. **阶段 B 台账** 全 done  
2. manifest 行数 ≥90%  
3. 双册任务 + 矩阵 + **UI Parity 像素底线** + **T-FOUNDATION-STYLE**  
4. `validation-report-analyze.md` 自检全 ✅  

**任一项失败 → 回到 B 或 C，不得请用户确认。**  
**阶段 D 必须填写** `validation-report` 内 **「禁止偷懒度量」表**（execution_constraints §6），无实测行数 = 未跑 D。

---

## 阶段 E：验证与人工门禁

1. `verifyStageWithHumanGate('分析')`（可选 spec 校验）  
2. 展示 `validation-report-analyze.md` + `PAGE_READING_LEDGER` 摘要  
3. 总控 **门禁回复模板**（@ `react-to-vue3`）  
4. 用户确认后，convert 读 **`migrate-task-approved.md`** + 矩阵 + **UI_PARITY_BASELINE** 对应页  

---

## 与 convert / ui-parity 的接口

| 下游阶段 | analyze 必读产物 |
|----------|------------------|
| **3 convert** | `migrate-task-approved`、`KSP_PATH_MATRIX`、`INTERACTION` §1.4+§2.x、`UI_PARITY_BASELINE`（页+全局）、**T-FOUNDATION-STYLE** |
| **4 ui-parity** | `UI_PARITY_TASKS/RISKS`、BASELINE 关键框体列 → L4「React 真值」 |

| convert 不依赖 | 说明 |
|----------------|------|
| 脚本「未检测到」行 | 须已被 B+C 替换 |
| `migrate-task.md` ui/* 碎 task | 仅检索 |

---

## [analysis_spec.md]

# Intelligent Analyzer - 分析规格说明

> 版本: 3.3.0 | 依赖: ksp-spec, ksp-utils, ksp-verifier | 分类: Analysis

本文档提供 `ksp-intelligent-analyzer` **脚本层**识别策略（正则、扫描、评分）。  
**产出文档写什么、写多细、如何闭合**：以 [`README.md`](README.md) 为准（智能体精修必读）。

**v3.3 产出质量（AI 精修）**：
- 脚本 `analyzeProject()` 仅保证文件存在与粗粒度字段；**可交付契约**须智能体按 `README.md` 补全菜单表、弹窗清单、可勾选验收条、九维交互、UI 量化表
- `validation-report-analyze.md` 须含文档质量自检表

**v3.0 交互逻辑深度分析**：
- 新增8大交互维度深度分析：事件处理器链、数据流追踪、条件渲染逻辑、UI状态机、副作用详情、表单交互、组件通信图、导航交互、动画/过渡检测
- 新增交互复杂度评分（0-100）和关键交互路径提取
- 新增报告：`INTERACTION_ANALYSIS.md`（全局概览 + 逐页面9维度详细分析 + 迁移映射规则表）
- 每个页面生成完整的交互逻辑画像，确保转换阶段可以精确还原交互行为

**v2.2视觉一致性增强**：
- 新增 UI Parity 前置分析：在阶段2提取页面视觉基线，避免阶段5出现大量占位页
- 新增报告：`UI_PARITY_BASELINE.md`、`UI_PARITY_TASKS.md`、`UI_PARITY_RISKS.md`
- 新增任务分层：L1功能对齐 / L2结构对齐 / L3视觉对齐 / L4像素微调

**v2.0企业级增强**：
- Cache模块（LRU+TTL）：增量扫描，只扫描变更的文件
- Progress模块（ETA+进度条）：实时展示分析进度
- 重复代码检测：基于Jaccard系数的相似度分析
- 双工程上下文：SOURCE + TARGET 项目上下文自动生成
- 完整依赖提取：含React→Vue3等价物映射表
- 样式方案识别：CSS-in-JS/CSS Modules/Less/Sass
- 路由配置深度识别：支持React Router v5/v6及配置式路由
- 任务依赖分析：拓扑排序生成最优执行顺序
- 风险评估报告：自动生成RISK_ASSESSMENT.md
- 全链路分析日志：AnalyzeLog记录每个阶段

---

## 1. 源项目扫描规格

### 1.1 文件扫描策略

**扫描范围**：递归扫描源项目根目录下所有文件

**文件类型分类**：

| 类型 | 扩展名 | 说明 |
|------|--------|------|
| JSX文件 | .jsx | React JavaScript组件 |
| TSX文件 | .tsx | React TypeScript组件 |
| TS文件 | .ts | TypeScript逻辑文件 |
| 样式文件 | .css, .less, .scss, .sass | 样式定义文件 |
| 配置文件 | .json, .js, .cjs, .mjs | 项目配置文件 |

**排除规则（默认）**：

```
node_modules/
dist/
build/
.git/
.hg/
.svn/
coverage/
.next/
.nuxt/
.cache/
tmp/
temp/
```

### 1.2 技术栈识别策略

**React版本识别**：
- 读取 `package.json` → `dependencies.react` 或 `devDependencies.react`
- 正则匹配版本号：`/^(\^|~)?(\d+\.\d+\.\d+)/`

**TypeScript识别**：
- 检查 `tsconfig.json` 是否存在
- 检查 `package.json` → `devDependencies.typescript` 是否存在
- 检查 `.tsx` 文件是否存在

**状态管理方案识别**：

| 状态管理 | 识别条件 | 优先级 |
|----------|----------|--------|
| Redux | `dependencies.redux` 或 `dependencies.@reduxjs/toolkit` 存在 | 高 |
| Zustand | `dependencies.zustand` 存在 | 高 |
| MobX | `dependencies.mobx` 存在 | 高 |
| useContext | 源码中存在 `useContext` 调用且无上述库 | 中 |
| useState | 仅使用 `useState`/`useReducer` | 低 |

**UI库识别**：

| UI库 | 识别条件 |
|------|----------|
| Ant Design | `dependencies.antd` 或 `dependencies.@ant-design` |
| Material-UI | `dependencies.@mui/material` 或 `dependencies.@material-ui/core` |
| Element Plus | `dependencies.element-plus`（已迁移） |
| Chakra UI | `dependencies.@chakra-ui/react` |
| 自定义 | 无已知UI库依赖 |

**构建工具识别**：

| 构建工具 | 识别条件 |
|----------|----------|
| Webpack | `dependencies.webpack` 或 `devDependencies.webpack` 或存在 `webpack.config.*` |
| Vite | `dependencies.vite` 或 `devDependencies.vite` 或存在 `vite.config.*` |
| CRA | `dependencies.react-scripts` 存在 |
| Next.js | `dependencies.next` 存在 |

---

## 2. 架构元素识别规格

### 2.1 页面组件识别

**判定标准**（满足任一即可判定为页面组件）：

1. **路由映射识别**：
   - 扫描路由配置文件，提取所有被 `Route` 组件的 `component` 属性引用的组件
   - 正则匹配：`component[=:]\s*['"]?(\w+)['"]?` 或 `element[=:]\s*<(\w+)`
   - 路由配置文件特征：文件包含 `react-router` 导入 或 `Route` 组件使用

2. **目录约定识别**：
   - 位于 `src/pages/` 目录下的组件
   - 位于 `src/views/` 目录下的组件
   - 位于 `src/screens/` 目录下的组件

3. **文件命名约定识别**：
   - 文件名为 `index.jsx`、`index.tsx` 且位于页面候选目录下

### 2.2 公共组件识别

**判定标准**（满足任一即可）：

1. 位于 `src/components/` 或 `src/shared/` 或 `src/common/` 目录下
2. 被两个及以上其他组件引用（通过import分析）

**识别方法**：
- 正则匹配所有import语句：`import\s+(?:\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]`
- 构建引用关系图，统计每个组件被引用次数

### 2.3 业务组件识别

**判定标准**：
- 不属于页面组件，也不属于公共组件
- 被至少一个其他组件引用
- 通常位于页面同级目录或特定业务目录下

### 2.4 API调用识别

**识别策略**：

| API模式 | 正则匹配 | 说明 |
|---------|----------|------|
| fetch | `fetch\s*\(\s*['"]([^'"]+)['"]` | 原生fetch调用 |
| axios | `axios\.\w+\s*\(\s*['"]([^'"]+)['"]` | axios调用 |
| request | `request\s*\(\s*\{[^}]*url\s*:\s*['"]([^'"]+)['"]` | 自定义request封装 |
| api文件 | `src/api/` 目录下的文件 | API定义文件 |

**HTTP方法识别**：

| 方法 | 正则匹配 |
|------|----------|
| GET | `(?:get|GET)\s*\(` 或 `method\s*:\s*['"]GET['"]` |
| POST | `(?:post|POST)\s*\(` 或 `method\s*:\s*['"]POST['"]` |
| PUT | `(?:put|PUT)\s*\(` 或 `method\s*:\s*['"]PUT['"]` |
| DELETE | `(?:delete|DELETE)\s*\(` 或 `method\s*:\s*['"]DELETE['"]` |
| PATCH | `(?:patch|PATCH)\s*\(` 或 `method\s*:\s*['"]PATCH['"]` |

### 2.5 路由配置识别

**React Router v5**：
```typescript
// 识别模式
/<Route\s+path=['"]([^'"]+)['"]\s+(?:component|render)=\s*\{?(\w+)/
/<Switch>[\s\S]*?<Route/g
```

**React Router v6**：
```typescript
// 识别模式
/<Route\s+path=['"]([^'"]+)['"]\s+element=\s*\{?<(\w+)/
/createBrowserRouter|useRoutes/g
```

**路由配置对象**：
```typescript
// 识别模式
/path\s*:\s*['"]([^'"]+)['"]/g
/component\s*:\s*(\w+)/g
```

### 2.6 状态管理识别

| 状态类型 | 正则匹配 | 识别说明 |
|----------|----------|----------|
| useState | `useState\s*[<(]` | 组件内本地状态 |
| useReducer | `useReducer\s*[<(]` | 组件内复杂状态 |
| useContext | `useContext\s*[<(]` | 跨组件状态 |
| Redux connect | `connect\s*\(` | HOC连接Redux |
| Redux hooks | `useSelector|useDispatch` | Redux hooks |
| Zustand | `create\s*[<(]|useStore` | Zustand store |
| MobX | `observable|action|computed|makeObservable` | MobX响应式 |

### 2.7 样式方案识别

| 样式方案 | 正则匹配 | 识别说明 |
|----------|----------|----------|
| CSS Modules | `import\s+styles\s+from\s+['"].+\.module\.css['"]` | .module.css文件 |
| CSS Modules (Sass) | `import\s+styles\s+from\s+['"].+\.module\.(scss|sass)['"]` | .module.scss文件 |
| CSS-in-JS (styled) | `styled\.|styled\(|css\s*` | styled-components/emotion |
| CSS-in-JS (inline) | `style=\s*\{|style=\s*\{` | 内联样式 |
| Less | `import\s+['"].+\.less['"]` 或 `.less` 文件 | Less预处理器 |
| Sass | `import\s+['"].+\.scss['"]` 或 `.scss` 文件 | Sass预处理器 |
| 全局CSS | `import\s+['"].+\.css['"]` | 全局样式 |

---

## 3. 双工程上下文模板定义

### 3.1 SOURCE_PROJECT_CONTEXT.md 模板

```markdown
# 源项目架构上下文

> 生成时间：{timestamp} | 分析工具：ksp-intelligent-analyzer v1.0.0

## 1. 项目概述

- **项目名称**：{projectName}
- **项目路径**：{sourcePath}
- **技术栈**：React {reactVersion} + TypeScript {tsVersion}
- **UI库**：{uiLibrary}
- **状态管理**：{stateManagement}
- **构建工具**：{buildTool}
- **项目规模**：{totalFiles}个源码文件，{totalLines}行代码

## 2. 目录结构

{directoryTree}

## 3. 技术栈详情

### 3.1 框架版本
| 技术 | 版本 | 说明 |
|------|------|------|
| React | {reactVersion} | 核心框架 |
| React DOM | {reactDomVersion} | DOM渲染 |
| React Router | {routerVersion} | 路由管理 |
| TypeScript | {tsVersion} | 类型系统 |

### 3.2 第三方依赖
| 依赖 | 版本 | 用途 | Vue3等价物 |
|------|------|------|-----------|
| {dep} | {version} | {usage} | {vueEquiv} |

## 4. 页面列表（{pagesCount}个）

| # | 页面名 | 文件路径 | 路由路径 | 路由参数 | 子路由 | 行数 |
|---|--------|---------|---------|---------|--------|------|
| {idx} | {name} | {filePath} | {routePath} | {params} | {hasSub} | {lines} |

## 5. 组件列表（{componentsCount}个）

### 5.1 公共组件（{commonCount}个）
| # | 组件名 | 文件路径 | 引用数 | Props数 | 行数 |
|---|--------|---------|--------|---------|------|
| {idx} | {name} | {filePath} | {refCount} | {propsCount} | {lines} |

### 5.2 业务组件（{businessCount}个）
| # | 组件名 | 文件路径 | 引用数 | Props数 | 行数 |
|---|--------|---------|--------|---------|------|
| {idx} | {name} | {filePath} | {refCount} | {propsCount} | {lines} |

## 6. API列表（{apisCount}个）

| # | API名 | 文件路径 | 方法 | URL | 参数 | 调用者 |
|---|-------|---------|------|-----|------|--------|
| {idx} | {name} | {filePath} | {method} | {url} | {params} | {callers} |

## 7. 路由列表（{routesCount}个）

| # | 路由路径 | 组件名 | 文件路径 | 参数 | 嵌套 | 懒加载 |
|---|---------|--------|---------|------|------|--------|
| {idx} | {path} | {component} | {filePath} | {params} | {nested} | {isLazy} |

## 8. 状态管理列表（{statesCount}个）

| # | 类型 | 文件路径 | 名称 | 作用域 | 使用次数 |
|---|------|---------|------|--------|---------|
| {idx} | {type} | {filePath} | {name} | {scope} | {usageCount} |

## 9. 样式方案列表（{stylesCount}个）

| # | 类型 | 文件路径 | 全局 | 预处理器 |
|---|------|---------|------|---------|
| {idx} | {type} | {filePath} | {isGlobal} | {preprocessor} |
```

### 3.2 TARGET_PROJECT_CONTEXT.md 模板

```markdown
# 目标项目架构上下文（编码规范）

> 生成时间：{timestamp} | 基于规范：ksp-spec v1.0.0

## 1. 项目概述

- **项目名称**：{projectName}
- **项目路径**：{targetPath}
- **技术栈**：Vue 3.4 + TypeScript 5.5 + Vite 5.4（标准）
- **UI库**：Element Plus 2.7（标准）
- **状态管理**：Pinia 2.1（标准）
- **构建工具**：Vite 5.4（标准）
- **样式方案**：Less + Scoped（标准）

## 2. 标准目录结构

{kspDirectoryTree}

## 3. 技术栈详情（源自ksp-spec）

### 3.1 必须使用的框架/库
| 技术 | 版本 | 说明 |
|------|------|------|
| Vue | ^3.4.0 | 核心框架 |
| Vue Router | ^4.3.0 | 路由管理 |
| Pinia | ^2.1.0 | 状态管理 |
| Element Plus | ^2.7.0 | UI组件库 |
| Axios | ^1.7.0 | HTTP请求 |
| Day.js | ^1.11.0 | 日期处理 |

### 3.2 编码规范
| 规范项 | 规则 |
|--------|------|
| 引号 | 单引号 |
| 分号 | 不使用 |
| 缩进 | 2空格 |
| 尾随逗号 | none |
| SFC顺序 | template → script setup → style scoped |
| 样式 | scoped + lang="less" |
| 脚本 | lang="ts" |
| 命名-组件 | PascalCase |
| 命名-函数 | camelCase |
| 命名-样式类 | kebab-case |
| 命名-常量 | SCREAMING_SNAKE_CASE |
| 命名-布尔 | is/has/should前缀 |

## 4. 页面映射表（React → Vue3）

| # | React页面 | React文件 | Vue3页面 | Vue3文件 | 迁移策略 |
|---|----------|----------|---------|---------|---------|
| {idx} | {reactName} | {reactFile} | {vueName} | {vueFile} | {strategy} |

## 5. 组件映射表（React → Vue3）

| # | React组件 | React文件 | Vue3组件 | Vue3文件 | 迁移策略 |
|---|----------|----------|---------|---------|---------|
| {idx} | {reactName} | {reactFile} | {vueName} | {vueFile} | {strategy} |

## 6. API映射表（React → Vue3）

| # | React API | React文件 | Vue3 API | Vue3文件 | 迁移策略 |
|---|----------|----------|---------|---------|---------|
| {idx} | {reactName} | {reactFile} | {vueName} | {vueFile} | {strategy} |

## 7. 路由映射表（React Router → 路由表）

| # | React路由 | React配置 | 路由键 | 目标配置 | 迁移策略 |
|---|---------|---------|---------|--------|---------|
| {idx} | {reactRoute} | {reactConfig} | {kspKey} | {kspConfig} | {strategy} |

## 8. 状态管理映射表（React → Pinia）

| # | React状态 | 类型 | Pinia Store | 迁移策略 |
|---|---------|------|------------|---------|
| {idx} | {reactState} | {type} | {piniaStore} | {strategy} |

## 9. 样式映射表（React → 目标样式）

| # | React样式 | 类型 | 目标样式 | 迁移策略 |
|---|---------|------|--------|---------|
| {idx} | {reactStyle} | {type} | {kspStyle} | {strategy} |

## 10. 迁移注意事项

{migrationNotes}
```

---

## 4. 迁移任务拆分规则

> **阶段 3 消费**：`migrate-task.md` 须满足 `references/orchestrator/convert_batch_workflow.md` §7 字段契约（`id`、`type`、`dependencies` 等），供步骤 1 自动生成 `CONVERT_BATCH_PLAN.md`。

### 4.1 任务粒度

- **组件级粒度**：每个React组件文件对应一个迁移任务
- **辅助任务**：API文件、路由配置、Store模块、全局样式各作为一个独立任务

### 4.2 优先级分配规则

| 优先级 | 条件 | 说明 |
|--------|------|------|
| high | 页面组件、被3个以上组件引用的公共组件、路由配置 | 必须优先完成 |
| medium | 业务组件、被1-2个组件引用的公共组件、API文件 | 正常顺序完成 |
| low | 独立组件、全局样式、工具函数 | 可最后完成 |

### 4.3 依赖关系分析

**依赖类型**：
1. **导入依赖**：A组件import B组件 → B必须在A之前转换
2. **路由依赖**：路由配置引用页面组件 → 页面组件必须先于路由配置转换
3. **状态依赖**：组件使用Redux/Pinia store → Store必须先于组件转换

**拓扑排序规则**：
1. 构建依赖图（有向无环图）
2. 入度为0的节点优先执行
3. 同层级内按优先级排序
4. 检测循环依赖，标记为高风险

### 4.4 时间估算规则

| 组件复杂度 | 行数范围 | 预估时间 |
|-----------|---------|---------|
| 简单 | < 100行 | 15分钟 |
| 中等 | 100-300行 | 30分钟 |
| 复杂 | 300-500行 | 60分钟 |
| 高复杂 | > 500行 | 90分钟 |
| 高风险附加 | 含HOC/自定义Hook/复杂状态 | +30分钟 |

---

## 5. 风险评估规则

### 5.1 高风险标记条件

**满足任一条件即标记为高风险**：

| 风险项 | 判定条件 | 风险说明 |
|--------|----------|----------|
| 复杂业务逻辑 | 行数>300 或 嵌套层级>5 | 转换易出错，需人工重点审查 |
| 高阶组件 | 使用HOC（withXxx、connect等） | 需改为Composable，模式差异大 |
| renderProps | 使用renderProps模式 | 需改为slot或Composable |
| forwardRef | 使用forwardRef | 需改为defineExpose + ref |
| 自定义Hook | 文件包含useXxx函数 | 需改为Composable，逻辑结构差异大 |
| 第三方库特殊用法 | 使用非标准API | 可能无直接等价物，需自定义实现 |
| Redux中间件 | 使用redux-saga/thunk/observable | 需重构为Pinia action |
| Context嵌套 | 多层Context嵌套 | 需合并为Pinia Store |
| CSS-in-JS | styled-components/emotion | 需改为scoped Less |
| 动态路由 | 运行时动态添加路由 | 路由表为静态定义，需调整架构 |

### 5.2 整体风险等级

| 等级 | 条件 | 建议 |
|------|------|------|
| high | 高风险组件数 > 总组件数30% | 建议先做POC验证 |
| medium | 高风险组件数 10%-30% | 正常迁移，高风险组件需人工审查 |
| low | 高风险组件数 < 10% | 可自动迁移，少量人工审查 |

### 5.3 风险建议模板

```
⚠️ 高风险组件：{componentName}
  文件：{filePath}
  风险项：{riskItems}
  建议：{recommendation}
  预计额外耗时：{extraMinutes}分钟
```

---

## 6. UI Parity 分析规格（v2.3：可量化排版/间距）

### 6.1 页面视觉基线提取（必选维度）

每个页面须产出 **结构化可量化表**（写入 `UI_PARITY_BASELINE.md`），不得仅一行「设计Token: 待补充」。

| 维度 | 提取策略 | 输出 |
|------|----------|------|
| 布局骨架 | grid/flex/sidebar/card/table 关键词 | `layoutPattern[]` |
| 图表类型 | svg/chart/line/pie/bar | `chartTypes[]` |
| 交互热点 | click/state/router 等 | `interactionHotspots[]` |
| **排版** | Tailwind `text-*` `font-*` `leading-*` `tracking-*`；inline `fontSize`/`fontWeight`/`lineHeight` | **排版表**（token、次数、参考 px） |
| **间距** | Tailwind `p-*` `m-*` `gap-*` `space-*`；inline `padding`/`margin`/`gap` | **间距表** |
| **尺寸** | Tailwind `w-*` `h-*` `min-*` `max-*`；inline width/height | **尺寸表** |
| 颜色/圆角/阴影 | hex、gradient、`rounded-*`、`shadow-*`、CSS 属性 | 分表列出 |
| 对齐目标 | Dashboard/高复杂页 → high | `parityLevelTarget` |

**全局样式**（项目级，非单页）：

- 扫描 `src/index.css`、`App.css`、`theme.css`、`assets/**/*.css` 等  
- 提取 `--*` CSS 变量、`font-size`/`line-height`、`padding`/`margin`/`gap` 规则  
- 写入 BASELINE 的「全局样式入口」三节

**Tailwind 参考 px（hint 列，非强制）**：

| class | 约 px |
|-------|-------|
| text-sm | 14px |
| text-base | 16px |
| text-2xl | 24px |
| p-4 | 16px |
| gap-6 | 24px |

`text-[14px]`、`p-[20px]` 等任意值 class 须原样记录。

### 6.2 UI 报告模板要求

#### UI_PARITY_BASELINE.md（必选章节 · v3.7）

> **版式以** [`templates.md`](templates.md) **为准**；语义节点表为主，脚本 AST 频次仅可作 §B.10 附录。

1. Part A 全局（≥60 行，字栈完整内联）  
2. Part B 逐页十节：结构栈、语义排版、SPP 间距、尺寸/LCP、语义色、框体 id、图表/MOP、弹窗/Tab、勾连表  
3. high 页节 **≥80 行**；禁止「详见 page-notes」作为唯一排版/间距  

**语义排版表头**：`| 节点/区块 | React 证据 | 继承? | font-size | line-height | font-weight | 字栈 | 源:行号 |`  

**可选附录表头**（AST）：`| Token / 值 | 类别 | 出现次数 | 参考 px/备注 | 示例来源 |`

#### UI_PARITY_TASKS.md

- L3 须引用 BASELINE 中 **具体** `text-*` / `p-*` / `gap-*` 或 px，禁止「对齐设计Token（待补充）」  
- L4 关键框体 + 截图

#### UI_PARITY_RISKS.md

- 阻断：high 页面排版表或间距表为空  
- 建议：convert 须保留 BASELINE 中的 class/px

### 6.3 门禁前置规则

- `parityLevelTarget=high` 的页面：**排版表与间距表均非空**，否则写入 `UI_PARITY_RISKS.md` 阻断项  
- 分析阶段 warnings 须显式列出「缺少字号/间距基线」的页面名  
- 阶段 4 ui-parity **不得**在对应页 BASELINE 表为空时宣称通过

---

## 7. 交互逻辑深度分析规格（v3.0新增）

### 7.1 事件处理器链分析

**识别策略**：

| 模式 | 正则匹配 | handlerType |
|------|----------|-------------|
| 命名handler | `on(\w+)\s*=\s*\{(\w+)\}` | method |
| 箭头handler | `on(\w+)\s*=\s*\{\s*\(\)\s*=>\s*([^}]+)\}` | arrow |
| 绑定handler | `on(\w+)\s*=\s*\{\s*\([^)]*\)\s*=>\s*(\w+)\s*\([^)]*\)\s*\}` | bound |

**触发状态变更提取**：从handler函数体中提取 `setXxx()` 调用

**副作用提取**：检测handler函数体中的 `fetch/axios/navigate/dispatch/setTimeout` 等调用

### 7.2 数据流追踪

| 数据来源 | 提取策略 |
|----------|----------|
| API→state | `fetch/axios` 调用 → `then(setData)` 模式 |
| useState→template | `const [x, setX] = useState()` → JSX中 `{x...}` |
| useState→prop | `const [x, setX] = useState()` → `propName={x}` |
| useMemo→template | `const x = useMemo(() => ...)` → JSX中 `{x...}` |
| props→render | `const { x } = props` → JSX中 `{x...}` |

### 7.3 条件渲染逻辑

| 条件类型 | 正则匹配 | 说明 |
|----------|----------|------|
| 三元表达式 | `\{condition ? <A /> : <B />\}` | 最常见的条件渲染 |
| 逻辑AND | `\{condition && <Component />\}` | 条件为真才渲染 |
| if-else | `if (condition) { return <A /> } else { return <B /> }` | 多行条件 |
| switch-case | `switch (variable) { case 'x': ... }` | 多状态分支 |

### 7.4 UI状态机

| 状态模式 | 识别条件 | 典型状态 |
|----------|----------|----------|
| loading/success/error | `isLoading/isError` 变量组合 | 异步数据加载 |
| status变量 | `const [status, setStatus] = useState('idle')` | 自定义状态机 |
| Modal开关 | `const [visible, setVisible] = useState(false)` | hidden/visible |
| 组合检测 | `loading && error && empty` 条件 | 四态组合 |

### 7.5 副作用详情

| 副作用类型 | 提取策略 | 关键信息 |
|-----------|----------|----------|
| useEffect | `useEffect(() => { body }, [deps])` | 依赖数组、执行操作 |
| useLayoutEffect | `useLayoutEffect(...)` | 同上，同步执行 |
| useCallback | `useCallback(() => ..., [deps])` | 依赖数组 |
| useMemo | `useMemo(() => ..., [deps])` | 依赖数组 |

**清理函数类型识别**：
- `clearTimeout/clearInterval` → timer
- `removeEventListener/off()` → event-listener
- `unsubscribe/close()` → subscription
- `AbortController/abort` → abort-controller

### 7.6 表单交互

| 表单类型 | 识别策略 | 提取内容 |
|----------|----------|----------|
| Ant Design Form | `<Form form={form}>` + `<Form.Item name="xxx">` | 字段名、输入类型、校验规则、提交handler |
| 原生HTML form | `<form onSubmit={handler}>` + `<input name="xxx">` | 字段名、类型、提交handler |

**校验规则提取**：
- `required: true` → required
- `pattern: /regex/` → pattern
- `max/min` → max-length/min-length
- `validator: customFn` → custom-validator

### 7.7 组件通信图

| 通信机制 | 识别策略 | 方向 |
|----------|----------|------|
| props传递 | `<Component prop={value} />` | parent→child |
| callback | `onXxx={handler}` | child→parent |
| Context | `useContext(ContextName)` | cross-tree |
| 状态管理 | `useSelector(state => state.xxx)` | cross-tree |

### 7.8 导航交互

| 导航类型 | 识别策略 | 说明 |
|----------|----------|------|
| Link组件 | `<Link to="/path">` | 声明式导航 |
| 编程式导航 | `navigate('/path')` | 命令式导航 |
| history操作 | `history.push('/path')` | React Router v5 |
| Redirect组件 | `<Redirect to="/path" />` | 重定向 |
| Navigate组件 | `<Navigate to="/path" />` | React Router v6 |
| 路由守卫 | `requireAuth/checkAuth/permission/guard` | 权限控制 |

### 7.9 动画/过渡检测

| 动画类型 | 识别策略 |
|----------|----------|
| CSS transition | `transition: property duration` |
| CSS animation | `animation: name duration` / `@keyframes` |
| framer-motion | `motion.div` / `framer-motion` import |
| react-spring | `useSpring` / `animated.div` |
| react-transition-group | `CSSTransition` / `Transition` |

### 7.10 交互复杂度评分规则

| 维度 | 权重 | 上限 |
|------|------|------|
| 事件处理器 | ×2 | 20 |
| 条件渲染 | ×3 | 15 |
| UI状态机 | ×5 | 15 |
| 副作用 | ×2 | 15 |
| 表单交互 | ×4 | 10 |
| 组件通信 | ×1 | 10 |
| 导航交互 | ×2 | 10 |
| 数据流 | ×1 | 5 |
| 清理函数加成 | +5 | 5 |
| 多状态机加成 | +5 | 5 |

**总分范围**：0-100

**级别判定**：
- 低(0-30)：交互简单，基本展示型页面
- 中(31-60)：有表单/状态切换/条件渲染
- 高(61-100)：复杂表单/多状态机/副作用链

### 7.11 INTERACTION_ANALYSIS.md 报告模板

> 完整质量底线见 [`README.md`](README.md) §6。

```
# 交互逻辑深度分析报告 - INTERACTION_ANALYSIS

## 1. 全局概览
  - 1.1 事件处理器分布（过滤解析噪声）
  - 1.2 交互复杂度分布
  - 1.3 跨页面依赖（Context / localStorage / 共享 API）
  - 1.4 弹窗/抽屉总表（全项目 *Dialog/*Modal → 宿主页 + 行号）

## 2. 逐页面分析（仅业务页；九维齐全，见 output_document_spec §6）
  - 2.N 页面名（复杂度；源文件相对路径）
    - 关键交互路径（≥1，含 文件:行号）
    - 事件处理器表
    - 条件渲染表
    - UI 状态机（含 Modal visible）
    - 副作用表（useEffect deps）
    - 表单交互（字段表或「无」）
    - 数据流表
    - 组件通信表（去重）
    - 导航交互表
    - 动画/过渡表

## 3. 迁移建议
  - 3.1 高复杂度页面清单（关联 taskId）
  - 3.2 React→Vue3/目标映射规则表（含本项目示例列）
```

---

## [README.md]

# Analyze 阶段产出文档质量标准（v3.8）

> **用途**：`ksp-intelligent-analyzer` 在 `analyzeProject()` 脚本落盘后，智能体按 [`README.md`](README.md) **B→C→D** 审定增补，再 `verifyStage('分析')`。  
> **原则**：脚本产出 = **可检索全量骨架**；**像素/交互真值** = 阶段 B `page-notes` + 阶段 C 合并。  
> **门禁**：`PAGE_READING_LEDGER` + `analyze-artifact-manifest.json` + [`analyze_quality_gate.md`](analyze_quality_gate.md)。

---

## 0. 执行顺序（v3.5 五阶段，不可跳过）

```
阶段 A: analyzeProject() → 全量稿 + manifest + README.md
阶段 B: 精读闭包（入口+Section+Modal+theme）→ PAGE_READING_LEDGER + page-notes/*
阶段 C: C0 UI + **C0c INTERACTION** → 矩阵 + approved + SOURCE/TARGET
阶段 D: analyze_quality_gate.md（§0 阶段 B 优先）
阶段 E: validation-report-analyze.md → verifyStageWithHumanGate('分析')
```

**工作流细则**：[`README.md`](README.md) · **阶段 B**：[`stage_b_source_reading.md`](stage_b_source_reading.md) · **C0 版式**：[`templates.md`](templates.md) · **C0 规程**：[`ui_baseline.md`](ui_baseline.md)

### ⚠️ 禁止模式（曾导致产出变差）

| 禁止 | 正确 |
|------|------|
| 用 30 条摘要 **替换** 脚本 75 条 `migrate-task.md` | 保留 75 条扫描稿 + 另存/置顶 **`migrate-task-approved.md`**（30 条审定） |
| 用短 INTERACTION **覆盖** 脚本逐页九维表 | 在 §1 前插入弹窗总表；ContractArchive 等 **补** 行号路径，不删 §2.x 表 |
| 删掉 UI_PARITY 逐页 token 大表 | 仅修正路由/路径注释，保留排版/间距表 |
| 用 200 行摘要代替 1000+ 行 BASELINE（**LAZY-1/7**） | 按页内联扩写至底线 |
| validation 无实测行数即标 PASS（**LAZY-10**） | 填 execution_constraints §6 度量表 |

**行数参考**：`migrate-task.md` 脚本稿通常 **700+ 行**；`INTERACTION_ANALYSIS.md` **500+ 行**；`UI_PARITY_BASELINE.md` **1000+ 行**。精修后总行数应 **≥ 脚本稿 90%**，否则视为误删。

---

## 1. 通用写作规则

| 规则 | 要求 |
|------|------|
| 路径 | 一律 **相对** `{sourcePath}` / `{targetPath}`，禁止绝对路径污染下游 |
| 行号 | 关键结论附 `文件:行号` 或 `文件:Lxx-Lyy`（交互、弹窗、主按钮） |
| 禁止占位 | 不得出现「待补充」「TBD」「设计Token 待对齐」作为终稿 |
| 禁止泛化验收 | 不得仅写「页面结构一致」「交互行为一致」而无 **可勾选条目** |
| UTF-8 | 中文业务文案与源文件 **逐字一致**，禁止 `????` / `\uFFFD` |
| 与矩阵一致 | **`migrate-task-approved`** 每条 `targetFile` = `KSP_PATH_MATRIX` 审定列 |

---

## 2. SOURCE_PROJECT_CONTEXT.md

### 必选章节（缺一不可）

1. **项目概述**（规模：页面数 / 业务组件数 / 是否 Tailwind / UI 库）  
2. **目录结构**（业务相关树；可折叠 `components/ui` 为「第三方 UI 基座 N 个」）  
3. **应用壳拓扑**（ASCII 或 mermaid）：`App` → `Layout` → `Outlet` → `pages/*`  
4. **菜单/路由真值表**（与 React 运行时一致）  

| 菜单 label（源） | route path | 页面组件文件 | 备注 |
|------------------|------------|--------------|------|

5. **技术栈详情**（版本号来自 `package.json`）  
6. **第三方依赖 → Vue 等价**（无等价须标 `manual`）  
7. **页面列表**（仅 **业务页**，不含 `App.tsx`/`routes.tsx` 伪页面）  
8. **业务组件列表**（`src/app/components` 排除 `ui/` 基座）  
9. **API 列表**（URL、method、调用文件、是否 mock）  
10. **路由列表**（嵌套、懒加载、默认重定向）  
11. **状态管理**（按文件：useState 字段名、Context、全局 store）  
12. **样式方案**（全局 CSS 入口、Tailwind、CSS-in-JS、主题文件）  
13. **迁移注意**（壳层、双 Layout、mock 数据、localStorage 键名等）

### 质量底线

- 菜单表行数 ≥ 业务一级菜单数  
- 每个业务页在「页面列表」有 **路由 path + 文件路径**  
- 明确写出 **Layout 源文件路径**（convert P2-layout 依赖）

---

## 3. TARGET_PROJECT_CONTEXT.md

### 必选章节

1. 项目概述（目标栈，来自 ksp-spec）  
2. 目录树（与 `DIRECTORY_SPEC` 一致）  
3. **Guardrails 摘要表**（G1–G12 各一行「目标侧怎么做」）  
4. **页面映射表**（React 页 → `views/<feature>/index.vue` + **路由键**）  
5. **组件映射表**（仅业务组件；`ui/*` 映射到 Element Plus 能力说明，不逐文件迁）  
6. **API 映射表**（→ `src/api/*.ts` + `@/utils/request` 示例签名）  
7. **路由映射表**（React path → **PascalCase 键** + `layout.name: 'main'` + 懒加载 import 路径）  
8. **Store 映射表**（若无 Pinia，写「页面内 ref + 必要时新建 store/modules/xxx」）  
9. **样式映射**（Tailwind → scoped Less + `ksp-global.css` / `css-vars` 策略）  
10. **迁移注意事项**（与 analyze 风险、易错点 G11、apiCnfig 等）

### 质量底线

- §7 路由表 **每一业务页** 有 路由键名（与 `KSP_PATH_MATRIX`「路由键」表一致）  
- 含 **至少 1 条** 路由表对象代码示例（JSON/TS 片段，非空描述）  
- 禁止将 `App.tsx` 映射为「整文件 → router/index.ts」；路由聚合在 **assemble**，analyze 只定义 **键与 import 目标**

---

## 4. KSP_PATH_MATRIX.md

沿用 `ksp_path_matrix_template.md`，并满足：

| 检查项 | 要求 |
|--------|------|
| 决策表 | 每个 **待迁业务单元** 一行；`pathRationale` 非空 |
| 例外节 | 列出 **不迁** 的 `components/ui/*` 与理由（EP 替代） |
| 路由键表 | 与菜单 path 一一对应，供 P1 convert 写 `router/index.ts` |
| 闭合检查 | 模板内 checkbox 全部 ✅ |

---

## 5. migrate-task.md（全量）+ migrate-task-approved.md（审定）+ migration-plan.json

### 双册模型（P0）

| 文件 | 行数量级 | convert |
|------|----------|---------|
| `migrate-task.md` | 通常 500–900 | **不**作为逐条执行源 |
| `migrate-task-approved.md` | 通常 100–400 | **唯一**主源 |
| `analyze-artifact-manifest.json` | — | 精修后行数门禁 |

审定册结构：[`migrate_task_approved_template.md`](migrate_task_approved_template.md)

### 任务粒度规则（P0）

| 应独立成 task | 不应成 task（合并或标 skip） |
|---------------|------------------------------|
| `layout` 壳 | `App.tsx`（拆为 layout + 路由说明，不单独 page task） |
| 每个业务 `pages/*.tsx` | `routes.tsx`（并入 route 类 task 或 assemble 说明） |
| 业务 `components/*.tsx`（非 ui） | `components/ui/*` 单文件（默认 **skip**，除非业务页直接改源码） |
| 业务图表子组件 `*Chart.tsx` | 与父页同批或子 task 且 `dependencies` 含父页 |
| `src/api`、全局样式、utils | — |

### 每个 task 必填块（Markdown）

```markdown
### {id}: {name}

- **type**: page | component | layout | route | api | store | style | util
- **sourceFile**: （相对 sourcePath）
- **targetFile**: （相对 targetPath，= 矩阵审定列）
- **kspRouteKey**: （page/layout 必填，如 `ContractArchive`）
- **suggestedBatchTier**: P2-layout | P0 | P1 | P2-tail
- **priority** / **riskLevel** / **dependencies**: [...]
- **parityLevelTarget**: high | medium | low

#### 源文件摘要
- 行数 / 主要 import / 是否含 Dialog·Chart·Form

#### 子组件与弹窗清单（page 必填）
| 子组件/弹窗 | 源路径 | 须同批挂载 | 打开触发（按钮文案/事件） |
|-------------|--------|------------|---------------------------|

#### 工具栏与主操作（page 必填）
| 按钮/链接文案 | 事件/行为 | 目标（弹窗/路由/API） |
|---------------|-----------|------------------------|

#### acceptanceCriteria（≥4 条，可勾选）
- [ ] 路由：菜单可打开，URL 为 `{path}`，主区非空
- [ ] 结构：…（具体区块名）
- [ ] 交互：…（引用 INTERACTION 节 id）
- [ ] 样式：…（引用 UI_PARITY baseline 行）

#### riskNotes
- …
```

### acceptanceCriteria 禁止项

- ❌ 仅一句「视觉验收: 页面结构与源页面分区一致…」  
- ✅ 须拆成：路由可达、弹窗清单闭合、表格列、表单字段、关键 state 键名等 **可验证条**

### migration-plan.json

可与脚本全量 `migrate-task.md` **同源**（条目多）；**convert batch** 必须以 `migrate-task-approved.md` 的 taskId 为准。approved 中每个 task 的 `acceptanceCriteria`、`kspRouteKey`、`suggestedBatchTier`、`modalInventory` 字段齐全。

---

## 6. INTERACTION_ANALYSIS.md

### 全局（§1）

- 1.1 事件分布（过滤噪声：忽略 `tract`/`ary` 等解析碎片）  
- 1.2 复杂度分布  
- 1.3 **跨页共享状态**（Context、同一 localStorage 键、同一 API）  
- 1.4 **弹窗/抽屉总表**（全项目 `*Dialog`/`*Modal`/`*Drawer` → 宿主页面）

### 逐页（§2.x）— 业务页 **九维齐全**

每个 **parityLevelTarget ≥ medium** 的页面必须包含：

| 维度 | 最低要求 |
|------|----------|
| 关键交互路径 | ≥1 条完整链（事件→state→副作用/导航），带行号 |
| 事件处理器 | 表：元素、事件、handler、触发 state、副作用 |
| 条件渲染 | 表：条件表达式、分支 UI、依赖 state |
| UI 状态机 | 状态列表 + 转移表（含 Modal visible） |
| 副作用 | useEffect 表：deps、清理、操作摘要 |
| 表单交互 | 字段表或「无表单」 |
| 数据流 | API→state→UI 至少 1 条 |
| 组件通信 | props/callback 表（去重，非 8 行重复 className） |
| 导航 | Link/navigate 或「仅菜单」 |
| 动画 | 有过渡则列，否则写「无」 |

**禁止**：业务页仅写「(无显著交互路径)」且存在 `useState`/Dialog/onClick。

### §3 迁移映射规则表

| React 模式 | Vue3/目标映射 | 本项目示例 |
|------------|---------------|------------|
| useState | ref/reactive | … |
| … | … | … |

---

## 7. UI_PARITY_* 三件套（v3.7 · 像素上游）

> **版式模板（P0）**：[`templates.md`](templates.md)  
> **合并规程**：[`ui_baseline.md`](ui_baseline.md) v3.7  
> **执行文件**：**仅** `UI_PARITY_BASELINE.md`（禁止 high 页终稿仅存于 `page-notes` 或 `*_V36.md`）

### UI_PARITY_BASELINE.md

#### Part A 全局（≥60 行有效内容）

| 区块 | 要求 |
|------|------|
| 变量表 | **≥8 行**；`--font-sans` **完整字栈内联**（禁止「见 _GLOBAL_THEME」） |
| 排版/间距/EP | 各表满足 template A.3～A.5 |
| foundation | 勾连 `T-FOUNDATION-STYLE` |

#### Part B 逐页（按 template 十节）

| 子节 | high 底线 |
|------|-----------|
| B.1 结构栈 | ASCII + 表 |
| B.2 排版（语义） | **≥12 行**，含 **继承 base** |
| B.3 间距 SPP | **≥6 行** |
| B.4 尺寸/栅格/LCP | **≥4 行** |
| B.5 语义色/圆角/阴影 | 各 ≥2 行或显式「无」 |
| B.6 关键框体（含 id） | **≥6 行** |
| B.7 图表/MOP | 有则必填 |
| B.8 弹窗/Tab/工具栏 | 与 INTERACTION 一致 |
| B.9 convert/ui-parity 勾连 | 必填 |
| B.10 脚本附录 | 可选，**不得替代** B.2～B.6 |

| parity | **整页节**行数 |
|--------|----------------|
| high | **≥80** |
| medium | **≥45** |
| low | **≥20** |

**全文**：`≥ max(manifest 基线×90%, 1000)`；11+ 业务页建议 **≥1200**。

**禁止**：high 页仅摘要 +「详见 page-notes」；删除脚本全文后不足 1000 行。

### UI_PARITY_TASKS.md

- L3/L4 引用 **BASELINE 框体 id** 或 `§B.x`（如 `GlobalDashboard §B.6 page-title`）  
- L4 写 **Computed 字段**（font-size、gap、line-height）

### UI_PARITY_RISKS.md

- 🔴 BL-1：high 页节 <80 行；BL-2：字栈未内联；BL-6：仅 `*_V36.md` 未回写主文件  
- 🔴 foundation 仅 assemble；Section 未读  
- 每条风险：**taskId + 源文件 + 建议阶段**

---

## 8. RISK_ASSESSMENT.md（若生成）

- 高风险组件：**风险项 + 建议 + 关联 taskId**  
- 整体等级 + POC 建议（high 占比 >30% 时）

---

## 9. validation-report-analyze.md

除 verifier 项外，智能体 **追加「文档质量自检」**：

| 文件 | 自检 | 结果 |
|------|------|------|
| SOURCE_* | 菜单表、壳拓扑 | ✅/❌ |
| TARGET_* | 路由键表、示例片段 | ✅/❌ |
| KSP_PATH_MATRIX | 审定列、路由键表 | ✅/❌ |
| migrate-task-approved | 25–40 条；无 ui 碎 task；验收≥4条/页 | ✅/❌ |
| migrate-task（全量） | 保留脚本块；文首链 approved | ✅/❌ |
| 行数 manifest | 各文件 ≥90% 基线 | ✅/❌ |
| INTERACTION | 业务页九维齐全 | ✅/❌ |
| UI_PARITY_* | Part A≥60；high 页节≥80；无 BL-1/BL-6 | ✅/❌ |

**任一项 ❌ → 不得宣称 analyze 完成**，须先精修再请用户确认。

---

## 10. 闭合检查（analyze 阶段出口）

- [ ] `PAGE_READING_LEDGER` 全 done；`page-notes` 与台账一致  
- [ ] 已精读每个业务页**阅读闭包**（入口 + Section/Modal，非仅 AST）  
- [ ] `UI_PARITY_BASELINE` 符合 v3.7 template；high 页 **内联** 十节（≥80 行/页）；主文件已更新  
- [ ] `migrate-task-approved` 含 **T-FOUNDATION-STYLE（P2-layout）**  
- [ ] `migrate-task-approved` 与 `KSP_PATH_MATRIX` 审定列 100% 一致  
- [ ] `analyze-artifact-manifest` 行数 ≥90%（允许 UI 精修后 **高于** 基线）  
- [ ] `INTERACTION` 弹窗总表与 approved 一致  
- [ ] `validation-report-analyze` 含 **禁止偷懒度量表** + 自检全 ✅（v3.8）  
- [ ] 已向用户展示报告路径（@ `react-to-vue3`门禁话术）

---

## [analyze_quality_gate.md]

# Analyze 产物质量门禁（v3.8）

> 阶段 D **必跑**；请用户确认 analyze 之前，**先过** [`analyze_execution_constraints.md`](analyze_execution_constraints.md)（LAZY 阻断 + 行数实测）。  
> 脚本基线：`proj-context/analyze/analyze-artifact-manifest.json`。

---

## 0. 禁止偷懒（P0 · 先于一切）

| 检查 | 结果 |
|------|------|
| 已读 `analyze_execution_constraints.md` 并在 validation-report 填写 **§6 度量表** | ☐ |
| `UI_PARITY_BASELINE.md` 实测行数 ≥ max(manifest×0.9, **1000**) | ☐ |
| 每个 **high** 页 BASELINE 节 ≥ **80** 行（十节结构） | ☐ |
| 无 LAZY-1～10（见 execution_constraints §2） | ☐ |
| 未在对话中宣称「已完成」而实测不达标 | ☐ |

**任一项 ☐ → analyze 不通过**，禁止进入 convert/ui-parity。

---

## 0b. 阶段 B 精读台账

| 检查 | 结果 |
|------|------|
| `PAGE_READING_LEDGER.md` 存在 | ☐ |
| 全局 theme 行 `status=done`，`_GLOBAL_THEME.md` 含 `--font-sans` | ☐ |
| Layout 行 `status=done`，`page-notes/_Layout.md` 含 SNP 相关摘录 | ☐ |
| 每个 **high** 业务页 `status=done` 且对应 `page-notes/{PageKey}.md` 存在 | ☐ |
| 每个 high 页 §4 排版 **≥8 行**，§5 间距 **≥5 行**（含 L1 根 gap） | ☐ |
| 无 B-1～B-8 反模式（见 `stage_b_source_reading.md`） | ☐ |

**任一项 ☐ → 回到阶段 B，不得进入 §1 行数门禁。**

---

## 1. 行数稳定性（防误删，P0）

对比 manifest 中 `baselineLineCount` 与当前磁盘行数：

| 文件 | 基线 | 当前 | 比率 ≥0.90 | 结果 |
|------|------|------|------------|------|
| migrate-task.md | manifest | | ☐ | ☐ |
| INTERACTION_ANALYSIS.md | manifest | | ☐ | ☐ |
| UI_PARITY_BASELINE.md | manifest | | ☐ | ☐ |
| SOURCE_PROJECT_CONTEXT.md | manifest | | ☐ | ☐ |
| TARGET_PROJECT_CONTEXT.md | manifest | | ☐ | ☐ |

**硬规则**：`migrate-task.md` ≥500；`UI_PARITY_BASELINE.md` ≥800（精修后应 **≥** 脚本基线，因合并 page-notes 常 **增行**）。

---

## 2. 双册任务契约（P0）

| 检查 | 结果 |
|------|------|
| `migrate-task.md` 文首链 `migrate-task-approved.md` | ☐ |
| `migrate-task-approved.md` **25–40** 条 | ☐ |
| approved 无 `components/ui/` 待迁 target | ☐ |
| 每 **page** ≥4 条 acceptanceCriteria + 子组件/弹窗表 | ☐ |
| **`T-FOUNDATION-STYLE`**（或等价）`type: style`，**suggestedBatchTier: P2-layout** | ☐ |
| **禁止** 全局样式仅在 assemble、无 convert foundation task | ☐ |

---

## 3. 路径与矩阵（P0）

| 检查 | 结果 |
|------|------|
| `KSP_PATH_MATRIX.md` 存在，无 greenfield `src/app/**` | ☐ |
| approved `targetFile` = 矩阵审定列 | ☐ |
| 路由键 = SOURCE §1.2 菜单 path | ☐ |
| `App.tsx`/`routes.tsx` = assemble/skip，非 page | ☐ |
| 主要 `*Section.tsx` 在矩阵或 P0 表中有行 | ☐ |

---

## 4. 交互（P0）

| 检查 | 结果 |
|------|------|
| `INTERACTION` §1.4 弹窗总表 ≥1 行，与 approved 弹窗表一致 | ☐ |
| 含 Dialog 页 §2.x **非**「无显著交互」 | ☐ |
| high 页有关键路径 **带行号** | ☐ |

---

## 5. UI Parity 像素前置（P0 · v3.7 template）

> 版式：[`templates.md`](templates.md) · 规程：[`ui_baseline.md`](ui_baseline.md)

| 检查 | 结果 |
|------|------|
| 执行源为 **`UI_PARITY_BASELINE.md`**（非仅 `*_V36.md` / page-notes） | ☐ |
| Part A 全局 **≥60** 行；`--font-sans` **完整内联** | ☐ |
| 全局 **无**「未扫描到全局 CSS」 | ☐ |
| 每个 **high** 页节 **≥80** 行，含 B.1～B.9（按 template） | ☐ |
| high 页 B.2 语义排版 **≥12**、B.3 间距 **≥6**、B.6 框体 **≥6**、B.4 尺寸 **≥4** | ☐ |
| high 页 **无**「详见 page-notes」作为排版/间距唯一内容（BL-1） | ☐ |
| 至少 1 个 high 页含 **「继承 base」** 行 | ☐ |
| 全文 **≥ max(manifest×90%, 1000)** 行 | ☐ |
| `UI_PARITY_TASKS` L4 引用 **框体 id** 或 `§B.x` | ☐ |
| `UI_PARITY_RISKS` 无 BL-1/BL-2/BL-6 未闭合 🔴 | ☐ |

**任一项 high 页 <80 行 → analyze 不通过**，须按 template 扩写后重跑 C0。

---

## 5b. INTERACTION（C0c · P0）

> 规程：[`interaction_analysis_merge.md`](interaction_analysis_merge.md)

| 检查 | 结果 |
|------|------|
| `INTERACTION_ANALYSIS.md` 已更新或链接受审的 v3.7 业务 §2 稿 | ☐ |
| §1.4 弹窗总表与 `migrate-task-approved` 弹窗清单一致 | ☐ |
| high 业务页 **无**「(无显著交互路径)」且存在 Dialog/onClick | ☐ |
| high 页：关键路径 **≥2** 条含 **源:行号** | ☐ |
| 仅做 UI 合并、未做 C0c | ☐ **阻断 INT-3** |

---

## 6. 脚本已知局限（须在 B/C 修正）

| 脚本问题 | B/C 必须修正 |
|----------|--------------|
| 路由识别 0 | SOURCE §1.2 手写 |
| 只扫 page 入口 | B 读 Section；C 合并 BASELINE |
| 全局 CSS 空 | B `_GLOBAL_THEME` + C0 合并 |
| 绝对路径 | 改相对路径 |

---

## 7. validation-report-analyze.md

**必须包含**（复制自 `analyze_execution_constraints.md` §6）：

1. **禁止偷懒度量表**（实测行数填数字，禁止空勾）  
2. 文档质量门禁 §0b～§5b  
3. **总结**：通过 / 不通过 + 若不通过列出 LAZY-id 与补做顺序

**全部 ✅ 且度量表数字达标** 才可 `verifyStage` 并请用户确认。

---

## 8. 失败回退策略

| 失败类型 | 动作 |
|----------|------|
| 阶段 B 未完成 | 补 `page-notes` + LEDGER，勿删脚本稿 |
| UI 表空 | 走 `ui_parity_baseline_extract` C0，勿缩短 INTERACTION |
| 无 foundation task | 改 approved + RISKS，勿进 convert |
| 行数缩水 | 重跑 A → 仅 C 插入 |

---

## [augment_blocks.md]

# Analyze 增补块模板（v3.5 · 插入用）

> **用法**：`analyzeProject()` 落盘后，**先完成阶段 B**（`page-notes` + `PAGE_READING_LEDGER`），再本文件 **插入**；**禁止** `Write` 覆盖整个文件。

---

## 0. 阶段 B/C0 目录（新建，非插入）

| 路径 | 模板 |
|------|------|
| `analyze/PAGE_READING_LEDGER.md` | [`page_reading_ledger_template.md`](page_reading_ledger_template.md) |
| `analyze/page-notes/{PageKey}.md` | [`page_reading_notes_template.md`](page_reading_notes_template.md) |
| `analyze/page-notes/_GLOBAL_THEME.md` | [`global_theme_extract_template.md`](global_theme_extract_template.md) |

**C0**：按 [`templates.md`](templates.md) 将 `_GLOBAL_THEME` + 各页 `page-notes` **内联**合并进 **`UI_PARITY_BASELINE.md` 主文件**（规程 [`ui_baseline.md`](ui_baseline.md) v3.7；禁止仅另存 `*_V36.md`）。

---

## 1. migrate-task.md 文首块（插在标题后）

```markdown
---

## ⭐ convert 执行说明（v3.4）

| 文档 | 用途 |
|------|------|
| **[`migrate-task-approved.md`](./migrate-task-approved.md)** | **阶段 3 唯一主源**（审定 30± 条） |
| [`KSP_PATH_MATRIX.md`](./KSP_PATH_MATRIX.md) | 路径审定 + 路由键 |
| **下文任务列表** | 脚本 **全量扫描**（含 ui/*），供检索对照，**勿全部 convert** |

---
```

---

## 2. SOURCE §1.1 / §1.2（插在「项目规模」段落后、`## 2. 目录结构` 前）

见 `README.md` §2；菜单表行数 = 业务菜单数。

---

## 3. TARGET §4.1 / §6.1（见 output_document_spec §3）

插在脚本「页面映射表」之后、「组件映射表」之前。

---

## 4. INTERACTION §1.3 / §1.4（插在 §1.2 后、`## 2.1` 前）

必须含全项目弹窗总表；宿主页与 `migrate-task-approved` 弹窗清单一致。

---

## 5. migrate-task-approved.md

**整文件**由 AI 编写（可参考 `migrate_task_approved_template.md`），**不要**从 `migrate-task.md` 删行生成。

---

## 6. README.md

脚本已生成；AI 仅需更新「审定完成时间」与门禁结果链接。

