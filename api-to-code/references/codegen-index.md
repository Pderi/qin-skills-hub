# Code Generation — Progressive Loading Index

**Do NOT load the entire `code_generation.md` into context.** Load this index first, then only the sections listed below.

Full templates remain in `references/code_generation.md` (search by `## N.` headings).

---

## Step 1: Read conventions

Always read `.api-versions/project-conventions.json` first.

---

## Step 2: Load only these sections

| Condition | Load from `code_generation.md` |
|-----------|--------------------------------|
| Always | §0 Framework Detection (branching rules only) |
| Always | §1 TypeScript Type Definitions |
| Always | §2 API Call Functions — **one framework variant only** |
| `integrationMode === full_page` | §3 State Management (matching framework) |
| `integrationMode === full_page` | §4 Page Skeleton (matching framework + UI lib) |
| `integrationMode === full_page` | §5 Router Configuration |
| `kspFramework === true` | §0.1 KSP Hard Constraints (full block) |
| `framework === react` | §4 React subsections only (skip Vue blocks) |
| `framework === vue3` | §4 Vue subsections only (skip React blocks) |
| `mockLibrary` set or user wants mock | §7 Mock Data Generation |
| Env hints needed | §6 Environment Variable Configuration |
| Every generated file | §8 File Header Convention |

---

## Step 3: OpenAPI context slice

For current `activePage`, load from `.api-versions/{version}/page-api-map.json` the API list, then extract **only those paths** from `openapi.json` (by path key). Never paste full openapi into the chat.

---

## Step 4: KSP extra reference

If `kspFramework === true`, also read project file `VUE3_CODING_GUIDELINES_ksp.md` at repo root when present.

---

## Section line anchors (approximate)

Use Read tool with offset/limit on `code_generation.md`:

| Section | Start heading |
|---------|---------------|
| §0 | `## 0. Framework Detection` |
| §0.1 KSP | `### §0.1 KSP Hard Constraints` |
| §1 Types | `## 1. TypeScript Type Definitions` |
| §2 API | `## 2. API Call Functions` |
| §3 Store | `## 3. State Management` |
| §4 Pages | `## 4. Page Skeleton Code` |
| §5 Router | `## 5. Router Configuration` |
| §6 Env | `## 6. Environment Variable` |
| §7 Mock | `## 7. Mock Data Generation` |
| §8 Headers | `## 8. File Header Convention` |

---

## Types: prefer deterministic codegen

Before LLM-generating types, check `project-conventions.json.codegenTool`:

- If set → run that script, then only patch api/pages
- If not set → use §1 templates

---

## Patching rules (unified)

- **Not AST** — use marker regions and `diff-from-*.json` field paths
- **Types**: prefer regen from OpenAPI slice or codegen tool; patch only `@api-to-code` regions in hand-mixed files
- **Pages**: patch only between `// @api-to-code-start` / `// @api-to-code-end`
- **Backup**: copy to `.api-versions/{version}/code-backup/` before any write batch
