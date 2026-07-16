> **React→Vue 统一 Skill** · 阶段文档。用户只需 **@ `react-to-vue3`**；由根 `SKILL.md` 按 `currentPhase` 加载。

# Utils（工具库）

# Utils — 通用工具库

## 定位

React→Vue3 体系的**基础设施层**：文件系统、路径、格式化、日志、通用函数与规范校验。Formatter / KspValidator / 命名与目录相关行为均**对齐 `ksp-spec`**，不以本文件臆测规则。

## 强制顺序（不可跳过）

其他迁移技能或任务要使用本库时，按顺序执行：

1. **先处理 `ksp-spec`**：读取 `.cursor/skills/ksp-spec/SKILL.md`，并按需读取 `scripts/ksp-spec.ts`、`references/coding_guidelines_raw.md`（或 `getRawSpec` / `getFullSpec` 等价信息）。
2. **再处理本技能**：需要实现细节时读取 `scripts/ksp-utils.ts`；查签名与示例时读取 [references/api_reference.md](references/api_reference.md)。
3. **需要三级验证引擎时**：再加载 `ksp-verifier`（与 ksp-spec 文档中的流程一致）。

**原因**：Prettier 配置、校验规则、目录与命名映射均以 ksp-spec 为准；跳过 ksp-spec 会导致实现与规范漂移。

**代码生成/改写**：凡在本库脚本中新增或修改会落入目标工程的 TS/Vue 字符串模板，须与 ksp-spec `SKILL.md` 的 **「Code Generation Guardrails」**（G1–G12、W1–W10）及 **「⚠️ 易错点提醒」**一致；实现校验逻辑时以 `validateCode` 与 ksp-spec 模块数据为准，不得手写与规范冲突的规则。

**Cursor 等价**：在对话中 **只 @ `react-to-vue3`**，先读 [`references/spec/README.md`](../spec/README.md) 再读本节，详见 [`references/shared/mandatory_preload.md`](../shared/mandatory_preload.md)。

**产出检查（建议默认执行）**：

- 生成代码：`KspValidator.validateKspCode()`（**内部调用 `ksp-spec` 的 `validateCode()`**，与规范单一来源一致；支持本库扩展的 pattern 型 `customRules`）。
- 路径：`validateKspPath()`；命名：`validateKspNaming()`；格式化并自检：`Formatter.formatWithKspSpec()`（Prettier 来自 **`getPrettierConfig()`**）。

## 何时使用

- 读/写/复制/删除文件或目录；批量读写与 diff/备份。
- 路径标准化、相对/绝对路径、存在性判断（含 目录语义）。
- 使用 Prettier 约定格式化 TS/JS/Vue/JSON/Markdown。
- 结构化日志、计时、异步重试、执行 Shell。
- 字符串与 迁移场景命名转换（含 `convertNaming`、`screamingSnakeCase`）。
- 缓存、进度、环境/端口/简单 Git 辅助（见脚本实现）。

## 模块一览

| 模块 | 职责摘要 |
|------|----------|
| FileSystem | 安全读写、递归目录、JSON、复制删除、`ensureDir`、`stat` |
| PathUtil | 规范化、相对/绝对路径、片段提取、存在性与类型判断 |
| Formatter | `formatCode`、`formatWithKspSpec`（配置源自 ksp-spec） |
| Logger | 级别、彩色控制台、可选文件与轮转、`time` / `timeEnd` |
| Common | ID、大小写工具、`convertNaming`、数组/深拷贝/`retry`/`execCommand` |
| KspValidator | 代码/路径/命名/SFC 结构校验；与 ksp-spec 规则对齐 |
| Cache | LRU+TTL、`stats`（含 hitRate）、文件/内容键 |
| Progress | 多任务进度与 ETA |
| System | 环境、Node 版本、端口、浏览器、简易 Git 等 |
| BatchFS | 批量读写、备份恢复、`diffFiles`、`formatFiles` |

**约定**：避免 `any`；可能失败的异步 API 使用 `Result<T, E>`，调用方必须判断 `ok`。

```typescript
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E }
```

## KspConfig（校验扩展）

`validateKspCode(code, type, config?)` 可选第三参：

- `excludedRules?: string[]`
- `customRules?: Array<{ rule; message; severity; pattern: RegExp; suggestion? }>`
- 另有 `strictMode`、`maxConcurrency`、`cacheDir`、`customNaming` 等与脚本一致字段 — 以 `ksp-utils.ts` 内类型为准。

## 资源路径

| 路径 | 用途 |
|------|------|
| [scripts/ksp-utils.ts](scripts/ksp-utils.ts) | 完整实现与类型定义（修改或对接时必读） |
| [references/api_reference.md](references/api_reference.md) | 函数签名、参数、示例 |
| [references/changelog.md](references/changelog.md) | v2.1 修复与增强明细 |

## 与其他技能的关系

```
ksp-spec（规范源） → ksp-utils（工具实现） → ksp-verifier（验证引擎） → 各转换/组装技能
```

- **ksp-spec**：规范唯一来源。
- **ksp-utils**：把规范落到可调用 API；智能体应**读脚本**而非凭记忆编造 API。
- **ksp-verifier**：编排校验时可继续依赖本库的 FileSystem / Formatter / KspValidator。

## 维护说明

新增或变更公开 API 时：同步更新 `scripts/ksp-utils.ts` 与 [references/api_reference.md](references/api_reference.md)；若行为随 ksp-spec 变更，在 [references/changelog.md](references/changelog.md) 追加条目。
