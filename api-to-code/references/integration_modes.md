# Integration Modes — Output Scope per Batch

Selected at **DOC_CONFIRM** (user can say "仅 API 层" etc.). Stored in `workflow-state.json` and `project-conventions.json` as `integrationMode`.

---

## Modes

### `full_page` (default)

Generate per batch / page:
- TypeScript types
- API functions
- State management (if needed)
- Page skeleton
- Router entries
- Env / runtime config hints
- Mock handlers (if mock library detected)

**Happy path default** — user says `开始对接` without specifying mode.

---

### `api_layer`

Generate only:
- TypeScript types
- API functions
- Optional shared types in `common.ts`

Skip: store, page, router.

Use when pages already exist or another team owns UI.

User triggers: `仅 API 层` / `api_layer` / `不要生成页面`.

---

### `single_endpoint`

Incremental add for **one endpoint** (or user-specified short list).

- Append types + one API function to existing module files
- Smart patch within `@api-to-code` regions only
- No new batch plan unless user asks

User triggers: `只对接 GET /api/user/list` / `单个接口`.

Set `activePage` to existing page name or `shared`.

---

### `change_impact` (API_CHANGE default suggestion)

Only files listed in `diff-from-*.json` impact analysis.

- Modified pages → smart patch
- New pages → full generation for that page only
- Deprecated → `@deprecated` markers, no delete

Often combined with `api_layer` for backend-only field changes.

---

## Mode × Verification

| Mode | Recommended verify |
|------|-------------------|
| `full_page` | static → mock → manual_live |
| `api_layer` | static (required) |
| `single_endpoint` | static |
| `change_impact` | static + diff review |

---

## Batch Plan Adjustments

When mode is not `full_page`, task plan output should list **files only for that mode**:

```
api_layer plan example:
  批次1 UserList → src/types/user.ts, src/api/user.ts
  批次2 UserCreate → append to src/types/user.ts, src/api/user.ts
```

Update `workflow-state.json.totalBatches` to match.
