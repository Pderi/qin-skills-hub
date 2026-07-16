# Default Style Spec

This file defines the default visual style baseline used by `crud-page-template`.
If a target project has no existing style baseline, generate pages using this spec.

In this repository, this spec is aligned with the current website style.

Quick guidance:

- If user says "使用默认风格", apply this file directly.
- If user says "与当前网站对齐", prioritize reading existing page styles and only use this file as fallback.

## Design Tokens

- Primary color: `#4f46e5`
- Primary hover: `#4338ca`
- Text primary: `#111827`
- Text secondary: `#4b5563`
- Muted text: `#6b7280`
- Border color: `#e5e7eb`
- Card background: `#ffffff`
- Page background: `#f9fafb`
- Query card background: `#f8faff` (subtle cool tint)
- Table card background: `#fcfdff` (subtle neutral tint)
- Table header background: `#f8fafc`
- Success tag bg: `#dcfce7`, text: `#166534`
- Neutral tag bg: `#f3f4f6`, text: `#4b5563`
- Warning tag bg: `#fef9c3`, text: `#854d0e`
- Danger tag bg: `#fee2e2`, text: `#991b1b`

### Alert Tokens

- Red alert bg: `#fee2e2`, text: `#991b1b`, border: `#fca5a5`
- Orange alert bg: `#ffedd5`, text: `#9a3412`, border: `#fdba74`
- Yellow alert bg: `#fef9c3`, text: `#854d0e`, border: `#fde047`

## Radius / Spacing

- Card radius: `12px`
- Input/button radius: `8px`
- Small control vertical padding: `5px`
- Default control vertical padding: `8px`
- Section gap: `16px`
- Card inner padding: `14px`

## Component Rules

### Buttons

- Primary: filled primary background + white text
- Outline: white background + gray border + dark text
- Ghost: transparent background, hover light gray

### Table

- Header font size: `13px`, medium weight
- Row font size: `13px`
- Row border: `1px solid #e5e7eb`
- Row hover: light gray background (`#f8fafc`)
- Prefer a subtle layered look:
  - page background != card background
  - query card and table card can use slightly different light tones

### Page Layering Contract (Hard Rules)

For default style generated CRUD pages:

- Query area and table area must be two independent cards:
  - query card class: `query-card`
  - table card class: `table-card`
- Both should be wrapped with a common `card` base style (radius + border + white base).
- Query card and table card must keep subtle tint difference:
  - query card: cool tint (`#f8faff`)
  - table card: neutral tint (`#fcfdff`)
- Do not render query bar and table in one flat mixed container.

### Pixel Baseline (Hard Rules)

Default style A must be **pixel-aligned** to the `page-user` baseline layout (this repository's `UserView`):

- Header row: title left, actions right
- Two cards: `query-card` then `table-card`
- Query grid columns: `repeat(2, minmax(220px, 320px))`
- Pager aligns right inside table card

### Table Density / Overflow (Default Strategy)

To avoid both "columns squeezed together" and "few columns crowded on one side":

- Keep `.table-card { overflow-x: auto }` always on.
- Table should be full-width by default:
  - `table { width: 100%; min-width: 100%; table-layout: auto }`
- Enforce per-column minimum width to prevent dense-column squeezing:
  - `th, td { min-width: 120px; white-space: nowrap }`
  - operation column recommended `min-width: 140px`
- Result:
  - few columns: table stretches and fills card width
  - many columns: table exceeds container and horizontal scrollbar appears automatically

### Status Tag Spec (Hard Rules)

This spec targets the small capsule tags used in tables, e.g. "启用/禁用".

Token mapping (recommended semantics):

- **enabled / active / success** -> Success tag
- **disabled / inactive / neutral** -> Neutral tag
- **warning / pending** -> Warning tag
- **error / failed / danger** -> Danger tag

Geometry:

- Display: `inline-flex`
- Align: `align-items: center`
- Radius: `999px`
- Font size: `12px`
- Line height: `18px`
- Font weight: `500`
- Padding: `3px 10px`
- Min width: `44px` (optional but recommended to keep "启用/禁用" stable)
- Text align: `center` (if min-width is used)

Color:

- Success: background `#dcfce7`, text `#166534`
- Neutral: background `#f3f4f6`, text `#4b5563`
- Warning: background `#fef9c3`, text `#854d0e`
- Danger: background `#fee2e2`, text `#991b1b`

Usage rules:

- Do not invent per-page tag padding/radius/size; always follow this spec.
- Status rendering should go through a shared mapper (e.g. `statusMeta`) once module count >= 3.

### Form

- Label size: `12px`, medium weight
- Input border: `1px solid #d1d5db`
- Input text size: `13px`

### Modal

- Width: `560px ~ 620px` (responsive within viewport)
- Must support close chain: `X / overlay / ESC`
- Footer actions align right with `8px` gap
- For long forms (many fields), modal must remain operable:
  - `modal` uses max-height constraint (e.g. `calc(100vh - 48px)`)
  - `modal-body` scrolls internally (`overflow-y: auto`)
  - `modal-footer` stays visible and clickable (sticky bottom recommended)

### Toast

- Position: bottom-right fixed
- Dark background (`#111827`) + white text
- Support both:
  - single-line text
  - two-line mode split by `｜` (title + description)

## When Inheriting Existing Project Style

If user requests "based on existing site/project":

1. Read representative existing page files first.
2. Reuse existing class naming and spacing hierarchy.
3. Keep behavior conventions (modal close chain, toast structure) unless user requests otherwise.
