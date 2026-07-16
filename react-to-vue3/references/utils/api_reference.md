# Utils API Reference v2.1.0

## 目录

- [版本变更说明](changelog.md)
- [Result Type](#result-type)
- [FileSystem Module](#filesystem-module)
- [PathUtil Module](#pathutil-module)
- [Formatter Module](#formatter-module)
- [Logger Module](#logger-module)
- [Common Module](#common-module)
- [KspValidator Module](#kspvalidator-module)
- [Cache Module](#cache-module)
- [Progress Module](#progress-module)
- [System Module](#system-module)
- [BatchFS Module](#batchfs-module)

---

## Result Type

所有可能失败的函数都使用 `Result<T, E>` 类型包装返回值。

```typescript
interface Success<T> { ok: true; value: T }
interface Failure<E> { ok: false; error: E }
type Result<T, E = Error> = Success<T> | Failure<E>

function ok<T>(value: T): Success<T>
function fail<E = Error>(error: E): Failure<E>
```

**用法**：
```typescript
const result = await FileSystem.readFile('/path/to/file')
if (result.ok) {
  console.log(result.value) // string
} else {
  console.error(result.error) // Error
}
```

---

## FileSystem Module

### `readDirRecursive(dir, options?)`

递归读取目录下的所有文件路径。

```typescript
async readDirRecursive(
  dir: string,
  options?: ReadDirOptions
): Promise<Result<string[]>>
```

**参数**：
- `dir` — 目标目录路径
- `options.excludeDirs` — 排除的目录名列表（如 `['node_modules', '.git']`）
- `options.excludeFiles` — 排除的文件名模式列表（如 `['*.test.ts']`，支持`*`通配符）
- `options.extensions` — 包含的文件扩展名列表（如 `['.ts', '.vue']`），为空则包含所有
- `options.maxDepth` — 最大递归深度，默认无限制

**示例**：
```typescript
const result = await FileSystem.readDirRecursive('src', {
  excludeDirs: ['node_modules', '.git'],
  extensions: ['.ts', '.vue'],
  maxDepth: 5,
})
if (result.ok) {
  console.log(result.value) // string[]
}
```

### `writeFileSafe(filePath, content, encoding?)`

安全写入文件，自动创建不存在的目录。

```typescript
async writeFileSafe(
  filePath: string,
  content: string,
  encoding?: BufferEncoding // 默认 'utf-8'
): Promise<Result<void>>
```

### `readFile(filePath, encoding?)`

读取文件内容。

```typescript
async readFile(
  filePath: string,
  encoding?: BufferEncoding // 默认 'utf-8'
): Promise<Result<string>>
```

### `readJsonFile<T>(filePath)`

读取并解析JSON文件。

```typescript
async readJsonFile<T = Record<string, unknown>>(
  filePath: string
): Promise<Result<T>>
```

### `writeJsonFile<T>(filePath, data, indent?)`

写入格式化JSON文件，自动创建目录。

```typescript
async writeJsonFile<T = Record<string, unknown>>(
  filePath: string,
  data: T,
  indent?: number // 默认 2
): Promise<Result<void>>
```

### `copy(src, dest, options?)`

复制文件或目录。

```typescript
async copy(
  src: string,
  dest: string,
  options?: CopyOptions
): Promise<Result<void>>
```

**CopyOptions**：
- `overwrite` — 是否覆盖已存在的目标文件，默认 `true`
- `preserveTimestamps` — 是否保留源文件的修改时间，默认 `true`

### `remove(target, options?)`

删除文件或目录。

```typescript
async remove(
  target: string,
  options?: RemoveOptions
): Promise<Result<void>>
```

**RemoveOptions**：
- `recursive` — 是否递归删除目录及其内容，默认 `false`
- `force` — 是否在文件不存在时静默跳过，默认 `true`

### `ensureDir(dirPath)` *(v2.1新增)*

确保目录存在，不存在则递归创建。

```typescript
async ensureDir(dirPath: string): Promise<Result<void>>
```

### `stat(targetPath)` *(v2.1新增)*

获取文件/目录的stat信息。

```typescript
async stat(targetPath: string): Promise<Result<fs.Stats>>
```

---

## PathUtil Module

### `normalizePath(inputPath)`

标准化路径，处理跨平台差异（反斜杠→正斜杠，解析`.`和`..`）。

```typescript
normalizePath(inputPath: string): string
```

### `relativePath(from, to)`

计算从 `from` 到 `to` 的相对路径（使用正斜杠）。

```typescript
relativePath(from: string, to: string): string
```

### `absolutePath(base, relative)`

基于 `base` 路径计算绝对路径（标准化后）。

```typescript
absolutePath(base: string, relative: string): string
```

### `extractFilename(filePath)`

提取文件名（不含扩展名）。

```typescript
extractFilename(filePath: string): string
```

### `extractExt(filePath)`

提取文件扩展名（含点号，如 `.ts`）。

```typescript
extractExt(filePath: string): string
```

### `extractDirname(filePath)`

提取目录名。

```typescript
extractDirname(filePath: string): string
```

### `pathExists(targetPath)`

检查路径是否存在。

```typescript
async pathExists(targetPath: string): Promise<boolean>
```

### `isFile(targetPath)`

检查路径是否为文件。

```typescript
async isFile(targetPath: string): Promise<boolean>
```

### `isDirectory(targetPath)`

检查路径是否为目录。

```typescript
async isDirectory(targetPath: string): Promise<boolean>
```

---

## Formatter Module

### 标准Prettier配置

```typescript
const KSP_PRETTIER_CONFIG = {
  printWidth: 120,
  singleQuote: true,
  semi: false,
  trailingComma: 'none',
  arrowParens: 'avoid',
  tabWidth: 2,
}
```

### `formatCode(code, filepath)`

格式化代码，自动根据文件扩展名选择解析器。

```typescript
async formatCode(code: string, filepath: string): Promise<Result<string>>
```

**支持的文件类型**：`.ts`, `.tsx`, `.js`, `.jsx`, `.vue`, `.json`, `.md`, `.css`, `.scss`, `.less`, `.html`

### `isFormattable(filepath)`

检查文件类型是否支持格式化。

```typescript
isFormattable(filepath: string): boolean
```

### `getParser(filepath)`

获取文件类型对应的解析器名称。

```typescript
getParser(filepath: string): string | null
```

### `formatWithKspSpec(code, filepath)`

格式化代码并验证是否符合编码规范。先格式化（使用ksp-spec标准Prettier配置），再验证（使用ksp-spec验证规则）。

```typescript
async formatWithKspSpec(
  code: string,
  filepath: string
): Promise<{
  formatted: string
  validation: KspValidationResult
  pathValidation: KspPathValidationResult | null
}>
```

---

## Logger Module

### `createLogger(options?)`

创建日志器实例。

```typescript
function createLogger(options?: LoggerOptions): Logger
```

**LoggerOptions**：
- `level` — 最低输出级别，默认 `LogLevel.INFO`
- `prefix` — 日志前缀标识，默认 `'KSP'`
- `logFile` — 日志文件路径，不设置则仅输出到控制台
- `colorize` — 是否启用彩色输出，默认 `true`
- `maxLogSize` — 日志文件最大大小（字节），超出后自动轮转，默认 10MB
- `maxBackupFiles` — 最大保留的日志备份数，默认 5

**Logger接口**：
```typescript
interface Logger {
  debug(message: string, ...args: unknown[]): void
  info(message: string, ...args: unknown[]): void
  warn(message: string, ...args: unknown[]): void
  error(message: string, ...args: unknown[]): void
  time(label: string): void
  timeEnd(label: string): void
  getLevel(): LogLevel
  setLevel(level: LogLevel): void
}
```

**LogLevel枚举**：`DEBUG = 0`, `INFO = 1`, `WARN = 2`, `ERROR = 3`

---

## Common Module

### `generateId(prefix?)`

生成唯一ID，格式为 `prefix_timestamp_random`。

```typescript
generateId(prefix?: string): string // 默认 prefix = 'id'
```

### `camelCase(str)`

转换为驼峰命名 (camelCase)。

```typescript
camelCase(str: string): string
```

### `pascalCase(str)`

转换为帕斯卡命名 (PascalCase)。

```typescript
pascalCase(str: string): string
```

### `kebabCase(str)`

转换为短横线命名 (kebab-case)。

```typescript
kebabCase(str: string): string
```

### `snakeCase(str)`

转换为下划线命名 (snake_case)。

```typescript
snakeCase(str: string): string
```

### `screamingSnakeCase(str)` *(v2.1新增)*

转换为尖叫式下划线命名 (SCREAMING_SNAKE_CASE)。对齐 ksp-spec v2.1 的 `toScreamingSnakeCase`。

```typescript
screamingSnakeCase(str: string): string
```

### `convertNaming(name, targetFormat)` *(v2.1新增)*

根据命名规范自动转换命名格式。对齐 ksp-spec v2.1 的 `convertNaming`。

```typescript
convertNaming(
  name: string,
  targetFormat: 'PascalCase' | 'camelCase' | 'kebab-case' | 'SCREAMING_SNAKE_CASE'
): string
```

### `uniqueArray(arr, keyFn?)`

数组去重。

```typescript
uniqueArray<T>(arr: T[], keyFn?: (item: T) => unknown): T[]
```

### `groupBy(arr, keyFn)`

数组分组。

```typescript
groupBy<T, K>(arr: T[], keyFn: (item: T) => K): Map<K, T[]>
```

### `sortBy(arr, compareFn)`

数组排序（不修改原数组）。

```typescript
sortBy<T>(arr: T[], compareFn: (a: T, b: T) => number): T[]
```

### `deepClone(obj)`

对象深拷贝（支持 Date、RegExp、Map、Set、Array）。

```typescript
deepClone<T>(obj: T): T
```

### `retry(fn, options?)`

异步函数重试机制（指数退避）。

```typescript
async retry<T>(fn: () => Promise<T>, options?: RetryOptions): Promise<Result<T>>
```

**RetryOptions**：
- `maxRetries` — 最大重试次数，默认 3
- `delay` — 重试间隔（毫秒），默认 1000
- `backoff` — 重试间隔递增倍数，默认 2
- `maxDelay` — 最大重试间隔（毫秒），默认 30000
- `retryIf` — 判断是否需要重试的条件函数，默认总是重试

### `execCommand(command, options?)`

执行Shell命令，捕获输出和错误。

```typescript
async execCommand(command: string, options?: ExecOptions): Promise<Result<ExecResult>>
```

**ExecOptions**：
- `cwd` — 工作目录
- `env` — 环境变量
- `timeout` — 超时时间（毫秒），默认 60000
- `maxBuffer` — 最大输出缓冲区大小（字节），默认 10MB

**ExecResult**：
- `stdout` — 标准输出
- `stderr` — 标准错误
- `exitCode` — 退出码

---

## KspValidator Module

### KspConfig *(v2.1新增)*

```typescript
interface KspConfig {
  strictMode?: boolean
  maxConcurrency?: number
  cacheDir?: string
  excludedRules?: string[]          // 排除的验证规则（规则名数组）
  customRules?: Array<{             // 自定义验证规则
    rule: string
    message: string
    severity: 'error' | 'warning'
    pattern: RegExp
    suggestion?: string
  }>
  customNaming?: Record<string, string>
}

const DEFAULT_KSP_CONFIG: KspConfig
```

### `validateKspCode(code, type, config?)`

验证代码是否符合编码规范。

```typescript
validateKspCode(
  code: string,
  type: 'vue' | 'typescript' | 'json' | 'markdown',
  config?: KspConfig  // v2.1新增
): KspValidationResult
```

**验证规则**：
| 规则 | 类型 | 描述 |
|------|------|------|
| API请求规范 | error | 禁止直接import axios |
| UI反馈规范 | error | 禁止window.alert/confirm |
| 路由规范 | error | 禁止createRouter |
| Store规范 | error | 禁止篡改内置state |
| 类型安全 | warning | 避免使用any类型 |
| SFC顺序 | error | template→script→style |
| 样式规范 | error | 组件样式必须scoped |
| 样式预处理 | warning | 推荐Less预处理 |
| 组件规范 | warning | 推荐script setup |
| Props类型 | warning | defineProps应使用类型声明 *(v2.1修复检测逻辑)* |
| Emits类型 | warning | defineEmits应使用类型声明 *(v2.1修复检测逻辑)* |
| 代码风格 | warning | 不应使用分号 |

**KspValidationResult**：
```typescript
interface KspValidationResult {
  valid: boolean
  violations: readonly KspViolation[]
  summary: string
}
```

### `inferCodeTypeByPath(filePath)`

根据文件路径推断校验类型（用于写前门禁统一入口）。

```typescript
inferCodeTypeByPath(filePath: string): 'vue' | 'typescript' | 'json' | 'markdown' | null
```

### `enforceKspFileCompliance(filePath, content, config?)`

对单文件内容执行 ksp-spec 硬校验；若存在 `error` 级违规则直接抛错，适合落盘前门禁。

```typescript
enforceKspFileCompliance(filePath: string, content: string, config?: KspConfig): void
```

### `validateKspPath(filePath)`

验证文件路径是否符合目录规范。*(v2.1修复PascalCase逻辑，新增hooks/svg-icon目录)*

```typescript
validateKspPath(filePath: string): KspPathValidationResult
```

### `validateKspNaming(name, context)`

验证命名是否符合命名规范。*(v2.1修复emit验证，支持update:xxx格式)*

```typescript
validateKspNaming(name: string, context: KspNamingContext): KspNamingValidationResult
```

**KspNamingContext**：`'component'` | `'subComponent'` | `'function'` | `'boolean'` | `'constant'` | `'routeKey'` | `'layout'` | `'props'` | `'emit'` | `'styleClass'`

### `validateSfcStructure(vueCode)`

验证Vue SFC结构是否符合组件规范。

```typescript
validateSfcStructure(vueCode: string): KspSfcValidationResult
```

### `getKspNamingFunction(context)`

根据命名上下文获取对应的转换函数。

```typescript
getKspNamingFunction(context: KspNamingContext): (name: string) => string
```

---

## Cache Module

### `Cache.init(options?)`

初始化缓存。

```typescript
Cache.init(options?: CacheOptions): void
```

**CacheOptions**：
- `maxSize` — 最大条目数，默认 500
- `defaultTtl` — 默认TTL(ms)，默认 300000 (5分钟)
- `cacheDir` — 缓存目录（文件缓存），默认不启用

### `Cache.set(key, value, ttl?)`

设置缓存。

```typescript
Cache.set<T>(key: string, value: T, ttl?: number): void
```

### `Cache.get(key)`

获取缓存。TTL过期返回null。

```typescript
Cache.get<T>(key: string): T | null
```

### `Cache.has(key)`

检查缓存是否存在且未过期。

```typescript
Cache.has(key: string): boolean
```

### `Cache.delete(key)`

删除缓存。

```typescript
Cache.delete(key: string): boolean
```

### `Cache.clear()`

清空所有缓存。

```typescript
Cache.clear(): void
```

### `Cache.stats()`

获取缓存统计。*(v2.1修复hitRate计算，新增totalHits/totalMisses)*

```typescript
Cache.stats(): {
  size: number
  maxSize: number
  hitRate: string
  totalHits: number    // v2.1新增
  totalMisses: number  // v2.1新增
}
```

### `Cache.fileKey(filePath, mtimeMs)`

生成缓存键（基于文件路径+修改时间）。

```typescript
Cache.fileKey(filePath: string, mtimeMs: number): string
```

### `Cache.contentKey(content)`

生成缓存键（基于内容哈希）。

```typescript
Cache.contentKey(content: string): string
```

---

## Progress Module

### `Progress.start(id, label, total)`

开始进度追踪。

```typescript
Progress.start(id: string, label: string, total: number): ProgressState
```

### `Progress.update(id, completed, currentItem?)`

更新进度。

```typescript
Progress.update(id: string, completed: number, currentItem?: string): void
```

### `Progress.increment(id, currentItem?)`

增量推进。

```typescript
Progress.increment(id: string, currentItem?: string): void
```

### `Progress.finish(id)`

完成进度。

```typescript
Progress.finish(id: string): void
```

### `Progress.getState(id)`

获取进度状态。

```typescript
Progress.getState(id: string): ProgressState | undefined
```

### `Progress.clear()`

清除所有进度。

```typescript
Progress.clear(): void
```

---

## System Module

### `System.getEnvironment()`

获取环境信息。

```typescript
async getEnvironment(): Promise<EnvironmentInfo>
```

**EnvironmentInfo**：`nodeVersion`, `npmVersion`, `platform`, `arch`, `cwd`, `hasGit`, `freeMemory`, `cpuCount`

### `System.checkNodeVersion(minVersion)`

检查Node.js版本是否满足最低要求。

```typescript
checkNodeVersion(minVersion: string): boolean
```

### `System.findAvailablePort(startPort, maxTries?)`

查找可用端口。

```typescript
async findAvailablePort(startPort: number, maxTries?: number): Promise<number>
```

### `System.startDevServer(projectPath, port)`

启动开发服务器。

```typescript
async startDevServer(
  projectPath: string,
  port: number
): Promise<{ process: ChildProcess; url: string }>
```

### `System.openBrowser(url)`

打开浏览器。

```typescript
async openBrowser(url: string): Promise<void>
```

### `System.gitCommit(projectPath, message)`

创建Git提交（阶段回滚用）。

```typescript
async gitCommit(projectPath: string, message: string): Promise<Result<string>>
```

### `System.gitCommitHash(projectPath)`

获取Git提交哈希。

```typescript
async gitCommitHash(projectPath: string): Promise<string>
```

---

## BatchFS Module

### `BatchFS.readFiles(filePaths)`

批量读取文件。

```typescript
async readFiles(filePaths: string[]): Promise<Map<string, string>>
```

### `BatchFS.writeFiles(files)`

批量写入文件。

```typescript
async writeFiles(files: Map<string, string>): Promise<BatchResult>
```

### `BatchFS.backupFile(filePath, backupDir)`

备份文件。

```typescript
async backupFile(filePath: string, backupDir: string): Promise<Result<string>>
```

### `BatchFS.restoreFile(backupPath, targetPath)`

恢复文件。

```typescript
async restoreFile(backupPath: string, targetPath: string): Promise<Result<void>>
```

### `BatchFS.diffFiles(original, modified, filePath?)` *(v2.1改进)*

对比两个文件内容。

```typescript
diffFiles(original: string, modified: string, filePath?: string): FileDiff[]
```

**FileDiff**：
```typescript
interface FileDiff {
  filePath: string
  type: 'added' | 'modified' | 'deleted' | 'unchanged'
  linesAdded: number
  linesRemoved: number
  linesChanged: number
}
```

### `BatchFS.formatFiles(filePaths)` *(v2.1新增)*

批量格式化文件。

```typescript
async formatFiles(filePaths: string[]): Promise<BatchResult>
```

**BatchResult**：
```typescript
interface BatchResult {
  total: number
  succeeded: number
  failed: number
  errors: Array<{ filePath: string; error: string }>
}
```
