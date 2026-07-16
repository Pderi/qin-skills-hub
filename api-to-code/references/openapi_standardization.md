# OpenAPI 3.1 Standardization — Rules & Frontend Metadata Extensions

This file defines the rules for converting any API document format into an enhanced OpenAPI 3.1 document with frontend-specific metadata. Reference this when standardizing parsed documents.

---

## 1. Base OpenAPI 3.1 Structure

Every standardized document MUST conform to this structure:

```json
{
  "openapi": "3.1.0",
  "info": {
    "title": "{project_name} API",
    "version": "{doc_version}",
    "description": "{project_description}",
    "x-frontend-meta": {
      "sourceFormat": "swagger2|openapi3|postman|apifox|markdown|word|pdf",
      "parsedAt": "ISO-8601 timestamp",
      "qualityScore": 85,
      "parseIssues": ["issue1", "issue2"]
    }
  },
  "servers": [
    { "url": "{base_url}", "description": "API Server" }
  ],
  "paths": { ... },
  "components": {
    "schemas": { ... },
    "parameters": { ... },
    "responses": { ... },
    "x-frontend-templates": { ... }
  },
  "tags": [ ... ],
  "x-page-api-map": { ... }
}
```

---

## 2. Format-Specific Conversion Rules

### 2.1 Swagger 2.x → OpenAPI 3.1

| Swagger 2.x | OpenAPI 3.1 | Conversion Rule |
|-------------|-------------|-----------------|
| `host` + `basePath` + `schemes` | `servers[].url` | Combine: `{scheme}://{host}{basePath}` |
| `definitions` | `components.schemas` | Move directly, update `$ref` paths |
| `parameters` (in body) | `requestBody` | Convert `body` params to `requestBody.content` |
| `parameters` (in query/path) | `operation.parameters` | Keep as-is |
| `responses.{code}.schema` | `responses.{code}.content` | Wrap in `content.application/json.schema` |
| `produces` / `consumes` | Per-operation `content` | Move to request/response `content` keys |
| `securityDefinitions` | `components.securitySchemes` | Rename and restructure |

### 2.2 Postman Collection → OpenAPI 3.1

```
Postman Item Structure:
  item[].request.method     → operation (get/post/put/delete)
  item[].request.url.raw    → path + server
  item[].request.header     → operation.parameters (in: header)
  item[].request.url.query  → operation.parameters (in: query)
  item[].request.url.variable → operation.parameters (in: path)
  item[].request.body       → operation.requestBody
  item[].response[]         → operation.responses
```

**Postman-specific issues**:
- Postman variables `{{baseUrl}}` → replace with server URL
- Postman response examples may not have schemas → infer from example JSON
- Folder structure → map to `tags`
- Auth settings → map to `security` + `securitySchemes`

### 2.3 Apifox Export → OpenAPI 3.1

Apifox exports are already OpenAPI-compatible but need enrichment:
- Add `x-apifox-folder` to preserve folder structure
- Convert Apifox-specific extensions to standard OpenAPI where possible
- Extract shared parameters and responses into `components`

### 2.4 Markdown Table → OpenAPI 3.1

Parse markdown tables with headers like:
```
| 接口名称 | 请求方式 | URL | 请求参数 | 返回参数 | 备注 |
```

Conversion strategy:
- Each row → one path + operation
- Request params column → parse into query/path/body parameters
- Return params column → parse into response schema
- Heuristic: if param name contains "Id" → integer type; "time"/"date" → string(format: date-time)
- Flag low confidence conversions as quality issues

### 2.5 Word/PDF → OpenAPI 3.1

Extraction strategy:
1. Read document text content
2. Use regex patterns to identify API endpoints:
   - HTTP method + URL pattern: `(GET|POST|PUT|DELETE|PATCH)\s+(\/api\/\S+)`
   - Table structures with API definitions
   - Numbered sections with endpoint descriptions
3. Build endpoint definitions from extracted text
4. Quality score will typically be low (40-60) — flag all inferred information

---

## 3. Frontend Metadata Extensions (x-extensions)

These custom extensions add frontend-specific metadata to the standard OpenAPI document:

### 3.1 Page-API Mapping

```json
{
  "x-page-api-map": {
    "pages": {
      "UserList": {
        "apis": ["GET /api/user/list", "DELETE /api/user/{id}"],
        "pageType": "table",
        "dependencies": [],
        "estimatedEffort": "1.2h"
      },
      "UserCreate": {
        "apis": ["POST /api/user/create", "GET /api/role/list"],
        "pageType": "form",
        "dependencies": ["UserList"],
        "estimatedEffort": "0.8h"
      },
      "Dashboard": {
        "apis": ["GET /api/stats/overview"],
        "realtimeApis": ["WS /ws/stats/live", "SSE /api/stats/stream"],
        "pageType": "realtime",
        "dependencies": [],
        "estimatedEffort": "1.5h"
      }
    },
    "shared": {
      "common": ["GET /api/config/dict"]
    }
  }
}
```

### 3.2 Per-Operation Frontend Metadata

```json
{
  "paths": {
    "/api/user/list": {
      "get": {
        "x-frontend": {
          "pageComponent": "UserList",
          "usageContext": "table-data-fetch",
          "loadingState": true,
          "errorHandling": "toast",
          "cacheStrategy": "no-cache",
          "authRequired": true,
          "supportsCancellation": true
        }
      }
    },
    "/api/file/upload": {
      "post": {
        "x-frontend": {
          "pageComponent": "FileUpload",
          "usageContext": "file-upload",
          "contentType": "multipart/form-data",
          "authRequired": true
        }
      }
    },
    "/api/file/{id}/download": {
      "get": {
        "x-frontend": {
          "pageComponent": "FileDownload",
          "usageContext": "file-download",
          "responseType": "blob",
          "authRequired": true
        }
      }
    },
    "/ws/stats/live": {
      "x-frontend": {
        "pageComponent": "Dashboard",
        "usageContext": "realtime-data",
        "protocol": "websocket",
        "authRequired": true,
        "reconnect": true
      }
    },
    "/api/stats/stream": {
      "get": {
        "x-frontend": {
          "pageComponent": "Dashboard",
          "usageContext": "realtime-data",
          "protocol": "sse",
          "contentType": "text/event-stream",
          "authRequired": true
        }
      }
    }
  }
}
```

### 3.3 Per-Schema Frontend Metadata

```json
{
  "components": {
    "schemas": {
      "UserInfo": {
        "x-frontend": {
          "formFields": ["username", "email", "phone", "roleIds", "status"],
          "tableColumns": ["id", "username", "email", "status", "createTime"],
          "searchFields": ["keyword", "status"],
          "fieldWidgets": {
            "status": "select",
            "roleIds": "multi-select",
            "avatar": "image-upload",
            "createTime": "date-picker"
          }
        }
      }
    }
  }
}
```

### 3.4 Code Template References

```json
{
  "components": {
    "x-frontend-templates": {
      "tablePage": {
        "description": "Standard table page with search/filter/pagination",
        "applicableWhen": "Has GET list endpoint + optional DELETE endpoint"
      },
      "formPage": {
        "description": "Standard form page for create/edit",
        "applicableWhen": "Has POST create and/or PUT update endpoint"
      },
      "compositePage": {
        "description": "Table + drawer/modal for create/edit",
        "applicableWhen": "Has GET list + POST create + PUT update endpoints"
      },
      "uploadPage": {
        "description": "Page with file upload component",
        "applicableWhen": "Has POST endpoint with multipart/form-data"
      },
      "downloadPage": {
        "description": "Page or component with file download button",
        "applicableWhen": "Has GET endpoint returning binary/octet-stream"
      },
      "realtimePage": {
        "description": "Page with real-time data via WebSocket or SSE",
        "applicableWhen": "Has WebSocket (ws://) or SSE (text/event-stream) endpoint"
      }
    }
  }
}
```

---

## 4. Type Inference Rules

When API docs don't specify exact types, apply these inference rules:

| Pattern | Inferred Type | Confidence | Caveat |
|---------|--------------|------------|--------|
| Field ends with `Id` | `integer` | High | Could be `string` if UUID pattern detected in examples |
| Field ends with `Ids` | `integer[]` | High | Same UUID caveat as `Id` |
| Field ends with `Time`/`Date` | `string` (format: date-time) | High | |
| Field ends with `Name`/`Title` | `string` | High | |
| Field ends with `Url`/`URL`/`Image`/`Avatar` | `string` (format: uri) | Medium | |
| Field is `status`/`type`/`level` | `integer` with enum comment | Medium | |
| Field is `description`/`remark`/`content` | `string` | High | |
| Field is `list`/`items`/`records` | `array` of the schema type | High | |
| Field is `total`/`count`/`num` | `integer` | High | |
| Field is `price`/`amount`/`money` | `number` | Medium | |
| Field is `enabled`/`visible`/`deleted` | `boolean` | Medium | |
| Field is UUID pattern (8-4-4-4-12 hex) | `string` (format: uuid) | High | |
| Field is `file`/`attachment`/`document` | `File` (for upload) / `Blob` (for download) | Medium | Depends on context |

**UUID detection**: If example values match regex `[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}`, treat `Id` fields as `string` instead of `integer`.

Low-confidence inferences MUST be flagged as quality issues in the parsing output.

---

## 5. Special Endpoint Detection

### 5.1 File Upload Endpoints

Detect from:
- `requestBody.content.multipart/form-data` in OpenAPI
- `type: file` in Swagger 2.x
- Field names like `file`, `avatar`, `attachment`, `document`
- `Content-Type: multipart/form-data` in Postman

Mark with `x-frontend.contentType: "multipart/form-data"` for special code generation.

### 5.2 File Download Endpoints

Detect from:
- `responses.{code}.content.application/octet-stream`
- Response header `Content-Disposition: attachment`
- Field names like `download`, `export`
- Binary response schema

Mark with `x-frontend.responseType: "blob"` for special code generation.

### 5.3 Auth Endpoints

Detect from:
- `/login`, `/auth`, `/token` in path
- `security` field in OpenAPI
- Postman auth settings

These endpoints typically should NOT have auth token injection in their request interceptor (they are the means to obtain the token).

### 5.4 WebSocket Endpoints

Detect from:
- `ws://` or `wss://` URL scheme
- `x-protocol: websocket` extension
- Path patterns like `/ws/`, `/websocket/`, `/socket/`
- Swagger/OpenAPI extension for WebSocket

Mark with `x-frontend.protocol: "websocket"` for WebSocket code generation.

### 5.5 SSE Endpoints

Detect from:
- `text/event-stream` in response content type
- `x-protocol: sse` extension
- Path patterns like `/stream/`, `/events/`, `/sse/`

Mark with `x-frontend.protocol: "sse"` for SSE code generation.

### 5.6 Pagination Endpoints

Pagination is the most common pattern in backend APIs. Detect from:

**Request-side signals**:
- Parameters named `page`/`pageNum`/`currentPage` + `pageSize`/`size`/`limit`/`perPage`
- Parameters named `offset` + `limit`
- Cursor-based: parameter named `cursor` or `after`/`before`

**Response-side signals**:
- Response contains `total`/`totalCount`/`totalItems` field alongside an array
- Response contains `hasMore`/`hasNext` boolean
- Response wraps items in `items`/`list`/`records`/`data`/`rows` array

**Standardization rules**:
- Normalize pagination params to `page` (1-based) + `pageSize` regardless of source naming
- If source uses offset-based (`offset` + `limit`), add `x-frontend.paginationStyle: "offset"` and generate conversion logic
- If source uses cursor-based, add `x-frontend.paginationStyle: "cursor"` and generate cursor-based fetch pattern
- Default pagination params: `page: number, pageSize: number`
- Default pagination response: `{ items: T[], total: number, page: number, pageSize: number }`
- If response lacks `total` but has `hasMore`, generate "load more" pattern instead of standard pagination

**Mark with**:
```json
"x-frontend": {
  "paginationStyle": "page | offset | cursor",
  "paginationParams": { "page": "page", "pageSize": "pageSize" },
  "paginationResponse": { "items": "items", "total": "total" }
}
```

If an API has `page`/`pageSize` params but the response schema doesn't include a `total` field → flag as quality issue (missing pagination total).

---

## 6. Naming Standardization

### 6.1 Path Normalization

- Remove trailing slashes: `/api/user/` → `/api/user`
- Ensure leading slashes: `api/user` → `/api/user`
- Normalize parameter syntax: `/api/user/{id}` not `/api/user/:id` or `/api/user/{id}.json`

### 6.2 Schema Naming

- Singular resource name in PascalCase: `UserInfo`, `RoleDetail`
- Suffix convention:
  - `{Resource}Info` — full entity (detail response)
  - `{Resource}ListItem` — list item (may be subset of full entity)
  - `{Resource}CreateParams` — create request body
  - `{Resource}UpdateParams` — update request body
  - `{Resource}ListParams` — list query params
  - `{Resource}Status` — status enum type
  - `{Resource}Message` — WebSocket/SSE message type

### 6.3 Operation ID Generation

If source doc lacks `operationId`, generate from method + path:
- `GET /api/user/list` → `getUserList`
- `POST /api/user/create` → `createUser`
- `PUT /api/user/{id}` → `updateUser`
- `DELETE /api/user/{id}` → `deleteUser`
- `POST /api/file/upload` → `uploadFile`
- `GET /api/file/{id}/download` → `downloadFile`
- `WS /ws/stats/live` → `connectStatsLive`
- `SSE /api/stats/stream` → `subscribeStatsStream`

---

## 7. Quality Scoring Rubric

| Category | Criteria | Points |
|----------|----------|--------|
| **Completeness** | Every endpoint has request and response schemas | 30 |
| | Required fields are marked | 10 |
| | Examples are provided | 10 |
| **Consistency** | Naming conventions are uniform (camelCase or snake_case, not mixed) | 10 |
| | Response wrappers are consistent across endpoints | 10 |
| **Type Safety** | All fields have explicit types (not just "object" or "any") | 15 |
| | Enum values are specified for status/type fields | 5 |
| **Documentation** | Each endpoint has a description/summary | 5 |
| | Parameters have descriptions | 5 |

**Score interpretation**:
- 90-100: Excellent — ready for code generation, minimal issues
- 70-89: Good — usable, some fields may need clarification
- 50-69: Fair — significant gaps, user should review and supplement
- Below 50: Poor — critical information missing, strongly recommend user provides better docs

---

## 8. Auth Configuration Detection

When parsing API documents, also detect authentication requirements:

| Signal in API Doc | Auth Type | Frontend Handling |
|-------------------|-----------|-------------------|
| `security: [{ bearerAuth: [] }]` | Bearer Token | Add `Authorization: Bearer {token}` header |
| `security: [{ apiKey: [] }]` with `in: header` | API Key Header | Add custom header (e.g., `X-API-Key`) |
| `security: [{ cookieAuth: [] }]` | Cookie | Set `withCredentials: true` on axios |
| `/login` or `/auth/token` endpoint | Login-based | Generate login flow + token storage |
| `securitySchemes` with `oAuth2` | OAuth2 | Generate OAuth2 redirect flow |
| No security defined | None (or missing doc) | Flag as quality issue, generate basic token auth as default |

Record detected auth type in `x-frontend-meta` for use in request interceptor generation.
