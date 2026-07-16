> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Phase 07 — Verify（全项目终验）

# Verifier — 三级验证与双向追溯

## AI 为主 · 脚本为辅（P0）

**脚本产出通过/失败与差异列表；智能体解读并决定下一步。** 禁止为通过验证而降低标准或删业务。

| **脚本（辅）** | **AI（主）** |
|---------------|-------------|
| `verifyStage`、`verifyComponent`、`verifyProjectVisual` | 缺列/缺按钮 → 打开 React 对照，建议回 **convert** |
| `autoFixViolations`（白名单） | 仅形式问题可自动修；语义问题由 AI 排期 |

### dev 冒烟（v2.0 · 无 check:parity 时必做）

`npm run build` 通过 **不等于** verify 通过。Agent 还须：

1. `npm run dev` 启动目标工程；
2. 经 **layout 路由**（如 `/main/...`）打开 ui-parity 已 passed 的 **每一页**；
3. 每页至少：主表可见、首条 **新增/编辑 Modal** 可打开且字段数与 React 对账；
4. 结论写入 `validation-report-verify.md` 的「dev 冒烟」节。

无 Playwright / 无 `check:parity` 时，**禁止**仅 build 即标 verify 通过。

## React 源真值（P0 · 验证对照）

L1/L3 的 **参照侧** 为 React 源。为过关而让 Vue **少于** React 功能 → **不采纳**，回 convert 对照源文件补全。

## 定位

迁移流水线的**质量门禁**：组件级 → 阶段级 → 全项目。**不把问题流到下一阶段**；未通过则阻断，可对白名单问题先 **自动修复** 再重验。实现与导出列表以 [scripts/ksp-verifier.ts](scripts/ksp-verifier.ts) 为唯一真相来源。

## 强制顺序（不可跳过）

1. **ksp-spec**：读取 `.cursor/skills/ksp-spec/SKILL.md`，按需读取 `scripts/ksp-spec.ts` 与规范原文（`validateCode` / 目录与命名等）。
2. **ksp-utils**：读取 `.cursor/skills/ksp-utils/SKILL.md` 与 `scripts/ksp-utils.ts`（文件、格式化、`KspValidator` 等）。
3. **本技能**：对接或排错时必读 `ksp-verifier.ts`；判定阈值与模型字段见 [references/verification_spec.md](../references/verify/verification_spec.md)。

跳过前两步会导致规范与工具行为不一致。

**规范合规与 Guardrails**：L1/L2 中与「编码规范」相关的判定须与 ksp-spec `validateCode` 及 `SKILL.md` 中 **「Code Generation Guardrails」**、**「⚠️ 易错点提醒」**一致；报告中的「规范违规」类结论应能映射到上述章节或 `validateCode` 规则 id。

**Cursor 等价**：在对话中 **只 @ `react-to-vue3`**，按根 `SKILL.md` 加载协议（spec → utils → 当前 phase）等价；见 [`references/shared/mandatory_preload.md`](../references/shared/mandatory_preload.md)。

## 核心原则（摘要）

| 原则 | 说明 |
|------|------|
| 阻断 | 任一级别未满足通过标准 → 禁止进入下游（自动修复成功后可继续验） |
| 可追溯 | 日志 / 报告 / `traceId`（见脚本）用于审计与复现 |
| 人工门禁 | 各阶段与结项须 **完整报告 + 用户确认**（默认在对话中完成）；**双模式**（对话 / 纯自动 API / 编排脚本文案）见 [references/human_gate.md](../references/verify/human_gate.md) |

**初始化阶段**：通常由 `ksp-project-initializer` 完成后，再调用本引擎的 `verifyStage('初始化')` 等。

## 三级架构一览

| 级别 | 典型入口 | 内容摘要 |
|------|----------|----------|
| **L1 组件** | `verifyComponent` | 语义模型生成与对比 → 编码规范 → 静态语法 → DOM 快照；可触发 `autoFixViolations` |
| **L1 组件深度** | `verifyComponentDeep` | 基础 L1 + 9项深度映射验证（交互/响应式/生命周期/条件渲染/列表渲染/v-model/组件注册/样式隔离/导入导出） |
| **L2 阶段** | `verifyStage` / `verifyStageWithHumanGate` | `初始化` \| `分析` \| `转换` \| **`修复`** \| `组装` \| `验证`；各阶段有专用 `verify*Stage`（含深度内容校验） |
| **L3 项目** | `verifyProject` / `verifyProjectWithHumanGate` | 静态（含路由映射/API类型/依赖图）、构建、运行时；可选 **React↔Vue 像素视觉对比** |
| **L3 视觉** | `verifyProjectVisual` | 双端起 Vite、Playwright 同路由截图、`pixelmatch` 差异图；依赖见 [visual_setup.md](../references/verify/visual_setup.md) |

**L1 四步顺序**（固定）：语义一致性 → 规范合规 → 静态语法与类型 → DOM 结构。通过标准与容差见 [verification_spec.md](../references/verify/verification_spec.md)。

**L1 深度验证**（v3.0）：在基础四步之上追加 9 项深度映射验证，通过 `verifyComponentDeep` 一键执行，或单独调用各 `verify*Mapping` 函数。

**视觉对比**：`verifyProject(vueRoot, { reactProjectPath, visualRoutes?, autoInstallVisualDeps?, ... })`；可调用 **`installVerifierVisualDeps()`** 预装依赖。详见 [visual_setup.md](../references/verify/visual_setup.md)。

## 主要 API（以 `ksp-verifier.ts` export 为准）

| 分类 | 符号 |
|------|------|
| L1 基础 | `generateSemanticModel`, `compareSemanticModel`, `validateStaticSyntax`, `compareDOMSnapshot`, `autoFixViolations`, `verifyComponent` |
| L1 深度（v3.0） | `verifyComponentDeep`, `verifyInteractionMapping`, `verifyReactiveStateMapping`, `verifyLifecycleMappingDeep`, `verifyConditionalRenderMapping`, `verifyListRenderMapping`, `verifyVModelMapping`, `verifyComponentRegistration`, `verifyStyleIsolation`, `verifyImportExportChain` |
| L2 | `verifyStage`, `verifyInitStage`, `verifyAnalyzeStage`, `verifyTransformStage`, **`verifyFixStage`**, `verifyAssembleStage`, `verifyVerifyStage`, `verifyStageWithHumanGate`, `recordHumanGateDecision` |
| L3 | `verifyProject`, `verifyProjectStatic`, `verifyProjectBuild`, `verifyProjectRuntime`, `verifyProjectVisual`, `verifyProjectWithHumanGate` |
| L3 深度（v3.0） | `verifyRouteComponentMapping`, `verifyApiTypeDefinitions`, `verifyComponentDependencyGraph` |
| 回滚 | `rollbackComponent`, `rollbackStage`, `rollbackProject` |
| 报告 | `generateComponentReport`, `generateStageReport`, `generateProjectReport`, `generateDeepComponentReport`, `generateDeepStageReport` |
| 追溯与分析 | `queryVerificationLog`, `analyzeFrequentIssues` |
| 企业级扩展 | `generateTraceId`, `CheckpointManager`, `incrementalVerify`, `verifySecurity`, `verifyCompatibility`, `installVerifierVisualDeps` |

常用类型与常量：`StageType`, `InteractionMappingResult`, `ReactiveStateMappingResult`, `LifecycleMappingDeepResult`, `ConditionalRenderMappingResult`, `ListRenderMappingResult`, `VModelMappingResult`, `ComponentRegistrationResult`, `StyleIsolationResult`, `ImportExportChainResult`, `DeepComponentVerifyReport`, `RouteComponentMappingResult`, `ApiTypeDefResult`, `DependencyGraphResult`, `DeepStageVerifyReport`, `InitConfigVerifyResult`, `VisualPageDiff`, `VisualVerifyResult`, `ProjectVerifyOptions`, `ProjectVerifyReport`, `HumanGateDecision`, `VERIFIER_VERSION`, `DOM_DIFF_THRESHOLD` 等 — 均在脚本内导出。

## v3.0 深度验证详解

### L1 深度映射验证

| 验证项 | 函数 | 核心检查内容 |
|--------|------|-------------|
| 交互逻辑映射 | `verifyInteractionMapping` | React事件处理器（onClick/onChange/…）→Vue事件（@click/@input/…）完整映射 |
| 响应式状态映射 | `verifyReactiveStateMapping` | useState/useReducer→ref/reactive正确性，未映射状态检出 |
| 生命周期映射 | `verifyLifecycleMappingDeep` | useEffect deps→watch deps精确匹配，cleanup→onUnmounted对应 |
| 条件渲染映射 | `verifyConditionalRenderMapping` | `{cond && <X/>}`→`v-if`，三元表达式→`v-if/v-else` |
| 列表渲染映射 | `verifyListRenderMapping` | `.map()`→`v-for :key`，key来源追踪 |
| v-model映射 | `verifyVModelMapping` | 受控组件（value+onChange）→`v-model`转换验证 |
| 组件注册验证 | `verifyComponentRegistration` | 使用的组件是否在components选项中注册 |
| 样式隔离验证 | `verifyStyleIsolation` | `<style scoped>`覆盖率，未scoped样式泄漏检测 |
| 导入导出链 | `verifyImportExportChain` | import路径解析、export可用性链路验证 |

**一键深度验证**：`verifyComponentDeep(reactPath, vuePath, projectPath)` 执行全部基础+9项深度检查，返回 `DeepComponentVerifyReport`。

### L2 深度内容验证

| 阶段 | 深度检查项 |
|------|-----------|
| 初始化 | vite.config.ts/tsconfig.json/main.ts/router/index.ts/package.json **内容**校验（非仅存在性） |
| 分析 | 页面/组件/API数量统计、双工程上下文验证、交互分析报告检查、迁移计划内容检查 |
| 转换 | 导入导出链验证、组件注册内容验证 |
| 修复 | 修复后文件重新验证（autoFixViolations → 重验） |
| 组装 | 路由内容验证、路由-组件映射、组件注册内容、Store模块内容、API类型定义完整性 |
| 验证 | 自举深度检查 |

### L3 深度项目验证

| 验证项 | 函数 | 说明 |
|--------|------|------|
| 路由-组件映射 | `verifyRouteComponentMapping` | 解析router/index.ts，验证每条路由的组件是否存在且可导入 |
| API类型定义 | `verifyApiTypeDefinitions` | 扫描src/api/目录，验证每个API函数是否有对应TypeScript类型定义 |
| 组件依赖图 | `verifyComponentDependencyGraph` | 构建views/components依赖图，检测循环依赖和缺失依赖 |

`verifyProjectStatic` v3.0 已集成以上三项深度检查。

## 回滚（摘要）

- **组件** `rollbackComponent`：单文件恢复与重转。
- **阶段** `rollbackStage`：配合阶段 Git / 备份策略（见脚本逻辑）。
- **项目** `rollbackProject`：回到迁移前快照。

细节与前置条件以 `ksp-verifier.ts` 实现为准。

## 资源路径

| 路径 | 用途 |
|------|------|
| [scripts/ksp-verifier.ts](scripts/ksp-verifier.ts) | 实现、默认阈值、**export 清单** |
| [references/verification_spec.md](../references/verify/verification_spec.md) | 语义/DOM/阻断规则等规格 |
| [references/report_templates.md](../references/verify/verification_spec.md) | 报告结构与占位符 |
| [references/human_gate.md](../references/verify/human_gate.md) | 流水线阶段人工门禁与展示规范 |
| [references/changelog.md](../references/verify/verification_spec.md) | v2.0 / v2.1 / v2.2 / v3.0 变更摘要 |
| [references/visual_setup.md](../references/verify/visual_setup.md) | 视觉对比依赖安装与 `verifyProject` 选项说明 |

## 与其他技能的关系

```
ksp-spec → ksp-utils → ksp-verifier →（各转换 / 组装技能）
```

- **ksp-spec**：规范校验数据源。
- **ksp-utils**：I/O、格式化、与规范对齐的基础校验。
- **ksp-verifier**：编排三级验证、门禁、回滚与报告。

## 维护说明

变更验证逻辑或导出 API 时：同步更新 `ksp-verifier.ts`、[verification_spec.md](../references/verify/verification_spec.md)、[report_templates.md](../references/verify/verification_spec.md)（若影响展示），并在 [changelog.md](../references/verify/verification_spec.md) 追加条目。
