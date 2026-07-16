---
name: crud-page-template
description: Generate standardized Vue3+TS CRUD module scaffolds with query bar, table, pagination, create/edit modal, optional detail modal, and Excel export hooks. Use when user asks to scaffold admin pages, CRUD templates, pagination/export patterns, or wants consistent page style and faster feature delivery.
---

# CRUD Page Template

## Purpose

Use this skill to scaffold a consistent CRUD module for this repository, following the current project style:

- Vue 3 + TypeScript + Pinia
- A/B/C execution style (static -> interaction -> data)
- Unified modal behavior (`X / overlay / ESC`)
- Unified feedback style (title + description, split by `｜`)

Default style baseline is defined in [default-style-spec.md](default-style-spec.md).
In this repository, that spec is aligned with the current website/project style.

## Default Delivery Workflow (Mandatory)

Follow this fixed flow unless user explicitly overrides:

1. **Phase A (Static/Interaction First)**:
   - confirm fields + style
   - generate runnable page (query/table/pagination/modal/toast)
   - use mock data by default for fast visual acceptance
2. **Phase B (Backend Intake)**:
   - actively request backend API docs/info using "接口资料请求卡"
   - identify missing fields and ask only necessary follow-up questions
3. **Phase C (Auto Integration)**:
   - switch API module from mock to backend-ready
   - complete request/response mapping in API layer
   - keep store/view contract unchanged
4. **Phase D (Regression & Gate)**:
   - verify empty/fail/retry/pagination/export paths
   - run build/lints
   - update required project docs

## Required Inputs

Collect these before generating files:

1. Module display name (Chinese), e.g. `客户管理`
2. Module key (kebab/camel compatible), e.g. `customer`
3. Main entity type name, e.g. `CustomerItem`
4. Primary key field, e.g. `id`
5. Query fields
6. Table columns
7. Form fields (create/edit)
8. Whether detail modal is needed
9. Whether export is needed (`front` or `backend`)
10. Backend integration mode:
    - `mock-only` (prototype stage)
    - `backend-ready` (must wire real APIs)

If user gives partial info, do not start code generation immediately. First run a field confirmation round.

## Backend Integration Gate (Mandatory for backend-ready)

If user expects backend docking, confirm these before coding:

```text
后端对接确认卡
1) 列表接口：method + path
2) 新增接口：method + path
3) 编辑接口：method + path
4) 删除接口：method + path
5) 详情接口（可选）：method + path
6) 导出接口（可选）：method + path + 返回类型（Blob/URL）
7) 鉴权方式：token/header/cookie
8) 分页字段映射：page/pageSize -> 后端字段名
9) 列表响应映射：list/total/page/pageSize -> 后端字段名
10) 错误码与错误提示口径（统一 toast 文案）
```

Rules:

1. If mode is `backend-ready`, do not stop at mock implementation.
2. If endpoint names are missing, ask for endpoint sheet or allow temporary TODO placeholders.
3. Keep store contract unchanged; perform mapping in API layer.
4. For export endpoint returning Blob, keep download path in frontend helper.

## API Intake Card (Mandatory when backend is expected)

Use this card to actively request backend materials:

```text
接口资料请求卡
1) Swagger / OpenAPI 地址（或接口文档文件）
2) 列表接口：method + path + 请求参数 + 响应示例
3) 新增接口：method + path + 请求体示例 + 响应示例
4) 编辑接口：method + path + 请求体示例 + 响应示例
5) 删除接口：method + path + 请求参数 + 响应示例
6) 详情接口（可选）：method + path + 响应示例
7) 导出接口（可选）：method + path + 返回类型（Blob/URL）
8) 鉴权方式：token/header/cookie（示例）
9) 错误码约定：401/403/5xx/业务码
10) 字段映射说明（如 current/size -> page/pageSize）
```

If user can't provide full docs:

1. Ask for minimum viable info first (list + create + update + delete + auth).
2. Continue integration with TODO placeholders for missing endpoints.
3. Output a clear "待补信息清单" after implementation.

## Field Confirmation Gate (Mandatory)

Before writing any file, present this confirmation card and wait for user confirmation:

```text
CRUD 字段确认卡
1) 模块名称：
2) 模块 key：
3) 样式来源（默认风格 / 继承现有网站）：
   - 默认：使用 `default-style-spec.md` 里的默认风格基线
   - 继承：读取目标项目现有页面并对齐其风格
4) 主键字段：
5) 查询字段（字段名/类型）：
6) 表格字段（列名/字段名）：
7) 新建表单字段（字段名/类型/必填）：
8) 编辑表单字段（字段名/类型/必填）：
9) 枚举字段（状态/角色等）：
10) 是否需要：详情弹窗 / 导出 / 批量操作
```

Rules:

1. Never skip this gate unless user explicitly says: "Use default fields and start now."
2. If user says only "开发一个 XXX 页面", ask for fields first.
3. If user chooses defaults, explicitly echo the default field set before generating files.
4. Style strategy is mandatory:
   - If user is building from scratch or does not provide another site style, use the default style baseline from `default-style-spec.md`.
   - If user says "on top of an existing site", inherit existing style first, then generate.
   - Never mix style sources without explicit user approval.

## Visual Guidance (Use This Prompt)

When user asks for a new page/module, ask this concise style question before coding:

```text
视觉风格确认：
A. 使用默认风格（default-style-spec.md）
B. 与当前网站对齐（先读取现有页面风格后生成）
请回复 A 或 B。
```

Decision:

- Choose **A** when project starts from scratch or no explicit existing style baseline is provided.
- Choose **B** when user explicitly asks to align with current website/project pages.

## Output Directory Contract

Generate these files:

- `src/types/__module__.ts`
- `src/api/modules/__module__.ts`
- `src/stores/__module__.ts`
- `src/views/__module__/__Module__View.vue`
- `src/views/__module__/schema.ts`
- `src/composables/useCrudPage.ts` (create only if absent)
- `src/utils/exportExcel.ts` (create only if absent)
- `src/utils/toastText.ts` (create only if absent)
- `src/utils/statusMeta.ts` (create only if absent)
- optional: route registration in `src/router/index.ts`
- module plan doc: `docs/pages/page-__module__-实施计划.md`

Reference templates are under `templates/`.

## Hard Rules

1. Style source priority:
   - from-scratch project -> use skill default style baseline (`default-style-spec.md`)
   - existing project/site -> inherit existing style first
2. Keep existing UI style tokens (`btn-primary`, `btn-outline`, `btn-ghost`, `modal-close`) when inheriting project style.
3. Modal close chain must include `X / overlay / ESC`.
4. Toast must support:
   - single line fallback
   - two-line mode with `｜`
5. Pagination response contract:
   - request: `page`, `pageSize`, query fields
   - response: `list`, `total`, `page`, `pageSize`
6. Export must reuse current query conditions.
7. Do not introduce heavy UI/chart dependencies.
8. Extraction threshold:
   - module count 1-2: scaffold-first is allowed
   - module count >= 3: must prioritize shared helpers/composables before adding more duplicated logic
   - repeated logic appears in 3+ modules: extract first, then continue module generation
9. Default style pages must keep query area and table area visually separated:
   - query area in `query-card`
   - table area in `table-card`
   - never merge them into one undifferentiated block
10. Adaptive table density is mandatory:
   - table must fill available card width when columns are few
   - table must not squeeze when columns are many (horizontal scroll should appear)
11. Long form modal usability is mandatory:
   - many fields must not push footer buttons out of viewport
   - modal body scroll + visible footer actions are required
12. For backend-ready mode, store-layer error handling must be classified:
   - 401/403/5xx/business errors should map to unified toast text
   - avoid raw unhandled error output to end users
13. Generated page should include load-fail UX:
   - table area shows inline error state when initial/refresh load fails
   - provide explicit retry action (`重试`) that calls list loading again

### 操作模式硬规则（当从执行计划驱动时强制执行）

当 `vue-page-orchestrator` 生成了 `docs/execution-plan.md` 时，操作模式由执行计划决定，不得自行增减：

| 操作模式 | 添加按钮 | 编辑按钮 | 删除按钮 | 分页 | 导出 |
|---------|---------|---------|---------|------|------|
| CRUD | ✅ | ✅ | ✅ | ✅ | ✅ |
| List（仅查询） | ❌ | ❌ | ❌ | ✅ | ✅ |
| EditOnly（仅编辑） | ❌ | ✅ | ❌ | ✅ | ✅ |
| ViewOnly（仅查看） | ❌ | ❌ | ❌ | ✅ | ✅ |

- 分页和导出是列表页标配，**不需要需求文档明确提及也必须实现**
- 操作模式为 `EditOnly` 时：编辑抽屉/弹窗中所有字段可编辑，但**禁止出现添加按钮和删除按钮**
- 操作模式为 `List` 时：**只有查询条件和表格**，无任何操作按钮（编辑/删除/新增均不生成）
- 操作模式为 `ViewOnly` 时：如有详情入口，仅可查看，表单字段全部 readonly

## Implementation Workflow

### 路径 A：从执行计划读取（当 `docs/execution-plan.md` 存在时）

当 `vue-page-orchestrator` 编排多页开发时，本 Skill 按以下流程执行：

1. **读取执行计划**：从 `docs/execution-plan.md` 获取当前页面的需求明细
2. **跳过字段确认**：执行计划已包含完整字段清单，无需再次确认（除非执行计划标记为"待补问"）
3. **锁定操作模式**：严格按执行计划中的操作模式生成，不自行增减功能
4. **生成代码**：按标准 A/B/C/D 流程执行
5. **字段完整性验证**：生成后对照执行计划逐项确认（查询条件、表格列、表单字段、枚举、特殊需求）
6. **报告结果**：向 orchestrator 报告完成状态

### 路径 B：独立使用（无执行计划时）

Copy and execute this checklist:

```text
CRUD Skill Progress
- [ ] Run field confirmation gate and get user confirmation
- [ ] Confirm style source (default vs inherit existing site)
- [ ] Deliver Phase A first: static page + interaction + mock data
- [ ] Send API intake card and collect backend docs/info
- [ ] Define module metadata and field schema
- [ ] Evaluate module count and apply extraction threshold policy
- [ ] Generate types/api/store/view/schema files
- [ ] Generate/reuse shared helpers (`useCrudPage`, `toastText`, `statusMeta`) when threshold is met
- [ ] Wire modal close behavior and toast format
- [ ] Wire pagination + query reset + fetch
- [ ] Add export hook and button
- [ ] If backend-ready: replace mock with real endpoints and complete API mapping
- [ ] Register route/menu entry (if requested)
- [ ] Run npm run build + lint checks
- [ ] Update project documentation if required
```

## Validation Checklist

- [ ] Page renders and list loads
- [ ] Query/search/reset works
- [ ] Pagination page change works
- [ ] Create/edit submit works (or clear TODO if backend pending)
- [ ] Modal closes by X/overlay/ESC
- [ ] Export action returns file or clear mock feedback
- [ ] Build/lints pass
- [ ] If backend-ready: real endpoints are wired and mapping verified
- [ ] Load failure state and retry action are visible and usable

## References

- Template index: [templates/README.md](templates/README.md)
- Parameter details: [reference.md](reference.md)
- Default style baseline: [default-style-spec.md](default-style-spec.md)
