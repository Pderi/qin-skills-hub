# React → 目标落盘路径（AI 决策 + 规范校验）

> 版本: 2.0.0  
> **规范真值（按优先级）**：  
> 1. 仓库根 `VUE3_CODING_GUIDELINES_ksp.md` §2（目录树 + 分层职责）  
> 2. `ksp-spec` → `DIRECTORY_SPEC` / `layerResponsibilities`（机器可读，含 `hooks/`、`svg-icon/` 等补充项）  
> 3. 本文件（迁移场景下的决策流程与禁止项）

---

## 1. 分工（AI 为主，脚本为辅）

| 角色 | 职责 | 不负责 |
|------|------|--------|
| **AI（analyze）** | 读 React 目录、`routes`、import 图、已有 `targetPath` 存量；产出 **`proj-context/analyze/KSP_PATH_MATRIX.md`**；写入 `migrate-task.md` 的 **`targetFile`（审定值）** 与一行 **`pathRationale`** | 不镜像 `src/app/**`；不臆造未读过的源文件 |
| **AI（convert 2.0）** | 以任务表 `targetFile` 落盘；对照 §2 分层；冲突时先改矩阵备注再写码 | 不用脚本启发式覆盖已审定路径 |
| **脚本** | 扫描文件清单；`getPageTargetPath` 等仅输出 **`suggestedTarget`（仅供参考）**；`KspValidator.validateKspPath()` **门禁** | **不**作为 `targetFile` 唯一真值 |

**无人工/AI 审阅时**：无人值守流水线可暂用脚本 `suggestedTarget` 填任务表，但须在报告中标记 `pathSource: script-suggested`，且闭合 analyze 前仍建议 AI 覆写。

---

## 2. 目录约束（与 `VUE3_CODING_GUIDELINES_ksp.md` §2 对齐）

### 2.1 目标树（摘要）

与指南一致的核心层：

| 层 | 路径 | 职责（摘自指南） |
|----|------|------------------|
| 页面 | `src/views/<feature>/index.vue` | 页面编排；调 `api`、`useStore` |
| 壳布局 | `src/views/layout/`（`index.vue` + 如 `header.vue`） | 顶栏、侧栏、`router-view`；与路由表对齐 |
| 公共组件 | `src/components/**/*.vue` | 可复用 UI；props/emit；尽量不直接调 api |
| 接口 | `src/api/*.ts` | HTTP + 类型；走 `@/utils/request` |
| 状态 | `src/store/modules/*.ts` | 扩展 Pinia 模块 |
| 工具 | `src/utils/`（含 `request.ts`） | 横切与通用函数 |
| 入口 | `src/App.vue`、`src/lib.ts`、`src/main.ts` | 根组件与 框架注入 |

`ksp-spec` 另含 **`src/hooks/`**、**`src/svg-icon/`** 等，指南树为简版；迁移时按源文件语义落入对应层即可。

### 2.2 硬边界（P0 — 脚本可校验）

- ❌ 新建 **`src/app/**`**（React 目录镜像）
- ❌ 业务页面 **`src/views/<Name>.vue`**（缺 `<feature>/` 目录的扁平页）
- ❌ 页面壳放进 **`src/components/Layout.vue`**（壳应在 **`views/layout/`**）
- ✅ **存量**：目标工程已有非 目标路径 → **不搬迁**；本 task **新写**文件仍按审定 目标路径；矩阵中标注 `legacyPath` / `newPath`

### 2.3 软决策（AI 在矩阵中写明理由）

- **`<feature>` 目录名**：优先与 **React Router `path`**、侧栏配置、已有 `src/router/index.ts` 一致；仅当无路由信息时，才用文件名 kebab-case。
- **页面 vs 组件**：读 import 与路由表；仅被单页引用的 Dialog 仍多为 **`components/`**，除非团队约定页面私有目录（须在矩阵注明）。
- **`Layout.tsx` 在 `pages/`**：→ `src/views/layout/index.vue`（非 `components`）。
- **`routes.tsx` / `App.tsx`**：不生成业务页 SFC；分别归 **route task** / **`App.vue`**。

### 2.4 参考映射（默认启发，可被 AI 覆盖）

| React 常见源 | 典型目标路径 | 备注 |
|--------------|---------------|------|
| `**/pages/<Name>.tsx` | `src/views/<feature>/index.vue` | `<feature>` 由 AI 定 |
| `**/components/<Sub>.tsx` | `src/components/<Sub>.vue` | 保留 `ui/`、`charts/` 子路径 |
| `**/api/*.ts` | `src/api/*.ts` | |
| `**/utils/*.ts` | `src/utils/*.ts` | |
| `**/hooks/*.ts` | `src/hooks/*.ts` | 指南简版未画，spec 支持 |

---

## 3. 分析阶段产物（AI 必写）

**路径**：`{targetPath}/proj-context/analyze/KSP_PATH_MATRIX.md`  
**模板**：`ksp-intelligent-analyzer/references/ksp_path_matrix_template.md`

闭合 analyze 前检查：

- [ ] 每个待迁 `.tsx/.jsx` 页面/组件在矩阵中有一行
- [ ] `migrate-task.md` 的 `targetFile` 与矩阵 **审定列** 一致
- [ ] `TARGET_PROJECT_CONTEXT.md` §4/§5 与矩阵一致
- [ ] 无未解释的 `src/app/` 新路径

---

## 4. 转换阶段 2.0（写码前）

1. 读 `migrate-task`：`sourceFile`、`targetFile`、`pathRationale`（若有）。
2. 读 `KSP_PATH_MATRIX.md` 对应行。
3. 用 `KspValidator.validateKspPath(targetFile)`（或对照 §2.2）做 **门禁**；不通过则 **修正路径或矩阵**，不得直接落盘。
4. **禁止**：用脚本 `suggestedTarget` 覆盖任务表已审定路径（除非任务表显式标注 `pathSource: script-suggested` 且尚未 AI 审阅）。
5. 落盘后 batch 摘要记录：`taskId | targetFile | validated | notes`。

---

## 5. 与路由 / assemble

- 审定路径确定后，**route / assemble** 维护 `src/router/index.ts` 的 `component` 动态 import，与矩阵一致。
- convert **不得**再建第二套 `src/app/pages`。
