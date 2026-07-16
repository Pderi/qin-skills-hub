# CRUD Templates Index

This directory contains reusable template snippets for scaffolding a CRUD module.

Backend docking guide: see `../backend-integration-guide.md`.

## File List

- `src_types___module__.ts.tpl`
- `src_api_modules___module__.ts.tpl`
- `src_stores___module__.ts.tpl`
- `src_views___module____Module__View.vue.tpl`
- `src_views___module___schema.ts.tpl`
- `src_composables_useCrudPage.ts.tpl`
- `src_utils_exportExcel.ts.tpl`
- `src_utils_toastText.ts.tpl`
- `src_utils_statusMeta.ts.tpl`
- `docs_pages_page___module__-实施计划.md.tpl`

## How to Use

0. Run "field confirmation gate" first (see `../SKILL.md`). Do not generate files before fields are confirmed.
0.5 Ask visual guidance question:
   - A: use default style (`../default-style-spec.md`)
   - B: align with current website style
1. Deliver Phase A first (static page + interaction + mock data).
2. Send API intake card and collect backend docs/info.
3. Confirm style source:
   - from-scratch: use skill default style baseline (`../default-style-spec.md`)
   - based on existing site: inherit existing style first
4. Replace placeholders from `reference.md`:
   - `__module__`
   - `__Module__`
   - `__entity__`
   - `__pk__`
5. In `src_api_modules___module__.ts.tpl`, choose API mode:
   - `USE_MOCK = true` for prototype/mock stage
   - `USE_MOCK = false` for backend-ready stage, then fill endpoint TODOs
6. Write files to target paths.
7. Register route and menu entry if required.
8. Run build and lint checks.
9. Update project docs.

API intake template: see `../api-intake-template.md`.

## Extraction Stage Note

When project module count reaches 3 or more:

1. Prefer shared layers from templates before creating module-local duplicates.
2. Reuse `useCrudPage`, `toastText`, `statusMeta`, `exportExcel`.

## Visual Contracts (Hard)

- **Status tags** ("启用/禁用/告警级别"等) must follow `../default-style-spec.md` -> **Status Tag Spec (Hard Rules)**.
- **Adaptive table density**: sparse columns must fill width; dense columns must trigger horizontal scroll (no squeezing).
- **Long-form modal safety**: modal body scroll + visible footer buttons, so create/save is always clickable.
- **Load-fail UX**: table area should show inline error state + retry action when list loading fails.
