# Workflow States — Detailed Specifications

This file contains the full specification for each state in the API-to-Code workflow. Reference this when detailed output format, user guidance, or transition rules are needed during state execution.

---

## State 0: FRAMEWORK_CHOOSE — Tech Stack Selection (New Workflow Entry)

**Trigger**: New workflow (no `workflow-state.json`) or user says "重新开始" / "切换框架".

**Prerequisite**: This state runs **before** document upload and parsing. Do NOT skip unless resuming an in-progress workflow with `framework` already locked in `project-conventions.json` (`frameworkSource: user`).

**AI auto-execute**:
1. Optional: read `package.json` and `src/` for hints (do not auto-lock without user confirm)
2. Detect KSP signals — if 3+, show note that KSP templates are Vue 3 only
3. Present framework choice to user

**AI auto-output format**:
```
你好！我是你的前后端接口对接助手。

在解析接口文档之前，请先确认**要生成哪套前端代码**（后续类型、页面、路由均按此生成）：

1. **Vue 3** — `src/views/*.vue`，默认 Pinia + Vue Router
2. **React** — `src/pages/*.tsx`，默认 Zustand + React Router
3. **跟随项目自动检测** — 读取 package.json / 目录结构后再定（DOC_CONFIRM 阶段锁定）

{optional_hint:
  💡 检测到项目依赖 vue → 推荐选 1
  💡 检测到 KspBasePlus → 仅支持 Vue 3（选项 1）
}

确认后请上传或粘贴**接口文档**（可与选项同一条消息发送）。

请回复 **1** / **Vue**、**2** / **React** 或 **3** 自动检测。
```

**On user choice**:
1. Write `.api-versions/project-conventions.json` (create or merge):
   ```json
   { "framework": "vue3", "frameworkSource": "user" }
   ```
   For option 3: `{ "frameworkSource": "detected" }` (framework filled at DOC_CONFIRM)
2. Run `transition-state.mjs --to DOC_INPUT --framework vue3|react` (omit `--framework` for option 3)
3. If user also provided document in same message → proceed to DOC_INPUT parsing immediately

**Transition rules**:
- User picks 1 / Vue / vue3 → DOC_INPUT with `framework: vue3`, `frameworkSource: user`
- User picks 2 / React / react → DOC_INPUT with `framework: react`, `frameworkSource: user`
- User picks 3 / 自动检测 → DOC_INPUT with `frameworkSource: detected`
- User uploads doc without picking → ask framework first, stay in FRAMEWORK_CHOOSE

---

## State 1: DOC_INPUT — Document Input & Parsing

**Trigger**: Framework locked in FRAMEWORK_CHOOSE; user provides or already provided document.

### Scenario A: User provides a document (same or next message)
AI auto-executes parsing immediately and outputs the result (see below). Show chosen framework in parse summary: `目标技术栈：Vue 3 | React`.

### Scenario B: In DOC_INPUT but no document yet
```
已选择技术栈：{Vue 3 | React | 待自动检测}

请上传或粘贴你的**接口文档**……（格式列表同前）

💡 若要更换技术栈，回复「切换 Vue」或「切换 React」。
```
Stay in DOC_INPUT until document provided.

---

**AI auto-execute** (when document is provided):
1. Detect document format (see SKILL.md "Document Parsing Strategies" table)
2. Parse the document content:
   - Swagger 2.x: Convert paths + definitions to OpenAPI 3.1
   - OpenAPI 3.x: Direct parse, enrich with frontend metadata
   - Postman: Extract items, convert request/response to OpenAPI paths
   - Apifox: Parse shared + HTTP requests, convert to OpenAPI
   - Markdown: Parse tables into structured endpoint definitions
   - Word/PDF: Extract text, use regex/NLP to identify API patterns
3. Convert to enhanced OpenAPI 3.1 standardized format (see `openapi_standardization.md`)
4. If multiple documents provided: merge, deduplicate, flag conflicts
5. Extract API-to-page mapping relationships (see SKILL.md "Page-API Mapping Heuristics")
6. Apply common auto-fixes (see SKILL.md "Common Parsing Issues & Auto-Fix")
7. Detect special endpoints: file uploads, file downloads, WebSocket, SSE
8. Generate document quality score (0-100) based on:
   - Completeness: Are all endpoints documented with request/response schemas? (30 points)
   - Consistency: Are naming conventions uniform? (20 points)
   - Type safety: Are all fields properly typed (not just "string" for everything)? (20 points)
   - Required markers: Are required/optional fields clearly marked? (15 points)
   - Examples: Do endpoints include request/response examples? (15 points)

**AI auto-output format**:
```
✅ 文档解析完成！

**解析结果概览**：

+ 文档类型：{format}
+ 总接口数：{count}个
+ 涉及页面：{page_count}个（{page_names}）
+ 文档质量评分：{score}/100分

**接口按页面分组**：

{page_api_groups, one per page:
  📄 {page_name}：{api_count}个接口
     - {method} {path} — {summary}
     - ...
}

**特殊接口**：
{if any:
  📤 文件上传：{method} {path}
  📥 文件下载：{method} {path}
  🔌 WebSocket：{path}
  📡 SSE：{method} {path}
}

**发现的问题与自动修复**：

{issue_list with fix status, e.g.:
  ⚠️ 已自动修复：`/api/user/list` 缺少响应 schema → 已生成默认 `{code, message, data}` 包装
  ⚠️ 需确认：`/api/user/create` 的 `roleIds` 参数类型模糊（string | number[]），已推断为 number[]
  ⚠️ 未修复：`/api/user/list` 缺少 `pageSize` 参数说明
}

我已经将文档转换为标准化OpenAPI 3.1格式，你可以：

+ 回复"查看完整标准化文档"查看详细内容
+ 回复"补充问题信息"告诉我缺失的内容（尤其是未修复的问题）
+ 回复"补充文档"继续上传其他文档（我会自动合并）
+ 回复"继续"进入页面映射确认（推荐）
+ 回复"确认无误，继续"同上
```

**Transition rules**:
- User says "确认无误，继续" / "继续" / "下一步" → Run `transition-state.mjs --to PAGE_MAP_CONFIRM` → PAGE_MAP_CONFIRM
- User says "查看完整标准化文档" → Show full standardized doc, stay in DOC_INPUT
- User says "补充问题信息" → Integrate supplementary info, re-parse affected parts, stay in DOC_INPUT
- User says "补充文档" → Wait for additional document, merge, stay in DOC_INPUT

**Draft output**: Write preliminary `page-api-map.json` to `.api-versions/_draft/page-api-map.json` (final copy at DOC_CONFIRM).

---

## State 2: PAGE_MAP_CONFIRM — Page-API Mapping Review

**Trigger**: User confirmed parsed document (from DOC_INPUT).

**AI auto-execute**:
1. Load draft or generated `page-api-map.json`
2. Present mapping table: page ↔ APIs ↔ dependencies ↔ shared APIs
3. Highlight low-confidence mappings (path heuristics only, no tag match, etc.)
4. Accept user adjustments: merge/split pages, rename, move API between pages, add `shared` entries

**AI auto-output format**:
```
📋 页面与接口映射确认

| 页面 | 接口数 | 接口 | 依赖页面 | 备注 |
|------|--------|------|----------|------|
| UserList | 3 | GET /api/user/list, ... | — | |
| UserCreate | 2 | POST /api/user/create, ... | UserList | 需角色下拉 |

📦 共享模块 common：GET /api/config/dict

⚠️ 待确认：
- GET /api/user/export 未自动映射到页面，建议归入 UserList 或 shared

你可以：
+ 回复"继续"确认映射，进入项目检测与任务规划（推荐）
+ 回复"调整映射"说明要如何合并/拆分/移动接口
+ 回复"返回修改文档"回到文档解析
```

**Transition rules**:
- User says "继续" / "下一步" / "确认映射" → Save to `.api-versions/_draft/page-api-map.json`, run `transition-state.mjs --to DOC_CONFIRM` → DOC_CONFIRM
- User says "调整映射" → Apply edits, stay in PAGE_MAP_CONFIRM
- User says "返回修改文档" → `transition-state.mjs --to DOC_INPUT` → DOC_INPUT

---

## State 3: DOC_CONFIRM — Project Detection & Task Planning

**Trigger**: User confirmed page-API mapping.

**AI auto-execute**:

### Step 3.1: Project Convention Detection (MUST run first)
Execute detection per SKILL.md. **If `frameworkSource === 'user'`**, keep user `framework` from FRAMEWORK_CHOOSE; only fill UI lib, HTTP client, stores, paths for that stack.

### Step 3.2: Integration Mode
Ask or infer mode (default `full_page`). See `integration_modes.md`:
- `full_page` — full stack per page
- `api_layer` — types + API only
- `single_endpoint` — one endpoint incremental

Store in `project-conventions.json` and pass to `transition-state.mjs --integration-mode`.

### Step 3.3: Save Document Version
1. Create `.api-versions/` directory in project root if not exists
2. Promote draft: copy `_draft/page-api-map.json` → `v1.0.0/page-api-map.json`
3. Save standardized document as version v1.0.0:
   - Write `.api-versions/v1.0.0/openapi.json`
   - Write `.api-versions/v1.0.0/meta.json`
   - Write/update `.api-versions/manifest.json`
4. Run `transition-state.mjs --to DOC_CONFIRM --integration-mode {mode}` (if not already)

### Step 3.4: Generate Task Plan
1. Analyze API dependencies between pages
2. Generate batched integration task plan with effort estimates
3. Determine file paths based on detected conventions (Vue: `src/views/`, React: `src/pages/`)
4. Identify special handling needed: file upload/download endpoints, auth requirements, WebSocket/SSE, mock data needs

**AI auto-output format** (adapts to detected framework):
```
✅ 文档已保存为版本 v1.0.0（目录：.api-versions/v1.0.0/）

**项目约定检测**：

+ 技术栈：{Vue 3 | React} + TypeScript
+ HTTP客户端：{axios | fetch | ky} {（已有 request.ts → 复用） | （新建）}
+ 状态管理：{Pinia (Setup风格) | Pinia (Options风格) | Zustand | ...}
+ UI组件库：{Element Plus | Ant Design | ...}
+ CSS方案：{Tailwind CSS | UnoCSS | ...}
+ 路由：{Vue Router | React Router | Next.js App Router}
+ 文件组织：{src/views/ | src/pages/} + {src/api/} + {src/types/} + {src/stores/ | src/hooks/} + {src/router/}
+ 认证方式：{Bearer Token | Cookie | X-Token | 未检测到 → 将使用默认Bearer Token}
+ 命名风格：{camelCase | snake_case}
+ 国际化：{已启用 (vue-i18n | react-i18next) | 未启用}
+ Mock支持：{msw | mockjs | vite-plugin-mock | 未启用}
{+ Monorepo：{package_path} | 不显示此行}

**KSP-specific output** (only when kspFramework=true):
```
✅ 文档已保存为版本 v1.0.0（目录：.api-versions/v1.0.0/）

**项目约定检测**：

+ 技术栈：Vue 3 + TypeScript + KspBasePlus（KSP框架）
+ HTTP客户端：axios → requestAuto（@/utils/request，KSP封装）
+ 状态管理：KspBasePlus useStore + src/store/modules/*.ts 扩展模块
+ UI组件库：Element Plus + ksaComponents
+ CSS方案：Less（scoped）
+ 路由：KSP对象路由表（layout.name='main'）
+ 文件组织：src/views/ + src/api/ + src/types/ + src/store/modules/ + src/router/
+ 认证方式：Bearer Token（从 localStorage） + tplSysConfig.gotoUrl（401跳转）
+ 命名风格：camelCase（变量/函数） / PascalCase（路由键、组件）
+ 国际化：{未启用}
+ Mock支持：{未启用}
+ 运行时配置：public/config.js（sysConfig + tplSysConfig + loginBg）
+ 服务前缀：serviceApi={value} / serviceAuth={value} / serviceFlow={value} / serviceFile={value}
+ 成功码：SUCCESS_CODE = ['000000']
+ 请求导出名：requestAuto

⚠️ KSP硬约束已激活：所有代码生成将遵循KSP规范（对象路由表、KSP Store模块、requestAuto + api.serviceApi前缀等）
```

**接口对接任务安排**：

总接口数：{total_apis}个，总页面数：{total_pages}个
预计总工时：{hours}小时（AI生成80%，人工审核调整20%）

{batch_list, ordered by dependency:
  📦 第1批次：{page_name}（{api_count}个接口，预计{hours}h）
     依赖：无
     接口：{method} {path}, {method} {path}, ...
  📦 第2批次：{page_name}（{api_count}个接口，预计{hours}h）
     依赖：{dep_page}
     接口：...
  ...
}

📦 共享模块：{shared_api_count}个公共接口 → src/api/common.ts

{if special endpoints:
 📎 特殊接口处理：
 + 文件上传：{endpoint} → 将生成 FormData 上传代码
 + 文件下载：{endpoint} → 将生成 Blob 下载代码
 + WebSocket：{endpoint} → 将生成 WebSocket 连接管理代码
 + SSE：{endpoint} → 将生成 SSE 事件流代码
}

💡 代码生成时将自动：
+ 复用你已有的 `request.ts`（如存在）
+ 为每个页面自动配置路由
+ 在请求拦截器中处理认证Token
{+ 生成Mock数据（后端未就绪时可使用） | 不显示此行}
{+ 使用i18n key替代硬编码中文 | 不显示此行}

你可以：

+ 回复"开始对接" / "继续"立即开始第一批次（推荐）
+ 回复"仅 API 层"使用 api_layer 模式并重新生成计划
+ 回复"调整任务"修改任务顺序、合并/拆分批次或调整工时
+ 回复"调整映射"返回 PAGE_MAP_CONFIRM
```

**Task ordering rules**:
- Sort by dependency DAG: pages with no dependencies first
- Shared/common APIs always in the first batch
- List/table pages before create/edit pages (edit pages often depend on list APIs for dropdowns)
- Each batch = one page (or group of tightly coupled pages that share state)
- Effort estimates: simple list page ~1h, form page ~0.8h, complex page (tabs/drawers/multi-step) ~1.5h, file upload page +0.3h, real-time (WebSocket/SSE) page +0.5h

**Transition rules**:
- User says "开始对接" / "开始" / "继续" → `transition-state.mjs --to BATCH_INTEGRATE --batch 1 --total N --active-page {first}` → BATCH_INTEGRATE
- User says "仅 API 层" / "api_layer" → set mode, regenerate plan, stay in DOC_CONFIRM
- User says "调整任务" → Wait for adjustment instructions, re-generate plan, stay in DOC_CONFIRM
- User says "调整映射" → `transition-state.mjs --to PAGE_MAP_CONFIRM` → PAGE_MAP_CONFIRM

---

## State 4: BATCH_INTEGRATE — Per-Page Code Generation

**Trigger**: User confirms task plan and says "开始对接".

**AI auto-execute** (for each page, in dependency order):

### Step 3.1: Generate TypeScript Type Definitions
- Generate request param types (query/param/body)
- Generate response data types
- Handle generic wrapper types (ApiResponse<T>, PageResult<T>)
- Add JSDoc comments from API descriptions
- Use discriminated unions for enum-like fields
- Mark optional fields with `?`
- Add `@deprecated` JSDoc for fields noted as deprecated in API docs
- Handle file upload types: `File` / `Blob` for upload endpoints
- Handle file download types: `Blob` response for download endpoints
- Handle WebSocket/SSE message types if applicable

### Step 3.2: Generate API Call Functions
- One function per endpoint
- Typed request params and response
- **Reuse existing request utility** if `project-conventions.json` has `existingRequestUtil`
- If no existing request utility → generate one with auth interceptor (see SKILL.md "Authentication Handling")
- Proper HTTP method mapping (GET for list/detail, POST for create, PUT for update, DELETE for delete)
- **File upload**: Use `FormData` + `Content-Type: multipart/form-data` header
- **File download**: Set `responseType: 'blob'` + trigger download via `URL.createObjectURL`
- **Batch operations**: Generate `Promise.all` / `Promise.allSettled` patterns for batch requests
- **Retry mechanism**: Configurable retry for idempotent requests (GET)
- Error handling: return typed error or throw with typed error info
- Add JSDoc with endpoint description

### Step 3.3: Generate State Management (if applicable)
- Only generate if the page has state that needs sharing (list with filters, selected items, etc.)
- For Vue: Pinia store (detect Options vs Setup style from `project-conventions.json.piniaStyle`)
- For React: Zustand store OR custom hook (lightweight alternative)
- Map API calls to store actions
- Include loading/error states
- **Request cancellation**: Add AbortController support to prevent race conditions

### Step 3.4: Generate Page Skeleton Code
- Detect page type from API patterns:
  - List APIs → Table page with search/filter/pagination
  - Create API → Form page with validation
  - Detail API → Detail/display page
  - Combination → Composite page (table + drawer/modal for create/edit)
  - File upload API → Upload component integration
  - File download API → Download button with progress
  - WebSocket API → Real-time data component
  - SSE API → Event stream component
- Include all states: loading, empty, error, populated
- Use detected UI component library
- Generate basic form validation rules matching API required fields
- **i18n**: If `project-conventions.json.i18nEnabled` → use `$t('key')` instead of hardcoded Chinese strings

### Step 3.5: Generate Router Configuration
- Read existing router config file (e.g., `src/router/index.ts`)
- Add new route entries for each generated page
- Use lazy loading for route components
- Preserve existing routes (do NOT overwrite)
- If router uses module-based structure (e.g., `src/router/modules/`), create a new module file
- If using Next.js App Router, create the page.tsx in the appropriate app directory

### Step 3.6: Environment Variable Guidance
- Check if `.env` files exist with API base URL config
- If not, suggest creating them (see SKILL.md "Environment Variables")
- Generate appropriate env variable names based on framework (VITE_ vs REACT_APP_)

### Step 3.7: Generate Mock Data (if applicable)
- If `project-conventions.json.mockLibrary` is set, generate mock handlers
- Generate realistic fake data matching TypeScript types
- Store mock files in `.api-versions/{version}/mock/`
- Also copy to project mock directory (e.g., `src/mock/` or `src/mocks/`)

### Step 3.8: Organize File Structure
- Follow detected project conventions (from `project-conventions.json`)
- Vue default: `src/views/{Module}/index.vue` + `components/{Module}Form.vue`
- React default: `src/pages/{Module}/index.tsx` + `components/{Module}Form.tsx`

### Step 3.9: Format & Lint Check
- After generating all files, remind user to run formatter:
  ```
  💡 建议运行代码格式化：npx eslint --fix 或 npx prettier --write
  ```

**AI auto-output format** (adapts to detected framework):
```
✅ 第{batch_num}批次：{page_name}对接完成！

**生成的代码文件**：

📂 src/types/{module}.ts
   + {InterfaceName} — 请求参数类型
   + {InterfaceName}Response — 响应数据类型
   + {InterfaceName}Item — 列表项类型
   ({type_count}个类型定义)

📂 src/api/{module}.ts
   + {functionName}() — {method} {path}
   + {functionName}() — {method} {path}
   ({func_count}个API函数)
   {if upload: 📤 含文件上传函数}
   {if download: 📥 含文件下载函数}
   {if batch: 🔄 含批量操作函数}

📂 {stores_or_hooks_path}/{module}.{ts|ts}
   + {useUserStore | useUserList} — {Pinia Store | Zustand Store | Custom Hook}

📂 {views_or_pages_path}/{Module}/
   + {index.vue | index.tsx} — {page_type}页面骨架
   + components/{Module}Form.{vue|tsx} — 表单组件
   ({file_count}个文件)

📂 src/router/{module}.ts {or} src/router/index.ts (已追加路由)
   + {route_path} → {Module}页面（懒加载）

{if mock:
📂 src/mock/{module}.ts {or} src/mocks/handlers/{module}.ts
   + {func_count}个Mock处理器
}

💡 代码已按你项目的约定生成（{framework} + {ui_library} + {state_management}）
💡 {如已有 request.ts → 已复用} {如新建 → 已包含认证拦截器}
💡 环境变量配置：请确保 {VITE_API_BASE_URL | REACT_APP_API_BASE_URL} 已配置
💡 建议运行代码格式化：npx eslint --fix 或 npx prettier --write

**KSP-specific output lines** (only when kspFramework=true, replaces above):
```
💡 代码已按 KSP 规范生成（Vue 3 + KspBasePlus + Element Plus + Less）
💡 request.ts 已复用（SUCCESS_CODE=['000000'] + apiCnfig + tplSysConfig.gotoUrl 401处理）
💡 运行时配置：请确保 public/config.js 中 tplSysConfig.serviceApi 等前缀已配置
💡 路由配置：已使用 KSP 对象路由表（layout.name='main'），禁止 createRouter
💡 Store 配置：已使用 KSP 扩展模块格式（src/store/modules/*.ts → lib.ts 聚合）
💡 建议运行代码格式化：npx prettier --write（无分号/单引号/trailingComma:none）
```

你可以：

+ 回复"查看代码"查看任意文件的详细内容（如"查看 src/types/user.ts"）
+ 回复"一键写入"将代码直接写入你的项目目录
+ 回复"修改代码"告诉我需要调整的地方（如"接口函数用fetch不用axios"）
+ 回复"进入验证"开始该页面的接口验证环节
```

**Code quality requirements**:
- All generated code MUST be valid TypeScript (no `any` unless truly unavoidable, and must have `// eslint-disable-next-line @typescript-eslint/no-explicit-any` comment)
- All API functions MUST have proper error handling
- All form components MUST include basic validation rules
- All list components MUST handle loading/empty/error states
- Generated files MUST include `// @api-to-code` header comment for smart patching
- Router entries MUST use lazy loading
- Auth token injection MUST be included in request interceptor
- All API functions MUST support AbortController for request cancellation (standard variant)
- Error messages in generated code should use i18n keys if i18n is enabled
- **Search debounce**: All search/filter inputs MUST use debounce (300ms) to prevent excessive API calls
- **Form validation**: Derive rules from required fields and type constraints in TypeScript types

**KSP-specific code quality requirements** (when kspFramework=true, adds to above):
- URL 必须使用 `api.serviceApi + '/xxx'` 服务前缀，不使用裸路径或 import.meta.env baseURL
- 必须使用 `import requestAuto from '@/utils/request'`（不是 `import request` 或 `import axios`）
- 类型必须从 `@/api` 导入（ApiResponse/PageResult），不是 `@/types/common`
- 路由必须是 KSP 对象表格式，`layout.name` 固定为 `'main'`
- Store 必须是 KSP 扩展模块格式（`src/store/modules/*.ts`），导出 `{ state, actions }`
- 禁止 `window.alert` / `window.confirm`；使用 `ElMessage` / `ElMessageBox`
- 样式必须是 `<style lang="less" scoped>`；禁止非 scoped 样式
- SFC 顺序必须是 `template → script setup → style`
- 代码风格：无分号、单引号、`trailingComma: 'none'`、`arrowParens: 'avoid'`
- 401 处理必须使用 `tplSysConfig.gotoUrl`，不使用 `window.location.href = '/login'`
- 成功码必须使用 `SUCCESS_CODE`（字符串数组如 `['000000']`），与后端契约一致

**Transition rules**:
- User says "进入验证" / "验证" / "继续" → `transition-state.mjs --to VERIFY_CHOOSE` → VERIFY_CHOOSE
- User says "一键写入并验证" → write files then VERIFY_CHOOSE
- User says "查看代码" → Show specific file content, stay in BATCH_INTEGRATE
- User says "修改代码" → Accept modification instructions and regenerate, stay in BATCH_INTEGRATE
- User says "一键写入" → Write files to project, stay in BATCH_INTEGRATE

---

## State 5: VERIFY_CHOOSE — Verification Mode Selection

**Trigger**: User enters verification phase after code generation.

**AI auto-output**:
```
现在进入「{page_name}」的验证环节（推荐默认：静态检查，无需后端）：

1. 🔍 **静态检查**（推荐 / 默认）
   运行 run-static-checks.mjs（tsc/eslint）+ 对比 OpenAPI 切片与类型定义

2. 🧪 **Mock 验证**
   使用已生成 Mock 处理器，验证请求形状与类型（无需真实后端）

3. 🌐 **真机联调**
   生成 Checklist，需你提供 baseURL 与鉴权方式

4. ⏭️ **跳过**

请回复 1、继续（默认静态）、2、3 或 4。
```

**Transition rules**:
- User replies "1" / "继续" / "静态" → `transition-state.mjs --to VERIFY_DONE` → VERIFY_DONE (static mode)
- User replies "2" / "mock" → VERIFY_DONE (mock mode)
- User replies "3" / "联调" → VERIFY_DONE (manual_live mode)
- User replies "4" / "跳过" → `transition-state.mjs --to NEXT_PAGE` → NEXT_PAGE

---

## State 6: VERIFY_DONE — Verification Complete

**Trigger**: User selects verification mode and verification completes.

### Sub-mode A: Static (default)

**AI auto-execute**:
1. Run `node scripts/run-static-checks.mjs`
2. Compare generated types/API against OpenAPI slice for `activePage`
3. List mismatches (missing fields, wrong optional/required)

**AI auto-output format**:
```
✅ 静态检查完成！

| 检查项 | 结果 |
|--------|------|
| TypeScript (tsc) | {pass/fail} |
| ESLint | {pass/fail/skip} |
| OpenAPI 类型一致性 | {N} 处问题 |

{issue list if any}

你可以：
+ 回复"继续"进入下一批次（推荐）
+ 回复"修复代码"根据问题修正
+ 回复"忽略问题"继续下一批次
```

### Sub-mode B: Mock

**AI auto-execute**:
1. Verify mock handlers exist for each API in page map
2. Optional: describe smoke test steps (no network if not run)

### Sub-mode C: Manual Live (真机联调)

**Prerequisite**: User provides baseURL + auth (token or login flow).

**AI auto-execute**:
1. Generate checklist per API (normal, missing param, boundary)
2. If user provides curl results → compare response to types
3. Do NOT assume network is available in sandbox — user runs calls

**AI auto-output**: Checklist + optional comparison when user reports results.

### Sub-mode D: Skip

Proceed to NEXT_PAGE without checks.

**Transition rules** (all sub-modes):
- User says "继续" / "忽略问题" → `transition-state.mjs --to NEXT_PAGE --complete-page {page}` → NEXT_PAGE
- User says "修复代码" → patch, optionally re-run static, stay in VERIFY_DONE
- User says "通知后端" → bug template, stay in VERIFY_DONE

---

## State 7: NEXT_PAGE — Next Batch

**Trigger**: Current page verification is done, move to next batch.

**AI auto-execute**:
1. If more batches remain → `transition-state.mjs --to BATCH_INTEGRATE --batch N --active-page {next}`
2. If all complete → `transition-state.mjs --to ALL_DONE`

**AI auto-output**:
```
✅ 「{prev_page}」对接与验证完成！进度：{completed}/{total} 页

现在开始第{next_batch_num}批次：「{next_page_name}」的对接工作...

{auto-enter BATCH_INTEGRATE and output code generation results}
```

If all batches are done → ALL_DONE

---

## State 8: API_CHANGE — API Document Updated (Interrupt-driven)

**Trigger**: User uploads new API document or says "接口更新了" at ANY time during the workflow.

**Core Design**: API_CHANGE is a **two-phase** state — Phase 1 handles diff analysis and planning, Phase 2 re-enters the full BATCH_INTEGRATE → VERIFY_CHOOSE → VERIFY_DONE → NEXT_PAGE loop for each affected page, ensuring the same rigorous code generation + verification quality as the initial integration.

### Phase 1: Diff Analysis & Change Planning

**AI auto-execute**:
1. Parse new API document using same strategy as DOC_INPUT
2. Determine new version number based on change magnitude:
   - Field-level changes (add/remove/rename fields, type changes) → minor bump (v1.1.0)
   - New/removed endpoints, new/removed pages → major bump (v2.0.0)
3. **Backup current code** before any changes:
   - Copy all affected files to `.api-versions/{new_version}/code-backup/`
   - This enables rollback
4. Save new version to `.api-versions/{version}/`:
   - Write `openapi.json`, `page-api-map.json`, `meta.json`
   - Run **`diff-openapi.mjs`** → write `diff-from-{prev_version}.json` (do NOT hand-diff)
   - Update `manifest.json`
5. Analyze which code files are affected (from diff output)
6. Classify affected pages into three categories:
   - **Modified pages**: Existing pages with changed APIs → need re-generation + verification
   - **New pages**: APIs that map to pages not in the current plan → need full new integration
   - **Removed pages**: APIs removed that affect existing pages → need deprecation marking
7. Generate a **change-driven batch plan**:
   - Modified pages: batched by dependency order, each goes through full BATCH_INTEGRATE → VERIFY cycle
   - New pages: appended to the batch queue after modified pages
   - Removed pages: deprecation only (no batch needed)
8. Preserve unfinished batch queue: merge remaining original batches with the change-driven batches

**diff-from generation rules**:
- Compare each endpoint's request params, response schema, and description
- For each change, record: type (modified/added/removed), endpoint, field path, before, after, impact files
- Field path uses dot notation: `response.data.items[].createTime`
- Impact files are determined by page-api-map + code file locations

**AI auto-output format (Phase 1)**:
```
✅ 检测到接口文档更新，已保存为版本 {new_version}

**版本对比报告**（与 {prev_version} 对比）：

共 {change_count} 处变更：

📝 修改（{modified_count}处）：
{modified_list:
  - {method} {path}：{field_path}
    {from} → {to}
    影响文件：{file_list}
}

➕ 新增（{added_count}处）：
{added_list:
  - {method} {path} — {summary}
    影响页面：{page_name}（已有页面 → 重新生成代码 | 新页面 → 需要新增对接）
}

➖ 删除（{removed_count}处）：
{removed_list:
  - {method} {path} — {summary}
    影响页面：{page_name}
    ⚠️ 关联代码将被标记为 @deprecated，不会直接删除
}

**变更驱动的对接计划**：

🔄 需重新对接的页面（{modified_page_count}个）：
{modified_pages:
  📦 第1批次：{page_name}（{change_desc}，预计{hours}h）
  📦 第2批次：{page_name}（{change_desc}，预计{hours}h）
}

🆕 需新增对接的页面（{new_page_count}个）：
{new_pages:
  📦 第3批次：{page_name}（新增{api_count}个接口，预计{hours}h）
}

⚠️ 需标记废弃的页面（{deprecated_page_count}个）：
{deprecated_pages:
  - {page_name}：相关接口已删除，代码将标记 @deprecated
}

📋 原计划未完成的批次将合并到变更计划之后继续执行。

**影响范围**：{affected_pages_and_files}
**代码备份**：已备份受影响文件至 .api-versions/{new_version}/code-backup/

我将逐批次为受影响的页面重新生成代码并验证，确保变更代码质量。

你可以：

+ 回复"确认，开始重新对接"立即开始第1批次的代码重新生成
+ 回复"调整计划"修改批次顺序或范围
+ 回复"回滚版本"恢复到 {prev_version} 的代码（从 code-backup/ 恢复）
+ 回复"仅查看变更代码"查看变更对比（不进入对接流程）
```

### Phase 2: Change-driven Integration Loop

After user confirms the change plan, the workflow **re-enters the BATCH_INTEGRATE → VERIFY_CHOOSE → VERIFY_DONE → NEXT_PAGE cycle** for each affected page, following the exact same specifications as States 3-6.

**Key differences from initial integration**:

1. **Smart Patching instead of Full Generation**: For MODIFIED pages (pages that already have AI-generated code):
   - Read existing AI-generated files (those with `// @api-to-code` header)
   - Use smart patching (see SKILL.md "Smart Code Patching") to update only affected regions
   - Preserve human-written code sections (outside `// @api-to-code-start`/`// @api-to-code-end` markers)
   - Check for conflicts with human edits and offer resolution options

2. **Full Generation for NEW pages**: For pages with no existing code:
   - Generate complete code from scratch (same as initial BATCH_INTEGRATE)
   - Add router entries for new pages
   - Add store modules for new pages (if applicable)

3. **Deprecation for REMOVED endpoints**: 
   - Mark removed API functions with `@deprecated` JSDoc comment + TODO note
   - Mark removed type fields with `@deprecated` — do NOT delete immediately
   - Add warning comments in page code referencing removed endpoints
   - Keep code functional but clearly deprecated

4. **Batch sequencing**:
   - Modified pages first (sorted by dependency, same rules as DOC_CONFIRM task ordering)
   - New pages next (sorted by dependency)
   - Original unfinished batches last

**Phase 2 transition flow**:
```
API_CHANGE Phase 1 (diff + plan)
  → user confirms → BATCH_INTEGRATE (第1批次：modified page)
    → VERIFY_CHOOSE → VERIFY_DONE → NEXT_PAGE
      → BATCH_INTEGRATE (第2批次：modified page)
        → ... → NEXT_PAGE
          → BATCH_INTEGRATE (第N批次：new page)
            → ... → NEXT_PAGE
              → (return to original unfinished batches if any)
                → ... → ALL_DONE
```

**Transition rules (Phase 1)**:
- "确认，开始重新对接" / "开始" → transition to BATCH_INTEGRATE (first change batch)
- "调整计划" → wait for adjustment, re-generate plan, stay in API_CHANGE Phase 1
- "回滚版本" → read `code-backup/` files, restore to original locations, warn about overwriting manual edits, stay in API_CHANGE Phase 1
- "仅查看变更代码" → show unified diff for each affected file, stay in API_CHANGE Phase 1

**Transition rules (Phase 2)**: Same as BATCH_INTEGRATE, VERIFY_CHOOSE, VERIFY_DONE, NEXT_PAGE — the change-driven batches follow the exact same rules as the initial integration states.

**When all change-driven batches are complete**:
- If there are remaining original unfinished batches → continue with them
- If all original batches were already done → go to ALL_DONE

---

## State 9: ALL_DONE — All Pages Complete

**Trigger**: All batches have been integrated and verified.

**AI auto-execute**:
1. Generate comprehensive project integration summary
2. Save summary to `.api-versions/{current_version}/summary.json`

**AI auto-output format**:
```
🎉 恭喜！所有页面的接口对接工作已经全部完成！

**项目对接总结**：

📊 总体数据：
+ 总接口数：{total_apis}个
+ 总页面数：{total_pages}个
+ 测试通过率：{pass_rate}
+ 接口变更次数：{change_count}次

📂 生成的代码文件：
{file_tree with all generated files, using framework-appropriate paths}

🔌 路由配置：
{list of all added routes}

🔑 环境配置：
+ API地址：{VITE_API_BASE_URL | REACT_APP_API_BASE_URL}
+ 认证方式：{auth_pattern}
{+ Mock数据：已生成（{mock_library}）| 未启用}
{+ 国际化：已启用 | 未启用}

📋 版本历史：
{version_list from manifest.json}

📁 版本管理目录：.api-versions/

💡 后续如果有接口变更，你随时可以上传新的文档，我会帮你自动更新代码。

你可以：

+ 回复"查看对接总结"查看完整的接口清单和测试报告
+ 回复"开始新项目"对接下一个项目的接口
```

**Transition rules**:
- "查看对接总结" → generate and show summary document with all API details and test reports
- "开始新项目" → reset state, go to DOC_INPUT
- Upload new API doc → go to API_CHANGE
