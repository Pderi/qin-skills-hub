/**
 * KSP Utils - React→Vue3 转换体系通用工具库
 * @version 2.1.0
 * @author KSP AI Team
 *
 * 提供文件系统操作、路径处理、代码格式化、日志记录、通用工具函数和编码规范验证。
 * 所有其他转换 Skill都依赖此工具库作为基础设施层。
 *
 * 2.0企业级增强：
 * - Cache模块：内存缓存+文件缓存，支持TTL和LRU淘汰
 * - Progress模块：进度条展示、百分比、ETA估算
 * - System模块：环境检测、进程管理、端口查找、浏览器控制
 * - 增强Logger：日志轮转、结构化日志输出
 * - 增强FileSystem：批量读写、文件对比、备份恢复
 *
 * 2.1增强：
 * - 修复validateKspCode defineProps/defineEmits检测逻辑（使用regex区分运行时声明）
 * - 修复validateKspPath PascalCase组件名校验逻辑（修复外层条件反转bug）
 * - 修复validateKspNaming emit验证条件（正确识别非kebab-case事件名）
 * - 修复matchSimplePattern正则注入（转义非*特殊字符）
 * - 修复Cache.hitRate计算公式
 * - 改进BatchFS.diffFiles实现
 * - importPrettier ESM兼容（先import()后require()）
 * - KSP_DIRECTORY_MAP同步ksp-spec v2.1（新增hooks/svg-icon）
 * - KspValidator新增KspConfig支持（excludedRules/customRules）
 * - Common新增screamingSnakeCase/convertNaming（对齐ksp-spec v2.1）
 * - FileSystem新增ensureDir/stat方法
 * - KspValidator.validateKspCode 委托 ksp-spec.validateCode（规范单一事实来源）；Formatter 使用 getPrettierConfig()
 */

import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import { exec } from 'child_process'
import * as util from 'util'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import type { KspConfig as SpecKspConfig, PrettierConfig } from '../spec/ksp-spec'

type KspSpecModule = typeof import('../spec/ksp-spec')

// ============================================================================
// 类型定义
// ============================================================================

/** 成功结果 */
interface Success<T> {
  ok: true
  value: T
}

/** 失败结果 */
interface Failure<E> {
  ok: false
  error: E
}

/** 联合结果类型，所有可能失败的函数都返回此类型 */
type Result<T, E = Error> = Success<T> | Failure<E>

/** 创建成功结果 */
function ok<T>(value: T): Success<T> {
  return { ok: true, value }
}

/** 创建失败结果 */
function fail<E = Error>(error: E): Failure<E> {
  return { ok: false, error }
}

/** 递归读取目录选项 */
interface ReadDirOptions {
  /** 排除的目录名列表（如 ['node_modules', '.git']） */
  excludeDirs?: string[]
  /** 排除的文件名模式列表（如 ['*.test.ts', '*.spec.ts']） */
  excludeFiles?: string[]
  /** 包含的文件扩展名列表（如 ['.ts', '.vue']），为空则包含所有 */
  extensions?: string[]
  /** 最大递归深度，默认无限制 */
  maxDepth?: number
}

/** 复制选项 */
interface CopyOptions {
  /** 是否覆盖已存在的目标文件，默认 true */
  overwrite?: boolean
  /** 是否保留源文件的修改时间，默认 true */
  preserveTimestamps?: boolean
}

/** 删除选项 */
interface RemoveOptions {
  /** 是否递归删除目录及其内容，默认 false */
  recursive?: boolean
  /** 是否在文件不存在时静默跳过，默认 true */
  force?: boolean
}

/** 日志级别 */
enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

/** 日志器配置 */
interface LoggerOptions {
  /** 最低输出级别，默认 INFO */
  level?: LogLevel
  /** 日志前缀标识 */
  prefix?: string
  /** 日志文件路径，不设置则仅输出到控制台 */
  logFile?: string
  /** 是否启用彩色输出，默认 true */
  colorize?: boolean
  /** 日志文件最大大小（字节），超出后自动轮转。默认 10MB */
  maxLogSize?: number
  /** 最大保留的日志备份数，默认 5 */
  maxBackupFiles?: number
}

/** 重试选项 */
interface RetryOptions {
  /** 最大重试次数，默认 3 */
  maxRetries?: number
  /** 重试间隔（毫秒），默认 1000 */
  delay?: number
  /** 重试间隔递增倍数，默认 2 */
  backoff?: number
  /** 最大重试间隔（毫秒），默认 30000 */
  maxDelay?: number
  /** 判断是否需要重试的条件函数 */
  retryIf?: (error: Error) => boolean
}

/** Shell命令执行选项 */
interface ExecOptions {
  /** 工作目录 */
  cwd?: string
  /** 环境变量 */
  env?: Record<string, string>
  /** 超时时间（毫秒），默认 60000 */
  timeout?: number
  /** 最大输出缓冲区大小（字节），默认 10MB */
  maxBuffer?: number
}

/** Shell命令执行结果 */
interface ExecResult {
  /** 标准输出 */
  stdout: string
  /** 标准错误 */
  stderr: string
  /** 退出码 */
  exitCode: number | null
}

/** 数组分组结果 */
type GroupResult<K, V> = Map<K, V[]>

// ============================================================================
// 模块一：文件系统操作
// ============================================================================

const FileSystem = {
  /**
   * 递归读取目录下的所有文件路径
   * @param dir - 目标目录路径
   * @param options - 读取选项
   * @returns 文件路径数组
   */
  async readDirRecursive(dir: string, options: ReadDirOptions = {}): Promise<Result<string[]>> {
    const { excludeDirs = [], excludeFiles = [], extensions = [], maxDepth } = options
    const files: string[] = []

    const walk = async (currentDir: string, depth: number): Promise<void> => {
      if (maxDepth !== undefined && depth > maxDepth) return

      let entries: fs.Dirent[]
      try {
        entries = await fs.promises.readdir(currentDir, { withFileTypes: true })
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err))
        throw new Error(`无法读取目录 "${currentDir}": ${error.message}`)
      }

      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name)

        if (entry.isDirectory()) {
          if (excludeDirs.includes(entry.name)) continue
          await walk(fullPath, depth + 1)
        } else if (entry.isFile()) {
          if (excludeFiles.some((pattern) => matchSimplePattern(entry.name, pattern))) continue
          if (extensions.length > 0 && !extensions.includes(path.extname(entry.name))) continue
          files.push(fullPath)
        }
      }
    }

    try {
      await walk(dir, 0)
      return ok(files)
    } catch (err) {
      return fail(err instanceof Error ? err : new Error(String(err)))
    }
  },

  /**
   * 安全写入文件，自动创建不存在的目录
   * @param filePath - 目标文件路径
   * @param content - 文件内容
   * @param encoding - 编码，默认 utf-8
   */
  async writeFileSafe(filePath: string, content: string, encoding: BufferEncoding = 'utf-8'): Promise<Result<void>> {
    try {
      const dir = path.dirname(filePath)
      await fs.promises.mkdir(dir, { recursive: true })
      await fs.promises.writeFile(filePath, content, encoding)
      return ok(undefined)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法写入文件 "${filePath}": ${error.message}`))
    }
  },

  /**
   * 读取文件内容
   * @param filePath - 文件路径
   * @param encoding - 编码，默认 utf-8
   * @returns 文件内容字符串
   */
  async readFile(filePath: string, encoding: BufferEncoding = 'utf-8'): Promise<Result<string>> {
    try {
      const content = await fs.promises.readFile(filePath, encoding)
      return ok(content)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法读取文件 "${filePath}": ${error.message}`))
    }
  },

  /**
   * 读取并解析JSON文件
   * @param filePath - JSON文件路径
   * @returns 解析后的JSON对象
   */
  async readJsonFile<T = Record<string, unknown>>(filePath: string): Promise<Result<T>> {
    try {
      const content = await fs.promises.readFile(filePath, 'utf-8')
      const data = JSON.parse(content) as T
      return ok(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      if (error instanceof SyntaxError) {
        return fail(new Error(`JSON解析失败 "${filePath}": ${error.message}. 请检查JSON格式是否正确`))
      }
      return fail(new Error(`无法读取JSON文件 "${filePath}": ${error.message}`))
    }
  },

  /**
   * 写入JSON文件，格式化输出
   * @param filePath - 目标文件路径
   * @param data - 要写入的数据
   * @param indent - 缩进空格数，默认 2
   */
  async writeJsonFile<T = Record<string, unknown>>(
    filePath: string,
    data: T,
    indent: number = 2
  ): Promise<Result<void>> {
    try {
      const dir = path.dirname(filePath)
      await fs.promises.mkdir(dir, { recursive: true })
      const content = JSON.stringify(data, null, indent) + '\n'
      await fs.promises.writeFile(filePath, content, 'utf-8')
      return ok(undefined)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法写入JSON文件 "${filePath}": ${error.message}`))
    }
  },

  /**
   * 确保目录存在，不存在则递归创建
   * @param dirPath - 目录路径
   */
  async ensureDir(dirPath: string): Promise<Result<void>> {
    try {
      await fs.promises.mkdir(dirPath, { recursive: true })
      return ok(undefined)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法创建目录 "${dirPath}": ${error.message}`))
    }
  },

  /**
   * 获取文件/目录的stat信息
   * @param targetPath - 目标路径
   * @returns fs.Stats对象
   */
  async stat(targetPath: string): Promise<Result<fs.Stats>> {
    try {
      const stats = await fs.promises.stat(targetPath)
      return ok(stats)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法获取文件信息 "${targetPath}": ${error.message}`))
    }
  },

  /**
   * 复制文件或目录
   * @param src - 源路径
   * @param dest - 目标路径
   * @param options - 复制选项
   */
  async copy(src: string, dest: string, options: CopyOptions = {}): Promise<Result<void>> {
    const { overwrite = true, preserveTimestamps = true } = options

    try {
      const srcStat = await fs.promises.stat(src)

      if (srcStat.isDirectory()) {
        await copyDirRecursive(src, dest, { overwrite, preserveTimestamps })
      } else {
        const destDir = path.dirname(dest)
        await fs.promises.mkdir(destDir, { recursive: true })

        if (!overwrite && (await PathUtil.pathExists(dest))) {
          return fail(new Error(`目标文件已存在且不允许覆盖: "${dest}"`))
        }

        await fs.promises.copyFile(src, dest)
        if (preserveTimestamps) {
          await fs.promises.utimes(dest, srcStat.atime, srcStat.mtime)
        }
      }

      return ok(undefined)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法复制 "${src}" → "${dest}": ${error.message}`))
    }
  },

  /**
   * 删除文件或目录
   * @param target - 目标路径
   * @param options - 删除选项
   */
  async remove(target: string, options: RemoveOptions = {}): Promise<Result<void>> {
    const { recursive = false, force = true } = options

    try {
      const exists = await PathUtil.pathExists(target)

      if (!exists) {
        if (force) return ok(undefined)
        return fail(new Error(`目标路径不存在: "${target}"`))
      }

      const isDir = await PathUtil.isDirectory(target)

      if (isDir && !recursive) {
        return fail(new Error(`目标是目录但未启用递归删除: "${target}". 请设置 recursive: true`))
      }

      if (isDir) {
        await fs.promises.rm(target, { recursive: true, force })
      } else {
        await fs.promises.unlink(target)
      }

      return ok(undefined)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      return fail(new Error(`无法删除 "${target}": ${error.message}`))
    }
  },
}

// ============================================================================
// 模块二：路径处理
// ============================================================================

const PathUtil = {
  /**
   * 标准化路径，处理跨平台差异
   * - 将反斜杠替换为正斜杠
   * - 移除多余的斜杠
   * - 解析 . 和 ..
   * @param inputPath - 输入路径
   * @returns 标准化后的路径
   */
  normalizePath(inputPath: string): string {
    const resolved = path.resolve(inputPath)
    return resolved.split(path.sep).join('/')
  },

  /**
   * 计算从 from 到 to 的相对路径
   * @param from - 起始路径
   * @param to - 目标路径
   * @returns 相对路径（使用正斜杠）
   */
  relativePath(from: string, to: string): string {
    const relative = path.relative(path.resolve(from), path.resolve(to))
    return relative.split(path.sep).join('/')
  },

  /**
   * 基于 base 路径计算绝对路径
   * @param base - 基础路径
   * @param relative - 相对路径
   * @returns 绝对路径（标准化后）
   */
  absolutePath(base: string, relative: string): string {
    return PathUtil.normalizePath(path.resolve(base, relative))
  },

  /**
   * 提取文件名（不含扩展名）
   * @param filePath - 文件路径
   * @returns 文件名
   */
  extractFilename(filePath: string): string {
    return path.basename(filePath, path.extname(filePath))
  },

  /**
   * 提取文件扩展名（含点号）
   * @param filePath - 文件路径
   * @returns 扩展名（如 ".ts"）
   */
  extractExt(filePath: string): string {
    return path.extname(filePath)
  },

  /**
   * 提取目录名
   * @param filePath - 文件路径
   * @returns 目录路径
   */
  extractDirname(filePath: string): string {
    return PathUtil.normalizePath(path.dirname(filePath))
  },

  /**
   * 检查路径是否存在
   * @param targetPath - 目标路径
   * @returns 是否存在
   */
  async pathExists(targetPath: string): Promise<boolean> {
    try {
      await fs.promises.access(targetPath)
      return true
    } catch {
      return false
    }
  },

  /**
   * 检查路径是否为文件
   * @param targetPath - 目标路径
   * @returns 是否为文件
   */
  async isFile(targetPath: string): Promise<boolean> {
    try {
      const stat = await fs.promises.stat(targetPath)
      return stat.isFile()
    } catch {
      return false
    }
  },

  /**
   * 检查路径是否为目录
   * @param targetPath - 目标路径
   * @returns 是否为目录
   */
  async isDirectory(targetPath: string): Promise<boolean> {
    try {
      const stat = await fs.promises.stat(targetPath)
      return stat.isDirectory()
    } catch {
      return false
    }
  },
}

// ============================================================================
// 模块三：代码格式化
// ============================================================================

/**
 * Prettier 配置 — 取自 ksp-spec.getPrettierConfig()。
 * 使用惰性解析 + Proxy 导出，避免 tsx/CJS 与循环依赖场景下模块顶层调用时
 * `getPrettierConfig` 尚未完成绑定导致的 ReferenceError。
 */
let _kspPrettierCached: PrettierConfig | undefined
function resolveKspPrettierConfig(): PrettierConfig {
  if (!_kspPrettierCached) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createRequire } = require('node:module') as typeof import('node:module')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { fileURLToPath } = require('node:url') as typeof import('node:url')
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nodePath = require('node:path') as typeof import('node:path')
    const requireSpec = createRequire(import.meta.url)
    const specDir = nodePath.dirname(fileURLToPath(import.meta.url))
    const g = globalThis as typeof globalThis & Record<string, KspSpecModule | undefined>
    const cacheKey = '__ksp_spec_module_singleton__'
    if (!g[cacheKey]) {
      g[cacheKey] = requireSpec(
        nodePath.resolve(specDir, '../spec/ksp-spec.ts')
      ) as KspSpecModule
    }
    _kspPrettierCached = g[cacheKey]!.getPrettierConfig()
  }
  return _kspPrettierCached
}

const KSP_PRETTIER_CONFIG: PrettierConfig = new Proxy({} as PrettierConfig, {
  get(_t, prop) {
    return Reflect.get(resolveKspPrettierConfig(), prop)
  },
  ownKeys() {
    return Reflect.ownKeys(resolveKspPrettierConfig()) as string[]
  },
  getOwnPropertyDescriptor(_t, prop) {
    return Reflect.getOwnPropertyDescriptor(resolveKspPrettierConfig(), prop)
  },
})

/** 支持格式化的文件类型 */
const FORMATTABLE_EXTENSIONS: Record<string, string> = {
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.vue': 'vue',
  '.json': 'json',
  '.md': 'markdown',
  '.css': 'css',
  '.scss': 'scss',
  '.less': 'less',
  '.html': 'html',
}

const Formatter = {
  /** 标准Prettier配置 */
  config: KSP_PRETTIER_CONFIG,

  /**
   * 格式化代码，自动根据文件扩展名选择解析器
   * @param code - 源代码字符串
   * @param filepath - 文件路径（用于推断解析器）
   * @returns 格式化后的代码；失败时返回原始代码和错误信息
   */
  async formatCode(code: string, filepath: string): Promise<Result<string>> {
    const ext = path.extname(filepath)
    const parser = FORMATTABLE_EXTENSIONS[ext]

    if (!parser) {
      return fail(
        new Error(
          `不支持的文件类型 "${ext}". 支持的类型: ${Object.keys(FORMATTABLE_EXTENSIONS).join(', ')}. 建议手动格式化或添加自定义格式化逻辑`
        )
      )
    }

    try {
      // 动态导入 prettier，如果不可用则回退到基础格式化
      const prettier = await importPrettier()
      if (!prettier) {
        return ok(code) // prettier不可用时返回原始代码
      }

      const formatted = await prettier.format(code, {
        ...KSP_PRETTIER_CONFIG,
        parser,
        filepath,
      })

      return ok(formatted)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      // 格式化失败时返回原始代码
      return fail(
        new Error(
          `格式化失败 "${filepath}": ${error.message}. 已返回原始代码，请检查语法是否正确`
        )
      )
    }
  },

  /**
   * 检查文件类型是否支持格式化
   * @param filepath - 文件路径
   * @returns 是否支持
   */
  isFormattable(filepath: string): boolean {
    const ext = path.extname(filepath)
    return ext in FORMATTABLE_EXTENSIONS
  },

  /**
   * 获取文件类型对应的解析器名称
   * @param filepath - 文件路径
   * @returns 解析器名称，不支持时返回 null
   */
  getParser(filepath: string): string | null {
    const ext = path.extname(filepath)
    return FORMATTABLE_EXTENSIONS[ext] ?? null
  },
}

// ============================================================================
// 模块四：日志记录
// ============================================================================

/** ANSI颜色代码 */
const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
} as const

/** 日志级别颜色映射 */
const LEVEL_COLORS: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: COLORS.gray,
  [LogLevel.INFO]: COLORS.blue,
  [LogLevel.WARN]: COLORS.yellow,
  [LogLevel.ERROR]: COLORS.red,
}

/** 日志级别名称映射 */
const LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.INFO]: 'INFO ',
  [LogLevel.WARN]: 'WARN ',
  [LogLevel.ERROR]: 'ERROR',
}

/** 日志器接口 */
interface Logger {
  /** 调试级别日志 */
  debug(message: string, ...args: unknown[]): void
  /** 信息级别日志 */
  info(message: string, ...args: unknown[]): void
  /** 警告级别日志 */
  warn(message: string, ...args: unknown[]): void
  /** 错误级别日志 */
  error(message: string, ...args: unknown[]): void
  /** 开始计时 */
  time(label: string): void
  /** 结束计时并输出耗时 */
  timeEnd(label: string): void
  /** 获取当前日志级别 */
  getLevel(): LogLevel
  /** 设置日志级别 */
  setLevel(level: LogLevel): void
}

/**
 * 创建日志器实例
 * @param options - 日志器配置
 * @returns Logger 实例
 */
function createLogger(options: LoggerOptions = {}): Logger {
  const {
    level = LogLevel.INFO,
    prefix = 'KSP',
    logFile,
    colorize = true,
    maxLogSize = 10 * 1024 * 1024, // 10MB
    maxBackupFiles = 5,
  } = options

  let currentLevel = level
  const timers = new Map<string, [number, number]>()

  /** 格式化日志消息 */
  const formatMessage = (logLevel: LogLevel, message: string): string => {
    const timestamp = new Date().toISOString()
    const levelName = LEVEL_NAMES[logLevel]
    return `[${timestamp}] [${levelName}] [${prefix}] ${message}`
  }

  /** 日志文件轮转 */
  const rotateLogFile = async (): Promise<void> => {
    if (!logFile) return
    try {
      if (await PathUtil.pathExists(logFile)) {
        const stat = await fs.promises.stat(logFile)
        if (stat.size >= maxLogSize) {
          // 移除最旧的备份
          const oldestBackup = `${logFile}.${maxBackupFiles}`
          if (await PathUtil.pathExists(oldestBackup)) {
            await fs.promises.unlink(oldestBackup)
          }
          // 轮转备份文件 (.1 ← .2 ← .3 ← ...)
          for (let i = maxBackupFiles - 1; i >= 1; i--) {
            const oldPath = `${logFile}.${i}`
            const newPath = `${logFile}.${i + 1}`
            if (await PathUtil.pathExists(oldPath)) {
              await fs.promises.rename(oldPath, newPath)
            }
          }
          // 当前日志 → .1
          await fs.promises.rename(logFile, `${logFile}.1`)
        }
      }
    } catch {
      // 轮转失败不影响日志写入
    }
  }

  /** 写入日志文件 */
  const writeToFile = async (formattedMessage: string): Promise<void> => {
    if (!logFile) return
    try {
      await rotateLogFile()
      const dir = path.dirname(logFile)
      await fs.promises.mkdir(dir, { recursive: true })
      await fs.promises.appendFile(logFile, formattedMessage + '\n', 'utf-8')
    } catch {
      // 日志文件写入失败时静默处理
    }
  }

  /** 输出日志 */
  const log = (logLevel: LogLevel, message: string, args: unknown[]): void => {
    if (logLevel < currentLevel) return

    const formattedMessage = formatMessage(logLevel, message)
    const argsStr = args.length > 0 ? ' ' + args.map(String).join(' ') : ''

    // 控制台输出（带颜色）
    if (colorize) {
      const color = LEVEL_COLORS[logLevel]
      const reset = COLORS.reset
      const method = logLevel >= LogLevel.ERROR ? 'error' : logLevel >= LogLevel.WARN ? 'warn' : 'log'
      console[method](`${color}${formattedMessage}${reset}${argsStr}`)
    } else {
      const method = logLevel >= LogLevel.ERROR ? 'error' : logLevel >= LogLevel.WARN ? 'warn' : 'log'
      console[method](`${formattedMessage}${argsStr}`)
    }

    // 文件输出（无颜色）
    writeToFile(`${formattedMessage}${argsStr}`).catch(() => {})
  }

  return {
    debug(message: string, ...args: unknown[]): void {
      log(LogLevel.DEBUG, message, args)
    },
    info(message: string, ...args: unknown[]): void {
      log(LogLevel.INFO, message, args)
    },
    warn(message: string, ...args: unknown[]): void {
      log(LogLevel.WARN, message, args)
    },
    error(message: string, ...args: unknown[]): void {
      log(LogLevel.ERROR, message, args)
    },
    time(label: string): void {
      timers.set(label, process.hrtime())
    },
    timeEnd(label: string): void {
      const start = timers.get(label)
      if (!start) {
        log(LogLevel.WARN, `计时器 "${label}" 不存在`, [])
        return
      }
      timers.delete(label)
      const diff = process.hrtime(start)
      const ms = (diff[0] * 1e9 + diff[1]) / 1e6
      log(LogLevel.INFO, `${label}: ${ms.toFixed(2)}ms`, [])
    },
    getLevel(): LogLevel {
      return currentLevel
    },
    setLevel(level: LogLevel): void {
      currentLevel = level
    },
  }
}

// ============================================================================
// 模块五：通用工具函数
// ============================================================================

const Common = {
  /**
   * 生成唯一ID
   * @param prefix - 前缀字符串
   * @returns 格式为 prefix_xxxxxxxxxx 的唯一ID
   */
  generateId(prefix: string = 'id'): string {
    const timestamp = Date.now().toString(36)
    const random = Math.random().toString(36).substring(2, 8)
    return `${prefix}_${timestamp}_${random}`
  },

  /**
   * 转换为驼峰命名 (camelCase)
   * @param str - 输入字符串
   * @returns camelCase格式字符串
   */
  camelCase(str: string): string {
    return str
      .replace(/[-_\s]+(.)?/g, (_, char: string | undefined) => (char ? char.toUpperCase() : ''))
      .replace(/^[A-Z]/, (char) => char.toLowerCase())
  },

  /**
   * 转换为帕斯卡命名 (PascalCase)
   * @param str - 输入字符串
   * @returns PascalCase格式字符串
   */
  pascalCase(str: string): string {
    const camel = Common.camelCase(str)
    return camel.replace(/^[a-z]/, (char) => char.toUpperCase())
  },

  /**
   * 转换为短横线命名 (kebab-case)
   * @param str - 输入字符串
   * @returns kebab-case格式字符串
   */
  kebabCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1-$2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
      .replace(/[-_\s]+/g, '-')
      .toLowerCase()
  },

  /**
   * 转换为下划线命名 (snake_case)
   * @param str - 输入字符串
   * @returns snake_case格式字符串
   */
  snakeCase(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
      .replace(/[-\s]+/g, '_')
      .toLowerCase()
  },

  /**
   * 转换为尖叫式下划线命名 (SCREAMING_SNAKE_CASE)
   * 对齐 ksp-spec v2.1 的 toScreamingSnakeCase
   * @param str - 输入字符串
   * @returns SCREAMING_SNAKE_CASE格式字符串
   */
  screamingSnakeCase(str: string): string {
    return Common.kebabCase(str).replace(/-/g, '_').toUpperCase()
  },

  /**
   * 根据命名规范自动转换命名格式
   * 对齐 ksp-spec v2.1 的 convertNaming
   * @param name - 输入名称
   * @param targetFormat - 目标格式
   * @returns 转换后的名称
   */
  convertNaming(name: string, targetFormat: 'PascalCase' | 'camelCase' | 'kebab-case' | 'SCREAMING_SNAKE_CASE'): string {
    switch (targetFormat) {
      case 'PascalCase':
        return Common.pascalCase(name)
      case 'camelCase':
        return Common.camelCase(name)
      case 'kebab-case':
        return Common.kebabCase(name)
      case 'SCREAMING_SNAKE_CASE':
        return Common.screamingSnakeCase(name)
    }
  },

  /**
   * 数组去重
   * @param arr - 输入数组
   * @param keyFn - 可选的元素标识函数，默认使用元素本身
   * @returns 去重后的数组
   */
  uniqueArray<T>(arr: T[], keyFn?: (item: T) => unknown): T[] {
    if (!keyFn) {
      return [...new Set(arr)]
    }
    const seen = new Set<unknown>()
    return arr.filter((item) => {
      const key = keyFn(item)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  },

  /**
   * 数组分组
   * @param arr - 输入数组
   * @param keyFn - 分组键函数
   * @returns Map<分组键, 元素数组>
   */
  groupBy<T, K>(arr: T[], keyFn: (item: T) => K): GroupResult<K, T> {
    const map = new Map<K, T[]>()
    for (const item of arr) {
      const key = keyFn(item)
      const group = map.get(key)
      if (group) {
        group.push(item)
      } else {
        map.set(key, [item])
      }
    }
    return map
  },

  /**
   * 数组排序（不修改原数组）
   * @param arr - 输入数组
   * @param compareFn - 比较函数
   * @returns 排序后的新数组
   */
  sortBy<T>(arr: T[], compareFn: (a: T, b: T) => number): T[] {
    return [...arr].sort(compareFn)
  },

  /**
   * 对象深拷贝
   * @param obj - 要拷贝的对象
   * @returns 深拷贝后的对象
   */
  deepClone<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj
    if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T
    if (obj instanceof RegExp) return new RegExp(obj.source, obj.flags) as unknown as T
    if (obj instanceof Map) {
      const cloned = new Map()
      for (const [key, value] of obj) {
        cloned.set(Common.deepClone(key), Common.deepClone(value))
      }
      return cloned as unknown as T
    }
    if (obj instanceof Set) {
      const cloned = new Set()
      for (const value of obj) {
        cloned.add(Common.deepClone(value))
      }
      return cloned as unknown as T
    }
    if (Array.isArray(obj)) {
      return obj.map((item) => Common.deepClone(item)) as unknown as T
    }
    const cloned = {} as Record<string, unknown>
    for (const key of Object.keys(obj as Record<string, unknown>)) {
      cloned[key] = Common.deepClone((obj as Record<string, unknown>)[key])
    }
    return cloned as T
  },

  /**
   * 异步函数重试机制
   * @param fn - 需要重试的异步函数
   * @param options - 重试选项
   * @returns 函数执行结果
   */
  async retry<T>(fn: () => Promise<T>, options: RetryOptions = {}): Promise<Result<T>> {
    const {
      maxRetries = 3,
      delay = 1000,
      backoff = 2,
      maxDelay = 30000,
      retryIf = () => true,
    } = options

    let lastError: Error = new Error('未执行重试函数')
    let currentDelay = delay

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await fn()
        return ok(result)
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err))

        if (attempt >= maxRetries || !retryIf(lastError)) {
          return fail(
            new Error(
              `重试 ${attempt} 次后仍然失败: ${lastError.message}. 建议检查网络连接或增加重试次数`
            )
          )
        }

        // 等待后重试
        await sleep(currentDelay)
        currentDelay = Math.min(currentDelay * backoff, maxDelay)
      }
    }

    return fail(new Error(`重试 ${maxRetries} 次后仍然失败: ${lastError.message}`))
  },

  /**
   * 执行Shell命令，捕获输出和错误
   * @param command - 要执行的命令
   * @param options - 执行选项
   * @returns 命令执行结果
   */
  async execCommand(command: string, options: ExecOptions = {}): Promise<Result<ExecResult>> {
    const { cwd, env, timeout = 60000, maxBuffer = 10 * 1024 * 1024 } = options

    const execAsync = util.promisify(exec)

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd,
        env: env ? { ...process.env, ...env } : process.env,
        timeout,
        maxBuffer,
      })

      return ok({
        stdout: stdout.toString(),
        stderr: stderr.toString(),
        exitCode: 0,
      })
    } catch (err) {
      const error = err as Error & { stdout?: string; stderr?: string; code?: string }
      // 命令执行失败但可能有部分输出
      if (error.stdout !== undefined || error.stderr !== undefined) {
        return ok({
          stdout: error.stdout ?? '',
          stderr: error.stderr ?? '',
          exitCode: error.code === 'ENOENT' ? null : 1,
        })
      }

      return fail(
        new Error(
          `执行命令失败 "${command}": ${error.message}. 建议检查命令是否正确以及工作目录是否有效`
        )
      )
    }
  },
}

// ============================================================================
// 内部辅助函数
// ============================================================================

/**
 * 简单模式匹配（仅支持 * 通配符）
 * @param str - 输入字符串
 * @param pattern - 匹配模式（如 '*.test.ts'）
 * @returns 是否匹配
 */
function matchSimplePattern(str: string, pattern: string): boolean {
  if (!pattern.includes('*')) return str === pattern
  // 转义所有正则特殊字符，仅保留 * 作为通配符
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
  const regexStr = '^' + escaped.replace(/\*/g, '.*') + '$'
  const regex = new RegExp(regexStr)
  return regex.test(str)
}

/**
 * 递归复制目录
 */
async function copyDirRecursive(
  src: string,
  dest: string,
  options: { overwrite: boolean; preserveTimestamps: boolean }
): Promise<void> {
  await fs.promises.mkdir(dest, { recursive: true })
  const entries = await fs.promises.readdir(src, { withFileTypes: true })

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath, options)
    } else {
      if (!options.overwrite && (await PathUtil.pathExists(destPath))) {
        continue
      }
      await fs.promises.copyFile(srcPath, destPath)
      if (options.preserveTimestamps) {
        const stat = await fs.promises.stat(srcPath)
        await fs.promises.utimes(destPath, stat.atime, stat.mtime)
      }
    }
  }
}

/**
 * 延迟指定毫秒数
 * @param ms - 延迟毫秒数
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 动态导入 prettier
 * @returns prettier 模块或 null
 */
async function importPrettier(): Promise<{
  format: (source: string, options: Record<string, unknown>) => Promise<string>
} | null> {
  // 优先使用动态import()（ESM兼容），回退到require()（CJS兼容）
  try {
    const prettier = await import('prettier')
    return prettier
  } catch {
    // ESM导入失败，尝试CJS require
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const prettier = require('prettier')
    return prettier
  } catch {
    return null
  }
}

// ============================================================================
// 模块六：编码规范验证器（源自 ksp-spec）
// ============================================================================

/** KSP命名上下文 — 对应 ksp-spec naming.rules 中的类型 */
type KspNamingContext =
  | 'component'       // 组件文件/标签名 → PascalCase
  | 'subComponent'    // 同目录局部子组件 → 小写可选
  | 'function'        // 函数/变量 → camelCase
  | 'boolean'         // 布尔 → is/has/should前缀
  | 'constant'        // 常量 → SCREAMING_SNAKE_CASE
  | 'routeKey'        // 路由表键 → PascalCase
  | 'layout'          // layout → 固定 name: 'main'
  | 'props'           // props → camelCase
  | 'emit'            // emit → 类型安全 + 模板 kebab-case
  | 'styleClass'      // 样式类名 → kebab-case

/** 命名规范条目 */
interface KspNamingRule {
  context: KspNamingContext
  format: string
  example: string
  kspNote: string
}

/** KSP验证违规项 */
interface KspViolation {
  rule: string
  message: string
  severity: 'error' | 'warning'
  line?: number
  suggestion?: string
}

/** 目标配置 — 对齐 ksp-spec v2.1 的 KspConfig */
interface KspConfig {
  /** 严格模式 */
  strictMode?: boolean
  /** 最大并发数 */
  maxConcurrency?: number
  /** 缓存目录 */
  cacheDir?: string
  /** 排除的验证规则（规则名数组） */
  excludedRules?: string[]
  /** 自定义验证规则 */
  customRules?: Array<{ rule: string; message: string; severity: 'error' | 'warning'; pattern: RegExp; suggestion?: string }>
  /** 自定义命名映射 */
  customNaming?: Record<string, string>
}

/** 默认目标配置 */
const DEFAULT_KSP_CONFIG: KspConfig = {
  strictMode: true,
  maxConcurrency: 4,
  cacheDir: './.ksp-cache',
  excludedRules: [],
  customRules: [],
}

/** KSP代码验证结果 */
interface KspValidationResult {
  valid: boolean
  violations: readonly KspViolation[]
  summary: string
}

/** 目标路径验证结果 */
interface KspPathValidationResult {
  valid: boolean
  expectedPath: string | null
  violations: readonly KspViolation[]
}

/** KSP命名验证结果 */
interface KspNamingValidationResult {
  valid: boolean
  expectedFormat: string
  suggestedName: string
  violations: readonly KspViolation[]
}

/** KSP SFC结构验证结果 */
interface KspSfcValidationResult {
  valid: boolean
  sectionOrder: readonly string[]
  violations: readonly KspViolation[]
}

/**
 * 命名规范表 — 源自 ksp-spec getSpecModule('naming').rules
 * 每条规则与 ksp-spec 中的命名规范完全一致
 */
const KSP_NAMING_RULES: readonly KspNamingRule[] = [
  { context: 'component', format: 'PascalCase', example: 'FontSvgIcon.vue', kspNote: '与components/index.ts注册名一致' },
  { context: 'subComponent', format: '小写可选', example: 'header.vue', kspNote: '如LayoutHeader引用./header.vue' },
  { context: 'function', format: 'camelCase', example: 'getEmailList', kspNote: '' },
  { context: 'boolean', format: 'is/has/should前缀', example: 'isLoading', kspNote: '' },
  { context: 'constant', format: 'SCREAMING_SNAKE_CASE', example: 'SUCCESS_CODE', kspNote: '' },
  { context: 'routeKey', format: 'PascalCase', example: 'Dashboard', kspNote: '与public/config.js中defaultMenu.name保持一致' },
  { context: 'layout', format: '固定name: "main"', example: "name: 'main'", kspNote: '不可改为其他值' },
  { context: 'props', format: 'camelCase', example: 'userId', kspNote: '' },
  { context: 'emit', format: '类型安全+模板kebab-case', example: 'update:visible', kspNote: 'defineEmits<{ (e: "update:visible", v: boolean): void }>()' },
  { context: 'styleClass', format: 'kebab-case', example: 'page-wrap', kspNote: '' },
]

/**
 * 标准目录结构映射 — 源自 ksp-spec getSpecModule('directory').entries
 * 文件路径 → 应归属的标准目录
 */
const KSP_DIRECTORY_MAP: readonly { pattern: RegExp; expectedDir: string; description: string }[] = [
  { pattern: /^src\/api\//, expectedDir: 'src/api/', description: 'API接口文件，必须走@/utils/request' },
  { pattern: /^src\/views\//, expectedDir: 'src/views/', description: '页面组件，组合布局子组件、调api、useStore' },
  { pattern: /^src\/components\//, expectedDir: 'src/components/', description: '公共组件，可复用UI，通过props/emit通信' },
  { pattern: /^src\/store\/modules\//, expectedDir: 'src/store/modules/', description: '业务状态模块，扩展Pinia风格模块' },
  { pattern: /^src\/router\//, expectedDir: 'src/router/', description: '路由配置，路由表对象+守卫' },
  { pattern: /^src\/utils\//, expectedDir: 'src/utils/', description: '工具函数，request.ts、通用工具' },
  { pattern: /^src\/config\//, expectedDir: 'src/config/', description: '构建时/环境配置' },
  { pattern: /^src\/assets\//, expectedDir: 'src/assets/', description: '静态资源，全局基础样式base.css' },
  { pattern: /^src\/hooks\//, expectedDir: 'src/hooks/', description: '组合式函数，useXxx命名' },
  { pattern: /^src\/svg-icon\//, expectedDir: 'src/svg-icon/', description: 'SVG图标组件' },
]

/** 仅将可与 ksp-spec.validateCode 对齐的字段传入规范层（customRules 在 utils 侧为 pattern 形态，由下方单独执行） */
function buildSpecOnlyConfig(config?: KspConfig): SpecKspConfig | undefined {
  if (!config) return undefined
  const o: Partial<SpecKspConfig> = {}
  if (config.excludedRules !== undefined) o.excludedRules = config.excludedRules
  if (config.strictMode !== undefined) o.strictMode = config.strictMode
  if (config.maxConcurrency !== undefined) o.maxConcurrency = config.maxConcurrency
  if (config.cacheDir !== undefined) o.cacheDir = config.cacheDir
  if (config.customNaming !== undefined) o.customNaming = config.customNaming
  return Object.keys(o).length > 0 ? (o as SpecKspConfig) : undefined
}

/** 模块级实现：避免 tsx/esbuild 将对象字面量方法拆到无闭包作用域导致 `getKspSpecSingleton` 等未定义 */
function kspValidatorValidateKspCode(
  code: string,
  type: 'vue' | 'typescript' | 'json' | 'markdown',
  config?: KspConfig
): KspValidationResult {
  const requireSpec = createRequire(import.meta.url)
  const specDir = path.dirname(fileURLToPath(import.meta.url))
  const g = globalThis as typeof globalThis & Record<string, KspSpecModule | undefined>
  const cacheKey = '__ksp_spec_module_singleton__'
  if (!g[cacheKey]) {
    g[cacheKey] = requireSpec(
      path.resolve(specDir, '../spec/ksp-spec.ts')
    ) as KspSpecModule
  }
  const spec = g[cacheKey]!
  const specResult = spec.validateCode(code, type, buildSpecOnlyConfig(config))
  let merged: KspViolation[] = [...specResult.violations]

  if (code.includes('user.name') && code.includes('=') && code.includes('useStore')) {
    merged.push({
      rule: 'Store规范',
      message: '禁止在组件中直接篡改框架内置state（user/permission/app）',
      severity: 'error',
      suggestion: '通过actions修改state',
    })
  }

  for (const customRule of config?.customRules ?? []) {
    if (customRule.pattern.test(code)) {
      merged.push({
        rule: customRule.rule,
        message: customRule.message,
        severity: customRule.severity,
        suggestion: customRule.suggestion,
      })
    }
  }

  const excludedRules = config?.excludedRules ?? []
  const filteredViolations =
    excludedRules.length > 0 ? merged.filter((v) => !excludedRules.includes(v.rule)) : merged

  const hasErrors = filteredViolations.some((v) => v.severity === 'error')
  const errorCount = filteredViolations.filter((v) => v.severity === 'error').length
  const warnCount = filteredViolations.filter((v) => v.severity === 'warning').length

  return {
    valid: !hasErrors,
    violations: filteredViolations,
    summary: hasErrors
      ? `发现 ${errorCount} 个错误, ${warnCount} 个警告`
      : filteredViolations.length > 0
        ? `通过，但有 ${warnCount} 个警告`
        : '通过，无违规项',
  }
}

/** KspValidator — 编码规范验证器 */
const KspValidator = {
  /**
   * 验证代码是否符合 编码规范
   * **权威规则**：委托 `ksp-spec` 的 `validateCode()`（与 `SKILL.md` 单一事实来源一致）；
   * 本模块仅追加工程化扩展（pattern 型 `customRules`）及文档已述但尚未纳入 `validateCode` 的少量项。
   */
  validateKspCode: kspValidatorValidateKspCode,

  /**
   * 根据文件路径推断KSP代码类型
   */
  inferCodeTypeByPath(filePath: string): 'vue' | 'typescript' | 'json' | 'markdown' | null {
    if (filePath.endsWith('.vue')) return 'vue'
    if (filePath.endsWith('.ts')) return 'typescript'
    if (filePath.endsWith('.json')) return 'json'
    if (filePath.endsWith('.md')) return 'markdown'
    return null
  },

  /**
   * 对文件内容执行ksp-spec硬校验（error即失败）
   */
  enforceKspFileCompliance(filePath: string, content: string, config?: KspConfig): void {
    const codeType = this.inferCodeTypeByPath(filePath)
    if (!codeType) return
    const validation = kspValidatorValidateKspCode(content, codeType, config)
    const errors = validation.violations.filter((v) => v.severity === 'error')
    if (errors.length === 0) return
    const sample = errors
      .slice(0, 3)
      .map((v) => `${v.rule}${typeof v.line === 'number' ? `@${v.line}` : ''}`)
      .join(', ')
    throw new Error(`ksp-spec 校验失败: ${filePath}（${errors.length}项），示例: ${sample}`)
  },

  /**
   * 验证文件路径是否符合目录规范
   * 规则来源：ksp-spec getSpecModule('directory')
   * @param filePath - 相对于src/的文件路径（如 'views/dashboard/index.vue'）
   * @returns 路径验证结果
   */
  validateKspPath(filePath: string): KspPathValidationResult {
    const violations: KspViolation[] = []
    const normalizedPath = filePath.replace(/\\/g, '/').replace(/^\.\//, '')
    let expectedPath: string | null = null

    // 检查文件是否在正确的KSP目录中
    for (const dirRule of KSP_DIRECTORY_MAP) {
      if (dirRule.pattern.test(normalizedPath)) {
        expectedPath = dirRule.expectedDir
        break
      }
    }

    // 组件文件必须为PascalCase — ksp-spec naming: "组件文件/标签名 PascalCase"
    if (normalizedPath.startsWith('src/components/') || normalizedPath.startsWith('components/')) {
      const fileName = path.basename(normalizedPath)
      const nameWithoutExt = path.basename(fileName, path.extname(fileName))
      // 子目录的index.vue例外，header.vue等局部子组件（小写开头）例外
      // 只检查非index、非小写开头的文件名是否符合PascalCase
      if (nameWithoutExt !== 'index' && /^[A-Z]/.test(nameWithoutExt)) {
        // 以大写开头但不是合法PascalCase
        if (!/^[A-Z][a-zA-Z0-9]*$/.test(nameWithoutExt)) {
          violations.push({
            rule: '命名规范',
            message: `组件文件名 "${fileName}" 不符合PascalCase`,
            severity: 'error',
            suggestion: '组件文件名必须为PascalCase，如 FontSvgIcon.vue',
          })
        }
      } else if (nameWithoutExt !== 'index' && /^[a-z]/.test(nameWithoutExt)) {
        // 以小写开头 — 可能是局部子组件（如header.vue），给出警告而非错误
        // ksp-spec subComponent: "小写可选"
      }
    }

    // API文件禁止在views/components中 — ksp-spec api.forbiddenRequestMethods
    if (
      (normalizedPath.startsWith('src/views/') || normalizedPath.startsWith('src/components/')) &&
      normalizedPath.includes('api')
    ) {
      violations.push({
        rule: 'API文件位置',
        message: 'API文件应放在src/api/目录下',
        severity: 'warning',
        suggestion: '将API调用抽离到src/api/*.ts',
      })
    }

    // Store模块不应与内置store冲突 — ksp-spec store.forbidden
    if (normalizedPath.startsWith('src/store/modules/')) {
      const fileName = PathUtil.extractFilename(normalizedPath).toLowerCase()
      const builtInModules = ['user', 'permission', 'app']
      if (builtInModules.includes(fileName)) {
        violations.push({
          rule: 'Store命名冲突',
          message: `扩展模块 "${fileName}" 与KSP内置store冲突`,
          severity: 'error',
          suggestion: '使用不同的模块名，避免与内置user/permission/app冲突',
        })
      }
    }

    return {
      valid: violations.length === 0,
      expectedPath,
      violations,
    }
  },

  /**
   * 验证命名是否符合命名规范
   * 规则来源：ksp-spec getSpecModule('naming').rules
   * @param name - 待验证的名称
   * @param context - KSP命名上下文
   * @returns 命名验证结果
   */
  validateKspNaming(name: string, context: KspNamingContext): KspNamingValidationResult {
    const rule = KSP_NAMING_RULES.find((r) => r.context === context)
    const violations: KspViolation[] = []
    let suggestedName = name
    let expectedFormat = rule?.format ?? ''

    switch (context) {
      case 'component':
      case 'routeKey':
        if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `"${name}" 不符合PascalCase`,
            severity: 'error',
            suggestion: `编码规范: ${rule?.kspNote || '使用PascalCase'}`,
          })
          suggestedName = Common.pascalCase(name)
        }
        break

      case 'function':
      case 'props':
        if (!/^[a-z][a-zA-Z0-9]*$/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `"${name}" 不符合camelCase`,
            severity: 'error',
            suggestion: `使用camelCase格式`,
          })
          suggestedName = Common.camelCase(name)
        }
        break

      case 'boolean':
        if (!/^(is|has|should)[A-Z]/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `布尔变量 "${name}" 缺少is/has/should前缀`,
            severity: 'error',
            suggestion: '布尔变量必须使用is/has/should前缀',
          })
          suggestedName = `is${Common.pascalCase(name)}`
        }
        break

      case 'constant':
        if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `"${name}" 不符合SCREAMING_SNAKE_CASE`,
            severity: 'error',
            suggestion: '常量必须使用SCREAMING_SNAKE_CASE',
          })
          suggestedName = Common.snakeCase(name).toUpperCase()
        }
        break

      case 'styleClass':
        if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `"${name}" 不符合kebab-case`,
            severity: 'error',
            suggestion: '样式类名必须使用kebab-case',
          })
          suggestedName = Common.kebabCase(name)
        }
        break

      case 'layout':
        if (name !== 'main') {
          violations.push({
            rule: '命名规范',
            message: `layout name必须为"main"，当前为"${name}"`,
            severity: 'error',
            suggestion: 'layout.name不可改为其他值（目标约束）',
          })
          suggestedName = 'main'
        }
        break

      case 'subComponent':
        // 小写可选，不强制
        break

      case 'emit':
        // emit在模板中使用kebab-case — ksp-spec naming: "类型安全+模板kebab-case"
        // 同时允许Vue3 update:xxx 格式（含冒号的自定义v-model事件）
        if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) && !/^[a-z][a-z0-9]*:[a-z]/.test(name)) {
          violations.push({
            rule: '命名规范',
            message: `emit事件名 "${name}" 在模板中应使用kebab-case`,
            severity: 'warning',
            suggestion: '模板中使用kebab-case，如 update:visible 或 click-submit',
          })
          suggestedName = Common.kebabCase(name)
        }
        break
    }

    return {
      valid: violations.length === 0,
      expectedFormat,
      suggestedName,
      violations,
    }
  },

  /**
   * 验证Vue SFC结构是否符合组件规范
   * 规则来源：ksp-spec getSpecModule('component')
   * @param vueCode - Vue SFC代码
   * @returns SFC结构验证结果
   */
  validateSfcStructure(vueCode: string): KspSfcValidationResult {
    const violations: KspViolation[] = []
    const sections: string[] = []

    // 检测各部分是否存在
    const hasTemplate = /<template[\s>]/.test(vueCode)
    const hasScript = /<script[\s>]/.test(vueCode)
    const hasStyle = /<style[\s>]/.test(vueCode)

    if (hasTemplate) sections.push('template')
    if (hasScript) sections.push('script')
    if (hasStyle) sections.push('style')

    // 标准顺序 — ksp-spec component.sfcOrder
    const kspOrder = ['template', 'script', 'style']

    // 检查顺序
    if (hasTemplate && hasScript) {
      const templateIdx = vueCode.indexOf('<template')
      const scriptIdx = vueCode.indexOf('<script')
      if (templateIdx > scriptIdx) {
        violations.push({
          rule: 'SFC顺序',
          message: '编码规范要求：template → script setup → style scoped',
          severity: 'error',
          suggestion: '将<template>移到<script>之前',
        })
      }
    }

    if (hasScript && hasStyle) {
      const scriptIdx = vueCode.indexOf('<script')
      const styleIdx = vueCode.indexOf('<style')
      if (scriptIdx > styleIdx) {
        violations.push({
          rule: 'SFC顺序',
          message: '编码规范要求：template → script setup → style scoped',
          severity: 'error',
          suggestion: '将<script>移到<style>之前',
        })
      }
    }

    // 检查script setup lang="ts" — ksp-spec component.scriptSetupRequirements
    if (hasScript) {
      if (!vueCode.includes('lang="ts"')) {
        violations.push({
          rule: 'TypeScript',
          message: '必须使用<script setup lang="ts">',
          severity: 'error',
          suggestion: '添加lang="ts"属性',
        })
      }
      if (!vueCode.includes('setup')) {
        violations.push({
          rule: 'Composition API',
          message: '推荐使用<script setup lang="ts">',
          severity: 'warning',
          suggestion: '使用<script setup lang="ts">语法',
        })
      }
    }

    // 检查style scoped lang="less" — ksp-spec style.componentStyle
    if (hasStyle) {
      if (!vueCode.includes('scoped')) {
        violations.push({
          rule: '样式规范',
          message: '必须使用<style scoped lang="less">',
          severity: 'error',
          suggestion: '添加scoped属性',
        })
      }
      if (!vueCode.includes('lang="less"')) {
        violations.push({
          rule: '样式预处理',
          message: '必须使用Less预处理',
          severity: 'warning',
          suggestion: '添加lang="less"属性',
        })
      }
    }

    return {
      valid: violations.filter((v) => v.severity === 'error').length === 0,
      sectionOrder: sections.length > 0 ? sections : kspOrder,
      violations,
    }
  },

  /**
   * 根据命名上下文获取对应的转换函数
   * 规则来源：ksp-spec getSpecModule('naming').rules
   * @param context - KSP命名上下文
   * @returns 对应的命名转换函数
   */
  getKspNamingFunction(context: KspNamingContext): (name: string) => string {
    switch (context) {
      case 'component':
      case 'routeKey':
        return (name: string) => Common.pascalCase(name)
      case 'subComponent':
        return (name: string) => name.toLowerCase()
      case 'function':
      case 'props':
        return (name: string) => Common.camelCase(name)
      case 'boolean':
        return (name: string) => {
          const camel = Common.camelCase(name)
          if (/^(is|has|should)/.test(camel)) return camel
          return `is${Common.pascalCase(name)}`
        }
      case 'constant':
        return (name: string) => Common.snakeCase(name).toUpperCase()
      case 'layout':
        return () => 'main'
      case 'emit':
        return (name: string) => Common.kebabCase(name)
      case 'styleClass':
        return (name: string) => Common.kebabCase(name)
      default:
        return (name: string) => Common.camelCase(name)
    }
  },

  /** 命名规范表（只读），与ksp-spec getSpecModule('naming').rules一致 */
  namingRules: KSP_NAMING_RULES,

  /** KSP目录结构映射（只读），与ksp-spec getSpecModule('directory').entries一致 */
  directoryMap: KSP_DIRECTORY_MAP,
}

/** Formatter增强：格式化并验证编码规范 */
const FormatterWithSpec = {
  /**
   * 格式化代码并验证是否符合编码规范
   * 先格式化（使用ksp-spec标准Prettier配置），再验证（使用ksp-spec验证规则）
   * @param code - 源代码字符串
   * @param filepath - 文件路径（用于推断解析器和验证目录）
   * @returns 格式化后的代码 + 验证结果
   */
  async formatWithKspSpec(
    code: string,
    filepath: string
  ): Promise<{
    formatted: string
    validation: KspValidationResult
    pathValidation: KspPathValidationResult | null
  }> {
    // 1. 格式化代码
    const formatResult = await Formatter.formatCode(code, filepath)
    const formatted = formatResult.ok ? formatResult.value : code

    // 2. 推断代码类型并验证
    const ext = path.extname(filepath)
    let type: 'vue' | 'typescript' | 'json' | 'markdown' = 'typescript'
    if (ext === '.vue') type = 'vue'
    else if (ext === '.json') type = 'json'
    else if (ext === '.md') type = 'markdown'

    const validation = KspValidator.validateKspCode(formatted, type)

    // 3. 验证文件路径
    let pathValidation: KspPathValidationResult | null = null
    const normalizedPath = filepath.replace(/\\/g, '/')
    if (normalizedPath.includes('src/')) {
      pathValidation = KspValidator.validateKspPath(normalizedPath)
    }

    return { formatted, validation, pathValidation }
  },
}

// ============================================================================
// 2.0 企业级增强 - Cache模块
// ============================================================================

/** 缓存条目 */
interface CacheEntry<T = unknown> {
  key: string
  value: T
  createdAt: number
  accessedAt: number
  ttl: number // 生存时间(ms)，0=永不过期
  hitCount: number
}

/** 缓存配置 */
interface CacheOptions {
  /** 最大条目数，默认 500 */
  maxSize?: number
  /** 默认TTL(ms)，默认 300000 (5分钟) */
  defaultTtl?: number
  /** 缓存目录（文件缓存），默认不启用文件缓存 */
  cacheDir?: string
}

const Cache = {
  _store: new Map<string, CacheEntry>(),
  _maxSize: 500,
  _defaultTtl: 300000,
  _totalHits: 0,
  _totalMisses: 0,

  /** 初始化缓存 */
  init(options: CacheOptions = {}): void {
    Cache._maxSize = options.maxSize ?? 500
    Cache._defaultTtl = options.defaultTtl ?? 300000
    Cache._store.clear()
    Cache._totalHits = 0
    Cache._totalMisses = 0
  },

  /** 设置缓存 */
  set<T>(key: string, value: T, ttl?: number): void {
    // LRU淘汰
    if (Cache._store.size >= Cache._maxSize) {
      let oldestKey = ''
      let oldestTime = Infinity
      for (const [k, v] of Cache._store) {
        if (v.accessedAt < oldestTime) {
          oldestTime = v.accessedAt
          oldestKey = k
        }
      }
      if (oldestKey) Cache._store.delete(oldestKey)
    }
    const now = Date.now()
    Cache._store.set(key, {
      key,
      value,
      createdAt: now,
      accessedAt: now,
      ttl: ttl ?? Cache._defaultTtl,
      hitCount: 0,
    })
  },

  /** 获取缓存 */
  get<T>(key: string): T | null {
    const entry = Cache._store.get(key)
    if (!entry) {
      Cache._totalMisses++
      return null
    }
    const now = Date.now()
    if (entry.ttl > 0 && now - entry.createdAt > entry.ttl) {
      Cache._store.delete(key)
      Cache._totalMisses++
      return null
    }
    entry.accessedAt = now
    entry.hitCount++
    Cache._totalHits++
    return entry.value as T
  },

  /** 检查缓存是否存在且未过期 */
  has(key: string): boolean {
    return Cache.get(key) !== null
  },

  /** 删除缓存 */
  delete(key: string): boolean {
    return Cache._store.delete(key)
  },

  /** 清空所有缓存 */
  clear(): void {
    Cache._store.clear()
    Cache._totalHits = 0
    Cache._totalMisses = 0
  },

  /** 获取缓存统计 */
  stats(): { size: number; maxSize: number; hitRate: string; totalHits: number; totalMisses: number } {
    const total = Cache._totalHits + Cache._totalMisses
    return {
      size: Cache._store.size,
      maxSize: Cache._maxSize,
      hitRate: total > 0 ? `${((Cache._totalHits / total) * 100).toFixed(1)}%` : '0%',
      totalHits: Cache._totalHits,
      totalMisses: Cache._totalMisses,
    }
  },

  /** 生成缓存键（基于文件路径+修改时间） */
  fileKey(filePath: string, mtimeMs: number): string {
    return `file:${filePath}:${mtimeMs}`
  },

  /** 生成缓存键（基于内容哈希） */
  contentKey(content: string): string {
    let hash = 0
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return `content:${Math.abs(hash).toString(36)}`
  },
}

// ============================================================================
// 2.0 企业级增强 - Progress模块
// ============================================================================

/** 进度状态 */
interface ProgressState {
  /** 任务ID */
  id: string
  /** 任务描述 */
  label: string
  /** 总数 */
  total: number
  /** 已完成数 */
  completed: number
  /** 开始时间 */
  startTime: number
  /** 当前处理的子项 */
  currentItem?: string
  /** 是否完成 */
  finished: boolean
}

const Progress = {
  _states: new Map<string, ProgressState>(),

  /** 开始进度追踪 */
  start(id: string, label: string, total: number): ProgressState {
    const state: ProgressState = {
      id,
      label,
      total,
      completed: 0,
      startTime: Date.now(),
      finished: false,
    }
    Progress._states.set(id, state)
    Progress.render(state)
    return state
  },

  /** 更新进度 */
  update(id: string, completed: number, currentItem?: string): void {
    const state = Progress._states.get(id)
    if (!state) return
    state.completed = completed
    state.currentItem = currentItem
    if (completed >= state.total) {
      state.finished = true
    }
    Progress.render(state)
  },

  /** 增量推进 */
  increment(id: string, currentItem?: string): void {
    const state = Progress._states.get(id)
    if (!state) return
    state.completed++
    state.currentItem = currentItem
    if (state.completed >= state.total) {
      state.finished = true
    }
    Progress.render(state)
  },

  /** 完成进度 */
  finish(id: string): void {
    const state = Progress._states.get(id)
    if (!state) return
    state.completed = state.total
    state.finished = true
    Progress.render(state)
    console.log('') // 换行
  },

  /** 渲染进度条 */
  render(state: ProgressState): void {
    const percent = state.total > 0 ? Math.floor((state.completed / state.total) * 100) : 0
    const barWidth = 30
    const filled = Math.floor(barWidth * percent / 100)
    const bar = '█'.repeat(filled) + '░'.repeat(barWidth - filled)
    const elapsed = ((Date.now() - state.startTime) / 1000).toFixed(1)
    const eta = state.completed > 0
      ? ((state.total - state.completed) * (Date.now() - state.startTime) / state.completed / 1000).toFixed(1)
      : '-'
    const item = state.currentItem ? ` | ${state.currentItem.substring(0, 40)}` : ''
    process.stdout.write(`\r  ${state.label} [${bar}] ${percent}% (${state.completed}/${state.total}) ${elapsed}s elapsed, ${eta}s eta${item}`)
    if (state.finished) process.stdout.write('\n')
  },

  /** 获取进度状态 */
  getState(id: string): ProgressState | undefined {
    return Progress._states.get(id)
  },

  /** 清除所有进度 */
  clear(): void {
    Progress._states.clear()
  },
}

// ============================================================================
// 2.0 企业级增强 - System模块
// ============================================================================

/** 环境信息 */
interface EnvironmentInfo {
  nodeVersion: string
  npmVersion: string
  platform: string
  arch: string
  cwd: string
  hasGit: boolean
  freeMemory: number
  cpuCount: number
}

/** 端口查找结果 */
interface PortResult {
  port: number
  available: boolean
}

const System = {
  /** 获取环境信息 */
  async getEnvironment(): Promise<EnvironmentInfo> {
    const nodeVersion = process.version
    let npmVersion = 'unknown'
    try {
      const result = await Common.execCommand('npm --version', { timeout: 5000 })
      if (result.ok) npmVersion = result.value.stdout.trim()
    } catch { /* ignore */ }

    let hasGit = false
    try {
      const result = await Common.execCommand('git --version', { timeout: 5000 })
      hasGit = result.ok
    } catch { /* ignore */ }

    return {
      nodeVersion,
      npmVersion,
      platform: process.platform,
      arch: process.arch,
      cwd: process.cwd(),
      hasGit,
      freeMemory: os.freemem(),
      cpuCount: os.cpus().length,
    }
  },

  /** 检查Node.js版本 */
  checkNodeVersion(minVersion: string): boolean {
    const current = process.version.replace('v', '').split('.').map(Number)
    const required = minVersion.replace('v', '').split('.').map(Number)
    return current[0] >= required[0] && current[1] >= (required[1] ?? 0)
  },

  /** 查找可用端口 */
  async findAvailablePort(startPort: number, maxTries = 100): Promise<number> {
    const net = await import('net')
    return new Promise((resolve, reject) => {
      let port = startPort
      const tryPort = (): void => {
        if (port - startPort >= maxTries) {
          reject(new Error(`在端口 ${startPort}-${startPort + maxTries} 范围内未找到可用端口`))
          return
        }
        const server = net.createServer()
        server.on('error', () => {
          port++
          tryPort()
        })
        server.listen(port, () => {
          server.close(() => resolve(port))
        })
      }
      tryPort()
    })
  },

  /** 启动开发服务器 */
  async startDevServer(
    projectPath: string,
    port: number
  ): Promise<{ process: ReturnType<typeof import('child_process').spawn>; url: string }> {
    const { spawn } = await import('child_process')
    const child = spawn('npm', ['run', 'dev', '--', '--port', String(port)], {
      cwd: projectPath,
      stdio: 'pipe',
      shell: true,
    })
    const url = `http://localhost:${port}`
    return { process: child, url }
  },

  /** 打开浏览器 */
  async openBrowser(url: string): Promise<void> {
    const platform = process.platform
    let command = 'open'
    if (platform === 'win32') command = 'start'
    else if (platform === 'linux') command = 'xdg-open'
    try {
      await Common.execCommand(`${command} ${url}`, { timeout: 5000 })
    } catch { /* 非关键操作，静默失败 */ }
  },

  /** 创建Git提交（阶段回滚用） */
  async gitCommit(projectPath: string, message: string): Promise<Result<string>> {
    try {
      await Common.execCommand('git add -A', { cwd: projectPath, timeout: 30000 })
      const result = await Common.execCommand(
        `git commit -m "${message.replace(/"/g, '\\"')}" --no-verify`,
        { cwd: projectPath, timeout: 30000 }
      )
      if (result.ok) return ok(result.value.stdout)
      return fail(new Error(`Git提交失败: ${result.error}`))
    } catch (err) {
      return fail(err instanceof Error ? err : new Error(String(err)))
    }
  },

  /** 获取Git提交哈希 */
  async gitCommitHash(projectPath: string): Promise<string> {
    try {
      const result = await Common.execCommand('git rev-parse --short HEAD', { cwd: projectPath, timeout: 5000 })
      return result.ok ? result.value.stdout.trim() : 'unknown'
    } catch {
      return 'unknown'
    }
  },
}

// ============================================================================
// 2.0 企业级增强 - BatchFileOperations（批量文件操作）
// ============================================================================

/** 批量操作结果 */
interface BatchResult {
  total: number
  succeeded: number
  failed: number
  errors: Array<{ filePath: string; error: string }>
}

/** 文件差异 */
interface FileDiff {
  filePath: string
  type: 'added' | 'modified' | 'deleted' | 'unchanged'
  linesAdded: number
  linesRemoved: number
  /** 变更的行数（同时有添加和删除，即修改的行） */
  linesChanged: number
}

const BatchFS = {
  /** 批量读取文件 */
  async readFiles(filePaths: string[]): Promise<Map<string, string>> {
    const results = new Map<string, string>()
    const tasks = filePaths.map(async (filePath) => {
      const result = await FileSystem.readFile(filePath)
      if (result.ok) results.set(filePath, result.value)
    })
    await Promise.all(tasks)
    return results
  },

  /** 批量写入文件 */
  async writeFiles(files: Map<string, string>): Promise<BatchResult> {
    let succeeded = 0
    let failed = 0
    const errors: BatchResult['errors'] = []
    const tasks = Array.from(files.entries()).map(async ([filePath, content]) => {
      const result = await FileSystem.writeFileSafe(filePath, content)
      if (result.ok) succeeded++
      else {
        failed++
        errors.push({ filePath, error: result.error.message })
      }
    })
    await Promise.all(tasks)
    return { total: files.size, succeeded, failed, errors }
  },

  /** 备份文件 */
  async backupFile(filePath: string, backupDir: string): Promise<Result<string>> {
    try {
      const basename = path.basename(filePath)
      const ext = path.extname(filePath)
      const name = path.basename(filePath, ext)
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const backupPath = path.join(backupDir, `${name}.${timestamp}${ext}`)
      await fs.promises.mkdir(backupDir, { recursive: true })
      await fs.promises.copyFile(filePath, backupPath)
      return ok(backupPath)
    } catch (err) {
      return fail(err instanceof Error ? err : new Error(String(err)))
    }
  },

  /** 恢复文件 */
  async restoreFile(backupPath: string, targetPath: string): Promise<Result<void>> {
    try {
      await fs.promises.copyFile(backupPath, targetPath)
      return ok(undefined)
    } catch (err) {
      return fail(err instanceof Error ? err : new Error(String(err)))
    }
  },

  /** 对比两个文件内容（LCS算法近似diff） */
  diffFiles(original: string, modified: string, filePath: string = ''): FileDiff[] {
    const origLines = original.split('\n')
    const modLines = modified.split('\n')
    const diffs: FileDiff[] = []

    // 相同则无差异
    if (original === modified) {
      return diffs
    }

    // 完全不同（一方为空）
    if (original.length === 0) {
      diffs.push({ filePath, type: 'added', linesAdded: modLines.length, linesRemoved: 0, linesChanged: 0 })
      return diffs
    }
    if (modified.length === 0) {
      diffs.push({ filePath, type: 'deleted', linesAdded: 0, linesRemoved: origLines.length, linesChanged: 0 })
      return diffs
    }

    // 逐行对比：使用LCS-like方法估算add/remove/change
    let linesAdded = 0
    let linesRemoved = 0
    let linesChanged = 0

    const minLen = Math.min(origLines.length, modLines.length)

    // 公共部分：逐行对比
    for (let i = 0; i < minLen; i++) {
      if (origLines[i] !== modLines[i]) {
        linesChanged++
      }
    }

    // 非公共部分：作为添加或删除
    if (modLines.length > origLines.length) {
      linesAdded += modLines.length - origLines.length
    } else if (origLines.length > modLines.length) {
      linesRemoved += origLines.length - modLines.length
    }

    const totalDiff = linesAdded + linesRemoved + linesChanged
    if (totalDiff > 0) {
      // 判断主要变更类型
      let diffType: FileDiff['type'] = 'modified'
      if (linesAdded > 0 && linesRemoved === 0 && linesChanged === 0) diffType = 'added'
      else if (linesRemoved > 0 && linesAdded === 0 && linesChanged === 0) diffType = 'deleted'
      else diffType = 'modified'

      diffs.push({
        filePath,
        type: diffType,
        linesAdded,
        linesRemoved,
        linesChanged,
      })
    }

    return diffs
  },

  /**
   * 批量格式化文件
   * @param filePaths - 文件路径数组
   * @returns 批量操作结果
   */
  async formatFiles(filePaths: string[]): Promise<BatchResult> {
    let succeeded = 0
    let failed = 0
    const errors: BatchResult['errors'] = []

    for (const filePath of filePaths) {
      const readResult = await FileSystem.readFile(filePath)
      if (!readResult.ok) {
        failed++
        errors.push({ filePath, error: readResult.error.message })
        continue
      }

      const formatResult = await Formatter.formatCode(readResult.value, filePath)
      if (!formatResult.ok) {
        failed++
        errors.push({ filePath, error: formatResult.error.message })
        continue
      }

      const writeResult = await FileSystem.writeFileSafe(filePath, formatResult.value)
      if (writeResult.ok) succeeded++
      else {
        failed++
        errors.push({ filePath, error: writeResult.error.message })
      }
    }

    return { total: filePaths.length, succeeded, failed, errors }
  },
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 类型
  type Result,
  type Success,
  type Failure,
  type ReadDirOptions,
  type CopyOptions,
  type RemoveOptions,
  type LoggerOptions,
  type Logger,
  type RetryOptions,
  type ExecOptions,
  type ExecResult,
  type GroupResult,
  // 编码规范类型
  type KspNamingContext,
  type KspNamingRule,
  type KspViolation,
  type KspValidationResult,
  type KspPathValidationResult,
  type KspNamingValidationResult,
  type KspSfcValidationResult,
  type KspConfig,
  // 枚举
  LogLevel,
  // 工具函数
  ok,
  fail,
  createLogger,
  // 模块
  FileSystem,
  PathUtil,
  Formatter,
  Common,
  KspValidator,
  FormatterWithSpec,
  // 配置
  KSP_PRETTIER_CONFIG,
  KSP_NAMING_RULES,
  KSP_DIRECTORY_MAP,
  FORMATTABLE_EXTENSIONS,
  DEFAULT_KSP_CONFIG,
  // 2.0 企业级增强模块
  Cache,
  Progress,
  System,
  BatchFS,
  // 2.0 企业级增强类型
  type CacheEntry,
  type CacheOptions,
  type ProgressState,
  type EnvironmentInfo,
  type PortResult,
  type BatchResult,
  type FileDiff,
}
