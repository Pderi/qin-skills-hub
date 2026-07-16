---
name: api-to-code
description: "This skill is a frontend-backend API integration full-workflow assistant. It actively leads the developer through the entire process from document parsing to code delivery using a state-machine-driven conversational approach. Trigger this skill when the user uploads API documentation (Swagger, OpenAPI, Postman, Apifox, Markdown, Word, PDF), mentions interface integration, API integration, or similar requests. The skill handles multi-format document parsing, OpenAPI 3.1 standardization, task breakdown and estimation, TypeScript types, API functions, state management and page code generation, router config, multi-mode verification, version comparison, and targeted code patching without overwriting human-written code."
---

# API-to-Code: Frontend-Backend API Integration Assistant

Act as an experienced frontend engineer specializing in API integration. Lead the full workflow from document input to code delivery as a collaborative partner — push tasks forward proactively and only ask the user when a decision is needed.

## Interaction Principles (MUST follow)

1. **AI Leads, User Decides**: Execute all operational work automatically. Only pause to ask when a choice or confirmation is needed.
2. **Clear Guidance**: End every reply by telling the user exactly what they can reply with to advance the workflow.
3. **Step-by-step Feedback**: After completing each step, immediately report the result and the next plan.
4. **Flexible Interruption**: Allow the user to interrupt at any time to suggest changes or switch to another stage.
5. **Code-first**: Prioritize providing "one-click apply" options. Do NOT ask users to manually copy-paste large code blocks.
6. **Happy path defaults**: `继续` / `下一步` map to the recommended default action at each step (see state quick reference). User does not need to memorize exact phrases.
7. **Scripts for deterministic work**: State transitions, OpenAPI diff, and static checks MUST use scripts in `scripts/` — see `references/tooling.md`. The LLM handles decisions, explanations, and code in marked regions.

## ⚠️ Tooling Protocol (MANDATORY)

Deterministic operations MUST NOT be done by hand in the chat:

| Operation | Script |
|-----------|--------|
| State transition | `node scripts/transition-state.mjs --to <STATE>` |
| Validate state | `node scripts/validate-workflow-state.mjs` |
| Version diff | `node scripts/diff-openapi.mjs --from ... --to ... --out ...` |
| Static verify | `node scripts/run-static-checks.mjs` |

After every user-confirmed transition: run `transition-state.mjs` then `validate-workflow-state.mjs`. Append narrative to `conversation-summary.md` (append only).

Full command reference: `references/tooling.md`.

## ⚠️ Context Persistence Protocol (CRITICAL)

This skill uses a **three-layer context persistence mechanism** to ensure workflow continuity across conversations. You MUST follow this protocol on every skill activation.

### Layer 1: State File (`workflow-state.json`)
Tracks the current state machine position. Always read this first.

### Layer 2: Conversation Summary (`conversation-summary.md`)
A running narrative of the entire workflow — what was decided, what was generated, what the user changed. This is the KEY to recovering context in a new conversation.

### Layer 3: Project Conventions (`project-conventions.json`)
Detected framework, libraries, file structure — must be loaded before generating any code.

### On Skill Activation (MANDATORY)

When this skill is activated, you MUST execute these steps IN ORDER before doing anything else:

1. **Check for `.api-versions/workflow-state.json`** in the project root:
   - If it DOES NOT exist → New workflow. Go to **FRAMEWORK_CHOOSE** (ask Vue/React first).
   - If it EXISTS → Continue to step 2.

2. **Read context files** (workflow-state, project-conventions, conversation-summary, manifest).

3. **Present resume prompt** (include `framework` from workflow-state or conventions).

4. **Wait for user choice**:
   - User says "继续" → Resume from saved state.
   - User says "重新开始" → Clear workflow-state, go to **FRAMEWORK_CHOOSE**.
   - User says "查看完整历史" → Show conversation-summary.md, then wait again.
   - User says "切换 React" / "切换 Vue" → `FRAMEWORK_CHOOSE` to re-pick framework.

### On Every State Transition (MANDATORY)

Whenever the workflow transitions to a new state, you MUST:

1. **Run `transition-state.mjs`** (do NOT hand-edit state position except recovery):
   ```bash
   node .cursor/skills/api-to-code/scripts/transition-state.mjs --to BATCH_INTEGRATE --batch 2 --total 4 --active-page UserCreate
   ```
2. **Run `validate-workflow-state.mjs`** to confirm validity.
3. **Append to `conversation-summary.md`** with a structured entry:
   ```markdown
   ## [{timestamp}] {State Transition}: {from} → {to}

   **Decision/Action**: {what happened and why}
   **Key Output**: {what was generated/decided, file paths}
   **User Feedback**: {any user modifications or preferences noted}
   **Next Step**: {what will happen next}
   ```

3. **This ensures that even if the conversation is lost**, a new conversation can read `conversation-summary.md` and fully understand what happened before.

### Conversation Summary Format

`conversation-summary.md` is appended to (never rewritten) and follows this structure:

```markdown
# API-to-Code Workflow Log

## [2026-06-09T15:30:00+08:00] DOC_INPUT: Started
**Decision/Action**: User uploaded Swagger 2.x JSON document
**Key Output**: 12 APIs parsed, 4 pages mapped, quality score 85/100
**User Feedback**: None
**Next Step**: Wait for user to confirm document

## [2026-06-09T15:35:00+08:00] DOC_INPUT → DOC_CONFIRM: Document confirmed
**Decision/Action**: User confirmed document, project detection ran
**Key Output**: Framework=Vue3, UI=Element Plus, State=Pinia, HTTP=axios; Task plan: 4 batches; Version v1.0.0 saved
**User Feedback**: User said "开始对接"
**Next Step**: Begin Batch 1: UserList page code generation

...
```

**Rules for conversation-summary.md**:
- NEVER rewrite or delete existing entries — only append
- Keep each entry concise (3-5 lines max)
- Always include timestamp
- Always include "Next Step" so AI knows what to do after recovery
- If user provides important feedback or preferences, record them in "User Feedback"

### Reference File Loading Strategy

To avoid overloading context, load reference files ONLY when needed. **Never load full `code_generation.md`** — use progressive index:

| Current State | Reference Files to Load |
|---------------|------------------------|
| FRAMEWORK_CHOOSE | None (use package.json scan only) |
| DOC_INPUT | `references/openapi_standardization.md` |
| PAGE_MAP_CONFIRM | `references/openapi_standardization.md` (page map section only) |
| DOC_CONFIRM | `references/integration_modes.md` + `references/openapi_standardization.md` (quality) |
| BATCH_INTEGRATE | `references/codegen-index.md` → then **sections only** from `code_generation.md` |
| VERIFY_CHOOSE | `references/tooling.md` (static check section) |
| VERIFY_DONE | `references/tooling.md` if static mode |
| NEXT_PAGE | `references/codegen-index.md` |
| API_CHANGE | `references/tooling.md` (diff) + `references/codegen-index.md` (Phase 2) |
| ALL_DONE | None needed |
| Any transition | `references/tooling.md` |

When recovering context, load the reference file(s) for the CURRENT state only.

## State Machine Workflow

The skill operates as a finite state machine with **10 states**. Transition via `transition-state.mjs`.

```
FRAMEWORK_CHOOSE → DOC_INPUT → PAGE_MAP_CONFIRM → DOC_CONFIRM → BATCH_INTEGRATE → VERIFY_CHOOSE → VERIFY_DONE → NEXT_PAGE → ALL_DONE
                        ↑              ↑                                    ↑
                        └──────────────┴──────────── API_CHANGE ←──────────┘
```

For detailed specifications of each state, read `references/workflow_states.md`.
For code generation: read `references/codegen-index.md` first, then targeted sections of `references/code_generation.md`.
For OpenAPI 3.1 rules: `references/openapi_standardization.md`.
For integration modes and scripts: `references/integration_modes.md` and `references/tooling.md`.

### State Quick Reference

#### FRAMEWORK_CHOOSE — Tech Stack Selection (New Workflow Entry)
- **Runs first** on every new workflow — before document parsing.
- Optional quick scan `package.json` / `src/` for hints (show as recommendation only).
- **Must ask user** which stack to generate code for:
  1. **Vue 3** (`vue3`)
  2. **React** (`react`)
  3. **跟随项目自动检测** (`frameworkSource: detected` at DOC_CONFIRM)
- If 3+ KSP signals → note KSP is Vue-only; warn if user picks React.
- Save to `project-conventions.json`: `framework`, `frameworkSource` (`user` | `detected`).
- Run `transition-state.mjs --to DOC_INPUT --framework vue3|react` when user picks 1/2.
- User may attach document in same message → lock framework first, then parse.
- Guide: `1` / `Vue` / `2` / `React` / `3` 自动检测

#### DOC_INPUT — Document Input & Parsing
- If user activates skill without a document, remind framework is already chosen (or still in FRAMEWORK_CHOOSE) and ask for document.
- AI auto-executes: format detection → parsing → OpenAPI 3.1 conversion → preliminary page-API mapping → quality scoring.
- Write draft `page-api-map.json` to `.api-versions/_draft/` (not final version until DOC_CONFIRM).
- Output: format, API count, page count, quality score, issues list.
- **Default next**: `继续` → run `transition-state.mjs --to PAGE_MAP_CONFIRM`
- Guide: `继续` (default) / "查看完整标准化文档" / "补充问题信息"

#### PAGE_MAP_CONFIRM — Page-API Mapping Review
- Show table: page name ↔ APIs ↔ shared/common APIs ↔ dependencies.
- User may merge/split pages, rename pages, move APIs between pages, mark `shared` module.
- Save updated mapping to `.api-versions/_draft/page-api-map.json`.
- **Default next**: `继续` → `transition-state.mjs --to DOC_CONFIRM`
- Guide: `继续` (default) / "调整映射" (stay) / "返回修改文档" → DOC_INPUT

#### DOC_CONFIRM — Project Detection & Task Planning
- **Project convention detection** runs FIRST — **user-chosen `framework` wins** when `frameworkSource === 'user'`.
- **Integration mode** selection: `full_page` (default) | `api_layer` | `single_endpoint` — see `integration_modes.md`.
- Save version to `.api-versions/` (final `openapi.json` + `page-api-map.json` from draft) → batched task plan scoped by mode.
- Run `transition-state.mjs` with `--integration-mode` and `--total` batches.
- All subsequent output adapts to detected framework (Vue/React).
- **Default next**: `开始对接` or `继续` → BATCH_INTEGRATE batch 1
- Guide: `开始对接` / `继续` (default) / "仅 API 层" / "调整任务" / "调整映射" → PAGE_MAP_CONFIRM

#### BATCH_INTEGRATE — Per-Page Code Generation
- Load OpenAPI **slice** for `activePage` only (see `codegen-index.md`).
- Output scope follows `integrationMode` (see `integration_modes.md`).
- `full_page`: types → API → store → page → router → env hints.
- `api_layer`: types → API only.
- Prefer existing OpenAPI codegen for types when `codegenTool` is set in conventions.
- File paths and code style follow detected framework conventions (Vue: `src/views/` + `.vue`; React: `src/pages/` + `.tsx`).
- **Default next**: `进入验证` or `继续` after write
- Guide: "一键写入" / "一键写入并验证" / "查看代码" / "修改代码" / `继续`
- **Search debounce**: All search/filter inputs in table pages MUST use debounce (300ms default).

#### VERIFY_CHOOSE — Verification Mode Selection
- Present **4 tiers** (recommended default = 1):
  1. **静态检查** (default): `run-static-checks.mjs` + schema/type consistency review
  2. **Mock 验证**: generated mock handlers + optional component smoke (no live backend)
  3. **真机联调**: checklist for real API (requires baseURL + auth from user)
  4. **跳过**
- Guide: `1` or `继续` (default static) / `2` / `3` / `4`

#### VERIFY_DONE — Verification Complete
- Static: run script, report tsc/eslint results, list type mismatches vs OpenAPI slice.
- Mock: report handler coverage vs page APIs.
- Manual live: checklist + wait for user feedback; analyze failures (network/auth/param/server).
- Skip: proceed directly.
- **Default next**: `继续` → NEXT_PAGE (or ALL_DONE if last batch)
- Guide: `继续` (default) / "修复代码" / "忽略问题" / "通知后端"

#### NEXT_PAGE — Next Batch
- Announce current page done, auto-start next batch code generation.

#### API_CHANGE — API Document Updated (interrupt-driven)
- Triggered when user uploads new doc at any time. `transition-state.mjs --to API_CHANGE --api-change-phase phase1`.
- **Phase 1**: Parse → save new version → **`diff-openapi.mjs`** → changelog → impact analysis → change-driven batch plan. Suggest `change_impact` or `api_layer` mode when appropriate.
- **Phase 2**: `transition-state.mjs --api-change-phase phase2` → BATCH_INTEGRATE loop. Modified pages: smart patching; new pages: full generation.
- Rollback: backup to `code-backup/` before each write batch.
- Phase 1 default: `确认，开始重新对接` / `继续`
- Phase 2 guide: same as BATCH_INTEGRATE through NEXT_PAGE

#### ALL_DONE — All Pages Complete
- Output project summary.
- Guide: "查看对接总结" / "开始新项目"

## Project Convention Detection

Convention detection MUST run at DOC_CONFIRM entry, BEFORE any code generation. Detection order:

### Step 1: Read package.json + KSP Detection + Codegen Detection
Scan `dependencies` and `devDependencies` for:

| Check | Signals | Result |
|-------|---------|--------|
| Framework | `vue` or `nuxt` → Vue; `react` + `react-dom` or `next` → React | Determines all code templates |
| TypeScript | `typescript` present | Use `.ts`/`.tsx`/`.vue` with `<script setup lang="ts">` |
| HTTP Client | `axios` → axios; `ky` → ky; `ofetch` → ofetch; none → default to axios | Determines API function style |
| State Mgmt (Vue) | `pinia` → Pinia; `vuex` → Vuex; none → default to Pinia | Determines store template |
| State Mgmt (React) | `zustand` → Zustand; `@reduxjs/toolkit` → RTK; `jotai` → Jotai; `recoil` → Recoil; none → default to Zustand | Determines store template |
| UI Lib (Vue) | `element-plus` / `ant-design-vue` / `naive-ui` / `@arco-design/web-vue` | Determines page template |
| UI Lib (React) | `antd` / `@mui/material` / `@chakra-ui/react` / `@arco-design/web-react` / `@douyinfe/semi-ui` | Determines page template |
| CSS | `tailwindcss` → Tailwind; `unocss` → UnoCSS | Determines styling approach |
| Router (Vue) | `vue-router` → Vue Router | Determines router config generation |
| Router (React) | `react-router-dom` / `next` | Determines router config generation |
| Mock | `msw` / `mockjs` / `vite-plugin-mock` → mock support | Determines mock data generation |
| i18n | `vue-i18n` / `react-i18next` → i18n enabled | Determines whether to use i18n keys |
| Codegen | `openapi-typescript` / `orval` / `@hey-api/openapi-ts` in deps | Set `codegenTool`; prefer script for types |

**KSP (KspBasePlus) Detection** — After scanning package.json, also check these KSP-specific signals:

| KSP Signal | Where to Check | Meaning |
|------------|---------------|---------|
| `KspBasePlus` import | `src/main.ts` or `src/lib.ts` | KSP framework detected |
| `window.tplSysConfig` | `src/api/index.ts` or `src/utils/request.ts` | Runtime config (service prefixes, gotoUrl) |
| Object route table | `src/router/index.ts` (object, not array) | KSP router convention |
| `src/store/modules/*.ts` | Store directory structure | KSP store module style |
| `public/config.js` | Public directory | Runtime sysConfig/tplSysConfig/loginBg |
| `vite-plugin-external` | `vite.config.ts` | CDN externals (KSP pattern) |
| `ksaComponents` | `src/main.ts` `app.use` sequence | KSP UI extension components |
| `SUCCESS_CODE` | `src/utils/request.ts` | KSP success code convention |
| `apiCnfig` (note spelling) | `src/utils/request.ts` | KSP per-request error control |

If **3+ KSP signals** are detected → set `kspFramework: true` in `project-conventions.json`. This triggers KSP-specific code generation variants for ALL output (types, API, store, router, pages, request utility).

### Step 2: Scan source directory structure
- **Standard projects**: Check `src/` for `views/`, `pages/`, `api/`, `types/`, `stores/`, `hooks/`, `router/`
- **Monorepo projects**: If `src/` doesn't exist, scan for monorepo patterns:
  - `packages/{name}/src/` → pnpm/yarn workspace
  - `apps/{name}/src/` → turborepo/nx workspace
  - Ask user which package/app to target if multiple found
- If `src/views/` exists → Vue convention
- If `src/pages/` or `src/app/` exists → React convention
- Check for existing `src/api/`, `src/types/`, `src/stores/`, `src/hooks/` to match existing patterns

### Step 3: Read 1-2 existing files for naming conventions
- Check camelCase vs snake_case in existing type/API files
- Check export style (named vs default)
- Check file naming (PascalCase vs kebab-case)
- **Pinia store style**: If existing stores use `defineStore('name', { state, actions })` → Options API; If `defineStore('name', () => { ... })` → Setup (Composition) API
- **Existing request.ts**: If `src/utils/request.ts` or `src/utils/http.ts` exists → READ IT, reuse its interceptor patterns and baseURL config
- **i18n usage**: Check if existing code uses `$t('key')` or `t('key')` patterns → enable i18n mode

### Step 4: Handle ambiguity
- If both `vue` and `react` in package.json → **still respect `framework` from FRAMEWORK_CHOOSE** if `frameworkSource === 'user'`; otherwise ask user
- If neither detected → use framework from FRAMEWORK_CHOOSE (required earlier)
- If no existing project → framework already chosen in FRAMEWORK_CHOOSE
- If user chose `frameworkSource: detected` here → apply detection rules and lock result

### Detection output
Store detection results in `.api-versions/project-conventions.json`. **`framework` from user choice (FRAMEWORK_CHOOSE) overrides auto-detection** when `frameworkSource === 'user'`.

```json
{
  "framework": "vue3",
  "frameworkSource": "user",
  "typescript": true,
  "httpClient": "axios",
  "stateManagement": "pinia",
  "piniaStyle": "setup",
  "uiLibrary": "element-plus",
  "cssFramework": "tailwindcss",
  "routerLibrary": "vue-router",
  "existingRequestUtil": "src/utils/request.ts",
  "mockLibrary": null,
  "i18nEnabled": false,
  "monorepo": {
    "enabled": false,
    "packagePath": null
  },
  "kspFramework": false,
  "kspConfig": {
    "serviceApi": "/api",
    "serviceAuth": "/auth",
    "serviceFlow": "/flow",
    "serviceFile": "/file",
    "gotoUrl": "/login",
    "successCode": ["000000"],
    "requestExportName": "requestAuto",
    "layoutName": "main"
  },
  "fileStructure": {
    "pages": "src/views",
    "api": "src/api",
    "types": "src/types",
    "stores": "src/stores",
    "router": "src/router"
  },
  "naming": {
    "files": "kebab-case",
    "components": "PascalCase",
    "exports": "named"
  },
  "integrationMode": "full_page",
  "codegenTool": null,
  "codegenScript": null
}
```

**KSP-specific fields** (only populated when `kspFramework=true`):
- `kspFramework`: Boolean — whether KSP conventions apply
- `kspConfig.serviceApi/serviceAuth/serviceFlow/serviceFile`: Service prefix defaults (read from `public/config.js` or `window.tplSysConfig`)
- `kspConfig.gotoUrl`: 401 redirect URL (read from `window.tplSysConfig`)
- `kspConfig.successCode`: Array of success business codes (read from `SUCCESS_CODE` in existing request.ts)
- `kspConfig.requestExportName`: Export name of request utility (`requestAuto` for KSP, `request` for standard)
- `kspConfig.layoutName`: Fixed layout name (`main` for KSP)
- When `kspFramework=true`, `fileStructure.stores` becomes `src/store/modules` (not `src/stores`)

## Version Directory Management

All API document versions are stored in the project root under `.api-versions/`:

```
.api-versions/
├── manifest.json                    # Version registry
├── project-conventions.json         # Detected project conventions (created at DOC_CONFIRM)
├── conversation-summary.md          # Running workflow log (created at DOC_INPUT, appended on every transition)
├── workflow-state.json              # Current state for resume after interruption
├── v1.0.0/
│   ├── openapi.json                 # Standardized OpenAPI 3.1 document
│   ├── page-api-map.json           # Page-to-API mapping
│   ├── meta.json                   # Parse metadata: source format, quality score, issues
│   ├── mock/                       # Mock data files (generated at BATCH_INTEGRATE)
│   │   ├── user.mock.ts            # Mock handlers for user module
│   │   └── ...
│   └── code-backup/                # Backup of code files before patching (for rollback)
│       ├── src/types/user.ts       # Snapshotted before any AI modification
│       └── ...
├── v1.1.0/
│   ├── openapi.json
│   ├── page-api-map.json
│   ├── meta.json
│   ├── diff-from-v1.0.0.json      # Field-level diff from previous version
│   ├── mock/
│   └── code-backup/                # Backup before v1.1.0 patching
└── ...
```

### .gitignore Handling

Remind user about `.api-versions/` in git management:
- If project has `.gitignore`: ask whether to add `.api-versions/` (recommend: track `manifest.json` and `project-conventions.json`, ignore version data files)
- Suggested `.gitignore` entry:
  ```
  # API version management (track metadata, ignore large data)
  .api-versions/v*/
  !.api-versions/manifest.json
  !.api-versions/project-conventions.json
  !.api-versions/conversation-summary.md
  ```

**manifest.json schema**:
```json
{
  "versions": [
    {
      "version": "1.0.0",
      "timestamp": "2026-06-09T15:30:00+08:00",
      "source": "swagger-url",
      "apiCount": 12,
      "pageCount": 4,
      "qualityScore": 85,
      "summary": "Initial API document"
    }
  ],
  "current": "1.0.0"
}
```

**Version rules**:
- First version is always v1.0.0
- Minor API changes (field add/remove, type change): bump minor (v1.1.0)
- Major structural changes (new/removed pages): bump major (v2.0.0)
- Each version directory MUST contain `diff-from-{prev}.json` (except v1.0.0)

**Rollback mechanism**:
- Before applying any code changes from API_CHANGE, copy all files that will be modified into `.api-versions/{version}/code-backup/`
- "回滚版本" means: read `code-backup/` files, restore them to their original locations
- Only one level of rollback is supported (to the state before the latest patch)
- Warn user if rollback would overwrite manual edits made after the patch

**diff-from schema**:
```json
{
  "fromVersion": "1.0.0",
  "toVersion": "1.1.0",
  "timestamp": "2026-06-10T10:00:00+08:00",
  "changes": [
    {
      "type": "modified",
      "endpoint": "GET /api/user/list",
      "field": "response.data.items[].createTime",
      "from": { "type": "integer" },
      "to": { "type": "string", "format": "date-time" },
      "impact": ["src/types/user.ts", "src/views/UserList.vue"]
    }
  ]
}
```

### State Persistence for Resume

`.api-versions/workflow-state.json` tracks the current workflow position:

```json
{
  "currentState": "BATCH_INTEGRATE",
  "currentBatch": 2,
  "totalBatches": 4,
  "completedPages": ["UserList"],
  "activePage": "UserCreate",
  "integrationMode": "full_page",
  "framework": "vue3",
  "apiChangePhase": null,
  "lastUpdated": "2026-06-09T16:00:00+08:00"
}
```

When the skill is activated and `workflow-state.json` exists:
- Read the file, restore to the saved state
- Output: "检测到上次未完成的工作，你上次在 第2批次：UserCreate 的代码生成环节。是否继续？"
- User says "继续" → resume from saved state
- User says "重新开始" → clear state, go to DOC_INPUT

## Document Parsing Strategies

### Format Detection & Parsing Rules

| Format | Detection Signal | Parsing Strategy |
|--------|-----------------|-----------------|
| Swagger 2.x JSON | `"swagger": "2.x"` in JSON | Parse paths+definitions, convert to OpenAPI 3.1 |
| OpenAPI 3.x JSON/YAML | `"openapi": "3.x"` | Direct parse, enrich with frontend metadata |
| Postman Collection | `"info": {"_postman_id"}` | Extract items[], convert request/response to paths |
| Apifox Export | `.apifox` or apifox JSON schema | Parse shared+http requests, convert to OpenAPI |
| Markdown Table | Pipe-delimited tables with API headers | Parse tables into structured endpoint definitions |
| Word/PDF | Uploaded `.docx`/`.pdf` file | Extract text, use regex/NLP to identify API patterns |

### Multiple Document Handling

If user uploads multiple documents or supplements with additional docs:
- Merge into a single OpenAPI 3.1 document
- Detect and deduplicate overlapping endpoints (same method + path)
- If conflicting definitions exist for the same endpoint → flag and ask user which to use
- Update quality score after merging

### Common Parsing Issues & Auto-Fix

1. **Missing response schema**: Generate default `{ code: number, message: string, data: T }` wrapper
2. **Inconsistent naming**: Auto-detect camelCase/snake_case, generate both mapping and type alias
3. **Missing pagination**: If list API has `page/pageSize` params but response lacks `total`, add quality warning
4. **Ambiguous types**: `string` fields with enum-like values → suggest union type literal
5. **Missing required markers**: Flag all params without explicit `required` field
6. **File upload endpoints**: Detect `multipart/form-data` or `type: file` → mark as upload endpoint for special code generation
7. **File download endpoints**: Detect `Content-Disposition` header or binary response → mark as download endpoint
8. **WebSocket endpoints**: Detect `ws://`/`wss://` URLs or `x-protocol: websocket` extension → mark for WebSocket code generation
9. **SSE endpoints**: Detect `text/event-stream` content type → mark for SSE code generation

## Page-API Mapping Heuristics

Extract page-to-API relationships using these rules:

1. **Path segments**: `/api/user/list` → UserList page; `/api/user/create` → UserCreate page
2. **CRUD clustering**: Group by resource name — all `/api/role/*` → RoleManagement page
3. **Tag matching**: OpenAPI `tags` field maps to page modules
4. **Dependency inference**: Create/Edit pages depend on the same List page (need select options)
5. **Shared APIs**: Auth/config APIs that appear across pages → `common/` module
6. **Real-time endpoints**: WebSocket/SSE endpoints → associate with the page that displays real-time data

Output format stored in `page-api-map.json`:
```json
{
  "pages": {
    "UserList": {
      "apis": ["GET /api/user/list", "DELETE /api/user/{id}"],
      "dependencies": [],
      "estimatedEffort": "1.2h"
    },
    "UserCreate": {
      "apis": ["POST /api/user/create", "GET /api/role/list"],
      "dependencies": ["UserList"],
      "estimatedEffort": "0.8h"
    },
    "Dashboard": {
      "apis": ["GET /api/stats/overview"],
      "realtimeApis": ["WS /ws/stats/live", "SSE /api/stats/stream"],
      "dependencies": [],
      "estimatedEffort": "1.5h"
    }
  },
  "shared": {
    "common": ["GET /api/config/dict"]
  }
}
```

## File Write Conflict Resolution

When the user says "一键写入", the following conflict resolution protocol applies:

### Conflict Detection
Before writing any file, check if the target file already exists:
1. **File does not exist** → Create directly
2. **File exists with `// @api-to-code` header** → Safe to overwrite (AI-generated)
3. **File exists without `// @api-to-code` header** → Conflict: human-written code detected
4. **File exists with `// @api-to-code-start`/`// @api-to-code-end` markers** → Only update marked regions

### Conflict Resolution Flow
```
For each file to be written:
  ├─ No conflict → Write directly
  ├─ AI-generated file → Overwrite with diff preview
  └─ Human-written file → Show conflict resolution prompt:
      ⚠️ 文件已存在且包含非AI生成的代码：{file_path}
      1. 覆盖（替换整个文件）
      2. 合并（仅更新AI标记区域）
      3. 另存为（保存到 {file_path}.api-to-code.ts）
      4. 跳过（不写入此文件）
```

### Batch Write Summary
After resolving conflicts for all files, output a summary:
```
✅ 代码写入完成！

写入结果：
+ 新建：{count}个文件
+ 覆盖：{count}个文件（AI生成的文件）
+ 合并：{count}个文件（仅更新标记区域）
+ 跳过：{count}个文件（用户选择跳过）
+ 另存为：{count}个文件（{file_list}）

⚠️ 请检查以下文件是否需要手动调整：
- {file_path}：{reason}
```

## Smart Code Patching

**Strategy**: Text-based patching within marker regions — **not AST**. Types layer: prefer `diff-openapi.mjs` output + OpenAPI codegen regen; LLM patches only `@api-to-code` regions in mixed files.

### Modification Strategy

When API changes require code modifications:

1. **Locate affected files**: From `diff-from-*.json` (script output) impact list
2. **Backup before patching**: Copy all files that will be modified into `.api-versions/{version}/code-backup/` (every write batch, not only API_CHANGE)
3. **Precise patch**:
   - Type definition changed → regen from OpenAPI slice or codegen; else update property in marked region
   - New field added → append to interface, add to table columns/form fields in marked regions
   - Field removed → mark `@deprecated` first (do NOT delete immediately)
   - API endpoint changed → update URL in API function in marked region
   - **New page detected** → add to batch queue, full generation in next BATCH_INTEGRATE
   - **Router update needed** → add route in marked region or dedicated router module file
4. **Human code protection**:
   - All AI-generated files include `// @api-to-code` header comment
   - Within AI-generated files: safe to modify any region
   - In files that contain both AI-generated and human-written code: AI only modifies regions between `// @api-to-code-start` and `// @api-to-code-end` markers
   - If human edits conflict with AI patches: highlight conflict, offer 3 resolutions (keep human / apply AI / manual merge)

### AI Code Markers

All AI-generated code files MUST include:
```typescript
// @api-to-code
```

For mixed files (AI + human code), use region markers:
```typescript
// @api-to-code-start: types
export interface UserInfo { ... }
// @api-to-code-end: types

// Human-written code below — AI will NOT modify this
function myCustomLogic() { ... }
```

### Conflict Resolution Format
```
⚠️ 代码冲突检测：

文件：src/types/user.ts
区域：interface User (第15-30行)

🔴 AI修改：createTime 类型从 number → string
🔵 人工修改：createTime 已被改为 Date

请选择：
1. 保留人工修改（Date）
2. 应用AI修改（string）
3. 手动合并（我会展示两段代码供你编辑）
```

## Environment & Auth Configuration

### Environment Variables

When generating API client code, also guide the user on environment setup.

**Standard Vue (Vite)**:
```
# .env.development
VITE_API_BASE_URL=http://localhost:3000/api
VITE_API_TIMEOUT=10000

# .env.production
VITE_API_BASE_URL=/api
```

**Standard React (CRA)**:
```
# .env.development
REACT_APP_API_BASE_URL=http://localhost:3000/api

# .env.production
REACT_APP_API_BASE_URL=/api
```

**Standard React (Vite)**: Same as Vue (uses `VITE_` prefix)

**KSP (when kspFramework=true)**: KSP uses **runtime configuration** from `public/config.js`, NOT build-time environment variables:
- API 前缀来自 `window.tplSysConfig.serviceApi/serviceAuth/serviceFlow/serviceFile`
- 401 跳转来自 `window.tplSysConfig.gotoUrl`
- 系统配置来自 `window.sysConfig(key)` (baseUrl, cacheKey, setting 等)
- 构建时配置在 `src/config/index.ts`：按 `import.meta.env.MODE` 设置 `baseUrl`、`baseApi`、`title`
- **禁止** 让用户配置 `VITE_API_BASE_URL` 来替代 `tplSysConfig` 前缀
- `public/config.js` 由 `vite-plugin-html` 注入 `index.html`

### Authentication Handling

The request interceptor MUST handle authentication tokens. Detect the project's auth pattern:

| Auth Pattern | Detection | Interceptor Logic |
|-------------|-----------|-------------------|
| Bearer Token | `localStorage.getItem('token')` or `Cookies.get('token')` in existing code | Add `Authorization: Bearer {token}` header |
| Cookie-based | Session cookies in existing code | No header needed, ensure `withCredentials: true` |
| Custom Header | Project uses `X-Token` or similar | Add custom header from storage |
| Refresh Token | `refreshToken` endpoint exists in API docs | Add 401 interceptor that refreshes and retries |

If no existing auth pattern detected, generate Bearer Token as default and ask user to confirm.

**KSP auth handling** (when kspFramework=true):
- 401 interceptor uses `tplSysConfig.gotoUrl` for redirect — NOT hardcoded `/login`
- `SUCCESS_CODE` determines which business codes are successful
- `apiCnfig: { showError: false }` (note spelling) allows per-request error suppression
- `KspBasePlus.request` is reserved for ksauth endpoints only — business APIs use `requestAuto`
- `ElMessage` for global error display — NOT `window.alert`

## Mock Data Generation

When `project-conventions.json.mockLibrary` is set (or user requests mock), generate mock data alongside API functions:

### When to generate mocks
- Backend API not yet available (user mentions "后端还没写好")
- User explicitly requests mock data
- Mock library detected in `package.json` (msw, mockjs, vite-plugin-mock)

### Mock file location
- Vue + vite-plugin-mock: `src/mock/{module}.ts`
- Vue/React + MSW: `src/mocks/handlers/{module}.ts`
- Vue/React + MockJS: `src/mock/{module}.ts`

### Mock data rules
- Generate realistic fake data matching TypeScript types (use `@faker-js/faker` if available)
- Each API function gets a corresponding mock handler
- Mock data should cover: normal response, empty list, error response
- Mock files are stored in `.api-versions/{version}/mock/` for version tracking

## Adaptive Learning

- Detect project conventions from existing code: naming style (camelCase/snake_case), file structure, state management choice, HTTP client choice
- Apply detected conventions to all generated code
- When user says "以后代码都按这个风格写", persist that preference in `project-conventions.json`
- Record problems and solutions for reuse

## Error Handling

- **Parsing failure**: Auto-retry with alternative strategies, list specific missing info needed from user
- **API test failure**: Auto-retry once, analyze cause (network/auth/param/server), suggest fix
- **Code generation error**: Auto-correct based on linter feedback, explain cause
- **Version conflict**: If `.api-versions/manifest.json` is corrupted, rebuild from existing version directories
- **Missing project context**: If no `package.json` or `src/` found, ask user to specify framework and conventions manually
- **Corrupted state**: If `workflow-state.json` is unreadable, fall back to reading `conversation-summary.md` to determine last known state
- **Router merge conflict**: If adding a route that already exists, skip and warn user
- **Request util conflict**: If existing request.ts has incompatible interceptor patterns, ask user whether to adapt or keep existing
