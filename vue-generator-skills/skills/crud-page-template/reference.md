# CRUD Skill Reference

## Placeholder Convention

- `__module__`: module key, lower case, e.g. `customer`
- `__Module__`: PascalCase module name, e.g. `Customer`
- `__entity__`: entity type, e.g. `CustomerItem`
- `__pk__`: primary key, e.g. `id`

## Recommended Field Schema Structure

```ts
type FieldType = 'input' | 'select' | 'textarea' | 'date' | 'number'

type QueryField = {
  key: string
  label: string
  type: FieldType
  placeholder?: string
  options?: Array<{ label: string; value: string }>
}

type TableColumn = {
  key: string
  title: string
  width?: number
  align?: 'left' | 'center' | 'right'
  kind?: 'text' | 'tag' | 'datetime'
}

type FormField = {
  key: string
  label: string
  type: FieldType
  required?: boolean
  visibleInCreate?: boolean
  visibleInEdit?: boolean
  options?: Array<{ label: string; value: string }>
}
```

## Field Confirmation Policy

Use this policy on every CRUD request:

1. If field definitions are missing, ask first and wait for confirmation.
2. Minimum required confirmation: query fields, table columns, create/edit form fields, enum options.
3. Style source must be confirmed:
   - from-scratch project -> use skill default style baseline (`default-style-spec.md`)
   - existing website/project -> inherit existing style
4. Only when user explicitly accepts defaults can generation proceed without custom field input.
5. Keep a short "confirmed field snapshot" in the response before generation.

## Backend Intake Strategy

When user wants backend auto-integration, use this strategy:

1. Ask for API materials proactively (Swagger URL, endpoint docs, sample payloads).
2. If materials are incomplete, ask only the minimum missing fields:
   - list endpoint + pagination mapping
   - create/update/delete endpoints
   - auth strategy
3. Do not block Phase A delivery due to missing backend docs.
4. Mark unknown backend points as TODO in API module and provide a "missing info checklist".

## Style Strategy

Default behavior:

- If no other style baseline is provided, use `default-style-spec.md`.
- If user says development is based on an existing site, read representative existing pages first and reuse the same style tokens, spacing, and visual hierarchy.

Do not do:

- Mixing default style and inherited style in the same module without user approval.

## Status Tag (Hard Visual Contract)

When rendering table status as a capsule tag ("启用/禁用" etc):

1. Follow `default-style-spec.md` -> **Status Tag Spec (Hard Rules)** for:
   - font size / line height / padding / radius / font weight
   - tag color tokens
2. Prefer semantic mapping via `statusMeta` (shared) instead of hardcoding classes in the view.
3. Avoid per-page overrides: do not change tag geometry across modules.

## Query/Table Layering Contract

Default style pages must keep clear visual separation:

1. Search/filter area uses `query-card`.
2. Data table area uses `table-card`.
3. Both areas should be independent cards and should not be merged into one flat block.
4. In visual review, query area and table area should be distinguishable at first glance.

## Adaptive Table Density Contract

Generated pages must support both sparse and dense column scenarios without manual repaint:

1. Sparse columns (few fields): table should stretch and fill card width.
2. Dense columns (many fields): table should keep readable column widths and provide horizontal scroll.
3. Recommended CSS baseline:
   - `.table-card { overflow-x: auto }`
   - `table { width: 100%; min-width: 100%; table-layout: auto }`
   - `th, td { min-width: 120px; white-space: nowrap }`
4. Do not allow dense-column squeezing as a "normal" state.

## Modal Long-Form Safety Contract

When form fields are many, modal interaction must remain usable:

1. Modal has viewport-safe max height.
2. Body scrolls inside modal (`overflow-y: auto`).
3. Footer action buttons remain visible/clickable (sticky footer recommended).
4. "Create/Save" button must always be reachable without relying on page-level scroll.

## Pixel Baseline Policy (Default Style A)

When user chooses style **A** ("默认风格"):

1. Treat this repository's `page-user` layout as the pixel baseline:
   - header row + `query-card` + `table-card` + right-aligned pager
2. Ensure the generated page uses the same spacing + density defaults unless user requests otherwise.
3. For dense tables (many columns), prefer horizontal scroll over squeezing columns.

## Scaffold vs Duplication Strategy

This skill is scaffold-first for speed, but should be abstraction-aware:

1. Module count 1-2: prioritize delivery speed, allow local duplication.
2. Module count >= 3: start extracting repeated logic into shared layers:
   - `src/composables/useCrudPage.ts`
   - shared table/tag/status render helpers
   - shared export helper
3. Module count >= 5: enforce "reuse before copy":
   - if same logic appears in 3+ modules, extract it before adding more modules.
4. Keep module-specific fields local, but centralize behavior contracts.

## Enforced Shared Layers (when module count >= 3)

When the project enters the extraction stage, generate/reuse these shared layers first:

1. `src/composables/useCrudPage.ts`
   - pagination/query/load/reset standard flow
2. `src/utils/toastText.ts`
   - unified toast title/description formatter using `｜`
3. `src/utils/statusMeta.ts`
   - centralized status-to-label/status-to-tag-style mapping
4. `src/utils/exportExcel.ts`
   - unified Blob download and export helpers

Rule:

- New modules should consume shared layers instead of re-implementing equivalent logic.
- If local business behavior is truly special, keep the delta local and document why.

## Store Contract Suggestion

Minimum state:

- `loading`
- `list`
- `total`
- `page`
- `pageSize`
- `query`
- `showCreateModal`
- `showEditModal`
- `showDetailModal`
- `toastText`

Minimum actions:

- `loadList`
- `resetQuery`
- `openCreate`
- `openEdit`
- `openDetail`
- `submitCreate`
- `submitEdit`
- `removeById`
- `exportList`

### Backend-ready error handling baseline

For backend-ready modules, store should classify common errors and keep toast semantics unified:

1. `401` -> `登录失效｜请重新登录后重试`
2. `403` -> `无权限操作｜请联系管理员开通权限`
3. `5xx` -> `<动作>失败｜服务异常，请稍后重试`
4. business/network fallback -> `<动作>失败｜<后端消息或默认文案>`

Recommended:

- centralize mapping in one helper (e.g. `resolveErrorToast(err, actionLabel)`)
- wrap `load/create/update/delete/export` with `try/catch`
- keep success toast unchanged

### View-level load failure UX baseline

Recommended generated behavior:

1. Store exposes:
   - `loadError: boolean`
   - `errorText: string`
2. On list loading failure:
   - set `loadError = true`
   - write mapped message to `errorText`
3. View table card shows an inline error panel with:
   - title (`数据加载失败`)
   - error message
   - retry button calling `loadList()`
4. Hide pager when load-fail panel is active.

## Export Strategy

### Front-end export (small dataset)

- Get current filtered list in memory
- Map headers via export columns
- Export via `xlsx`-compatible helper if already present

### Back-end export (large dataset)

- Call export endpoint with current query
- Receive Blob
- Trigger download
- Show `导出成功｜文件已下载` style toast

## Backend API Mapping Guide

Recommended rule: keep view/store contract stable, adapt backend in API module only.

### Frontend stable contracts

- List request params: `page`, `pageSize`, query fields
- List response: `list`, `total`, `page`, `pageSize`
- CRUD methods:
  - `get__Module__List(params)`
  - `create__Module__Item(payload)`
  - `update__Module__Item(payload)`
  - `delete__Module__Item(id)`
  - `export__Module__Excel(params)`

### Backend mapping example

If backend uses:

- request: `current`, `size`
- response: `{ records, totalCount, current, size }`

then map in API layer:

```ts
const res = await http.get('/xxx/list', { params: { current: params.page, size: params.pageSize, ... } })
return {
  list: res.data.records,
  total: res.data.totalCount,
  page: res.data.current,
  pageSize: res.data.size,
}
```

### Endpoint checklist

Before backend-ready delivery, confirm:

1. list endpoint with pagination + query
2. create endpoint
3. update endpoint
4. delete endpoint
5. detail endpoint (optional)
6. export endpoint (optional; Blob preferred)
7. auth header/cookie strategy

### Minimum required to start auto integration

1. base URL / request client location
2. list endpoint + pagination mapping
3. create/update/delete endpoints
4. auth strategy

Optional (can be deferred with TODO):

- detail endpoint
- export endpoint
- full business error code map

### Error handling suggestion

Map backend errors to unified toast:

- create fail -> `创建失败｜<后端消息>`
- update fail -> `保存失败｜<后端消息>`
- delete fail -> `删除失败｜<后端消息>`
- export fail -> `导出失败｜<后端消息>`

### Integration output contract

After backend integration, assistant should output:

1. Mapped endpoint summary table (list/create/update/delete/export)
2. Request/response field mappings
3. Remaining unknown/TODO items
4. Verification result (build/lints + manual API path checks)

## Route Naming

- path: `/__module__`
- name: `__module__`
- meta.title: use Chinese display name

## Done Definition

A module is considered done only if:

1. Build passes
2. Modal close chain works (`X/overlay/ESC`)
3. Pagination + query + reset are functional
4. Export button wired
5. Toast format follows project standard
6. Project documentation is updated when the target repository requires it
