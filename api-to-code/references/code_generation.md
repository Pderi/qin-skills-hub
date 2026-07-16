# Code Generation — Patterns, Templates & Conventions

> **Progressive loading**: Read `references/codegen-index.md` first. Do NOT load this entire file into context — load only the sections listed there for the current `integrationMode` and framework.

This file provides detailed code generation patterns for each output layer. The skill supports **Vue 3** and **React** — detect the framework at project setup and generate matching code.

Reference targeted sections when generating TypeScript types, API functions, state management, page skeleton code, and router configuration.

---

## 0. Framework Detection & Branching

Framework detection runs at DOC_CONFIRM and results are stored in `project-conventions.json`. Do NOT re-detect. Read `project-conventions.json` and generate ONLY the variant matching the detected framework.

### KSP (KspBasePlus) Variant Detection

When `project-conventions.json.kspFramework === true`, ALL code generation MUST follow KSP-specific conventions (see §0.1 below). This overrides the standard Vue 3 defaults. KSP detection signals:

- `KspBasePlus` import in `src/main.ts` or `src/lib.ts`
- `window.tplSysConfig` usage in existing `src/api/index.ts` or `src/utils/request.ts`
- Route table as **object** (not `RouteRecordRaw[]`) in `src/router/index.ts`
- Store modules in `src/store/modules/*.ts` exporting `{ state, actions }`
- `public/config.js` with `sysConfig` / `tplSysConfig` runtime config

### §0.1 KSP Hard Constraints (MUST follow when kspFramework=true)

These constraints override standard Vue 3 conventions when KSP is detected:

1. **API 类型位置**: `ApiResponse<T>` / `PageResult<T>` 定义在 `src/api/index.ts`，而非 `src/types/common.ts`
2. **导入路径**: `import api from '@/api'` + `import requestAuto from '@/utils/request'`（注意：是 `requestAuto`，不是 `request`）
3. **URL 服务前缀**: 业务 URL 使用 `api.serviceApi + '/xxx'`（从 `window.tplSysConfig` 读取），不使用 `import.meta.env` baseURL
4. **成功码**: `SUCCESS_CODE`（如 `['000000']`），与后端契约一致；不使用 `code !== 0 && code !== 200`
5. **错误提示关闭**: 请求 config 设置 `apiCnfig: { showError: false }`（注意拼写 `apiCnfig`，非 `apiConfig`）
6. **401 处理**: 使用 `tplSysConfig.gotoUrl` 跳转，不使用 `window.location.href = '/login'`
7. **路由表**: KSP 对象路由表（`export default { layout: {...}, PageName: {...} }`），`layout.name` 固定为 `'main'`；禁止 `RouteRecordRaw[] + createRouter`
8. **Store**: `src/store/modules/*.ts` 导出 `{ state, actions }` 默认对象，通过 `store/index.ts` glob 聚合到 `lib.ts`；访问用 `useStore('moduleName')`（来自 KspBasePlus）
9. **禁止裸 axios**: 业务 CRUD 必须经 `@/utils/request`；禁止在 views/components 直接 `import axios`
10. **代码风格**: 无分号、单引号、`trailingComma: 'none'`、`arrowParens: 'avoid'`（与 `.prettierrc` 一致）
11. **样式**: `<style lang="less" scoped>`；全局样式在 `src/assets/base.css`
12. **错误反馈**: 禁止 `window.alert` / `window.confirm`；使用 `ElMessage` / `ElMessageBox`
13. **路由守卫**: `src/router/hooks.ts` 内 `import { router } from 'KspBasePlus'`，编写 `beforeEach`

---

## 1. TypeScript Type Definitions

**Framework-agnostic** — same for both Vue and React.

### 1.1 Generic Wrapper Types

Most backend APIs share a common response wrapper. Detect the pattern from API docs or generate defaults.

**Standard variant** (non-KSP projects):

```typescript
// src/types/common.ts
// @api-to-code

/** 通用API响应包装 */
export interface ApiResponse<T = void> {
  code: number;
  message: string;
  data: T;
}

/** 分页查询参数 */
export interface PageParams {
  page: number;
  pageSize: number;
}

/** 分页响应数据 */
export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 分页API响应 */
export type PageApiResponse<T> = ApiResponse<PageResult<T>>;
```

**KSP variant** (when `kspFramework=true`): Types MUST be in `src/api/index.ts`, not `src/types/common.ts`:

```typescript
// src/api/index.ts
// @api-to-code

/** 从 tplSysConfig 读取服务前缀，缺省使用内置默认路径 */
const api = {
  serviceApi: window.tplSysConfig?.serviceApi || '/api',
  serviceAuth: window.tplSysConfig?.serviceAuth || '/auth',
  serviceFlow: window.tplSysConfig?.serviceFlow || '/flow',
  serviceFile: window.tplSysConfig?.serviceFile || '/file',
}

/** 通用API响应包装 */
export interface ApiResponse<T = void> {
  code: string
  message: string
  data: T
}

/** 分页查询参数 */
export interface PageParams {
  page: number
  pageSize: number
}

/** 分页响应数据 */
export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export default api
```

**KSP-specific rules**:
- `ApiResponse.code` type is `string` (KSP 后端通常返回 `'000000'` 等字符串码)，不是 `number`
- 服务前缀从 `window.tplSysConfig` 读取，通过 `export default api` 导出供 API 函数使用
- 类型定义与 api 前缀定义合并到同一文件 `src/api/index.ts`
- 如果 `src/api/index.ts` 已存在 → READ IT，复用已有结构和类型，仅补充缺失部分

**Detection rules** (applies to both variants):
- If API docs specify a wrapper like `{code, msg, data}` → use that exact structure
- If API docs use `{status, message, result}` → adapt wrapper accordingly
- If inconsistent wrappers across endpoints → create per-endpoint types and flag quality issue
- If the types file already exists → READ IT, reuse existing types, only add missing ones
- `ApiResponse<T = void>` default allows `ApiResponse<void>` for endpoints with no data (e.g., delete)
- **KSP 注意**: 若后端使用 `result` 字段而非 `data`，须与拦截器字段对齐，避免 `data/result` 混用

### 1.2 Entity Type Definitions

```typescript
// src/types/user.ts
// @api-to-code

/** 用户信息 */
export interface UserInfo {
  /** 用户ID */
  id: number;
  /** 用户名 */
  username: string;
  /** 邮箱 */
  email: string;
  /** 手机号 */
  phone: string;
  /** 头像URL */
  avatar: string;
  /** 角色ID列表 */
  roleIds: number[];
  /** 状态：0-禁用 1-启用 */
  status: 0 | 1;
  /** 创建时间 */
  createTime: string; // ISO 8601 date-time
  /** @deprecated 使用 updateTime 替代 */
  modifyTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/** 用户列表项（列表接口可能返回精简字段） */
export type UserListItem = Pick<UserInfo, 'id' | 'username' | 'email' | 'status' | 'createTime'>;

/** 用户创建请求参数 */
export interface UserCreateParams {
  username: string;
  email: string;
  phone?: string;
  roleIds: number[];
  status?: 0 | 1;
}

/** 用户更新请求参数 */
export interface UserUpdateParams extends Partial<UserCreateParams> {
  id: number;
}

/** 用户列表查询参数 */
export interface UserListParams extends PageParams {
  keyword?: string;
  status?: 0 | 1;
  roleId?: number;
}
```

**Generation rules**:
- Use `interface` for object types, `type` for unions/intersections/utility types
- Every field MUST have JSDoc comment from API docs
- Use union literal types for enum-like fields (e.g., `status: 0 | 1`)
- Use `Pick`/`Omit`/`Partial` to derive related types instead of duplicating
- Mark deprecated fields with `@deprecated` JSDoc tag
- Distinguish between full entity (detail) and list item types if fields differ
- Optional fields use `?` modifier, required fields have no modifier
- Date/time fields: use `string` type with `// ISO 8601 date-time` comment

### 1.3 Enum-like Field Handling

When a field has a fixed set of values with business meaning:

```typescript
/** 用户状态 */
export const USER_STATUS_MAP = {
  DISABLED: 0,
  ENABLED: 1,
} as const;

export type UserStatus = (typeof USER_STATUS_MAP)[keyof typeof USER_STATUS_MAP];

/** 用户状态标签映射（用于表格/表单展示） */
export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  0: '禁用',
  1: '启用',
};
```

**i18n variant** (when `project-conventions.json.i18nEnabled === true`):
```typescript
import { t } from '@/i18n';

/** 用户状态标签映射 — i18n */
export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  0: t('user.status.disabled'),
  1: t('user.status.enabled'),
};
```

### 1.4 File Upload/Download Types

**File Upload**:
```typescript
/** 文件上传参数 */
export interface FileUploadParams {
  file: File;
  /** 关联业务ID（可选） */
  bizId?: number;
  /** 文件类型限制 */
  fileType?: string;
}

/** 文件上传响应 */
export interface FileUploadResult {
  url: string;
  fileName: string;
  fileSize: number;
}
```

**File Download** — no special request type, but the API function uses `responseType: 'blob'` and returns `Blob`.

### 1.5 WebSocket/SSE Message Types

**WebSocket**:
```typescript
/** WebSocket连接状态 */
export type WsConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

/** WebSocket消息包装 */
export interface WsMessage<T = unknown> {
  type: string;
  data: T;
  timestamp: number;
}

/** 示例：实时统计数据消息 */
export interface StatsLiveMessage {
  onlineUsers: number;
  totalOrders: number;
  revenue: number;
}
```

**SSE**:
```typescript
/** SSE事件 */
export interface SseEvent<T = unknown> {
  id: string;
  event: string;
  data: T;
  retry?: number;
}
```

---

## 2. API Call Functions

**Framework-agnostic** — same for both Vue and React. Only the env variable access differs.

### 2.1 Base HTTP Client Setup

**CRITICAL**: Before generating `request.ts`, check `project-conventions.json.existingRequestUtil`:
- If it points to an existing file → **REUSE IT**, do NOT create a new one
- Read the existing file to understand its interceptor patterns, then generate API functions that import from it
- If no existing request utility → generate one with the patterns below

#### Standard Vue variant (uses Vite env):

```typescript
// src/utils/request.ts
// @api-to-code

import axios from 'axios';
import type { ApiResponse } from '@/types/common';

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 10000,
});

// Auth interceptor — add token to every request
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle errors globally
request.interceptors.response.use(
  (response) => {
    // Skip data unwrapping for blob responses (file downloads)
    if (response.config.responseType === 'blob') {
      return response.data;
    }
    const data = response.data as ApiResponse;
    if (data.code !== 0 && data.code !== 200) {
      return Promise.reject(new Error(data.message || '请求失败'));
    }
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired — redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(new Error('登录已过期，请重新登录'));
    }
    return Promise.reject(error);
  }
);

export default request;
```

#### KSP variant (KspBasePlus + tplSysConfig):

When `kspFramework=true`, the request utility MUST follow KSP conventions:

```typescript
// src/utils/request.ts
// @api-to-code

import axios from 'axios'
import { ElMessage } from 'element-plus'

/** 成功业务码列表（与后端契约一致，常见值如 '000000'） */
const SUCCESS_CODE = ['000000']

const requestAuto = axios.create({
  baseURL: window.tplSysConfig?.serviceApi || '/api',
  timeout: 10000,
})

// 请求拦截器 — 注入鉴权头
requestAuto.interceptors.request.use(
  config => {
    // 从 KSP user store 或 localStorage 获取 token
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

// 响应拦截器 — 统一业务码处理 + 全局错误提示
requestAuto.interceptors.response.use(
  response => {
    if (response.config.responseType === 'blob') {
      return response.data
    }
    const respData = response.data
    // 成功时 resolve 形态：{ code, message, data }，data 来自 respData.data
    if (SUCCESS_CODE.includes(respData.code)) {
      return { code: respData.code, message: respData.message, data: respData.data }
    }
    // 业务码失败 — 默认全局 ElMessage 提示
    const showError = config => {
      const apiCnfig = config?.apiCnfig // 注意拼写与源码一致
      if (apiCnfig?.showError === false) return false
      return true
    }
    if (showError(response.config)) {
      ElMessage.error(respData.message || '请求失败')
    }
    return Promise.reject(new Error(respData.message || '请求失败'))
  },
  error => {
    if (error.response?.status === 401) {
      // 401/会话超时 — 与 tplSysConfig.gotoUrl 联动，勿在各页复制
      const gotoUrl = window.tplSysConfig?.gotoUrl || '/login'
      window.location.href = gotoUrl
      return Promise.reject(new Error('登录已过期，请重新登录'))
    }
    ElMessage.error(error.message || '网络异常')
    return Promise.reject(error)
  }
)

export default requestAuto
```

**KSP-specific design decisions**:
- Export name MUST be `requestAuto` (not `request`) — this is the KSP convention used in `import requestAuto from '@/utils/request'`
- `SUCCESS_CODE` is a string array (e.g., `['000000']`) — KSP 后端返回字符串码，不是数字
- `apiCnfig` (注意拼写，非 `apiConfig`) is checked for `{ showError: false }` to suppress per-request error toast
- 401 handling uses `tplSysConfig.gotoUrl` for redirect — not hardcoded `/login`
- `ElMessage` is used for global error display — KSP 规范禁止 `window.alert`
- `request.ts` MUST NOT import specific stores — token read from `localStorage`
- Response interceptor resolves `{ code, message, data }` shape — aligned with `ApiResponse<T>` type

#### Standard React variant (auto-detect build tool):

```typescript
// src/utils/request.ts
// @api-to-code

import axios from 'axios';
import type { ApiResponse } from '@/types/common';

// Auto-detect env variable prefix: Vite uses import.meta.env, CRA uses process.env
const getBaseUrl = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.VITE_API_BASE_URL || '/api';
  }
  return process.env.REACT_APP_API_BASE_URL || '/api';
};

const getTimeout = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return Number(import.meta.env.VITE_API_TIMEOUT) || 10000;
  }
  return 10000;
};

const request = axios.create({
  baseURL: getBaseUrl(),
  timeout: getTimeout(),
});

// Auth interceptor
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
request.interceptors.response.use(
  (response) => {
    // Skip data unwrapping for blob responses (file downloads)
    if (response.config.responseType === 'blob') {
      return response.data;
    }
    const data = response.data as ApiResponse;
    if (data.code !== 0 && data.code !== 200) {
      return Promise.reject(new Error(data.message || '请求失败'));
    }
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(new Error('登录已过期，请重新登录'));
    }
    return Promise.reject(error);
  }
);

export default request;
```

**Important design decisions** (applies to ALL variants):
- `request.ts` is a **generic utility** — it MUST NOT import specific stores (e.g., `useUserStore`)
- Token source: read directly from `localStorage` (simplest, most common)
- If project uses a specific auth store, the import should be in the page/component, not in request.ts
- If project uses cookie-based auth → replace token logic with `withCredentials: true`

**Auth pattern detection** (from SKILL.md):
- If existing code uses `X-Token` → replace `Authorization: Bearer` with `X-Token: {token}`
- If existing code uses cookies → set `withCredentials: true` instead
- If existing code has refresh token logic → replicate it in the interceptor

### 2.2 API Function Generation

#### Standard variant (non-KSP):

```typescript
// src/api/user.ts
// @api-to-code

import request from '@/utils/request';
import type { ApiResponse, PageApiResponse } from '@/types/common';
import type { UserInfo, UserListItem, UserListParams, UserCreateParams, UserUpdateParams } from '@/types/user';

/** 获取用户列表 */
export function getUserList(params: UserListParams, signal?: AbortSignal) {
  return request.get<never, PageApiResponse<UserListItem>>('/user/list', { params, signal });
}

/** 获取用户详情 */
export function getUserDetail(id: number, signal?: AbortSignal) {
  return request.get<never, ApiResponse<UserInfo>>(`/user/${id}`, { signal });
}

/** 创建用户 */
export function createUser(data: UserCreateParams) {
  return request.post<never, ApiResponse<UserInfo>>('/user/create', data);
}

/** 更新用户 */
export function updateUser(data: UserUpdateParams) {
  return request.put<never, ApiResponse<UserInfo>>(`/user/${data.id}`, data);
}

/** 删除用户 */
export function deleteUser(id: number) {
  return request.delete<never, ApiResponse<void>>(`/user/${id}`);
}
```

#### KSP variant (when `kspFramework=true`):

```typescript
// src/api/user.ts
// @api-to-code

import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'
import type { UserInfo, UserListItem, UserListParams, UserCreateParams, UserUpdateParams } from '@/types/user'

/** 获取用户列表 */
export function getUserList(params: UserListParams) {
  return requestAuto({
    url: `${api.serviceApi}/user/list`,
    method: 'get',
    params
  }) as Promise<ApiResponse<PageResult<UserListItem>>
}

/** 获取用户详情（关闭错误提示） */
export function getUserDetail(id: number) {
  return requestAuto({
    url: `${api.serviceApi}/user/${id}`,
    method: 'get',
    apiCnfig: { showError: false } // 注意拼写 apiCnfig，非 apiConfig
  }) as Promise<ApiResponse<UserInfo>>
}

/** 创建用户 */
export function createUser(data: UserCreateParams) {
  return requestAuto({
    url: `${api.serviceApi}/user/create`,
    method: 'post',
    data
  }) as Promise<ApiResponse<UserInfo>>
}

/** 更新用户 */
export function updateUser(data: UserUpdateParams) {
  return requestAuto({
    url: `${api.serviceApi}/user/${data.id}`,
    method: 'put',
    data
  }) as Promise<ApiResponse<UserInfo>>
}

/** 删除用户 */
export function deleteUser(id: number) {
  return requestAuto({
    url: `${api.serviceApi}/user/${id}`,
    method: 'delete'
  }) as Promise<ApiResponse<void>>
}
```

**KSP-specific generation rules**:
- Import `api` from `@/api` (not `@/types/common`) — 类型来源不同
- Import `requestAuto` from `@/utils/request` (not `request`) — 命名约定
- Import `ApiResponse, PageResult` from `@/api` (not `@/types/common`) — 类型定义在 api/index.ts
- URL 使用 `api.serviceApi + '/xxx'` 服务前缀拼接，不使用裸路径
- 使用 `requestAuto({ url, method, params/data })` 函数式调用，而非 `request.get/post`
- 关闭单次错误提示时设 `apiCnfig: { showError: false }`（注意拼写）
- 返回类型用 `as Promise<ApiResponse<...>>` 显式标注
- **禁止** 在 views/components 直接 `import axios` 调用业务接口
- `KspBasePlus.request` 仅用于 ksauth 等与框架深度耦合的接口（参考 `src/api/demo.ts` 注释）

**Standard generation rules** (applies to all variants):
- One function per API endpoint
- Function name: `{verb}{Resource}` pattern (getUserList, createUser, updateUser, deleteUser)
- Always include typed generics for response
- GET requests: params in query string, support `signal` for AbortController (standard variant only)
- POST/PUT requests: data in request body
- DELETE requests: id in URL path
- Each function has JSDoc with the API description
- Import types from appropriate location based on framework variant
- **All GET/list functions** accept optional `signal?: AbortSignal` for request cancellation (standard variant)

### 2.3 File Upload Function

```typescript
/** 上传文件 */
export function uploadFile(data: FileUploadParams, onProgress?: (percent: number) => void) {
  const formData = new FormData();
  formData.append('file', data.file);
  if (data.bizId) formData.append('bizId', String(data.bizId));
  if (data.fileType) formData.append('fileType', data.fileType);

  return request.post<never, ApiResponse<FileUploadResult>>('/file/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });
}
```

### 2.4 File Download Function

```typescript
/** 下载文件 */
export async function downloadFile(id: number, fileName?: string) {
  // Interceptor returns response.data directly; with responseType:'blob', it's a Blob
  const blob = await request.get<never, Blob>(`/file/${id}`, {
    responseType: 'blob',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || `file-${id}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
```

### 2.5 Batch Operations

```typescript
/** 批量删除用户 */
export function batchDeleteUsers(ids: number[]) {
  return request.post<never, ApiResponse<void>>('/user/batch-delete', { ids });
}

/** 批量获取用户详情 */
export async function batchGetUserDetails(ids: number[]) {
  return Promise.allSettled(ids.map((id) => getUserDetail(id)));
}
```

### 2.6 WebSocket Connection

```typescript
// src/api/websocket.ts
// @api-to-code

import type { WsMessage, WsConnectionState } from '@/types/websocket';

export interface WsOptions<T> {
  url: string;
  onMessage: (msg: WsMessage<T>) => void;
  onStateChange?: (state: WsConnectionState) => void;
  reconnect?: boolean;
  reconnectInterval?: number;
  heartbeatInterval?: number;
}

export function createWebSocketConnection<T>(options: WsOptions<T>) {
  const {
    url,
    onMessage,
    onStateChange,
    reconnect: shouldReconnect = true,
    reconnectInterval = 3000,
    heartbeatInterval = 30000,
  } = options;

  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let reconnect = shouldReconnect;

  function connect() {
    const token = localStorage.getItem('token');
    const wsUrl = token ? `${url}?token=${token}` : url;

    ws = new WebSocket(wsUrl);
    onStateChange?.('connecting');

    ws.onopen = () => {
      onStateChange?.('connected');
      // Start heartbeat
      if (heartbeatInterval > 0) {
        heartbeatTimer = setInterval(() => {
          if (ws?.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, heartbeatInterval);
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage<T> = JSON.parse(event.data);
        if (msg.type === 'pong') return; // heartbeat response
        onMessage(msg);
      } catch {
        console.warn('Failed to parse WebSocket message:', event.data);
      }
    };

    ws.onclose = () => {
      onStateChange?.('disconnected');
      stopHeartbeat();
      if (reconnect) {
        reconnectTimer = setTimeout(connect, reconnectInterval);
      }
    };

    ws.onerror = () => {
      onStateChange?.('error');
      ws?.close();
    };
  }

  function disconnect() {
    reconnect = false;
    stopHeartbeat();
    clearTimeout(reconnectTimer!);
    ws?.close();
    ws = null;
  }

  function send(data: unknown) {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  function stopHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  connect();

  return { disconnect, send };
}
```

### 2.7 SSE Event Stream

```typescript
// src/api/sse.ts
// @api-to-code

import type { SseEvent } from '@/types/sse';

export interface SseOptions<T> {
  url: string;
  onEvent: (event: SseEvent<T>) => void;
  onError?: (error: Error) => void;
  withCredentials?: boolean;
}

export function createSseConnection<T>(options: SseOptions<T>) {
  const { url, onEvent, onError, withCredentials = false } = options;

  const eventSource = new EventSource(url, { withCredentials });

  eventSource.onmessage = (event) => {
    try {
      const data: T = JSON.parse(event.data);
      onEvent({
        id: event.lastEventId,
        event: event.type,
        data,
      });
    } catch {
      console.warn('Failed to parse SSE event:', event.data);
    }
  };

  eventSource.onerror = () => {
    onError?.(new Error('SSE connection error'));
    // EventSource auto-reconnects by default
  };

  return {
    addEventListener: (eventName: string, handler: (data: T) => void) => {
      eventSource.addEventListener(eventName, (event) => {
        try {
          const data: T = JSON.parse((event as MessageEvent).data);
          handler(data);
        } catch {
          console.warn(`Failed to parse SSE event [${eventName}]:`, event);
        }
      });
    },
    close: () => eventSource.close(),
  };
}
```

### 2.8 RESTful Pattern Detection

| Path Pattern | Method | Function Name | Description |
|-------------|--------|---------------|-------------|
| `/api/{resource}` | GET | `get{Resource}List` | List with query params |
| `/api/{resource}/{id}` | GET | `get{Resource}Detail` | Get by ID |
| `/api/{resource}` | POST | `create{Resource}` | Create new |
| `/api/{resource}/{id}` | PUT | `update{Resource}` | Update by ID |
| `/api/{resource}/{id}` | DELETE | `delete{Resource}` | Delete by ID |
| `/api/{resource}/batch-delete` | POST | `batchDelete{Resource}` | Batch delete |
| `/api/{resource}/upload` | POST | `upload{Resource}` | Upload file |
| `/api/{resource}/{id}/download` | GET | `download{Resource}` | Download file |

---

## 3. State Management

### 3.1 Vue: Pinia Store (Setup Style)

Use when `project-conventions.json.piniaStyle === "setup"` **AND** `kspFramework !== true`:

```typescript
// src/stores/user.ts
// @api-to-code

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getUserList, type UserListParams } from '@/api/user';
import type { UserListItem } from '@/types/user';

export const useUserStore = defineStore('user', () => {
  // State
  const list = ref<UserListItem[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const filters = ref<UserListParams>({
    page: 1,
    pageSize: 20,
  });

  // Request cancellation
  let abortController: AbortController | null = null;

  // Getters
  const hasMore = computed(() => list.value.length < total.value);

  // Actions
  async function fetchList(params?: Partial<UserListParams>) {
    // Cancel previous request to prevent race conditions
    abortController?.abort();
    abortController = new AbortController();

    loading.value = true;
    error.value = null;
    try {
      const merged = { ...filters.value, ...params };
      filters.value = merged;
      const res = await getUserList(merged, abortController.signal);
      list.value = res.data.items;
      total.value = res.data.total;
    } catch (e) {
      // Ignore abort errors
      if (e instanceof DOMException && e.name === 'AbortError') return;
      error.value = e instanceof Error ? e.message : '获取用户列表失败';
    } finally {
      loading.value = false;
    }
  }

  function resetFilters() {
    filters.value = { page: 1, pageSize: 20 };
  }

  function cleanup() {
    abortController?.abort();
  }

  return {
    list, total, loading, error, filters, hasMore,
    fetchList, resetFilters, cleanup,
  };
});
```

### 3.1.1 KSP Store (KspBasePlus Module Style)

Use when `kspFramework === true` — KSP uses a different store architecture:

```typescript
// src/store/modules/user.ts
// @api-to-code

import requestAuto from '@/utils/request'
import api from '@/api'
import type { ApiResponse, PageResult } from '@/api'
import type { UserListItem, UserListParams } from '@/types/user'

export default {
  state: () => ({
    list: [] as UserListItem[],
    total: 0,
    loading: false,
    error: null as string | null,
    filters: { page: 1, pageSize: 20 } as UserListParams,
  }),
  actions: {
    async fetchList(params?: Partial<UserListParams>) {
      this.loading = true
      this.error = null
      try {
        const merged = { ...this.filters, ...params }
        this.filters = merged
        const res = await requestAuto({
          url: `${api.serviceApi}/user/list`,
          method: 'get',
          params: merged
        }) as ApiResponse<PageResult<UserListItem>>
        this.list = res.data.items
        this.total = res.data.total
      } catch (e) {
        // KSP: request.ts 已全局 ElMessage 提示，此处仅记录状态
        this.error = e instanceof Error ? e.message : '获取用户列表失败'
      } finally {
        this.loading = false
      }
    },
    resetFilters() {
      this.filters = { page: 1, pageSize: 20 }
    },
  },
}
```

**KSP Store rules**:
- 文件位置: `src/store/modules/*.ts` (not `src/stores/*.ts`)
- 导出格式: `export default { state: () => ({...}), actions: {...} }` — 对象形式，不使用 `defineStore`
- 聚合方式: 通过 `src/store/index.ts` 的 `import.meta.glob` 自动聚合到 `src/lib.ts`
- 访问方式: 在页面中使用 `const xxx = useStore('moduleName')` （来自 KspBasePlus），如 `useStore('user')`
- **禁止** 与 KSP 内置 store 命名冲突（user、permission、app）
- **禁止** 在 store 中直接 `import axios`，必须走 `requestAuto`
- 若团队统一使用 `defineStore`，须保证仍能通过 `lib.ts` 被 KSP 注册，不得破坏 `KspBasePlus` 初始化参数形状
- 代码风格: 无分号、单引号

### 3.2 Vue: Pinia Store (Options Style)

Use when `project-conventions.json.piniaStyle === "options"`:

```typescript
// src/stores/user.ts
// @api-to-code

import { defineStore } from 'pinia';
import { getUserList, type UserListParams } from '@/api/user';
import type { UserListItem } from '@/types/user';

interface UserState {
  list: UserListItem[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: UserListParams;
  _abortController: AbortController | null;
}

export const useUserStore = defineStore('user', {
  state: (): UserState => ({
    list: [],
    total: 0,
    loading: false,
    error: null,
    filters: { page: 1, pageSize: 20 },
    _abortController: null,
  }),

  getters: {
    hasMore: (state) => state.list.length < state.total,
  },

  actions: {
    async fetchList(params?: Partial<UserListParams>) {
      // Cancel previous request to prevent race conditions
      this._abortController?.abort();
      this._abortController = new AbortController();

      this.loading = true;
      this.error = null;
      try {
        const merged = { ...this.filters, ...params };
        this.filters = merged;
        const res = await getUserList(merged, this._abortController.signal);
        this.list = res.data.items;
        this.total = res.data.total;
      } catch (e) {
        // Ignore abort errors
        if (e instanceof DOMException && e.name === 'AbortError') return;
        this.error = e instanceof Error ? e.message : '获取用户列表失败';
      } finally {
        this.loading = false;
      }
    },

    resetFilters() {
      this.filters = { page: 1, pageSize: 20 };
    },
  },
});
```

### 3.3 React: Zustand Store

Same state needs as Vue, but using Zustand:

```typescript
// src/stores/user.ts
// @api-to-code

import { create } from 'zustand';
import { getUserList, type UserListParams } from '@/api/user';
import type { UserListItem } from '@/types/user';

interface UserState {
  list: UserListItem[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: UserListParams;
  hasMore: () => boolean;
  fetchList: (params?: Partial<UserListParams>) => Promise<void>;
  resetFilters: () => void;
}

export const useUserStore = create<UserState>((set, get) => {
  // Request cancellation — prevent race conditions
  let abortController: AbortController | null = null;

  return {
    list: [],
    total: 0,
    loading: false,
    error: null,
    filters: { page: 1, pageSize: 20 },

    hasMore: () => get().list.length < get().total,

    fetchList: async (params) => {
      // Cancel previous request
      abortController?.abort();
      abortController = new AbortController();

      set({ loading: true, error: null });
      try {
        const merged = { ...get().filters, ...params };
        set({ filters: merged });
        const res = await getUserList(merged, abortController.signal);
        set({ list: res.data.items, total: res.data.total });
      } catch (e) {
        // Ignore abort errors
        if (e instanceof DOMException && e.name === 'AbortError') return;
        set({ error: e instanceof Error ? e.message : '获取用户列表失败' });
      } finally {
        set({ loading: false });
      }
    },

    resetFilters: () => {
      set({ filters: { page: 1, pageSize: 20 } });
    },
  };
});
```

### 3.4 React: Custom Hooks (lightweight alternative)

For simple pages that don't need a global store, generate a custom hook instead:

```typescript
// src/hooks/useUserList.ts
// @api-to-code

import { useState, useCallback, useEffect, useRef } from 'react';
import { getUserList } from '@/api/user';
import type { UserListItem, UserListParams } from '@/types/user';

interface UseUserListReturn {
  list: UserListItem[];
  total: number;
  loading: boolean;
  error: string | null;
  filters: UserListParams;
  setFilters: (params: Partial<UserListParams>) => void;
  refresh: () => void;
  resetFilters: () => void;
}

const defaultFilters: UserListParams = { page: 1, pageSize: 20 };

export function useUserList(): UseUserListReturn {
  const [list, setList] = useState<UserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<UserListParams>(defaultFilters);

  // AbortController for request cancellation
  const abortRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async (params: UserListParams) => {
    // Cancel previous request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await getUserList(params, controller.signal);
      if (!controller.signal.aborted) {
        setList(res.data.items);
        setTotal(res.data.total);
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e instanceof Error ? e.message : '获取用户列表失败');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData(filters);
    return () => abortRef.current?.abort();
  }, [filters, fetchData]);

  const setFilters = (params: Partial<UserListParams>) => {
    setFiltersState((prev) => ({ ...prev, ...params, page: params.page ?? 1 }));
  };

  const refresh = () => fetchData(filters);

  const resetFilters = () => setFiltersState(defaultFilters);

  return { list, total, loading, error, filters, setFilters, refresh, resetFilters };
}
```

### 3.5 Vue: Real-time Data Composable (WebSocket/SSE)

```typescript
// src/composables/useWebSocket.ts
// @api-to-code

import { ref, onUnmounted, readonly } from 'vue';
import { createWebSocketConnection, type WsOptions } from '@/api/websocket';
import type { WsConnectionState, WsMessage } from '@/types/websocket';

export function useWebSocket<T>(options: Omit<WsOptions<T>, 'onMessage' | 'onStateChange'>) {
  const data = ref<T | null>(null) as { value: T | null };
  const state = ref<WsConnectionState>('disconnected');
  const error = ref<Error | null>(null);

  const connection = createWebSocketConnection<T>({
    ...options,
    onMessage: (msg: WsMessage<T>) => {
      data.value = msg.data;
    },
    onStateChange: (s) => {
      state.value = s;
      if (s === 'error') {
        error.value = new Error('WebSocket connection error');
      } else if (s === 'connected') {
        error.value = null;
      }
    },
  });

  onUnmounted(() => {
    connection.disconnect();
  });

  return {
    data: readonly(data),
    state: readonly(state),
    error: readonly(error),
    send: connection.send,
    disconnect: connection.disconnect,
  };
}
```

```typescript
// src/composables/useSse.ts
// @api-to-code

import { ref, onUnmounted, readonly } from 'vue';
import { createSseConnection, type SseOptions } from '@/api/sse';
import type { SseEvent } from '@/types/sse';

export function useSse<T>(options: Omit<SseOptions<T>, 'onEvent'>) {
  const data = ref<T | null>(null) as { value: T | null };
  const error = ref<Error | null>(null);

  const connection = createSseConnection<T>({
    ...options,
    onEvent: (event: SseEvent<T>) => {
      data.value = event.data;
    },
    onError: (err) => {
      error.value = err;
    },
  });

  onUnmounted(() => {
    connection.close();
  });

  return {
    data: readonly(data),
    error: readonly(error),
    addEventListener: connection.addEventListener,
    close: connection.close,
  };
}
```

### 3.6 React: Real-time Data Hooks (WebSocket/SSE)

```typescript
// src/hooks/useWebSocket.ts
// @api-to-code

import { useState, useEffect, useRef, useCallback } from 'react';
import { createWebSocketConnection, type WsOptions } from '@/api/websocket';
import type { WsConnectionState, WsMessage } from '@/types/websocket';

export function useWebSocket<T>(options: Omit<WsOptions<T>, 'onMessage' | 'onStateChange'>) {
  const [data, setData] = useState<T | null>(null);
  const [state, setState] = useState<WsConnectionState>('disconnected');
  const [error, setError] = useState<Error | null>(null);
  const connectionRef = useRef<ReturnType<typeof createWebSocketConnection> | null>(null);

  useEffect(() => {
    const connection = createWebSocketConnection<T>({
      ...options,
      onMessage: (msg: WsMessage<T>) => {
        setData(msg.data);
      },
      onStateChange: (s) => {
        setState(s);
        if (s === 'error') {
          setError(new Error('WebSocket connection error'));
        } else if (s === 'connected') {
          setError(null);
        }
      },
    });
    connectionRef.current = connection;

    return () => {
      connection.disconnect();
      connectionRef.current = null;
    };
  }, [options.url]); // Reconnect only if URL changes

  const send = useCallback((data: unknown) => {
    connectionRef.current?.send(data);
  }, []);

  const disconnect = useCallback(() => {
    connectionRef.current?.disconnect();
  }, []);

  return { data, state, error, send, disconnect };
}
```

```typescript
// src/hooks/useSse.ts
// @api-to-code

import { useState, useEffect, useRef, useCallback } from 'react';
import { createSseConnection, type SseOptions } from '@/api/sse';
import type { SseEvent } from '@/types/sse';

export function useSse<T>(options: Omit<SseOptions<T>, 'onEvent'>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const connectionRef = useRef<ReturnType<typeof createSseConnection> | null>(null);

  useEffect(() => {
    const connection = createSseConnection<T>({
      ...options,
      onEvent: (event: SseEvent<T>) => {
        setData(event.data);
      },
      onError: (err) => {
        setError(err);
      },
    });
    connectionRef.current = connection;

    return () => {
      connection.close();
      connectionRef.current = null;
    };
  }, [options.url]);

  const addEventListener = useCallback((eventName: string, handler: (data: T) => void) => {
    connectionRef.current?.addEventListener(eventName, handler);
  }, []);

  const close = useCallback(() => {
    connectionRef.current?.close();
  }, []);

  return { data, error, addEventListener, close };
}
```

### 3.7 When NOT to Generate a Store/Hook

- Simple static page with no API calls → skip entirely
- Single API call on mount, no shared state → use Vue composable `useFetch` / React custom hook
- User preference: if they say "不需要store" → skip

---

## 4. Page Skeleton Code

### 4.1 Page Type Detection

| API Pattern | Page Type | Template |
|-------------|-----------|----------|
| GET list + DELETE | Table + Search | `TablePage` |
| POST create | Form | `FormPage` |
| GET detail | Detail Display | `DetailPage` |
| GET list + POST create + PUT update | Table + Drawer/Modal | `CompositePage` |
| Multiple related GETs | Dashboard/Tab | `DashboardPage` |
| POST upload | Upload Page | `UploadPage` |
| GET download | Download Button | `DownloadComponent` |
| WebSocket endpoint | Real-time Page | `RealtimePage` |
| SSE endpoint | Event Stream Page | `SsePage` |

### 4.2 File Structure

**Vue default**:
```
src/
├── api/{module}.ts
├── types/{module}.ts
├── stores/{module}.ts          # optional
├── composables/use{Module}.ts  # optional (for WebSocket/SSE)
└── views/{Module}/
    ├── index.vue
    ├── components/
    │   ├── {Module}Form.vue
    │   └── {Module}Detail.vue
    └── constants.ts
```

**React default**:
```
src/
├── api/{module}.ts
├── types/{module}.ts
├── stores/{module}.ts          # optional (Zustand)
├── hooks/use{Module}List.ts    # optional (lightweight)
└── pages/{Module}/
    ├── index.tsx
    ├── components/
    │   ├── {Module}Form.tsx
    │   └── {Module}Detail.tsx
    └── constants.ts
```

**Detection**: If the project already uses `src/views/` → Vue convention; if `src/pages/` → React convention.

### 4.3 Search Debounce Utility

For table pages with search inputs, always apply debounce to prevent excessive API calls:

```typescript
// src/utils/debounce.ts
// @api-to-code

/**
 * Debounce a function call.
 * Usage: const debouncedSearch = useDebounceFn(fetchData, 300);
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useDebounceFn<T extends (...args: any[]) => any>(
  fn: T,
  delay: number = 300,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
```

**Usage in Vue page**: `const debouncedSearch = useDebounceFn(handleSearch, 300);` then bind `@input="debouncedSearch"` on search input.

**Usage in React page**: `const debouncedSearch = useMemo(() => debounce(handleSearch, 300), [handleSearch]);` then call `debouncedSearch()` on input change.

### 4.4 Vue Table Page Template (Vue 3 + Element Plus — Standard)

```vue
<!-- src/views/User/index.vue -->
<!-- @api-to-code -->
<script setup lang="ts">
import { onMounted, ref, onUnmounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getUserList, deleteUser } from '@/api/user';
import type { UserListItem, UserListParams } from '@/types/user';
import { USER_STATUS_LABELS } from '@/types/user';

const loading = ref(false);
const tableData = ref<UserListItem[]>([]);
const total = ref(0);
const queryParams = ref<UserListParams>({
  page: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
});

// Request cancellation
let abortController: AbortController | null = null;

async function fetchData() {
  abortController?.abort();
  abortController = new AbortController();
  loading.value = true;
  try {
    const res = await getUserList(queryParams.value, abortController.signal);
    tableData.value = res.data.items;
    total.value = res.data.total;
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return;
    ElMessage.error('获取用户列表失败');
  } finally {
    loading.value = false;
  }
}

async function handleDelete(id: number) {
  await ElMessageBox.confirm('确定删除该用户？', '提示', { type: 'warning' });
  await deleteUser(id);
  ElMessage.success('删除成功');
  fetchData();
}

function handlePageChange(page: number) {
  queryParams.value.page = page;
  fetchData();
}

function handleSearch() {
  queryParams.value.page = 1;
  fetchData();
}

function handleReset() {
  queryParams.value = { page: 1, pageSize: 20, keyword: '', status: undefined };
  fetchData();
}

onMounted(() => fetchData());
onUnmounted(() => abortController?.abort());
</script>

<template>
  <div class="user-container">
    <!-- Search Form -->
    <el-form :inline="true" :model="queryParams" class="search-form">
      <el-form-item label="关键词">
        <el-input v-model="queryParams.keyword" placeholder="用户名/邮箱" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="queryParams.status" placeholder="全部" clearable>
          <el-option
            v-for="(label, value) in USER_STATUS_LABELS"
            :key="value"
            :label="label"
            :value="value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- Table -->
    <el-table :data="tableData" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="email" label="邮箱" />
      <el-table-column prop="status" label="状态">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'">
            {{ USER_STATUS_LABELS[row.status as keyof typeof USER_STATUS_LABELS] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link>编辑</el-button>
          <el-button type="danger" link @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- Pagination -->
    <el-pagination
      v-model:current-page="queryParams.page"
      v-model:page-size="queryParams.pageSize"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="handlePageChange"
    />
  </div>
</template>
```

### 4.4.1 KSP Vue Table Page Template (Vue 3 + Element Plus + KspBasePlus)

When `kspFramework=true`, page templates MUST follow KSP conventions:

```vue
<!-- src/views/UserList/index.vue -->
<!-- @api-to-code -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'
import type { UserListItem, UserListParams } from '@/types/user'
import { USER_STATUS_LABELS } from '@/types/user'
import { useStore } from 'KspBasePlus'

// KSP: 使用 useStore('xxx') 访问扩展模块（如需要）
// const userStore = useStore('user')

const loading = ref(false)
const tableData = ref<UserListItem[]>([])
const total = ref(0)
const queryParams = ref<UserListParams>({
  page: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
})

async function fetchData() {
  loading.value = true
  try {
    const res = await requestAuto({
      url: `${api.serviceApi}/user/list`,
      method: 'get',
      params: queryParams.value,
    }) as ApiResponse<PageResult<UserListItem>>
    tableData.value = res.data.items
    total.value = res.data.total
  } catch (e) {
    // KSP: request.ts 已全局 ElMessage 提示，此处仅处理特殊分支
    if (!(e instanceof DOMException && e.name === 'AbortError')) {
      // 仅有特殊需求时再捕获，如特定错误码的分支处理
    }
  } finally {
    loading.value = false
  }
}

async function handleDelete(id: number) {
  // KSP: 禁止 window.confirm，使用 ElMessageBox
  await ElMessageBox.confirm('确定删除该用户？', '提示', { type: 'warning' })
  await requestAuto({
    url: `${api.serviceApi}/user/${id}`,
    method: 'delete',
  }) as ApiResponse<void>
  ElMessage.success('删除成功')
  fetchData()
}

function handlePageChange(page: number) {
  queryParams.value.page = page
  fetchData()
}

function handleSearch() {
  queryParams.value.page = 1
  fetchData()
}

function handleReset() {
  queryParams.value = { page: 1, pageSize: 20, keyword: '', status: undefined }
  fetchData()
}

onMounted(() => fetchData())
</script>

<template>
  <div class="page-wrap">
    <el-card>
      <!-- Search Form -->
      <el-form :inline="true" :model="queryParams" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="queryParams.keyword" placeholder="用户名/邮箱" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable>
            <el-option
              v-for="(label, value) in USER_STATUS_LABELS"
              :key="value"
              :label="label"
              :value="value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- Table -->
      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="email" label="邮箱" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ USER_STATUS_LABELS[row.status as keyof typeof USER_STATUS_LABELS] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link>编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row.id)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination -->
      <el-pagination
        v-model:current-page="queryParams.page"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="handlePageChange"
      />
    </el-card>
  </div>
</template>

<style lang="less" scoped>
.page-wrap {
  padding: 16px;
}
</style>
```

**KSP page template rules**:
- 使用 `import api from '@/api'` + `import requestAuto from '@/utils/request'`，禁止裸 `import axios`
- URL 拼接 `api.serviceApi + '/xxx'`，不使用裸路径
- 类型导入 `import type { ApiResponse, PageResult } from '@/api'`（从 api/index.ts）
- `ElMessage` / `ElMessageBox` 替代 `window.alert` / `window.confirm`
- 错误处理：`request.ts` 已全局提示，页面仅处理特殊分支
- 401 处理：已在 `request.ts` 中统一处理，勿在各页复制
- SFC 顺序：`template → script setup → style scoped lang="less"`
- 样式：`<style lang="less" scoped>`，外层用 `el-card` 包裹，类名 `page-wrap`
- KspBasePlus 交互：`import { useStore } from 'KspBasePlus'` 访问状态
- 代码风格：无分号、单引号

### 4.5 Vue Form Page Template (Vue 3 + Element Plus)

```vue
<!-- src/views/UserCreate/index.vue -->
<!-- @api-to-code -->
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { createUser, updateUser } from '@/api/user';
import type { UserCreateParams } from '@/types/user';

const router = useRouter();
const formRef = ref<FormInstance>();
const loading = ref(false);
const isEdit = ref(false); // Set to true for edit mode

const form = reactive<UserCreateParams>({
  username: '',
  email: '',
  phone: '',
  roleIds: [],
  status: 1,
});

const rules: FormRules<UserCreateParams> = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' },
  ],
  roleIds: [{ required: true, message: '请选择角色', trigger: 'change' }],
};

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  loading.value = true;
  try {
    if (isEdit.value) {
      await updateUser({ id: 0, ...form }); // id from route params in real usage
      ElMessage.success('更新成功');
    } else {
      await createUser(form);
      ElMessage.success('创建成功');
    }
    router.back();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : '操作失败');
  } finally {
    loading.value = false;
  }
}

function handleCancel() {
  router.back();
}
</script>

<template>
  <div class="user-create-container">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="max-width: 600px">
      <el-form-item label="用户名" prop="username">
        <el-input v-model="form.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="邮箱" prop="email">
        <el-input v-model="form.email" placeholder="请输入邮箱" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="form.phone" placeholder="请输入手机号" />
      </el-form-item>
      <el-form-item label="角色" prop="roleIds">
        <el-select v-model="form.roleIds" multiple placeholder="请选择角色">
          <!-- Options from role list API -->
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio :value="1">启用</el-radio>
          <el-radio :value="0">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="handleSubmit">
          {{ isEdit ? '更新' : '创建' }}
        </el-button>
        <el-button @click="handleCancel">取消</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>
```

**Generation rules for form pages**:
- Derive form fields from `CreateParams` / `UpdateParams` types
- Generate validation rules from: required fields → required rule; email fields → email rule; number fields → number rule
- Support both create and edit modes (detect from route params)
- Submit handler calls the corresponding API function
- Cancel handler navigates back
- If the form depends on select options from another API (e.g., role list), add a `fetchOptions` call on mount

### 4.6 Vue Composite Page Template (Table + Drawer/Modal)

```vue
<!-- src/views/User/index.vue (Composite variant with Drawer) -->
<!-- @api-to-code -->
<script setup lang="ts">
import { onMounted, ref, onUnmounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance } from 'element-plus';
import { getUserList, deleteUser, createUser, updateUser } from '@/api/user';
import type { UserListItem, UserListParams, UserCreateParams } from '@/types/user';
import { USER_STATUS_LABELS } from '@/types/user';

const loading = ref(false);
const tableData = ref<UserListItem[]>([]);
const total = ref(0);
const queryParams = ref<UserListParams>({ page: 1, pageSize: 20, keyword: '', status: undefined });

// Drawer state
const drawerVisible = ref(false);
const drawerLoading = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInstance>();
const form = ref<UserCreateParams & { id?: number }>({
  username: '', email: '', phone: '', roleIds: [], status: 1,
});

// Request cancellation
let abortController: AbortController | null = null;

async function fetchData() {
  abortController?.abort();
  abortController = new AbortController();
  loading.value = true;
  try {
    const res = await getUserList(queryParams.value, abortController.signal);
    tableData.value = res.data.items;
    total.value = res.data.total;
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return;
    ElMessage.error('获取用户列表失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  isEdit.value = false;
  form.value = { username: '', email: '', phone: '', roleIds: [], status: 1 };
  drawerVisible.value = true;
}

function openEdit(row: UserListItem) {
  isEdit.value = true;
  form.value = { ...row, roleIds: row.roleIds ?? [] };
  drawerVisible.value = true;
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  drawerLoading.value = true;
  try {
    if (isEdit.value) {
      await updateUser(form.value as UserCreateParams & { id: number });
      ElMessage.success('更新成功');
    } else {
      await createUser(form.value);
      ElMessage.success('创建成功');
    }
    drawerVisible.value = false;
    fetchData();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : '操作失败');
  } finally {
    drawerLoading.value = false;
  }
}

async function handleDelete(id: number) {
  await ElMessageBox.confirm('确定删除该用户？', '提示', { type: 'warning' });
  await deleteUser(id);
  ElMessage.success('删除成功');
  fetchData();
}

onMounted(() => fetchData());
onUnmounted(() => abortController?.abort());
</script>

<template>
  <div class="user-container">
    <el-form :inline="true" :model="queryParams" class="search-form">
      <el-form-item label="关键词">
        <el-input v-model="queryParams.keyword" placeholder="用户名/邮箱" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="queryParams.page = 1; fetchData()">查询</el-button>
        <el-button @click="queryParams = { page: 1, pageSize: 20, keyword: '', status: undefined }; fetchData()">重置</el-button>
      </el-form-item>
      <el-form-item>
        <el-button type="success" @click="openCreate">新增</el-button>
      </el-form-item>
    </el-form>

    <el-table :data="tableData" v-loading="loading" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column prop="email" label="邮箱" />
      <el-table-column prop="status" label="状态">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'">
            {{ USER_STATUS_LABELS[row.status as keyof typeof USER_STATUS_LABELS] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="danger" link @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="queryParams.page"
      v-model:page-size="queryParams.pageSize"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="() => fetchData()"
    />

    <!-- Drawer for Create/Edit -->
    <el-drawer v-model="drawerVisible" :title="isEdit ? '编辑用户' : '新增用户'" size="500px">
      <el-form ref="formRef" :model="form" label-width="80px">
        <el-form-item label="用户名" prop="username" :rules="[{ required: true, message: '请输入用户名' }]">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email" :rules="[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '格式不正确' }]">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="drawerLoading" @click="handleSubmit">
            {{ isEdit ? '更新' : '创建' }}
          </el-button>
          <el-button @click="drawerVisible = false">取消</el-button>
        </el-form-item>
      </el-form>
    </el-drawer>
  </div>
</template>
```

### 4.7 React Table Page Template (React + Ant Design)

```tsx
// src/pages/User/index.tsx
// @api-to-code
import { useEffect, useState, useRef } from 'react';
import { Table, Form, Input, Select, Button, Tag, message, Modal, Space } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { getUserList, deleteUser } from '@/api/user';
import type { UserListItem, UserListParams } from '@/types/user';
import { USER_STATUS_LABELS } from '@/types/user';

export default function UserPage() {
  const [loading, setLoading] = useState(false);
  const [tableData, setTableData] = useState<UserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [queryParams, setQueryParams] = useState<UserListParams>({
    page: 1,
    pageSize: 20,
    keyword: '',
    status: undefined,
  });
  const abortRef = useRef<AbortController | null>(null);

  async function fetchData(params?: Partial<UserListParams>) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const merged = { ...queryParams, ...params };
      const res = await getUserList(merged, controller.signal);
      if (!controller.signal.aborted) {
        setTableData(res.data.items);
        setTotal(res.data.total);
        if (params) setQueryParams(merged as UserListParams);
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      message.error('获取用户列表失败');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    fetchData();
    return () => abortRef.current?.abort();
  }, []);

  function handleDelete(id: number) {
    Modal.confirm({
      title: '确认删除',
      content: '确定删除该用户？',
      onOk: async () => {
        await deleteUser(id);
        message.success('删除成功');
        fetchData();
      },
    });
  }

  function handleTableChange(pagination: TablePaginationConfig) {
    fetchData({ page: pagination.current, pageSize: pagination.pageSize });
  }

  function handleSearch() {
    fetchData({ page: 1 });
  }

  function handleReset() {
    const reset = { page: 1, pageSize: 20, keyword: '', status: undefined } as UserListParams;
    setQueryParams(reset);
    fetchData(reset);
  }

  const columns: ColumnsType<UserListItem> = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '用户名', dataIndex: 'username' },
    { title: '邮箱', dataIndex: 'email' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: 0 | 1) => (
        <Tag color={status === 1 ? 'success' : 'error'}>
          {USER_STATUS_LABELS[status]}
        </Tag>
      ),
    },
    { title: '创建时间', dataIndex: 'createTime' },
    {
      title: '操作',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link">编辑</Button>
          <Button type="link" danger onClick={() => handleDelete(record.id)}>删除</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="user-container">
      {/* Search Form */}
      <Form layout="inline" className="search-form">
        <Form.Item label="关键词">
          <Input
            placeholder="用户名/邮箱"
            value={queryParams.keyword}
            onChange={(e) => setQueryParams((prev) => ({ ...prev, keyword: e.target.value }))}
            allowClear
          />
        </Form.Item>
        <Form.Item label="状态">
          <Select
            placeholder="全部"
            value={queryParams.status}
            onChange={(val) => setQueryParams((prev) => ({ ...prev, status: val }))}
            allowClear
          >
            {Object.entries(USER_STATUS_LABELS).map(([value, label]) => (
              <Select.Option key={value} value={Number(value)}>{label}</Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item>
          <Button type="primary" onClick={handleSearch}>查询</Button>
          <Button onClick={handleReset} style={{ marginLeft: 8 }}>重置</Button>
        </Form.Item>
      </Form>

      {/* Table */}
      <Table<UserListItem>
        rowKey="id"
        columns={columns}
        dataSource={tableData}
        loading={loading}
        pagination={{
          current: queryParams.page,
          pageSize: queryParams.pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
        }}
        onChange={handleTableChange}
        bordered
      />
    </div>
  );
}
```

### 4.8 Vue Real-time Page Template (WebSocket)

```vue
<!-- src/views/Dashboard/index.vue -->
<!-- @api-to-code -->
<script setup lang="ts">
import { onUnmounted } from 'vue';
import { useWebSocket } from '@/composables/useWebSocket';
import type { StatsLiveMessage } from '@/types/dashboard';

const { data: stats, state: wsState, error: wsError, send, disconnect } = useWebSocket<StatsLiveMessage>({
  url: `${import.meta.env.VITE_WS_URL || 'ws://localhost:3000'}/ws/stats/live`,
});

onUnmounted(() => {
  disconnect();
});
</script>

<template>
  <div class="dashboard-container">
    <el-alert
      v-if="wsState === 'disconnected'"
      title="实时连接已断开"
      type="warning"
      show-icon
      :closable="false"
    />
    <el-alert
      v-if="wsState === 'error'"
      :title="wsError?.message || '实时连接异常'"
      type="error"
      show-icon
      :closable="false"
    />

    <el-row :gutter="16" v-if="stats">
      <el-col :span="8">
        <el-statistic title="在线用户" :value="stats.onlineUsers" />
      </el-col>
      <el-col :span="8">
        <el-statistic title="总订单数" :value="stats.totalOrders" />
      </el-col>
      <el-col :span="8">
        <el-statistic title="营收" :value="stats.revenue" :precision="2" prefix="¥" />
      </el-col>
    </el-row>

    <el-empty v-if="!stats && wsState === 'connected'" description="等待数据..." />
  </div>
</template>
```

### 4.8.1 React Real-time Page Template (WebSocket)

```tsx
// src/pages/Dashboard/index.tsx
// @api-to-code
import { useWebSocket } from '@/hooks/useWebSocket';
import type { StatsLiveMessage } from '@/types/dashboard';
import { Alert, Row, Col, Statistic, Empty } from 'antd';

export default function DashboardPage() {
  const { data: stats, state: wsState, error: wsError, disconnect } = useWebSocket<StatsLiveMessage>({
    url: `${import.meta.env.VITE_WS_URL || 'ws://localhost:3000'}/ws/stats/live`,
  });

  // Cleanup on unmount is handled by the hook

  return (
    <div className="dashboard-container">
      {wsState === 'disconnected' && (
        <Alert message="实时连接已断开" type="warning" showIcon closable={false} />
      )}
      {wsState === 'error' && (
        <Alert message={wsError?.message || '实时连接异常'} type="error" showIcon closable={false} />
      )}

      {stats && (
        <Row gutter={16}>
          <Col span={8}>
            <Statistic title="在线用户" value={stats.onlineUsers} />
          </Col>
          <Col span={8}>
            <Statistic title="总订单数" value={stats.totalOrders} />
          </Col>
          <Col span={8}>
            <Statistic title="营收" value={stats.revenue} precision={2} prefix="¥" />
          </Col>
        </Row>
      )}

      {!stats && wsState === 'connected' && <Empty description="等待数据..." />}
    </div>
  );
}
```

### 4.9 React Form Page Template (React + Ant Design)

```tsx
// src/pages/UserCreate/index.tsx
// @api-to-code
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Select, Radio, Button, message } from 'antd';
import type { FormProps } from 'antd';
import { createUser, updateUser } from '@/api/user';
import type { UserCreateParams } from '@/types/user';

export default function UserCreatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<UserCreateParams>();
  // Set isEdit = true and populate form with route params for edit mode

  const handleSubmit: FormProps<UserCreateParams>['onFinish'] = async (values) => {
    setLoading(true);
    try {
      await createUser(values);
      message.success('创建成功');
      navigate(-1);
    } catch (e) {
      message.error(e instanceof Error ? e.message : '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="user-create-container" style={{ maxWidth: 600 }}>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
          <Input placeholder="请输入用户名" />
        </Form.Item>
        <Form.Item name="email" label="邮箱" rules={[{ required: true, message: '请输入邮箱' }, { type: 'email', message: '格式不正确' }]}>
          <Input placeholder="请输入邮箱" />
        </Form.Item>
        <Form.Item name="phone" label="手机号">
          <Input placeholder="请输入手机号" />
        </Form.Item>
        <Form.Item name="roleIds" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
          <Select mode="multiple" placeholder="请选择角色" />
        </Form.Item>
        <Form.Item name="status" label="状态" initialValue={1}>
          <Radio.Group>
            <Radio value={1}>启用</Radio>
            <Radio value={0}>禁用</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>创建</Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate(-1)}>取消</Button>
        </Form.Item>
      </Form>
    </div>
  );
}
```

### 4.10 UI Library Adaptation

**Vue UI libraries**:

| Library | Detection | Component Prefix |
|---------|-----------|-----------------|
| Element Plus | `element-plus` in package.json | `el-` |
| Ant Design Vue | `ant-design-vue` in package.json | `a-` |
| Naive UI | `naive-ui` in package.json | `n-` |
| Arco Design Vue | `@arco-design/web-vue` in package.json | `a-` |

**React UI libraries**:

| Library | Detection | Import Style |
|---------|-----------|-------------|
| Ant Design (antd) | `antd` in package.json | `import { Table, Form, ... } from 'antd'` |
| MUI | `@mui/material` in package.json | `import { Table, ... } from '@mui/material'` |
| Chakra UI | `@chakra-ui/react` in package.json | `import { Table, ... } from '@chakra-ui/react'` |
| Arco Design | `@arco-design/web-react` in package.json | `import { Table, ... } from '@arco-design/web-react'` |
| Semi Design | `@douyinfe/semi-ui` in package.json | `import { Table, ... } from '@douyinfe/semi-ui'` |

If no UI library detected, generate plain HTML with Tailwind CSS classes (if Tailwind is detected) or minimal inline styles.

### 4.11 Form Page Template

Generate form components with:
- Form fields matching `CreateParams`/`UpdateParams` types
- Validation rules derived from required fields and type constraints
- Submit handler calling the create/update API function
- Cancel handler navigating back

**Vue**: `<el-form>` with `:rules` binding and `ref="formRef"` validation
**React**: `<Form>` with `rules` config and `form.validateFields()`

### 4.12 Required States

Every page skeleton MUST include all four states:
- **Loading state**: Show skeleton/spinner during data fetch
- **Empty state**: Show illustration + text when no data
- **Error state**: Show error message with retry button
- **Populated state**: Normal content display

---

## 5. Router Configuration Generation

### 5.1 Vue Router

**Detect router structure**: Check if project uses module-based routing (`src/router/modules/`) or single-file routing (`src/router/index.ts`).

#### Standard Vue Router (non-KSP):

**Module-based** (preferred for new pages):
```typescript
// src/router/modules/user.ts
// @api-to-code

import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/user',
    name: 'User',
    component: () => import('@/views/User/index.vue'),
    meta: { title: '用户管理' },
  },
  {
    path: '/user/create',
    name: 'UserCreate',
    component: () => import('@/views/UserCreate/index.vue'),
    meta: { title: '创建用户' },
  },
];

export default routes;
```

**Single-file** (append to existing `src/router/index.ts`):
```typescript
// Add these routes to the existing routes array:
{
  path: '/user',
  name: 'User',
  component: () => import('@/views/User/index.vue'),
  meta: { title: '用户管理' },
},
```

#### KSP Router (KspBasePlus Object Table):

When `kspFramework === true`, MUST use KSP object-based route table, NOT `RouteRecordRaw[] + createRouter`:

```typescript
// src/router/index.ts — KSP 路由表对象
// @api-to-code

export default {
  layout: {
    path: '/main',
    name: 'main', // ⚠️ 固定值 'main'，不可改为其他值（除非明确知悉 KSP 约束）
    component: () => import('@/views/layout/index.vue'),
  },
  UserList: {
    path: '/user-list',
    name: 'UserList', // PascalCase 键，与 config.js defaultMenu.name 保持一致
    component: () => import('@/views/UserList/index.vue'),
  },
  UserCreate: {
    path: '/user-create',
    name: 'UserCreate',
    component: () => import('@/views/UserCreate/index.vue'),
  },
}
```

**KSP Router rules**:
- 路由表是 **对象**（`export default { layout, PageName, ... }`），不是 `RouteRecordRaw[]`
- **`layout`** 的 `name` 固定为 `'main'`（不可改）
- 业务页键名必须 **PascalCase**（如 `UserList`，不是 `user-list`）
- 路由由 **KSP** 创建与管理，业务侧只维护路由表对象；**禁止** 自行改为 `createRouter + routes` 数组
- 路由守卫在 `src/router/hooks.ts` 中编写：
  ```typescript
  // src/router/hooks.ts
  import { router } from 'KspBasePlus'
  
  export function initRouterHooks() {
    router.beforeEach((to, from, next) => {
      // 守卫逻辑...
      next()
    })
  }
  ```
- 不要在业务页重复造路由实例
- `keep-alive` 依赖 `route.meta.keepAlive`，且与 `public/config.js` 中 `usePageCache`、路由 `name` 配置一致

**Standard detection rules** (applies to all variants):
- If `src/router/modules/` exists → create new module file (standard variant)
- If only `src/router/index.ts` exists → append routes to it
- ALWAYS use lazy loading (`() => import(...)`)
- NEVER overwrite existing routes — only add new ones
- If a route for the same path already exists → skip and warn user

### 5.2 React Router

**Standard React Router**:
```typescript
// src/router/routes.ts — add new entries to the routes array
// @api-to-code

import { lazy } from 'react';

// Add these routes:
{
  path: '/user',
  Component: lazy(() => import('@/pages/User/index.tsx')),
},
{
  path: '/user/create',
  Component: lazy(() => import('@/pages/UserCreate/index.tsx')),
},
```

**Next.js App Router**: Create page files directly in `app/` directory:
```
app/
└── user/
    ├── page.tsx          # /user route
    └── create/
        └── page.tsx      # /user/create route
```

---

## 6. Environment Variable Configuration

When generating the first API file, also check and guide environment variable setup.

### Standard Vue (Vite) variant:
```
# .env.development
VITE_API_BASE_URL=http://localhost:3000/api
VITE_API_TIMEOUT=10000
VITE_WS_URL=ws://localhost:3000

# .env.production
VITE_API_BASE_URL=/api
```

### Standard React (CRA) variant:
```
# .env.development
REACT_APP_API_BASE_URL=http://localhost:3000/api

# .env.production
REACT_APP_API_BASE_URL=/api
```

### Standard React (Vite) variant:
Same as Vue — uses `VITE_` prefix.

### KSP variant (when kspFramework=true):

KSP projects use **runtime configuration** from `public/config.js`, NOT build-time environment variables:

```javascript
// public/config.js — 运行时配置（KSP 项目核心）
;(function () {
  // sysConfig — 系统配置（baseUrl, cacheKey, server, setting 等）
  window.sysConfig = function (key) {
    const config = {
      baseUrl: '',
      cacheKey: 'demo-proj',
      server: '',
      setting: {
        layout: 'left', // 布局模式
        theme: 'light',
        defaultMenu: { name: 'Dashboard' } // 默认菜单名，与路由 PascalCase 键一致
      }
    }
    return config[key]
  }

  // tplSysConfig — 各微服务 API 前缀、gotoUrl 等
  window.tplSysConfig = {
    serviceApi: '/api',      // 业务接口前缀
    serviceAuth: '/auth',    // 认证接口前缀
    serviceFlow: '/flow',    // 流程接口前缀
    serviceFile: '/file',    // 文件接口前缀
    gotoUrl: '/login',       // 401 跳转地址
  }

  // loginBg — 登录页背景图数组
  window.loginBg = ['/img/login-bg1.jpg', '/img/login-bg2.jpg']
})()
```

**KSP environment rules**:
- API 前缀来自 `window.tplSysConfig`，不使用 `VITE_API_BASE_URL`
- 系统配置来自 `window.sysConfig(key)`，不使用 `VITE_*` 环境变量
- `public/config.js` 由 CDN 注入（`vite-plugin-html`），不在 `.env` 中
- 构建时配置在 `src/config/index.ts`：按 `import.meta.env.MODE` 设置 `baseUrl`、`baseApi`、`title`
- 新增依赖前需确认是否与 CDN 外置策略冲突（Element Plus / Axios / Pinia / Vue Router 等可能不在 `package.json` dependencies 中）

**Detection** (applies to all variants):
- Check for existing `.env*` files. If they exist, read them and only add missing variables.
- For KSP: check for `public/config.js`. If exists, read it to understand `tplSysConfig` keys.
- Build tool detection: `vite.config.*` → VITE_ prefix; `config-overrides.js` or `react-scripts` → REACT_APP_ prefix.
- Never mix both in the same project.

---

## 7. Mock Data Generation

When `project-conventions.json.mockLibrary` is set, generate mock data alongside API functions.

### 7.1 vite-plugin-mock (Vue)

```typescript
// src/mock/user.ts
// @api-to-code

import type { MockMethod } from 'vite-plugin-mock';
import { USER_STATUS_LABELS } from '@/types/user';

const users = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  username: `user${i + 1}`,
  email: `user${i + 1}@example.com`,
  status: (i % 2) as 0 | 1,
  createTime: new Date(Date.now() - i * 86400000).toISOString(),
}));

export default [
  {
    url: '/api/user/list',
    method: 'get',
    response: ({ query }) => {
      const { page = 1, pageSize = 20, keyword, status } = query;
      let filtered = [...users];
      if (keyword) filtered = filtered.filter((u) => u.username.includes(keyword) || u.email.includes(keyword));
      if (status !== undefined) filtered = filtered.filter((u) => u.status === Number(status));
      const start = (page - 1) * pageSize;
      return {
        code: 0,
        message: 'success',
        data: {
          items: filtered.slice(start, start + pageSize),
          total: filtered.length,
          page: Number(page),
          pageSize: Number(pageSize),
        },
      };
    },
  },
  {
    url: '/api/user/:id',
    method: 'delete',
    response: () => ({ code: 0, message: 'success', data: null }),
  },
] as MockMethod[];
```

### 7.2 MSW (React/Vue)

```typescript
// src/mocks/handlers/user.ts
// @api-to-code

import { http, HttpResponse } from 'msw';

const users = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  username: `user${i + 1}`,
  email: `user${i + 1}@example.com`,
  status: (i % 2) as 0 | 1,
  createTime: new Date(Date.now() - i * 86400000).toISOString(),
}));

export const userHandlers = [
  http.get('/api/user/list', ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('pageSize') || 20);
    const keyword = url.searchParams.get('keyword');
    const status = url.searchParams.get('status');

    let filtered = [...users];
    if (keyword) filtered = filtered.filter((u) => u.username.includes(keyword) || u.email.includes(keyword));
    if (status !== null) filtered = filtered.filter((u) => u.status === Number(status));

    return HttpResponse.json({
      code: 0,
      message: 'success',
      data: {
        items: filtered.slice((page - 1) * pageSize, page * pageSize),
        total: filtered.length,
        page,
        pageSize,
      },
    });
  }),

  http.delete('/api/user/:id', () => {
    return HttpResponse.json({ code: 0, message: 'success', data: null });
  }),
];
```

---

## 8. File Header Convention

All AI-generated files MUST include this header for smart patching:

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

**Marker rules**:
- `// @api-to-code` at file top = entire file is AI-generated, safe to modify
- `// @api-to-code-start: {label}` / `// @api-to-code-end: {label}` = only this region is AI-generated
- No markers = human-written, AI must NOT modify (only append new code)
