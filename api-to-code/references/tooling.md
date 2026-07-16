# Tooling — Deterministic Scripts (MANDATORY)

The api-to-code skill keeps **one conversational skill** for the user, but **deterministic tasks MUST use scripts** in this directory instead of relying on the LLM alone.

**Script root** (relative to this skill):
```
.cursor/skills/api-to-code/scripts/
```

Resolve from any project by walking up to find `package.json` or `.api-versions/`.

---

## When to Run Each Script

| Workflow moment | Script | Required? |
|-----------------|--------|-----------|
| Every state transition | `transition-state.mjs` | **YES** — after user confirms, before continuing |
| After transition | `validate-workflow-state.mjs` | **YES** — verify file is valid |
| API_CHANGE Phase 1 | `diff-openapi.mjs` | **YES** — produce `diff-from-*.json` |
| VERIFY_DONE (static mode) | `run-static-checks.mjs` | **YES** when user picks static or default verify |
| Optional sanity check | `validate-workflow-state.mjs` | On skill resume |

**Rule**: The LLM updates narrative in `conversation-summary.md` manually (append only). State **position** is owned by `workflow-state.json` updated **only** via `transition-state.mjs` (or explicit user edit).

---

## Commands

### 1. Transition state

```bash
node .cursor/skills/api-to-code/scripts/transition-state.mjs \
  --to PAGE_MAP_CONFIRM

node .cursor/skills/api-to-code/scripts/transition-state.mjs \
  --to BATCH_INTEGRATE \
  --batch 1 --total 4 --active-page UserList

node .cursor/skills/api-to-code/scripts/transition-state.mjs \
  --to API_CHANGE --api-change-phase phase1

node .cursor/skills/api-to-code/scripts/transition-state.mjs \
  --to NEXT_PAGE --complete-page UserList
```

Options:
- `--project-root <path>`
- `--to <STATE>`
- `--batch`, `--total`, `--active-page`
- `--integration-mode full_page|api_layer|single_endpoint|change_impact`
- `--api-change-phase phase1|phase2|null`
- `--complete-page <PageName>`

### 2. Validate current state

```bash
node .cursor/skills/api-to-code/scripts/validate-workflow-state.mjs
```

### 3. Diff OpenAPI versions

```bash
node .cursor/skills/api-to-code/scripts/diff-openapi.mjs \
  --from .api-versions/v1.0.0/openapi.json \
  --to .api-versions/v1.1.0/openapi.json \
  --out .api-versions/v1.1.0/diff-from-v1.0.0.json
```

Use the JSON output for impact analysis and smart patching — do NOT hand-diff large OpenAPI files in context.

### 4. Static checks (no network)

```bash
node .cursor/skills/api-to-code/scripts/run-static-checks.mjs
```

Runs `tsc --noEmit` or `npm run typecheck` / `npm run lint` when available.

---

## State Machine (script-enforced)

```
FRAMEWORK_CHOOSE → DOC_INPUT → PAGE_MAP_CONFIRM → DOC_CONFIRM → BATCH_INTEGRATE
    → VERIFY_CHOOSE → VERIFY_DONE → NEXT_PAGE → (BATCH_INTEGRATE | ALL_DONE)

API_CHANGE interrupts from any state (Phase 1 → Phase 2 → BATCH_INTEGRATE loop)
ALL_DONE → FRAMEWORK_CHOOSE (new project)
```

Invalid transitions are rejected by `transition-state.mjs`.

---

## OpenAPI Slice for Code Generation

When generating code for one page, inject **only** paths from `page-api-map.json` for that page into the prompt — not the full `openapi.json`. Full file stays on disk in `.api-versions/{version}/openapi.json`.

---

## Existing Codegen Tools

If the project already uses OpenAPI codegen, prefer it for **types layer**:

| Detected dependency | Action |
|---------------------|--------|
| `openapi-typescript` | Run project's codegen script for types; LLM generates api/pages only |
| `orval` | Same |
| `@hey-api/openapi-ts` | Same |

Record in `project-conventions.json`:
```json
{ "codegenTool": "openapi-typescript", "codegenScript": "npm run generate:api" }
```
