# API Intake Template

Use this template to collect backend information before auto integration.

## 1. Basic Info

- Module name:
- Environment (dev/test/prod):
- Base URL:
- Request client file (if existing):

## 2. Auth

- Auth method: token/header/cookie
- Header key (if any):
- Token prefix (if any, e.g. Bearer):

## 3. Endpoint Sheet

### List
- Method + path:
- Request params example:
- Response example:

### Create
- Method + path:
- Request body example:
- Response example:

### Update
- Method + path:
- Request body example:
- Response example:

### Delete
- Method + path:
- Request params example:
- Response example:

### Detail (optional)
- Method + path:
- Response example:

### Export (optional)
- Method + path:
- Return type: Blob / URL
- Params example:

## 4. Mapping Rules

- Pagination request mapping (frontend -> backend):
- Pagination response mapping (backend -> frontend):
- Enum/status mapping (if any):

## 5. Error Rules

- 401 meaning:
- 403 meaning:
- 5xx behavior:
- Business error code + message fields:

## 6. Missing Info (if any)

- [ ] list endpoint details
- [ ] create endpoint details
- [ ] update endpoint details
- [ ] delete endpoint details
- [ ] auth details
- [ ] export/details (optional)
