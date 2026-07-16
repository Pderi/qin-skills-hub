# proj-context 分阶段目录布局（v2.4+）

> **单一真值**：本文件与 `phases/00-orchestrator.md`「产物与路径速查」一致。智能体与脚本**新写入**产物须遵守；**存量项目**根目录旧文件不迁移，读取时须 **phase 子目录优先、根目录回退**。

## 根目录（`{targetPath}/proj-context/`）

仅放**跨阶段编排**文件，勿再向根目录新增阶段产物：

| 文件 | 说明 |
|------|------|
| `README.md` | 目录索引（`precheck` 时由脚本生成/更新） |
| `.migration-state.json` | 断点 |
| `migration-summary.md` | 交付总结 |

## 阶段子目录

| 子目录 | 阶段 `PhaseType` | 典型产物 |
|--------|------------------|----------|
| `precheck/` | `precheck` | 可选环境检查留痕 |
| `init/` | `init` | `validation-report-init.md` |
| `analyze/` | `analyze` | `SOURCE_*`、`TARGET_*`、`KSP_PATH_MATRIX.md`（AI 审定路径）、`migrate-task.md`、`migration-plan.json`、`INTERACTION_ANALYSIS.md`、`UI_PARITY_*.md`、**`SPACING_TOKEN_MAP.md`**（SSS · mandatory）、`RISK_ASSESSMENT.md`、`VISUAL_ROUTE_MAP.md`、`validation-report-analyze.md` |
| `convert/` | `convert` | `CONVERT_BATCH_*.md`、`CONVERSION_*.md`、`validation-report-convert.md` |
| `convert/convert-notes/` | `convert` | 单任务对照表，如 `{TaskId}-parity.md` |
| `ui-parity/` | `ui-parity` | `UI_REACT_*.md`、`UI_SHELL_INTEGRATION_CHECK.md`、`UI_PARITY_PROGRESS.md`、`validation-report-ui-parity.md` |
| `fix/` | `fix` | `manual-fix-list.md`、`.fix-stats.json`、`validation-report-fix.md` |
| `assemble/` | `assemble` | `ASSEMBLE_*.md`、`router-index.*.bak`、`validation-report-assemble.md` |
| `verify/` | `verify` | `validation-report-verify.md` |

## 路径 API（脚本 / 智能体）

```text
写入（新迁移）:  {contextPath}/{phaseSubdir}/{filename}
读取（兼容存量）: 若 {phaseSubdir}/{filename} 存在 → 用之；否则 {contextPath}/{filename}
```

`ksp-migrate-manager.ts` 提供：

- `resolveContextArtifact(contextPath, filename, phaseHint?)`
- `writeContextArtifact(contextPath, filename, content, phaseHint?)`
- `ensureProjContextLayout(contextPath)` — 创建子目录 + 写入 `README.md`

## 智能体落盘规则（P0）

1. **禁止**向 `proj-context/` 根目录新增 `validation-report-*.md`、`migrate-task.md` 等阶段文件（编排三文件除外）。
2. 写入前调用或等价执行 `ensureProjContextLayout`（总控 `precheck` 已自动执行）。
3. 引用他阶段产物时，路径写 **`analyze/migrate-task.md`** 等；读取逻辑须兼容根目录旧路径。
4. 在对话 / batch 摘要中报告路径时，使用**完整相对路径**（含阶段子目录），避免「报告在 proj-context 但找不到文件」。

## 存量兼容（如 `vue_v2`）

已存在于根目录的文件**不移动**。仅保证：

- 新流水线写入子目录；
- 所有 `readFileSafe` / 智能体「先读」逻辑：**子目录优先 → 根目录回退**。


---

## [pipeline_spec.md]

# Migrate Manager - 流水线规格定义

> 版本: 2.3.0（插入 `ui-parity` 阶段；与总控 SKILL 对齐）| 依赖: ksp-spec + ksp-utils + ksp-verifier | 分类: Orchestration

**v2.0 企业级新增**：
- 断点续传：每阶段完成后自动保存 `.migration-state.json`，中断后自动恢复
- 增量迁移：转换阶段跳过未变更的组件（按文件修改时间判断）
- traceId 全链路追踪 + 迁移日志自动生成
- 整体进度百分比追踪
- 阶段执行模板化（消除重复代码）

---

## 1. 流水线阶段定义

### 1.1 阶段枚举

| 阶段编号 | 阶段名称 | 英文标识 | 调度Skill | 验证报告文件名 |
|---------|---------|---------|----------|-------------|
| 0 | 前置环境检查 | precheck | ksp-utils | - |
| 1 | 项目初始化 | init | ksp-project-initializer | validation-report-init.md |
| 2 | 智能分析 | analyze | ksp-intelligent-analyzer | validation-report-analyze.md |
| 3 | 批量组件转换 | convert | ksp-atomic-converter（循环） | validation-report-convert.md |
| 4 | React 源码级 UI/版式对齐 | ui-parity | **ksp-ui-react-parity** | validation-report-ui-parity.md |
| 5 | 自动错误修复 | fix | ksp-auto-fixer | validation-report-fix.md |
| 6 | 项目组装 | assemble | ksp-auto-assembler | validation-report-assemble.md |
| 7 | 全项目终验 | verify | ksp-verifier | validation-report-verify.md |
| 8 | 最终交付 | deliver | npm + vite | - |

### 1.2 阶段执行上下文

每个阶段共享以下上下文，保存在 **目标项目** 下 **`{targetPath}/proj-context/`**（与 `phases/00-orchestrator.md` 及 `ksp-verifier` 约定一致；勿再使用仓库根 `./proj-context` 作为规范路径）。

**v2.4+**：新产物写入 **`proj-context/{phase}/`** 子目录；根目录仅编排文件。详见 [`proj_context_layout.md`](proj_context_layout.md)。

```
{targetPath}/proj-context/
├── README.md
├── .migration-state.json
├── migration-summary.md
├── init/
├── analyze/
├── convert/
│   └── convert-notes/
├── ui-parity/
├── fix/
├── assemble/
└── verify/
```

（存量项目可能在根目录仍有平铺文件，读取时子目录优先。）

```
{targetPath}/proj-context/   （历史平铺示意，新迁移勿再采用）
├── SOURCE_PROJECT_CONTEXT.md    # 阶段2：源项目上下文（阶段3–6 必读）
├── TARGET_PROJECT_CONTEXT.md    # 阶段2：目标映射上下文（阶段3/5/6 必读）
├── migrate-task.md              # 阶段2：迁移任务列表（阶段3 主输入）
├── migration-plan.json          # 阶段2：与 migrate-task 同源（可选，脚本消费）
├── INTERACTION_ANALYSIS.md      # 阶段2：交互逻辑分析（阶段3/5 主输入）
├── UI_PARITY_BASELINE.md        # 阶段2：UI 基线（阶段4 主输入）
├── UI_PARITY_TASKS.md           # 阶段2：UI 分层任务（阶段4 主输入）
├── UI_PARITY_RISKS.md           # 阶段2：UI 风险（阶段4/5 输入）
├── manual-fix-list.md           # 阶段5生成：人工处理清单
├── UI_REACT_PARITY_RUN.md       # 阶段4：编排壳占位 / 智能体补充
├── UI_REACT_PARITY_GAP.md       # 阶段4（推荐）：逐页 gap 矩阵
├── validation-report-init.md    # 阶段1验证报告
├── validation-report-analyze.md # 阶段2验证报告
├── validation-report-convert.md # 阶段3验证报告
├── validation-report-ui-parity.md # 阶段4验证报告
├── validation-report-fix.md     # 阶段5验证报告
├── validation-report-assemble.md# 阶段6验证报告
├── validation-report-verify.md  # 阶段7验证报告
└── migration-summary.md         # 最终交付：总结报告
```

---

## 2. 环境检查规格

### 2.1 必要条件

| 检查项 | 最低要求 | 阻断级别 |
|--------|---------|---------|
| Node.js | ≥ 18.0.0 | 🔴 阻断 |
| npm | ≥ 9.0.0 | 🔴 阻断 |
| 源项目路径 | 存在且含 package.json | 🔴 阻断 |
| 目标路径 | 为空或不存在 | 🔴 阻断 |
| 上下文目录 | 自动创建 | 🟢 自动处理 |

### 2.2 版本检测逻辑

```typescript
interface EnvironmentCheck {
  nodeVersion: string
  npmVersion: string
  nodeOk: boolean
  npmOk: boolean
  sourceExists: boolean
  sourceHasPackageJson: boolean
  targetIsEmpty: boolean
  allPassed: boolean
  blockingErrors: string[]
}
```

---

## 3. 各阶段验证规格

### 3.1 阶段1验证（初始化）

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 目录完整性 | DIRECTORY_SPEC中所有目录均已创建 | 🔴 阻断 |
| package.json | 存在且包含标准依赖 | 🔴 阻断 |
| vite.config.ts | 存在且配置正确 | 🟡 警告 |
| tsconfig.json | 存在且strict模式开启 | 🔴 阻断 |
| src/main.ts | 存在 | 🔴 阻断 |

### 3.2 阶段2验证（分析）

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 页面识别 | ≥ 1个页面 | 🔴 阻断 |
| 组件识别 | ≥ 1个组件 | 🔴 阻断 |
| API识别 | 已识别API端点 | 🟢 信息 |
| 路由识别 | 已识别路由配置 | 🟢 信息 |
| 迁移任务列表 | migrate-task.md已生成 | 🔴 阻断 |
| 双工程上下文 | 两个CONTEXT文件均已生成 | 🔴 阻断 |
| 交互分析报告 | INTERACTION_ANALYSIS.md已生成 | 🔴 阻断 |
| UI Parity 三件套 | UI_PARITY_BASELINE/TASKS/RISKS 均已生成 | 🔴 阻断 |

**下游契约**：阶段 3 起，智能体生成代码前须引用 `migrate-task.md` 当前任务与 `INTERACTION_ANALYSIS.md` 对应页面节；详见总控 SKILL「分析产物依赖契约」。

### 3.2.1 布局错乱（阶段 6 启动后发现）

归因与回退顺序见总控 `phases/00-orchestrator.md`「**布局错乱归因矩阵**」。assemble 阶段验证新增：

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 布局壳 router-view | `src/views/layout/index.vue` 含 `<router-view>` | 🔴 阻断 |
| 集成壳验收 | `UI_SHELL_INTEGRATION_CHECK.md` 存在 | 🟡 严重（默认阻断 assemble 前置） |
| 组装布局诊断 | `ASSEMBLE_LAYOUT_DIAGNOSIS.md` 存在 | 🟡 严重 |
| 无双壳（启发式） | 业务 `views` 页不含 `layout-container` 等 | 🟡 严重 |

### 3.3 阶段3验证（转换）

**执行模式（默认）**：固定六步分批；权威流程见 `references/orchestrator/convert_batch_workflow.md`。

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 分批计划 | `CONVERT_BATCH_PLAN.md` 存在且 `planStatus=confirmed` | 🔴 阻断 |
| 分批进度 | `CONVERT_BATCH_PROGRESS.md` 存在；闭合时 `phase3Status=closed` | 🔴 严重 |
| 无文案乱码 | views/components 下 `.vue` 无 `????` / U+FFFD | 🔴 阻断 |
| 组件转换完成率 | = 100%（全部批次 userConfirmed 后） | 🔴 阻断 |
| 单组件验证 | 每个组件规范合规 + 保真度门禁 | 🟡 警告 |
| 类型文件 | .d.ts或interface正确生成 | 🟢 信息 |

### 3.4 阶段4验证（修复）

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 阻断性人工问题 | = 0 | 🔴 阻断 |
| 自动修复成功率 | ≥ 90% | 🟡 警告 |
| 人工处理清单 | 已生成 | 🟢 信息 |

### 3.5 阶段5验证（组装）

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| 路由表 | 已生成且非空 | 🔴 阻断 |
| API模块 | ≥ 1个API模块文件 | 🔴 阻断 |
| 入口文件 | main.ts + lib.ts 已补齐 | 🔴 阻断 |
| 全局组件注册 | components/index.ts 已生成 | 🟡 警告 |
| Store模块 | ≥ 1个Store模块 | 🟢 信息 |

### 3.6 阶段6验证（终验）

| 检查项 | 通过条件 | 阻断级别 |
|--------|---------|---------|
| TypeScript编译 | 0个编译错误 | 🔴 阻断 |
| Vite构建 | 构建成功 | 🔴 阻断 |
| 运行时错误 | 0个控制台错误 | 🔴 阻断 |
| 页面可访问 | 所有路由页面可正常加载 | 🔴 阻断 |

---

## 4. 人工门禁规格

### 4.1 门禁流程（与 v2.2 方案 B / P0-2 对齐）

**在 Cursor 中（默认）**：阶段执行完成 → 自动验证 → 报告写入 **`{targetPath}/proj-context/`** → 智能体**在对话中**展示报告并征得用户确认 → 下一阶段。编排脚本 **`ksp-migrate-manager.ts` 不读 stdin**，不在终端「等人」。

**直接运行编排脚本时**：控制台可打印提示；若设置 **`KSP_SKIP_HUMAN_GATE=1`**（或 `KSP_MIGRATION_SKIP_HUMAN_GATE=1`）或 **`CI=true`**，使用「脚本无交互模式」说明。完整 API 侧双模式见 `ksp-verifier/references/human_gate.md`。

```
阶段执行完成
    ↓
自动执行验证 → 生成验证报告（{targetPath}/proj-context/validation-report-xxx.md）
    ↓
对话模式：智能体展示报告 → ⏸️ 在对话中等待用户确认 → 下一阶段
脚本模式：控制台提示（可选 CI/跳过文案）→ 流水线不阻塞 stdin，由调用方决定是否继续
```

### 4.2 门禁决策类型

| 决策 | 行为 |
|------|------|
| continue / 继续 | 进入下一阶段 |
| stop / 终止 | 终止流水线，输出当前进度 |
| retry / 重试 | 重新执行当前阶段 |

---

## 5. 最终交付规格

### 5.1 交付步骤

1. `npm install` — 安装项目依赖
2. `npx vite --port <random>` — 在随机可用端口启动开发服务器
3. 打开系统默认浏览器访问 `http://localhost:<port>`
4. 生成 `migration-summary.md` 总结报告

### 5.2 总结报告模板

```markdown
# React→Vue3 迁移总结报告

## 项目信息
- 源项目：{sourcePath}
- 目标项目：{targetPath}
- 迁移时间：{timestamp}

## 迁移统计
- 总阶段数：6
- 已完成阶段：{completedPhases}/6
- 总组件数：{totalComponents}
- 已转换组件：{convertedComponents}
- 自动修复问题：{fixedIssues}
- 需人工处理：{manualIssues}

## 阶段执行记录
| 阶段 | 状态 | 耗时 | 验证结果 |
|------|------|------|---------|
| 1.初始化 | ✅ | {time} | {result} |
| 2.分析 | ✅ | {time} | {result} |
| 3.转换 | ✅ | {time} | {result} |
| 4.修复 | ✅ | {time} | {result} |
| 5.组装 | ✅ | {time} | {result} |
| 6.终验 | ✅ | {time} | {result} |

## 开发服务器
- 地址：{serverUrl}
- 启动命令：cd {targetPath} && npm run dev
```

---

## 6. 错误处理规格

### 6.1 错误分级

| 级别 | 标识 | 行为 |
|------|------|------|
| 阻断 | 🔴 BLOCKING | 立即终止流水线，输出错误详情和修复建议 |
| 严重 | 🟡 CRITICAL | 暂停流水线，等待人工确认 |
| 警告 | 🟢 WARNING | 记录到报告，不阻断流程 |
| 信息 | 🔵 INFO | 仅记录，不输出 |

### 6.2 异常恢复

- 每个阶段开始前自动创建当前项目状态快照
- 阶段执行失败可选择：重试当前阶段 / 终止流水线
- 已完成的阶段结果不会被后续阶段失败影响
