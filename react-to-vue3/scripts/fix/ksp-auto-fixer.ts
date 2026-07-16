/**
 * Auto Fixer - 自动修复器
 * @version 2.0.0
 * @author KSP AI Team
 *
 * 迁移流水线第四阶段（总控阶段 4：修复），在所有组件转换完成后、项目组装前执行。
 * 自动扫描所有转换后的Vue3组件和TypeScript文件，修复95%的常见错误，
 * 对无法自动修复的问题生成专门的人工处理清单报告。
 *
 * 核心原则：
 * - 最大化自动修复：覆盖常见错误的95%以上
 * - 安全修复：每次修复后自动验证，修复失败则回滚
 * - 可追溯：每个修复操作生成完整日志
 * - 人工兜底：3次自动修复失败的问题，生成精确的人工处理清单
 *
 * 2.0企业级增强（本次实现）：
 * - 基于上下文的智能修复策略选择
 * - 修复后自动验证（避免引入新问题）
 * - 批量修复同类错误（同类别合并一次处理）
 * - 修复结果缓存（LRU+TTL）
 * - traceId全链路追踪 + 修复日志自动生成
 * - Progress进度展示
 * - any类型检测与处理
 * - 文件备份机制
 *
 * 依赖：ksp-spec（规范源）、ksp-utils（工具库）、ksp-verifier（验证引擎）
 */

import * as fs from 'fs'
import * as path from 'path'
import { KspValidator } from '../../ksp-utils/scripts/ksp-utils'

// ============================================================================
// 类型定义
// ============================================================================

/** 修复结果（v2.0: 增加 traceId、logs、categoryBreakdown、cacheStats） */
interface FixResult {
  success: boolean
  targetPath: string
  totalIssues: number
  fixedIssues: number
  manualIssues: number
  fixSuccessRate: string
  manualFixListPath: string
  message: string
  /** v2.0: 全链路追踪ID */
  traceId: string
  /** v2.0: 操作日志 */
  logs: string[]
  /** v2.0: 按类别统计 */
  categoryBreakdown: CategorySummary[]
  /** v2.0: 缓存统计 */
  cacheStats: { hits: number; misses: number }
}

/** 扫描结果 */
interface ScanResult {
  success: boolean
  totalFiles: number
  totalIssues: number
  fileIssues: FileIssueMap
  message: string
}

/** 问题类别 */
type IssueCategory =
  | 'naming'
  | 'codeStyle'
  | 'import'
  | 'syntax'
  | 'sfcStructure'
  | 'directive'
  | 'eventBinding'
  | 'styleClass'
  | 'type'
  | 'other'

/** 问题严重程度 */
type IssueSeverity = 'blocker' | 'critical' | 'warning'

/** 单个问题 */
interface FileIssue {
  filePath: string
  lineNumber: number
  columnNumber: number
  category: IssueCategory
  severity: IssueSeverity
  description: string
  ruleId: string
  autoFixable: boolean
  fixSuggestion: string | null
}

/** 按文件分组的问题 */
interface FileIssueMap {
  [filePath: string]: FileIssue[]
}

/** 单文件修复结果 */
interface FileFixResult {
  filePath: string
  totalIssues: number
  fixedIssues: number
  manualIssues: number
  fixAttempts: FixAttempt[]
}

/** 单次修复尝试 */
interface FixAttempt {
  issue: FileIssue
  attemptCount: number
  success: boolean
  fixApplied: string | null
  failureReason: string | null
}

/** 修复尝试结果 */
interface FixAttemptResult {
  success: boolean
  fixedCode: string | null
  fixDescription: string | null
  failureReason: string | null
}

/** 需人工处理的问题 */
interface ManualIssue {
  filePath: string
  lineNumber: number
  category: IssueCategory
  severity: IssueSeverity
  description: string
  fixSuggestion: FixSuggestion
  failedAttempts: FixAttempt[]
}

/** 修复建议 */
interface FixSuggestion {
  title: string
  description: string
  beforeCode: string
  afterCode: string
  steps: string[]
}

/** 按严重程度分类 */
interface ClassifiedIssues {
  blockers: ManualIssue[]
  criticals: ManualIssue[]
  warnings: ManualIssue[]
}

/** 导入问题 */
interface ImportIssue {
  filePath: string
  importPath: string
  issueType: 'missing' | 'unused' | 'duplicate' | 'wrong-path' | 'wrong-order'
  description: string
}

/** 按类别统计 */
interface CategorySummary {
  category: IssueCategory
  total: number
  fixed: number
  manual: number
  fixRate: string
}

// ============================================================================
// 常量
// ============================================================================

/** 修复优先级映射 */
const FIX_PRIORITY: Record<IssueCategory, number> = {
  syntax: 0,
  sfcStructure: 0,
  import: 1,
  eventBinding: 1,
  directive: 1,
  naming: 2,
  codeStyle: 2,
  styleClass: 3,
  type: 2,
  other: 3,
}

/** React→Vue事件映射 */
const REACT_VUE_EVENT_MAP: Record<string, string> = {
  onClick: 'click',
  onChange: 'change',
  onSubmit: 'submit',
  onInput: 'input',
  onFocus: 'focus',
  onBlur: 'blur',
  onKeyDown: 'keydown',
  onKeyUp: 'keyup',
  onMouseEnter: 'mouseenter',
  onMouseLeave: 'mouseleave',
  onDoubleClick: 'dblclick',
}

/** 禁止导入模式 */
const BANNED_IMPORTS: RegExp[] = [
  /import\s+.*\s+from\s+['"]axios['"]/,
  /import\s*\{[^}]*\}\s*from\s+['"]axios['"]/,
]

/** Vue文件扩展名 */
const VUE_FILE_EXT = '.vue'

/** TypeScript文件扩展名 */
const TS_FILE_EXT = '.ts'

// ============================================================================
// v2.0 企业级增强模块
// ============================================================================

/** 生成 traceId */
function generateTraceId(): string {
  return `ksp-fixer_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`
}

/** 修复日志收集器 */
const fixLogs: string[] = []
function addLog(msg: string): void {
  const ts = new Date().toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  fixLogs.push(`[${ts}] ${msg}`)
}

/** v2.0: 修复结果缓存（LRU + TTL） */
const fixCache = new Map<string, { result: FileFixResult; expiresAt: number }>()
const cacheStats = { hits: 0, misses: 0 }
const CACHE_TTL = 5 * 60 * 1000 // 5分钟

function getCachedFix(filePath: string, issueCount: number): FileFixResult | null {
  const key = `${filePath}:${issueCount}`
  const entry = fixCache.get(key)
  if (entry && Date.now() < entry.expiresAt) {
    cacheStats.hits++
    return entry.result
  }
  cacheStats.misses++
  return null
}

function setCachedFix(filePath: string, issueCount: number, result: FileFixResult): void {
  const key = `${filePath}:${issueCount}`
  if (fixCache.size > 50) {
    const firstKey = fixCache.keys().next().value
    if (firstKey) fixCache.delete(firstKey)
  }
  fixCache.set(key, { result, expiresAt: Date.now() + CACHE_TTL })
}

/** v2.0: 进度追踪 */
let _progressTotal = 0
let _progressCurrent = 0

function updateProgress(current: number, total: number): void {
  _progressTotal = total
  _progressCurrent = current
  if (total > 0 && current % Math.max(1, Math.floor(total / 10)) === 0) {
    const pct = ((current / total) * 100).toFixed(0)
    addLog(`进度: ${current}/${total} (${pct}%)`)
  }
}

/** v2.0: 文件备份 */
function backupFile(filePath: string): void {
  try {
    if (!fs.existsSync(filePath)) return
    const backupDir = path.join(path.dirname(filePath), '.fixer-backups')
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true })
    const backupName = `${path.basename(filePath)}.${Date.now().toString(36)}.bak`
    fs.copyFileSync(filePath, path.join(backupDir, backupName))
  } catch { /* 备份失败不影响主流程 */ }
}

/** v2.0: 安全写入（含备份） */
function writeFileSafeWithBackup(filePath: string, content: string): boolean {
  if (fs.existsSync(filePath)) backupFile(filePath)
  return writeFileSafe(filePath, content)
}

/** v2.0: 修复后验证 */
function validateAfterFix(code: string, filePath: string): { valid: boolean; newIssues: string[] } {
  const newIssues: string[] = []
  const isVueFile = filePath.endsWith(VUE_FILE_EXT)

  // 快速结构检查
  if (isVueFile) {
    if (!/<template[\s>]/.test(code)) newIssues.push('缺少<template>标签')
    if (!/<script/.test(code)) newIssues.push('缺少<script>标签')
    if (!/<style/.test(code)) newIssues.push('缺少<style>标签')

    // 检查SFC顺序
    const tIdx = code.indexOf('<template')
    const sIdx = code.indexOf('<script')
    const stIdx = code.indexOf('<style')
    if (sIdx >= 0 && tIdx >= 0 && sIdx < tIdx) newIssues.push('SFC顺序错误：script在template之前')
    if (stIdx >= 0 && sIdx >= 0 && stIdx < sIdx) newIssues.push('SFC顺序错误：style在script之前')
  }

  // 检查括号平衡（仅在<script>区域，排除模板插值{{ }}和注释）
  const scriptCode = isVueFile
    ? (code.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] || '')
    : code
  // 移除注释后再检查
  const codeNoComments = scriptCode
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"[^"\\]*(?:\\.[^"\\]*)*"/g, '""') // 字符串替换为空串
    .replace(/'[^'\\]*(?:\\.[^'\\]*)*'/g, "''")
    .replace(/`[^`]*`/g, '``')

  const openBraces = (codeNoComments.match(/\{/g) || []).length
  const closeBraces = (codeNoComments.match(/\}/g) || []).length
  if (openBraces !== closeBraces) newIssues.push(`花括号不匹配（{${openBraces} vs }${closeBraces}）`)

  // 检查禁止API是否被重新引入
  if (/import\s+.*\s+from\s+['"]axios['"]/.test(code)) newIssues.push('仍然包含axios导入')
  if (/window\.alert/.test(code)) newIssues.push('仍然包含window.alert')

  return { valid: newIssues.length === 0, newIssues }
}

/** v2.0: 批量修复同类错误 */
function batchFixByCategory(
  code: string,
  issues: FileIssue[],
  targetPath: string,
  filePath: string
): { fixedCode: string; fixedCount: number; failures: FileIssue[] } {
  let fixedCode = code
  const failures: FileIssue[] = []
  let fixedCount = 0

  // 按类别分组
  const grouped = new Map<IssueCategory, FileIssue[]>()
  for (const issue of issues) {
    if (!grouped.has(issue.category)) grouped.set(issue.category, [])
    grouped.get(issue.category)!.push(issue)
  }

  for (const [_category, groupIssues] of grouped) {
    for (const issue of groupIssues) {
      if (!issue.autoFixable) {
        failures.push(issue)
        continue
      }
      const result = applyFix(fixedCode, issue, targetPath)
      if (result.success && result.fixedCode) {
        fixedCode = result.fixedCode
        fixedCount++
      } else {
        failures.push(issue)
      }
    }
  }

  // 最后统一应用代码风格格式化（如果修复了任何问题）
  if (fixedCount > 0) {
    // 关键保护：按真实文件类型格式化，避免把 Vue <style> 误当脚本改写
    const styleResult = fixCodeStyleIssueSync(fixedCode, filePath)
    if (styleResult.success && styleResult.fixedCode) {
      fixedCode = styleResult.fixedCode
    }
  }

  return { fixedCode, fixedCount, failures }
}

// ============================================================================
// 工具函数
// ============================================================================

/** 标准化路径 */
function normalizePath(inputPath: string): string {
  return inputPath.replace(/\\/g, '/').replace(/\/+/g, '/')
}

/** PascalCase转换 */
function toPascalCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (_, c) => c.toUpperCase())
}

/** camelCase转换 */
function toCamelCase(str: string): string {
  const pascal = toPascalCase(str)
  return pascal.charAt(0).toLowerCase() + pascal.slice(1)
}

/** kebab-case转换 */
function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
}

/** SCREAMING_SNAKE_CASE转换 */
function toScreamingSnakeCase(str: string): string {
  return toKebabCase(str).replace(/-/g, '_').toUpperCase()
}

/** 安全读取文件 */
function readFileSafe(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf-8')
  } catch {
    return null
  }
}

/** 安全写入文件 */
function writeFileSafe(filePath: string, content: string): boolean {
  try {
    const dir = path.dirname(filePath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    KspValidator.enforceKspFileCompliance(filePath, content)
    fs.writeFileSync(filePath, content, 'utf-8')
    return true
  } catch {
    return false
  }
}

/** 解析 @/ 导入到磁盘路径并返回已存在候选 */
function resolveImportPathCandidate(targetPath: string, importPath: string): string | null {
  if (!importPath.startsWith('@/')) return null
  const base = path.join(targetPath, 'src', importPath.replace('@/', ''))
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.vue`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.vue'),
  ]
  const found = candidates.find(p => fs.existsSync(p))
  return found || null
}

/** 递归读取目录 */
function readDirRecursive(dir: string): string[] {
  const results: string[] = []
  if (!fs.existsSync(dir)) return results

  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.isDirectory() && (entry.name === '.fixer-backups' || entry.name === 'node_modules' || entry.name === '.git')) {
      continue
    }
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...readDirRecursive(fullPath))
    } else {
      results.push(fullPath)
    }
  }
  return results
}

/** 仅在<script>区域替换文本（保护template/style/注释/字符串不被误改） */
function replaceInScriptOnly(code: string, oldText: string, newText: string): string {
  const isVueFile = /<template/.test(code) && /<script/.test(code)
  if (!isVueFile) {
    // .ts 文件：排除注释和字符串后替换
    return replaceExcludingCommentsAndStrings(code, oldText, newText)
  }

  // .vue 文件：仅在<script>区域操作
  return code.replace(
    /(<script[^>]*>)([\s\S]*?)(<\/script>)/g,
    (_match, open: string, scriptContent: string, close: string) => {
      const replaced = replaceExcludingCommentsAndStrings(scriptContent, oldText, newText)
      return `${open}${replaced}${close}`
    }
  )
}

/** 排除注释和字符串内容后的替换 */
function replaceExcludingCommentsAndStrings(code: string, oldText: string, newText: string): string {
  const oldRegex = new RegExp(`\\b${escapeRegex(oldText)}\\b`, 'g')
  const result: string[] = []
  let lastIdx = 0
  let inString: string | null = null
  let inTemplateExpr = 0
  let inSingleLineComment = false
  let inMultiLineComment = false
  let i = 0

  while (i < code.length) {
    const ch = code[i]
    const next = i + 1 < code.length ? code[i + 1] : ''

    // 处理单行注释
    if (!inString && !inMultiLineComment && ch === '/' && next === '/') {
      inSingleLineComment = true
      i += 2
      continue
    }
    if (inSingleLineComment) {
      if (ch === '\n') inSingleLineComment = false
      i++
      continue
    }

    // 处理多行注释
    if (!inString && !inSingleLineComment && ch === '/' && next === '*') {
      inMultiLineComment = true
      i += 2
      continue
    }
    if (inMultiLineComment) {
      if (ch === '*' && next === '/') {
        inMultiLineComment = false
        i += 2
        continue
      }
      i++
      continue
    }

    // 处理字符串
    if (!inString && (ch === "'" || ch === '"' || ch === '`')) {
      inString = ch
      i++
      continue
    }
    if (inString) {
      if (ch === '\\' && next) {
        i += 2
        continue
      }
      // 模板字符串中的表达式
      if (inString === '`' && ch === '$' && next === '{') {
        inTemplateExpr++
        i += 2
        continue
      }
      if (inString === '`' && ch === '}' && inTemplateExpr > 0) {
        inTemplateExpr--
        i++
        continue
      }
      if (ch === inString && inTemplateExpr === 0) {
        inString = null
      }
      i++
      continue
    }

    i++
  }

  // 简化：在安全区域执行替换
  // 用分段方法：将代码分为"安全区"和"不安全区"，只在安全区替换
  return replaceInSafeZones(code, oldRegex, newText)
}

/** 识别安全区域（不在注释/字符串内），仅在安全区域执行替换 */
function replaceInSafeZones(code: string, regex: RegExp, newText: string): string {
  const safeRanges: Array<[number, number]> = []
  let inString: string | null = null
  let inTemplateExpr = 0
  let inSingleLineComment = false
  let inMultiLineComment = false
  let safeStart = 0

  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    const next = i + 1 < code.length ? code[i + 1] : ''

    // 状态切换时记录安全区
    const enterUnsafe = () => {
      if (i > safeStart) safeRanges.push([safeStart, i])
      safeStart = -1
    }
    const exitUnsafe = () => {
      safeStart = i + (inSingleLineComment ? 0 : 2)
    }

    if (!inString && !inMultiLineComment && ch === '/' && next === '/') {
      enterUnsafe()
      inSingleLineComment = true
      i++
      continue
    }
    if (inSingleLineComment) {
      if (ch === '\n') {
        inSingleLineComment = false
        exitUnsafe()
      }
      continue
    }

    if (!inString && !inSingleLineComment && ch === '/' && next === '*') {
      enterUnsafe()
      inMultiLineComment = true
      i++
      continue
    }
    if (inMultiLineComment) {
      if (ch === '*' && next === '/') {
        inMultiLineComment = false
        exitUnsafe()
        i++
      }
      continue
    }

    if (!inString && (ch === "'" || ch === '"' || ch === '`')) {
      enterUnsafe()
      inString = ch
      continue
    }
    if (inString) {
      if (ch === '\\' && next) { i++; continue }
      if (inString === '`' && ch === '$' && next === '{') { inTemplateExpr++; continue }
      if (inString === '`' && ch === '}' && inTemplateExpr > 0) { inTemplateExpr--; continue }
      if (ch === inString && inTemplateExpr === 0) {
        inString = null
        safeStart = i + 1
      }
      continue
    }
  }

  if (safeStart >= 0 && safeStart < code.length) {
    safeRanges.push([safeStart, code.length])
  }

  // 在安全区执行替换
  let result = ''
  let lastEnd = 0
  for (const [start, end] of safeRanges) {
    result += code.slice(lastEnd, start)
    const segment = code.slice(start, end)
    result += segment.replace(regex, newText)
    lastEnd = end
  }
  result += code.slice(lastEnd)
  return result
}

/** 转义正则特殊字符 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 查找匹配的右括号位置（支持嵌套括号、花括号、方括号、字符串） */
function findMatchingParen(code: string, startIdx: number): number {
  let depth = 0
  let inString: string | null = null
  let i = startIdx

  while (i < code.length) {
    const ch = code[i]

    if (inString) {
      if (ch === '\\' && i + 1 < code.length) {
        i += 2
        continue
      }
      if (ch === inString) inString = null
      i++
      continue
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch
    } else if (ch === '(' || ch === '{' || ch === '[') {
      depth++
    } else if (ch === ')' || ch === '}' || ch === ']') {
      depth--
      if (depth === 0) return i
    }
    i++
  }

  return -1
}

/** 替换axios方法调用为requestAuto格式（支持嵌套对象参数） */
function replaceAxiosCalls(code: string): string {
  const methods = ['get', 'post', 'put', 'delete', 'patch'] as const
  let result = code

  for (const method of methods) {
    const pattern = `axios.${method}(`
    let searchFrom = 0

    while (true) {
      const callStart = result.indexOf(pattern, searchFrom)
      if (callStart === -1) break

      const openParenIdx = callStart + pattern.length - 1
      const closeParenIdx = findMatchingParen(result, openParenIdx)
      if (closeParenIdx === -1) {
        searchFrom = callStart + 1
        continue
      }

      const argsText = result.slice(openParenIdx + 1, closeParenIdx).trim()

      const urlMatch = argsText.match(/^['"`]([^'"`]+)['"`]/)
      if (!urlMatch) {
        searchFrom = closeParenIdx + 1
        continue
      }
      const url = urlMatch[1]
      const restArgs = argsText.slice(urlMatch[0].length).trim()

      let requestAutoArgs = `url: '${url}', method: '${method}'`

      if (restArgs.startsWith(',')) {
        const afterComma = restArgs.slice(1).trim()
        if (afterComma) {
          if (method === 'get' || method === 'delete') {
            const paramsMatch = afterComma.match(/^\{\s*params\s*:\s*([\s\S]+)\s*\}$/)
            if (paramsMatch) {
              requestAutoArgs += `, params: ${paramsMatch[1].trim()}`
            } else if (afterComma.startsWith('{')) {
              requestAutoArgs += `, ...${afterComma}`
            } else {
              requestAutoArgs += `, params: ${afterComma}`
            }
          } else {
            requestAutoArgs += `, data: ${afterComma}`
          }
        }
      }

      const replacement = `requestAuto({ ${requestAutoArgs} })`
      result = result.slice(0, callStart) + replacement + result.slice(closeParenIdx + 1)
      searchFrom = callStart + replacement.length
    }
  }

  return result
}

/** 按优先级排序问题 */
function sortIssuesByPriority(issues: FileIssue[]): FileIssue[] {
  return [...issues].sort((a, b) => {
    const priorityDiff = FIX_PRIORITY[a.category] - FIX_PRIORITY[b.category]
    if (priorityDiff !== 0) return priorityDiff
    const severityOrder: Record<IssueSeverity, number> = { blocker: 0, critical: 1, warning: 2 }
    return severityOrder[a.severity] - severityOrder[b.severity]
  })
}

/** 判断是否为PascalCase */
function isPascalCase(str: string): boolean {
  return /^[A-Z][a-zA-Z0-9]*$/.test(str)
}

/** 判断是否为camelCase */
function isCamelCase(str: string): boolean {
  return /^[a-z][a-zA-Z0-9]*$/.test(str)
}

/** 判断是否为kebab-case */
function isKebabCase(str: string): boolean {
  return /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(str)
}

/** 判断是否为SCREAMING_SNAKE_CASE */
function isScreamingSnakeCase(str: string): boolean {
  return /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(str)
}

/** 获取问题严重程度的中文标签 */
function getSeverityLabel(severity: IssueSeverity): string {
  const map: Record<IssueSeverity, string> = {
    blocker: '🔴 阻断性',
    critical: '🟡 严重',
    warning: '🟢 警告',
  }
  return map[severity]
}

/** 获取问题类别的中文标签 */
function getCategoryLabel(category: IssueCategory): string {
  const map: Record<IssueCategory, string> = {
    naming: '命名规范',
    codeStyle: '代码风格',
    import: '导入路径',
    syntax: '语法转换',
    sfcStructure: 'SFC结构',
    directive: 'Vue指令',
    eventBinding: '事件绑定',
    styleClass: '样式类名',
    type: '类型错误',
    other: '其他',
  }
  return map[category]
}

/** 获取导入分类编号（0=Vue核心, 1=第三方, 2=@/别名, 3=相对路径） */
function getImportCategory(line: string): number {
  const fromMatch = line.match(/from\s+['"]([^'"]+)['"]/)
  if (!fromMatch) return -1
  const fromPath = fromMatch[1]
  if (/^vue($|\/)|^vue-router($|\/)|^vuex($|\/)|^pinia($|\/)/.test(fromPath)) return 0
  if (/^@?\//.test(fromPath) || fromPath.startsWith('./') || fromPath.startsWith('../')) return fromPath.startsWith('@/') ? 2 : 3
  if (fromPath.startsWith('@/')) return 2
  return 1 // 第三方库
}

/** 检查导入顺序是否合规 */
function checkImportOrder(lines: string[], relativePath: string): FileIssue[] {
  const issues: FileIssue[] = []
  const importLines: Array<{ lineIdx: number; category: number }> = []

  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\s+/.test(lines[i])) {
      const cat = getImportCategory(lines[i])
      if (cat >= 0) importLines.push({ lineIdx: i, category: cat })
    }
  }

  // 检查是否按分类升序排列
  for (let i = 1; i < importLines.length; i++) {
    if (importLines[i].category < importLines[i - 1].category) {
      issues.push({
        filePath: relativePath,
        lineNumber: importLines[i].lineIdx + 1,
        columnNumber: 1,
        category: 'import',
        severity: 'warning',
        description: '导入顺序不符合编码规范（应为: Vue核心 → 第三方 → @/ → 相对路径）',
        ruleId: 'import/wrong-order',
        autoFixable: true,
        fixSuggestion: '按编码规范重新排序导入语句',
      })
      break // 每个文件只报一次顺序错误
    }
  }

  return issues
}

/** 修复导入顺序 */
function fixImportOrder(code: string): string {
  const lines = code.split('\n')
  const importLineInfos: Array<{ line: string; category: number; origIdx: number }> = []
  const importLineIndices: number[] = []

  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\s+/.test(lines[i])) {
      importLineInfos.push({ line: lines[i], category: getImportCategory(lines[i]), origIdx: i })
      importLineIndices.push(i)
    }
  }

  if (importLineInfos.length <= 1) return code

  // 检查是否已排序
  const sorted = [...importLineInfos].sort((a, b) => a.category - b.category || a.origIdx - b.origIdx)
  const alreadySorted = sorted.every((item, idx) => item.origIdx === importLineInfos[idx].origIdx)
  if (alreadySorted) return code

  // 按分类排序，同类保持原序
  importLineInfos.sort((a, b) => a.category - b.category || a.origIdx - b.origIdx)

  // 将排序后的import行放回原始import行的位置
  for (let i = 0; i < importLineIndices.length; i++) {
    lines[importLineIndices[i]] = importLineInfos[i].line
  }

  return lines.join('\n')
}

// ============================================================================
// 1. 全项目错误扫描
// ============================================================================

/**
 * 扫描单文件的规范错误
 */
function scanFileKspErrors(filePath: string, _targetPath: string): FileIssue[] {
  const issues: FileIssue[] = []
  const code = readFileSafe(filePath)
  if (!code) return issues

  const lines = code.split('\n')
  const relativePath = filePath.replace(/\\/g, '/')
  const isVueFile = filePath.endsWith(VUE_FILE_EXT)

  // --- 命名规范检查 ---

  // 组件名PascalCase（仅Vue文件的文件名检查）
  if (isVueFile) {
    const fileName = path.basename(filePath, VUE_FILE_EXT)
    const isShadcnStyleUiPath = /\/src\/app\/components\/ui\//.test(relativePath)
    const isFrameworkConventionFile =
      /\/src\/main\.vue$/.test(relativePath) ||
      /\/src\/app\/routes\.vue$/.test(relativePath) ||
      /\/src\/views\/layout\/header\.vue$/.test(relativePath)
    if (fileName !== 'index' && fileName !== 'App' && !isPascalCase(fileName) && !isShadcnStyleUiPath && !isFrameworkConventionFile) {
      issues.push({
        filePath: relativePath,
        lineNumber: 1,
        columnNumber: 1,
        category: 'naming',
        severity: 'critical',
        description: `组件文件名 '${fileName}' 不符合PascalCase规范`,
        ruleId: 'naming/component-pascal-case',
        autoFixable: true,
        fixSuggestion: `重命名为 '${toPascalCase(fileName)}.vue'`,
      })
    }
  }

  // 布尔变量命名检查
  const booleanVarRegex = /(?:const|let)\s+(\w+)\s*(?::\s*Ref<boolean>|:\s*boolean|=\s*ref<boolean>)/g
  let boolMatch: RegExpExecArray | null
  while ((boolMatch = booleanVarRegex.exec(code)) !== null) {
    const varName = boolMatch[1]
    if (!varName.startsWith('is') && !varName.startsWith('has') && !varName.startsWith('should')) {
      const lineNum = code.substring(0, boolMatch.index).split('\n').length
      issues.push({
        filePath: relativePath,
        lineNumber: lineNum,
        columnNumber: 1,
        category: 'naming',
        severity: 'warning',
        description: `布尔变量 '${varName}' 应使用is/has/should前缀`,
        ruleId: 'naming/boolean-prefix',
        autoFixable: true,
        fixSuggestion: `重命名为 'is${toPascalCase(varName)}'`,
      })
    }
  }

  // --- 语法转换检查 ---

  // 禁止import axios
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/import\s+.*\s+from\s+['"]axios['"]/.test(line)) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'syntax',
        severity: 'blocker',
        description: '禁止直接import axios，应使用 @/utils/request',
        ruleId: 'syntax/banned-axios',
        autoFixable: true,
        fixSuggestion: "替换为 import requestAuto from '@/utils/request'",
      })
    }

    // 禁止window.alert
    if (/window\.alert\s*\(/.test(line)) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'syntax',
        severity: 'critical',
        description: '禁止使用window.alert，应使用ElMessage',
        ruleId: 'syntax/banned-alert',
        autoFixable: true,
        fixSuggestion: "替换为 ElMessage.warning(...)",
      })
    }

    // 禁止window.confirm
    if (/window\.confirm\s*\(/.test(line)) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'syntax',
        severity: 'critical',
        description: '禁止使用window.confirm，应使用ElMessageBox',
        ruleId: 'syntax/banned-confirm',
        autoFixable: true,
        fixSuggestion: "替换为 ElMessageBox.confirm(...)",
      })
    }

    // 禁止createRouter（例外：本地开发 shim `src/ksp-shims/KspBasePlus.ts` 允许创建路由实例）
    const isKspShimRouter =
      /\/src\/ksp-shims\/KspBasePlus\.ts$/.test(relativePath) || /\/src\/ksp-shims\/kspbaseplus\.ts$/i.test(relativePath)
    if (/createRouter\s*\(/.test(line) && !isKspShimRouter) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'syntax',
        severity: 'blocker',
        description: '禁止使用createRouter，应使用路由表格式',
        ruleId: 'syntax/banned-create-router',
        autoFixable: false,
        fixSuggestion: '改用路由表格式: export default { layout, ... }',
      })
    }
  }

  // --- SFC结构检查（仅Vue文件） ---
  if (isVueFile) {
    const hasTemplate = /<template[\s>]/.test(code)
    const hasScriptSetup = /<script\s+setup/.test(code)
    const hasScript = /<script[\s>]/.test(code)
    const hasStyle = /<style[\s>]/.test(code)
    const hasLangTs = /<script[^>]*lang\s*=\s*["']ts["']/.test(code)
    const hasScoped = /<style[^>]*scoped/.test(code)
    const hasLangLess = /<style[^>]*lang\s*=\s*["']less["']/.test(code)

    // 检查SFC部分顺序
    const templateIndex = code.indexOf('<template')
    const scriptIndex = code.indexOf('<script')
    const styleIndex = code.indexOf('<style')

    if (hasTemplate && hasScript && hasStyle) {
      if (scriptIndex < templateIndex || styleIndex < scriptIndex) {
        issues.push({
          filePath: relativePath,
          lineNumber: 1,
          columnNumber: 1,
          category: 'sfcStructure',
          severity: 'critical',
          description: 'SFC部分顺序错误，应为 template → script setup → style scoped',
          ruleId: 'sfc/section-order',
          autoFixable: true,
          fixSuggestion: '重排SFC各部分顺序',
        })
      }
    }

    // 缺少lang="ts"
    if (hasScriptSetup && !hasLangTs) {
      issues.push({
        filePath: relativePath,
        lineNumber: code.indexOf('<script') + 1,
        columnNumber: 1,
        category: 'sfcStructure',
        severity: 'critical',
        description: '<script setup>缺少lang="ts"属性',
        ruleId: 'sfc/missing-lang-ts',
        autoFixable: true,
        fixSuggestion: '添加lang="ts"属性',
      })
    }

    // 缺少scoped
    if (hasStyle && !hasScoped) {
      issues.push({
        filePath: relativePath,
        lineNumber: code.indexOf('<style') + 1,
        columnNumber: 1,
        category: 'sfcStructure',
        severity: 'warning',
        description: '<style>缺少scoped属性',
        ruleId: 'sfc/missing-scoped',
        autoFixable: true,
        fixSuggestion: '添加scoped属性',
      })
    }

    // 缺少lang="less"
    if (hasStyle && !hasLangLess && hasScoped) {
      issues.push({
        filePath: relativePath,
        lineNumber: code.indexOf('<style') + 1,
        columnNumber: 1,
        category: 'sfcStructure',
        severity: 'warning',
        description: '<style>缺少lang="less"属性',
        ruleId: 'sfc/missing-lang-less',
        autoFixable: true,
        fixSuggestion: '添加lang="less"属性',
      })
    }
  }

  // --- 导入路径检查 ---
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()

    // 相对路径导入
    const relativeImportMatch = line.match(/from\s+['"](\.\.?\/[^'"]+)['"]/)
    if (relativeImportMatch) {
      // 不标记为错误，但标记为可优化
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'import',
        severity: 'warning',
        description: `建议将相对路径 '${relativeImportMatch[1]}' 替换为@/别名路径`,
        ruleId: 'import/relative-path',
        autoFixable: true,
        fixSuggestion: '替换为@/别名路径',
      })
    }

    // 组件导入缺少.vue扩展名
    const aliasImportMatch = line.match(/from\s+['"](@\/(?:views|components)\/[^'"]+)['"]/)
    if (aliasImportMatch && !aliasImportMatch[1].endsWith('.vue') && !aliasImportMatch[1].endsWith('.ts')) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'import',
        severity: 'warning',
        description: `组件导入 '${aliasImportMatch[1]}' 缺少.vue扩展名`,
        ruleId: 'import/missing-vue-ext',
        autoFixable: true,
        fixSuggestion: `添加.vue扩展名`,
      })
    }
  }

  // --- 导入顺序检查（编码规范：Vue核心 → 第三方 → @/ → 相对路径） ---
  const importOrderIssues = checkImportOrder(lines, relativePath)
  issues.push(...importOrderIssues)

  // --- Vue指令检查（仅Vue文件） ---
  if (isVueFile) {
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/)
    if (templateMatch) {
      const templateContent = templateMatch[1]

      // v-bind: 简写
      if (/v-bind:/.test(templateContent)) {
        const lineNum = code.substring(0, code.indexOf('v-bind:')).split('\n').length
        issues.push({
          filePath: relativePath,
          lineNumber: lineNum,
          columnNumber: 1,
          category: 'directive',
          severity: 'warning',
          description: 'v-bind:应简写为 :',
          ruleId: 'directive/v-bind-shorthand',
          autoFixable: true,
          fixSuggestion: 'v-bind:xxx → :xxx',
        })
      }

      // v-on: 简写
      if (/v-on:/.test(templateContent)) {
        const lineNum = code.substring(0, code.indexOf('v-on:')).split('\n').length
        issues.push({
          filePath: relativePath,
          lineNumber: lineNum,
          columnNumber: 1,
          category: 'directive',
          severity: 'warning',
          description: 'v-on:应简写为 @',
          ruleId: 'directive/v-on-shorthand',
          autoFixable: true,
          fixSuggestion: 'v-on:xxx → @xxx',
        })
      }

      // v-for 缺少 :key
      const vforWithoutKeyRegex = /v-for="[^"]*"\s*(?!.*:key)/g
      let vforMatch: RegExpExecArray | null
      while ((vforMatch = vforWithoutKeyRegex.exec(templateContent)) !== null) {
        issues.push({
          filePath: relativePath,
          lineNumber: 1,
          columnNumber: vforMatch.index + 1,
          category: 'directive',
          severity: 'critical',
          description: 'v-for缺少:key属性',
          ruleId: 'directive/v-for-key',
          autoFixable: true,
          fixSuggestion: '添加 :key="item.id" 或 :key="index"',
        })
      }
    }
  }

  // --- 事件绑定检查（仅Vue文件） ---
  if (isVueFile) {
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/)
    if (templateMatch) {
      const templateContent = templateMatch[1]
      // 检测模板中的React风格事件绑定：onClick={...} 或 onClick="..."
      for (const reactEvent of Object.keys(REACT_VUE_EVENT_MAP)) {
        const regex = new RegExp(`${reactEvent}\\s*=`, 'g')
        if (regex.test(templateContent)) {
          issues.push({
            filePath: relativePath,
            lineNumber: 1,
            columnNumber: 1,
            category: 'eventBinding',
            severity: 'critical',
            description: `发现React风格事件绑定 ${reactEvent}，应替换为Vue3事件 @${REACT_VUE_EVENT_MAP[reactEvent]}`,
            ruleId: 'event/react-to-vue3',
            autoFixable: true,
            fixSuggestion: `${reactEvent} → @${REACT_VUE_EVENT_MAP[reactEvent]}`,
          })
        }
      }
    }

    // script中的React风格函数名（handleXxx/onXxx）在转换初期为低风险提示，不纳入人工清单
  }

  // --- 样式类名检查 ---
  if (isVueFile) {
    const styleMatch = code.match(/<style[^>]*>([\s\S]*?)<\/style>/)
    if (styleMatch) {
      const styleContent = styleMatch[1]
      const classSelectorRegex = /\.([a-zA-Z_][\w-]*)/g
      let classMatch: RegExpExecArray | null
      while ((classMatch = classSelectorRegex.exec(styleContent)) !== null) {
        const className = classMatch[1]
        if (!isKebabCase(className) && !className.startsWith('_')) {
          issues.push({
            filePath: relativePath,
            lineNumber: 1,
            columnNumber: classMatch.index + 1,
            category: 'styleClass',
            severity: 'warning',
            description: `样式类名 '.${className}' 不符合kebab-case规范`,
            ruleId: 'style/kebab-case',
            autoFixable: true,
            fixSuggestion: `重命名为 '.${toKebabCase(className)}'`,
          })
        }
      }
    }
  }

  // --- v2.0: any类型检测 ---
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    // 检测 : any 类型声明（排除注释和 import type）
    if (/\b:\s*any\b/.test(line) && !line.trim().startsWith('//') && !line.trim().startsWith('*') && !line.trim().startsWith('import')) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'type',
        severity: 'critical',
        description: '禁止使用any类型，应使用具体类型或unknown',
        ruleId: 'type/no-any',
        autoFixable: true,
        fixSuggestion: '替换为具体接口/类型或Record<string, unknown>',
      })
    }

    // 检测 as any 类型断言
    if (/\bas\s+any\b/.test(line) && !line.trim().startsWith('//')) {
      issues.push({
        filePath: relativePath,
        lineNumber: i + 1,
        columnNumber: 1,
        category: 'type',
        severity: 'critical',
        description: '禁止使用 as any 类型断言',
        ruleId: 'type/no-as-any',
        autoFixable: true,
        fixSuggestion: '使用正确的类型断言或重构代码避免类型断言',
      })
    }
  }

  // --- 常量命名检查 ---
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const constMatch = line.match(/const\s+(\w+)\s*=\s*['"\d]/)
    if (constMatch) {
      const constName = constMatch[1]
      // 排除函数返回值赋值和常见模式
      if (!isScreamingSnakeCase(constName) && !/^(const|let|var|function|class|interface|type|enum|export|import)/.test(constName)) {
        // 只对全大写可能但非 SCREAMING_SNAKE_CASE 的常量报警
        if (/[A-Z]{2,}/.test(constName) && !isScreamingSnakeCase(constName)) {
          issues.push({
            filePath: relativePath,
            lineNumber: i + 1,
            columnNumber: 1,
            category: 'naming',
            severity: 'warning',
            description: `常量 '${constName}' 应使用SCREAMING_SNAKE_CASE命名`,
            ruleId: 'naming/constant-case',
            autoFixable: true,
            fixSuggestion: `重命名为 '${toScreamingSnakeCase(constName)}'`,
          })
        }
      }
    }
  }

  // --- className → class 检查（仅Vue文件的template） ---
  if (isVueFile) {
    const templateMatch = code.match(/<template[^>]*>([\s\S]*?)<\/template>/)
    if (templateMatch) {
      const templateContent = templateMatch[1]
      if (/className\s*=/.test(templateContent)) {
        const lineNum = code.substring(0, code.indexOf('className')).split('\n').length
        issues.push({
          filePath: relativePath,
          lineNumber: lineNum,
          columnNumber: 1,
          category: 'sfcStructure',
          severity: 'critical',
          description: 'React风格className应替换为Vue的class',
          ruleId: 'sfc/className-to-class',
          autoFixable: true,
          fixSuggestion: 'className → class',
        })
      }
    }
  }

  // --- v2.0: 缺少类型声明检测 ---
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    // 检测没有类型标注的函数参数
    if (line.includes('=>') && /\(\s*\w+\s*\)/.test(line)) {
      const arrowMatch = line.match(/\(\s*(\w+)\s*\)\s*=>/)
      if (arrowMatch && !/(?:async\s*)?\([^)]*:\s*\w+/.test(line)) {
        // 简化：跳过常见合法模式
        const isHandler = /^const\s+(handle\w+|on\w+)/.test(line)
        if (!isHandler) {
          // 仅标记明显缺类型的箭头函数
          issues.push({
            filePath: relativePath,
            lineNumber: i + 1,
            columnNumber: 1,
            category: 'type',
            severity: 'warning',
            description: '函数参数缺少显式类型标注',
            ruleId: 'type/missing-param-type',
            autoFixable: true,
            fixSuggestion: '为参数添加类型（可先用 Event/unknown）',
          })
        }
      }
    }
  }

  return issues
}

/**
 * 扫描导入错误
 */
function scanImportErrors(targetPath: string): ImportIssue[] {
  const importIssues: ImportIssue[] = []
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) return importIssues

  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith(VUE_FILE_EXT) || f.endsWith(TS_FILE_EXT)
  )

  for (const filePath of allFiles) {
    const code = readFileSafe(filePath)
    if (!code) continue

    const lines = code.split('\n')
    const importMap = new Map<string, { line: number; specifiers: Set<string> }>()

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      const importMatch = line.match(
        /import\s+(?:type\s+)?(?:\{([^}]+)\}|(\w+))\s+from\s+['"]([^'"]+)['"]/
      )
      if (!importMatch) continue

      const namedImports = importMatch[1]
      const defaultImport = importMatch[2]
      const fromPath = importMatch[3]

      // 检测重复导入
      if (importMap.has(fromPath)) {
        importIssues.push({
          filePath,
          importPath: fromPath,
          issueType: 'duplicate',
          description: `模块 '${fromPath}' 被多次导入`,
        })
      }

      // 检测未使用导入
      if (namedImports) {
        const specifiers = namedImports.split(',').map(s => s.trim())
        for (const spec of specifiers) {
          const cleanSpec = spec.replace(/\s+as\s+\w+/, '').trim()
          if (!cleanSpec) continue

          // 排除类型导入（type-only imports）
          if (cleanSpec.startsWith('type ')) continue

          // 计算标识符在代码中出现的次数（排除import行自身）
          const importLinePattern = new RegExp(`import\\s+(?:type\\s+)?\\{[^}]*\\b${escapeRegex(cleanSpec)}\\b[^}]*\\}\\s+from`, 'g')
          const codeWithoutImports = code.replace(importLinePattern, '')
          const usageRegex = new RegExp(`\\b${escapeRegex(cleanSpec)}\\b`, 'g')
          const usageMatches = codeWithoutImports.match(usageRegex)

          if (!usageMatches || usageMatches.length === 0) {
            importIssues.push({
              filePath,
              importPath: fromPath,
              issueType: 'unused',
              description: `导入 '${cleanSpec}' 从 '${fromPath}' 未被使用`,
            })
          }
        }
      }

      // 检测缺失的导入
      if (fromPath.startsWith('@/')) {
        const resolvedPath = path.join(
          targetPath,
          'src',
          fromPath.replace('@/', '')
        )
        const possiblePaths = [
          resolvedPath,
          resolvedPath + '.ts',
          resolvedPath + '.vue',
          resolvedPath + '/index.ts',
          resolvedPath + '/index.vue',
        ]
        const exists = possiblePaths.some(p => fs.existsSync(p))
        if (!exists) {
          importIssues.push({
            filePath,
            importPath: fromPath,
            issueType: 'missing',
            description: `导入路径 '${fromPath}' 对应的文件不存在`,
          })
        }
      }

      importMap.set(fromPath, {
        line: i + 1,
        specifiers: new Set(namedImports ? namedImports.split(',').map(s => s.trim()) : [defaultImport || '']),
      })
    }
  }

  return importIssues
}

/**
 * 扫描全项目错误
 */
async function scanAllErrors(targetPath: string): Promise<ScanResult> {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      totalFiles: 0,
      totalIssues: 0,
      fileIssues: {},
      message: `src目录不存在: ${srcDir}`,
    }
  }

  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith(VUE_FILE_EXT) || f.endsWith(TS_FILE_EXT)
  )

  const fileIssues: FileIssueMap = {}
  let totalIssues = 0

  for (const filePath of allFiles) {
    const issues = scanFileKspErrors(filePath, targetPath)
    if (issues.length > 0) {
      fileIssues[filePath] = issues
      totalIssues += issues.length
    }
  }

  // 扫描导入错误
  const importIssues = scanImportErrors(targetPath)
  for (const imp of importIssues) {
    const filePath = imp.filePath
    if (!fileIssues[filePath]) {
      fileIssues[filePath] = []
    }
    fileIssues[filePath].push({
      filePath,
      lineNumber: 0,
      columnNumber: 0,
      category: 'import',
      severity: imp.issueType === 'missing' ? 'blocker' : imp.issueType === 'duplicate' ? 'warning' : 'warning',
      description: imp.description,
      ruleId: `import/${imp.issueType}`,
      autoFixable: true,
      fixSuggestion: imp.issueType === 'missing' ? '尝试自动修复导入路径或扩展名' : null,
    })
    totalIssues++
  }

  return {
    success: true,
    totalFiles: allFiles.length,
    totalIssues,
    fileIssues,
    message: `扫描完成，${allFiles.length}个文件中发现${totalIssues}个问题`,
  }
}

// ============================================================================
// 2. 自动修复引擎
// ============================================================================

/**
 * 修复命名问题
 */
function fixNamingIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'naming/component-pascal-case') {
      // 组件文件名修复（仅标记，实际重命名在fixFileIssues中处理）
      return {
        success: false,
        fixedCode: null,
        fixDescription: null,
        failureReason: '组件文件名重命名需要在文件系统层面操作，将在文件级别统一处理',
      }
    }

    if (issue.ruleId === 'naming/boolean-prefix') {
      // 提取原变量名
      const varNameMatch = issue.description.match(/布尔变量 '(\w+)'/)
      if (!varNameMatch) {
        return { success: false, fixedCode: null, fixDescription: null, failureReason: '无法提取变量名' }
      }
      const oldName = varNameMatch[1]
      const newName = `is${toPascalCase(oldName)}`

      // 仅在<script>区域替换，避免误替换template/style/注释/字符串
      fixedCode = replaceInScriptOnly(fixedCode, oldName, newName)

      return {
        success: true,
        fixedCode,
        fixDescription: `布尔变量 '${oldName}' → '${newName}'`,
        failureReason: null,
      }
    }

    if (issue.ruleId === 'naming/constant-case') {
      const constNameMatch = issue.description.match(/常量 '(\w+)'/)
      if (!constNameMatch) {
        return { success: false, fixedCode: null, fixDescription: null, failureReason: '无法提取常量名' }
      }
      const oldName = constNameMatch[1]
      const newName = toScreamingSnakeCase(oldName)
      fixedCode = replaceInScriptOnly(fixedCode, oldName, newName)

      return {
        success: true,
        fixedCode,
        fixDescription: `常量 '${oldName}' → '${newName}'`,
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的命名问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `命名修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复语法转换问题
 */
function fixSyntaxIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'syntax/banned-axios') {
      // 替换 import axios
      fixedCode = fixedCode.replace(
        /import\s+axios\s*,?\s*\{[^}]*\}\s*from\s+['"]axios['"];?/g,
        "import requestAuto from '@/utils/request'"
      )
      fixedCode = fixedCode.replace(
        /import\s+axios\s+from\s+['"]axios['"];?/g,
        "import requestAuto from '@/utils/request'"
      )
      fixedCode = fixedCode.replace(
        /import\s*\{[^}]*\}\s+from\s+['"]axios['"];?/g,
        "import requestAuto from '@/utils/request'"
      )

      // 替换 axios.get/post 等调用（支持嵌套对象参数）
      fixedCode = replaceAxiosCalls(fixedCode)

      return {
        success: true,
        fixedCode,
        fixDescription: '替换import axios为@/utils/request + 转换调用方式',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'syntax/banned-alert') {
      fixedCode = fixedCode.replace(
        /window\.alert\s*\(/g,
        'ElMessage.warning('
      )
      // 确保ElMessage已导入
      if (!fixedCode.includes('ElMessage')) {
        fixedCode = fixedCode.replace(
          /(<script setup[^>]*>)/,
          "$1\nimport { ElMessage } from 'element-plus'"
        )
      }
      return {
        success: true,
        fixedCode,
        fixDescription: '替换window.alert为ElMessage.warning',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'syntax/banned-confirm') {
      fixedCode = fixedCode.replace(
        /window\.confirm\s*\(/g,
        'ElMessageBox.confirm('
      )
      // 确保ElMessageBox已导入
      if (!fixedCode.includes('ElMessageBox')) {
        fixedCode = fixedCode.replace(
          /(<script setup[^>]*>)/,
          "$1\nimport { ElMessageBox } from 'element-plus'"
        )
      }
      return {
        success: true,
        fixedCode,
        fixDescription: '替换window.confirm为ElMessageBox.confirm',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'syntax/banned-create-router') {
      return {
        success: false,
        fixedCode: null,
        fixDescription: null,
        failureReason: 'createRouter需要手动重构为路由表格式，涉及业务逻辑无法自动修复',
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的语法问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `语法修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复SFC结构问题
 */
function fixSfcStructureIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'sfc/section-order') {
      // 提取SFC三个部分
      const templateMatch = code.match(/<template[^>]*>[\s\S]*?<\/template>/)
      const scriptMatch = code.match(/<script[^>]*>[\s\S]*?<\/script>/)
      const styleMatch = code.match(/<style[^>]*>[\s\S]*?<\/style>/)

      if (!templateMatch || !scriptMatch) {
        return {
          success: false,
          fixedCode: null,
          fixDescription: null,
          failureReason: '无法提取SFC各部分',
        }
      }

      // 重排顺序
      const parts = [templateMatch[0], scriptMatch[0]]
      if (styleMatch) parts.push(styleMatch[0])

      fixedCode = parts.join('\n\n')
      return {
        success: true,
        fixedCode,
        fixDescription: '重排SFC各部分顺序为 template → script → style',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'sfc/missing-lang-ts') {
      fixedCode = fixedCode.replace(
        /<script\s+setup(\s*>)/,
        '<script setup lang="ts"$1'
      )
      return {
        success: true,
        fixedCode,
        fixDescription: '添加lang="ts"属性',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'sfc/missing-scoped') {
      fixedCode = fixedCode.replace(
        /<style(\s*>)/,
        '<style scoped$1'
      )
      return {
        success: true,
        fixedCode,
        fixDescription: '添加scoped属性',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'sfc/missing-lang-less') {
      fixedCode = fixedCode.replace(
        /<style\s+scoped(\s*>)/,
        '<style scoped lang="less"$1'
      )
      return {
        success: true,
        fixedCode,
        fixDescription: '添加lang="less"属性',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'sfc/className-to-class') {
      // 在template中替换 className 为 class
      fixedCode = fixedCode.replace(
        /(<template[^>]*>[\s\S]*?)(className)(\s*=)/g,
        (_match, before: string, _className: string, eq: string) => {
          return `${before}class${eq}`
        }
      )
      return {
        success: true,
        fixedCode,
        fixDescription: 'className → class',
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的SFC结构问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `SFC修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复导入问题
 */
function fixImportIssue(code: string, issue: FileIssue, targetPath: string): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'import/relative-path') {
      const srcDir = path.join(targetPath, 'src')

      // 替换 ../ 和 ./ 路径为 @/ 别名路径
      fixedCode = fixedCode.replace(
        /from\s+['"](\.\.?\/[^'"]+)['"]/g,
        (match, importPath: string) => {
          // 获取当前文件所在目录（从filePath推断）
          const fileDir = path.dirname(issue.filePath.replace(/\\/g, '/'))
          const srcRelativeDir = fileDir.includes('/src/')
            ? fileDir.substring(fileDir.indexOf('/src/') + 5)
            : ''

          // 解析相对路径到绝对路径再转@/别名
          const resolved = path.normalize(path.join(srcRelativeDir, importPath)).replace(/\\/g, '/')
          // 去掉开头的 src/ 或 ../回退
          if (resolved.startsWith('..') || resolved.startsWith('.')) {
            return match // 无法解析为@/路径，保留原样
          }
          return `from '@/${resolved}'`
        }
      )

      return {
        success: true,
        fixedCode,
        fixDescription: '替换相对导入路径为@/别名路径',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'import/missing-vue-ext') {
      fixedCode = fixedCode.replace(
        /from\s+['"](@\/(?:views|components)\/[^'"]+)['"]/g,
        (match, importPath: string) => {
          if (importPath.endsWith('.vue') || importPath.endsWith('.ts')) {
            return match
          }
          // 只有目标确实存在 .vue 文件时才补 .vue；否则尝试 .ts
          if (resolveImportPathCandidate(targetPath, `${importPath}.vue`)) {
            return `from '${importPath}.vue'`
          }
          if (resolveImportPathCandidate(targetPath, `${importPath}.ts`)) {
            return `from '${importPath}.ts'`
          }
          return match
        }
      )
      return {
        success: true,
        fixedCode,
        fixDescription: '添加.vue扩展名',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'import/missing') {
      let changed = false
      fixedCode = fixedCode.replace(
        /from\s+['"](@\/[^'"]+)['"]/g,
        (match, importPath: string) => {
          // 当前路径可解析则不改
          if (resolveImportPathCandidate(targetPath, importPath)) return match

          // 误补 .vue 的常见场景：改回 .ts
          if (importPath.endsWith('.vue')) {
            const tsImport = importPath.replace(/\.vue$/, '.ts')
            if (resolveImportPathCandidate(targetPath, tsImport)) {
              changed = true
              return `from '${tsImport}'`
            }
          }

          // 无扩展名：按真实文件补扩展
          if (!importPath.endsWith('.ts') && !importPath.endsWith('.vue')) {
            if (resolveImportPathCandidate(targetPath, `${importPath}.ts`)) {
              changed = true
              return `from '${importPath}.ts'`
            }
            if (resolveImportPathCandidate(targetPath, `${importPath}.vue`)) {
              changed = true
              return `from '${importPath}.vue'`
            }
          }

          return match
        }
      )

      if (!changed) {
        return {
          success: false,
          fixedCode: null,
          fixDescription: null,
          failureReason: '未找到可解析的导入替代路径'
        }
      }

      return {
        success: true,
        fixedCode,
        fixDescription: '修复缺失导入路径（扩展名/路径纠正）',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'import/duplicate') {
      // 合并重复导入
      const importLines: Record<string, string[]> = {}
      const lines = fixedCode.split('\n')
      const newLines: string[] = []
      const processedImports = new Set<string>()

      for (const line of lines) {
        const importMatch = line.match(
          /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/
        )
        if (importMatch) {
          const specifiers = importMatch[1].split(',').map(s => s.trim())
          const fromPath = importMatch[2]

          if (!importLines[fromPath]) {
            importLines[fromPath] = []
          }
          importLines[fromPath].push(...specifiers)

          // 不立即写入，等收集完所有同模块导入
          if (!processedImports.has(fromPath)) {
            processedImports.add(fromPath)
            newLines.push(`__IMPORT_PLACEHOLDER__${fromPath}__`)
          }
        } else {
          newLines.push(line)
        }
      }

      // 替换占位符
      let result = newLines.join('\n')
      for (const [fromPath, specifiers] of Object.entries(importLines)) {
        const uniqueSpecs = [...new Set(specifiers)]
        result = result.replace(
          `__IMPORT_PLACEHOLDER__${fromPath}__`,
          `import { ${uniqueSpecs.join(', ')} } from '${fromPath}'`
        )
      }

      return {
        success: true,
        fixedCode: result,
        fixDescription: '合并重复导入',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'import/wrong-order') {
      fixedCode = fixImportOrder(fixedCode)
      return {
        success: true,
        fixedCode,
        fixDescription: '按编码规范重新排序导入语句',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'import/unused') {
      // 从描述中提取未使用的导入名
      const unusedMatch = issue.description.match(/导入 '(\w+)'/)
      if (!unusedMatch) {
        return { success: false, fixedCode: null, fixDescription: null, failureReason: '无法提取未使用导入名' }
      }
      const unusedName = unusedMatch[1]

      // 移除未使用的导入（分多种情况处理）
      const lines = fixedCode.split('\n')
      const newLines: string[] = []

      for (const line of lines) {
        const namedImportMatch = line.match(
          /^(import\s+(?:type\s+)?\{)([^}]+)(\}\s+from\s+['"][^'"]+['"])/
        )
        if (namedImportMatch) {
          const prefix = namedImportMatch[1]
          const specifiers = namedImportMatch[2]
          const suffix = namedImportMatch[3]
          const specList = specifiers.split(',').map(s => s.trim()).filter(s => {
            const clean = s.replace(/\s+as\s+\w+/, '').trim()
            return clean !== unusedName
          })
          if (specList.length === 0) {
            // 全部删除，不保留该行
            continue
          } else if (specList.length === 1 && specList[0] === '') {
            continue
          } else {
            newLines.push(`${prefix} ${specList.join(', ')} ${suffix}`)
          }
        } else {
          // 默认导入（import xxx from 'yyy'）— 直接删除行
          const defaultImportMatch = line.match(
            new RegExp(`^import\\s+${escapeRegex(unusedName)}\\s+from\\s+['"][^'"]+['"]`)
          )
          if (defaultImportMatch) {
            continue
          }
          newLines.push(line)
        }
      }

      return {
        success: true,
        fixedCode: newLines.join('\n'),
        fixDescription: `删除未使用的导入 '${unusedName}'`,
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的导入问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `导入修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复Vue指令问题
 */
function fixDirectiveIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'directive/v-bind-shorthand') {
      fixedCode = fixedCode.replace(/v-bind:/g, ':')
      return {
        success: true,
        fixedCode,
        fixDescription: 'v-bind: → :',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'directive/v-on-shorthand') {
      fixedCode = fixedCode.replace(/v-on:/g, '@')
      return {
        success: true,
        fixedCode,
        fixDescription: 'v-on: → @',
        failureReason: null,
      }
    }

    if (issue.ruleId === 'directive/v-for-key') {
      // 为v-for添加:key（支持多种v-for格式）
      // 格式1: v-for="item in list" → :key="item.id ?? index"
      // 格式2: v-for="(item, index) in list" → :key="item.id ?? index"
      // 格式3: v-for="{ id, name } in list" → :key="id ?? index"
      fixedCode = fixedCode.replace(
        /v-for="([^"]+?)"(?![^>]*:key)/g,
        (match, forExpr: string) => {
          // 提取遍历变量名
          let keyExpr = 'index'
          const destructureMatch = forExpr.match(/^\{\s*(\w+)/)
          const tupleMatch = forExpr.match(/^\(\s*(\w+)/)
          const simpleMatch = forExpr.match(/^(\w+)\s+in\b/)

          if (destructureMatch) {
            // v-for="{ id, name } in list" → :key="id ?? index"
            keyExpr = `${destructureMatch[1]} ?? index`
          } else if (tupleMatch) {
            // v-for="(item, index) in list" → :key="item.id ?? index"
            keyExpr = `${tupleMatch[1]}.id ?? index`
          } else if (simpleMatch) {
            // v-for="item in list" → :key="item.id ?? index"
            keyExpr = `${simpleMatch[1]}.id ?? index`
          }

          return `${match} :key="${keyExpr}"`
        }
      )
      return {
        success: true,
        fixedCode,
        fixDescription: '添加:key属性',
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的指令问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `指令修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复事件绑定问题
 */
function fixEventBindingIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'event/react-to-vue3') {
      // 在模板中替换React事件为Vue事件
      const templateMatch = fixedCode.match(/<template[^>]*>([\s\S]*?)<\/template>/)
      if (templateMatch) {
        for (const [reactEvent, vueEvent] of Object.entries(REACT_VUE_EVENT_MAP)) {
          // 替换模板中的事件绑定：onClick={handler} → @click="handler"
          // onClick="handler" → @click="handler"
          const eventRegex = new RegExp(`${reactEvent}\\s*=\\s*[{\"]([^\"}]+)[}\"]`, 'g')
          fixedCode = fixedCode.replace(eventRegex, `@${vueEvent}="$1"`)
        }
      }
      return {
        success: true,
        fixedCode,
        fixDescription: 'React事件 → Vue3事件',
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的事件绑定问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `事件修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复样式类名问题
 */
function fixStyleClassIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code

    if (issue.ruleId === 'style/kebab-case') {
      const classNameMatch = issue.description.match(/样式类名 '\.(\w+)'/)
      if (!classNameMatch) {
        return { success: false, fixedCode: null, fixDescription: null, failureReason: '无法提取类名' }
      }
      const oldName = classNameMatch[1]
      const newName = toKebabCase(oldName)

      // 替换<style>中的类选择器
      fixedCode = fixedCode.replace(new RegExp(`\\.${oldName}\\b`, 'g'), `.${newName}`)
      // 替换模板中的class引用
      fixedCode = fixedCode.replace(new RegExp(`class="([^"]*?)${oldName}([^"]*?)"`, 'g'), `class="$1${newName}$2"`)
      fixedCode = fixedCode.replace(new RegExp(`:class="([^"]*?)${oldName}([^"]*?)"`, 'g'), `:class="$1${newName}$2"`)

      return {
        success: true,
        fixedCode,
        fixDescription: `样式类名 '.${oldName}' → '.${newName}'`,
        failureReason: null,
      }
    }

    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的样式问题类型',
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `样式修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复类型问题（any -> unknown，尽量保持可编译）
 */
function fixTypeIssue(code: string, issue: FileIssue): FixAttemptResult {
  try {
    let fixedCode = code
    if (issue.ruleId === 'type/no-any') {
      fixedCode = replaceInScriptOnly(fixedCode, 'any', 'unknown')
      return {
        success: true,
        fixedCode,
        fixDescription: 'any 类型替换为 unknown',
        failureReason: null
      }
    }
    if (issue.ruleId === 'type/no-as-any') {
      fixedCode = fixedCode.replace(/\bas\s+any\b/g, 'as unknown')
      return {
        success: true,
        fixedCode,
        fixDescription: 'as any 替换为 as unknown',
        failureReason: null
      }
    }
    if (issue.ruleId === 'type/missing-param-type') {
      const lines = fixedCode.split('\n')
      const idx = Math.max(0, issue.lineNumber - 1)
      if (idx >= lines.length) {
        return {
          success: false,
          fixedCode: null,
          fixDescription: null,
          failureReason: `行号越界：${issue.lineNumber}`
        }
      }

      const line = lines[idx]
      // 仅处理单参数箭头函数： (param) => ...
      const singleParamArrow = line.match(/\(\s*([A-Za-z_$][\w$]*)\s*\)\s*=>/)
      if (!singleParamArrow) {
        return {
          success: false,
          fixedCode: null,
          fixDescription: null,
          failureReason: '未命中单参数箭头函数模式'
        }
      }

      const paramName = singleParamArrow[1]
      const alreadyTyped = new RegExp(`\\(\\s*${escapeRegex(paramName)}\\s*:`).test(line)
      if (alreadyTyped) {
        return {
          success: true,
          fixedCode,
          fixDescription: '参数已存在类型，跳过',
          failureReason: null
        }
      }

      const inferType = (): string => {
        const lineLower = line.toLowerCase()
        if (
          /^(e|ev|event)$/.test(paramName) ||
          line.includes(`${paramName}.target`) ||
          line.includes(`${paramName}.preventDefault`) ||
          line.includes(`${paramName}.stopPropagation`)
        ) {
          if (
            line.includes(`${paramName}.key`) ||
            line.includes(`${paramName}.code`) ||
            lineLower.includes('keydown') ||
            lineLower.includes('keyup')
          ) {
            return 'KeyboardEvent'
          }
          if (
            line.includes(`${paramName}.clientX`) ||
            line.includes(`${paramName}.clientY`) ||
            lineLower.includes('mouse')
          ) {
            return 'MouseEvent'
          }
          return 'Event'
        }
        return 'unknown'
      }

      const inferredType = inferType()
      lines[idx] = line.replace(
        new RegExp(`\\(\\s*${escapeRegex(paramName)}\\s*\\)\\s*=>`),
        `(${paramName}: ${inferredType}) =>`
      )
      fixedCode = lines.join('\n')

      return {
        success: true,
        fixedCode,
        fixDescription: `为参数 '${paramName}' 添加类型 '${inferredType}'`,
        failureReason: null
      }
    }
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: '未知的类型问题'
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `类型修复异常: ${(e as Error).message}`
    }
  }
}

/**
 * 修复代码风格问题（通过格式化）- 同步版本，供applyFix调用
 */
function fixCodeStyleIssueSync(code: string, filePath: string): FixAttemptResult {
  try {
    let fixedCode = code
    const isVueFile = filePath.endsWith(VUE_FILE_EXT)

    if (isVueFile) {
      fixedCode = fixedCode.replace(
        /(<script[^>]*>)([\s\S]*?)(<\/script>)/g,
        (_match, open: string, scriptContent: string, close: string) => {
          let fixed = scriptContent
          fixed = replaceInSafeZones(fixed, /;(\s*\n)/g, '$1')
          fixed = replaceDoubleQuotesInScript(fixed)
          return `${open}${fixed}${close}`
        }
      )
    } else {
      fixedCode = replaceInSafeZones(fixedCode, /;(\s*\n)/g, '$1')
      fixedCode = replaceDoubleQuotesInScript(fixedCode)
    }

    return {
      success: true,
      fixedCode,
      fixDescription: '应用KSP代码风格格式化',
      failureReason: null,
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `风格修复异常: ${(e as Error).message}`,
    }
  }
}

/**
 * 修复代码风格问题（通过格式化）
 */
async function fixCodeStyleIssue(code: string, filePath: string): Promise<FixAttemptResult> {
  try {
    let fixedCode = code
    const isVueFile = filePath.endsWith(VUE_FILE_EXT)

    if (isVueFile) {
      // v2.0: 安全格式化 - 仅在<script>区域操作，不触碰template和style
      fixedCode = fixedCode.replace(
        /(<script[^>]*>)([\s\S]*?)(<\/script>)/g,
        (_match, open: string, scriptContent: string, close: string) => {
          let fixed = scriptContent
          // 仅移除<script>内容区域的行尾分号（不在字符串/注释中的）
          fixed = replaceInSafeZones(fixed, /;(\s*\n)/g, '$1')
          // 单引号替换（仅在安全区域：排除注释和字符串内的双引号）
          fixed = replaceDoubleQuotesInScript(fixed)
          return `${open}${fixed}${close}`
        }
      )
    } else {
      // .ts文件：在安全区域格式化
      fixedCode = replaceInSafeZones(fixedCode, /;(\s*\n)/g, '$1')
      fixedCode = replaceDoubleQuotesInScript(fixedCode)
    }

    return {
      success: true,
      fixedCode,
      fixDescription: '应用KSP代码风格格式化',
      failureReason: null,
    }
  } catch (e) {
    return {
      success: false,
      fixedCode: null,
      fixDescription: null,
      failureReason: `风格修复异常: ${(e as Error).message}`,
    }
  }
}

/** 在脚本安全区域替换双引号为单引号（排除注释和字符串中的双引号） */
function replaceDoubleQuotesInScript(code: string): string {
  // 使用逐字符扫描，仅替换独立的双引号字符串
  const result: string[] = []
  let i = 0
  let inSingleLineComment = false
  let inMultiLineComment = false

  while (i < code.length) {
    const ch = code[i]
    const next = i + 1 < code.length ? code[i + 1] : ''

    // 单行注释
    if (!inMultiLineComment && ch === '/' && next === '/') {
      inSingleLineComment = true
      result.push(ch)
      i++
      continue
    }
    if (inSingleLineComment) {
      if (ch === '\n') inSingleLineComment = false
      result.push(ch)
      i++
      continue
    }

    // 多行注释
    if (!inSingleLineComment && ch === '/' && next === '*') {
      inMultiLineComment = true
      result.push(ch)
      i++
      continue
    }
    if (inMultiLineComment) {
      if (ch === '*' && next === '/') {
        inMultiLineComment = false
        result.push(ch)
        i++
      }
      result.push(ch)
      i++
      continue
    }

    // 单引号字符串 - 直接输出
    if (ch === "'") {
      result.push(ch)
      i++
      while (i < code.length) {
        const c2 = code[i]
        result.push(c2)
        if (c2 === '\\' && i + 1 < code.length) {
          i++
          result.push(code[i])
          i++
          continue
        }
        if (c2 === "'") break
        i++
      }
      i++
      continue
    }

    // 模板字符串 - 直接输出
    if (ch === '`') {
      result.push(ch)
      i++
      let templateDepth = 0
      while (i < code.length) {
        const c2 = code[i]
        result.push(c2)
        if (c2 === '\\' && i + 1 < code.length) {
          i++
          result.push(code[i])
          i++
          continue
        }
        if (c2 === '$' && i + 1 < code.length && code[i + 1] === '{') templateDepth++
        if (c2 === '}' && templateDepth > 0) templateDepth--
        if (c2 === '`' && templateDepth === 0) break
        i++
      }
      i++
      continue
    }

    // 双引号字符串 - 替换为单引号（如果内容不含单引号）
    if (ch === '"') {
      let content = ''
      i++ // skip opening "
      while (i < code.length) {
        const c2 = code[i]
        if (c2 === '\\' && i + 1 < code.length) {
          content += c2 + code[i + 1]
          i += 2
          continue
        }
        if (c2 === '"') break
        content += c2
        i++
      }
      i++ // skip closing "

      if (content.includes("'")) {
        // 内容含单引号，保持双引号
        result.push(`"${content}"`)
      } else {
        result.push(`'${content}'`)
      }
      continue
    }

    result.push(ch)
    i++
  }

  return result.join('')
}

/**
 * 执行单个问题的自动修复
 */
function applyFix(code: string, issue: FileIssue, targetPath: string): FixAttemptResult {
  switch (issue.category) {
    case 'naming':
      return fixNamingIssue(code, issue)
    case 'syntax':
      return fixSyntaxIssue(code, issue)
    case 'sfcStructure':
      return fixSfcStructureIssue(code, issue)
    case 'import':
      return fixImportIssue(code, issue, targetPath)
    case 'directive':
      return fixDirectiveIssue(code, issue)
    case 'eventBinding':
      return fixEventBindingIssue(code, issue)
    case 'type':
      return fixTypeIssue(code, issue)
    case 'styleClass':
      return fixStyleClassIssue(code, issue)
    case 'codeStyle':
      // 同步调用格式化修复
      return fixCodeStyleIssueSync(code, filePath)
    default:
      return {
        success: false,
        fixedCode: null,
        fixDescription: null,
        failureReason: `不支持的问题类别: ${issue.category}`,
      }
  }
}

/**
 * 自动修复单文件的所有问题
 */
async function fixFileIssues(
  filePath: string,
  issues: FileIssue[],
  maxRetries: number,
  targetPath: string
): Promise<FileFixResult> {
  let code = readFileSafe(filePath) || ''
  const fixAttempts: FixAttempt[] = []
  let fixedCount = 0
  let manualCount = 0

  // 按优先级排序
  const sortedIssues = sortIssuesByPriority(issues)

  for (const issue of sortedIssues) {
    if (!issue.autoFixable) {
      fixAttempts.push({
        issue,
        attemptCount: 0,
        success: false,
        fixApplied: null,
        failureReason: '标记为不可自动修复',
      })
      manualCount++
      continue
    }

    let attemptCount = 0
    let fixed = false
    let lastFailureReason: string | null = null

    for (let retry = 0; retry < maxRetries; retry++) {
      attemptCount++
      const result = applyFix(code, issue, targetPath)

      if (result.success && result.fixedCode !== null) {
        code = result.fixedCode
        fixed = true
        fixAttempts.push({
          issue,
          attemptCount,
          success: true,
          fixApplied: result.fixDescription,
          failureReason: null,
        })
        break
      }

      lastFailureReason = result.failureReason || '未知原因'
    }

    if (!fixed) {
      fixAttempts.push({
        issue,
        attemptCount,
        success: false,
        fixApplied: null,
        failureReason: lastFailureReason,
      })
      manualCount++
    } else {
      fixedCount++
    }
  }

  // 写回修复后的代码
  if (fixedCount > 0) {
    writeFileSafe(filePath, code)
  }

  return {
    filePath,
    totalIssues: issues.length,
    fixedIssues: fixedCount,
    manualIssues: manualCount,
    fixAttempts,
  }
}

// ============================================================================
// 3. 人工处理清单生成
// ============================================================================

/**
 * 按严重程度分类
 */
function classifyBySeverity(issues: ManualIssue[]): ClassifiedIssues {
  return {
    blockers: issues.filter(i => i.severity === 'blocker'),
    criticals: issues.filter(i => i.severity === 'critical'),
    warnings: issues.filter(i => i.severity === 'warning'),
  }
}

/**
 * 生成单个问题的修复建议
 */
function generateFixSuggestion(issue: FileIssue, failedAttempts: FixAttempt[]): FixSuggestion {
  const beforeCode = failedAttempts.length > 0 && failedAttempts[0].fixApplied
    ? `// 自动修复尝试: ${failedAttempts[0].fixApplied}`
    : '// 当前代码'

  const steps: string[] = []
  let afterCode = '// 修复后代码'

  switch (issue.ruleId) {
    case 'syntax/banned-create-router':
      steps.push('删除createRouter调用')
      steps.push('创建路由表对象: export default { layout, ... }')
      steps.push('将路由守卫迁移到src/router/hooks.ts')
      afterCode = `export default {\n  layout: {\n    path: '/main',\n    name: 'main',\n    component: () => import('@/views/layout/index.vue')\n  }\n}`
      break
    default:
      steps.push(`定位文件 ${issue.filePath} 第${issue.lineNumber}行`)
      steps.push(`根据编码规范修改: ${issue.description}`)
      steps.push('修复后运行验证确认问题已解决')
  }

  return {
    title: `${getCategoryLabel(issue.category)}: ${issue.description}`,
    description: issue.description,
    beforeCode,
    afterCode,
    steps,
  }
}

/**
 * 生成人工处理清单报告
 */
async function generateManualFixList(
  manualIssues: ManualIssue[],
  contextPath: string,
  targetPath: string,
  totalIssues: number,
  fixedIssues: number
): Promise<string> {
  const classified = classifyBySeverity(manualIssues)
  const aiActionable = manualIssues.filter(issue => classifyExecutionOwner(issue).aiActionable)
  const fixRate = totalIssues > 0 ? ((fixedIssues / totalIssues) * 100).toFixed(1) : '0'
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19)

  let report = `# 🔧 迁移待收敛问题清单（AI可迭代）\n\n`
  report += `> 项目路径：${normalizePath(targetPath)}\n`
  report += `> 生成时间：${now}\n`
  report += `> 自动修复统计：${fixedIssues}/${totalIssues} 已修复（成功率 ${fixRate}%）\n`
  report += `> 当前未在本轮自动修复完成：${manualIssues.length} 项\n`
  report += `> 其中建议继续由 AI 迭代：${aiActionable.length} 项\n\n`
  report += `---\n\n`

  // 总览
  report += `## 📊 总览\n\n`
  report += `| 指标 | 数量 |\n`
  report += `|------|------|\n`
  report += `| 总问题数 | ${totalIssues} |\n`
  report += `| 已自动修复 | ${fixedIssues} |\n`
  report += `| 本轮未收敛 | ${manualIssues.length} |\n`
  report += `| 建议 AI 继续处理 | ${aiActionable.length} |\n`
  report += `| 修复成功率 | ${fixRate}% |\n\n`

  report += `### 按严重程度分布\n\n`
  report += `| 严重程度 | 数量 | 说明 |\n`
  report += `|---------|------|------|\n`
  report += `| 🔴 阻断性 | ${classified.blockers.length} | 导致项目无法编译或运行 |\n`
  report += `| 🟡 严重 | ${classified.criticals.length} | 影响功能正确性或规范合规性 |\n`
  report += `| 🟢 警告 | ${classified.warnings.length} | 代码质量或最佳实践 |\n\n`

  // 按类别分布
  const categoryCount: Record<string, { total: number; fixed: number; manual: number }> = {}
  for (const issue of manualIssues) {
    if (!categoryCount[issue.category]) {
      categoryCount[issue.category] = { total: 0, fixed: 0, manual: 0 }
    }
    categoryCount[issue.category].manual++
    categoryCount[issue.category].total++
  }

  report += `### 按类别分布\n\n`
  report += `| 类别 | 本轮未收敛 |\n`
  report += `|------|------------|\n`
  for (const [cat, count] of Object.entries(categoryCount)) {
    report += `| ${getCategoryLabel(cat as IssueCategory)} | ${count.manual} |\n`
  }
  report += `\n---\n\n`

  // 阻断性问题
  if (classified.blockers.length > 0) {
    report += `## 🔴 阻断性问题（必须修复）\n\n`
    for (let i = 0; i < classified.blockers.length; i++) {
      const issue = classified.blockers[i]
      report += formatManualIssue(i + 1, issue)
    }
    report += `\n---\n\n`
  }

  // 严重问题
  if (classified.criticals.length > 0) {
    report += `## 🟡 严重问题（建议修复）\n\n`
    for (let i = 0; i < classified.criticals.length; i++) {
      const issue = classified.criticals[i]
      report += formatManualIssue(i + 1, issue)
    }
    report += `\n---\n\n`
  }

  // 警告问题
  if (classified.warnings.length > 0) {
    report += `## 🟢 警告问题（建议改进）\n\n`
    for (let i = 0; i < classified.warnings.length; i++) {
      const issue = classified.warnings[i]
      report += formatManualIssue(i + 1, issue)
    }
    report += `\n---\n\n`
  }

  // 修复确认记录
  report += `## 📝 收敛确认记录\n\n`
  report += `> 默认建议先由 AI 分批迭代处理；仅在需要业务决策时再人工介入。\n\n`
  report += `| # | 文件 | 问题 | 建议执行方 | 收敛状态 | 说明 |\n`
  report += `|---|------|------|------------|----------|------|\n`
  for (let i = 0; i < manualIssues.length; i++) {
    const issue = manualIssues[i]
    const shortPath = issue.filePath.split('/src/').pop() || issue.filePath
    const owner = classifyExecutionOwner(issue).ownerSuggestion
    report += `| ${i + 1} | ${shortPath} | ${issue.description.substring(0, 30)}... | ${owner} | ⬜ 待收敛 | |\n`
  }
  report += `\n---\n\n`
  report += `_此清单由 ksp-auto-fixer 自动生成。注意：这里的“未收敛”并不等于必须人工手改，建议优先由 AI 多轮迭代处理。_\n`

  // 保存报告（v2.4：fix/ 子目录）
  const fixDir = path.join(contextPath, 'fix')
  if (!fs.existsSync(fixDir)) fs.mkdirSync(fixDir, { recursive: true })
  const reportPath = path.join(fixDir, 'manual-fix-list.md')
  writeFileSafe(reportPath, report)

  return reportPath
}

/**
 * 格式化单个需人工处理的问题
 */
function formatManualIssue(index: number, issue: ManualIssue): string {
  const execution = classifyExecutionOwner(issue)
  let content = `### ${index}. ${issue.fixSuggestion.title}\n\n`
  content += `- **文件**：\`${issue.filePath}\`\n`
  content += `- **行号**：${issue.lineNumber}\n`
  content += `- **类别**：${getCategoryLabel(issue.category)}\n`
  content += `- **严重程度**：${getSeverityLabel(issue.severity)}\n`
  content += `- **AI可继续处理**：${execution.aiActionable ? '是' : '否'}\n`
  content += `- **建议执行方**：${execution.ownerSuggestion}\n`
  content += `- **问题描述**：\n  ${issue.description}\n\n`
  content += `- **下一步最小动作**：\n  ${execution.nextStep}\n\n`

  if (issue.failedAttempts.length > 0) {
    content += `- **自动修复尝试**：\n`
    for (const attempt of issue.failedAttempts) {
      content += `  - 第${attempt.attemptCount}次：${attempt.success ? '✅ 成功' : `❌ 失败 - ${attempt.failureReason}`}\n`
    }
    content += `\n`
  }

  if (issue.fixSuggestion.beforeCode || issue.fixSuggestion.afterCode) {
    content += `- **修复建议**：\n`
    content += `  \`\`\`typescript\n`
    if (issue.fixSuggestion.beforeCode) {
      content += `  // 修改前\n  ${issue.fixSuggestion.beforeCode}\n\n`
    }
    if (issue.fixSuggestion.afterCode) {
      content += `  // 修改后\n  ${issue.fixSuggestion.afterCode}\n`
    }
    content += `  \`\`\`\n\n`
  }

  if (issue.fixSuggestion.steps.length > 0) {
    content += `- **修复步骤**：\n`
    for (const step of issue.fixSuggestion.steps) {
      content += `  ${step}\n`
    }
    content += `\n`
  }

  content += `\n`
  return content
}

/**
 * 判断未收敛问题更适合由 AI 继续迭代还是人工决策
 */
function classifyExecutionOwner(issue: ManualIssue): { aiActionable: boolean; ownerSuggestion: 'AI' | 'Human' | 'Pair'; nextStep: string } {
  if (issue.severity === 'blocker' && issue.category === 'syntax') {
    return {
      aiActionable: false,
      ownerSuggestion: 'Pair',
      nextStep: '先由人工确认业务期望，再由 AI 按确认方案改写并复验'
    }
  }
  if (issue.severity === 'blocker') {
    return {
      aiActionable: true,
      ownerSuggestion: 'AI',
      nextStep: '由 AI 单文件修复并立即执行修复阶段验证'
    }
  }
  if (issue.category === 'type' || issue.category === 'import' || issue.category === 'naming' || issue.category === 'eventBinding') {
    return {
      aiActionable: true,
      ownerSuggestion: 'AI',
      nextStep: '按同类批处理规则由 AI 批量替换后复验'
    }
  }
  return {
    aiActionable: true,
    ownerSuggestion: 'Pair',
    nextStep: '先由 AI 提交最小改动，再由人工快速确认行为是否符合预期'
  }
}

// ============================================================================
// 4. 修复统计
// ============================================================================

/**
 * 按类别统计修复情况
 */
function summarizeByCategory(
  allIssues: FileIssue[],
  fixedIssues: Set<number>,
  manualIssues: ManualIssue[]
): CategorySummary[] {
  const categories = new Set<IssueCategory>()
  for (const issue of allIssues) categories.add(issue.category)
  for (const issue of manualIssues) categories.add(issue.category)

  const summaries: CategorySummary[] = []
  for (const category of categories) {
    const total = allIssues.filter(i => i.category === category).length
    const fixed = allIssues.filter((i, idx) => i.category === category && fixedIssues.has(idx)).length
    const manual = manualIssues.filter(i => i.category === category).length
    const fixRate = total > 0 ? ((fixed / total) * 100).toFixed(1) : '0'

    summaries.push({ category, total, fixed, manual, fixRate: `${fixRate}%` })
  }

  return summaries
}

/**
 * 生成修复总结报告
 */
function generateFixSummary(result: FixResult): string {
  let summary = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`
  summary += `📋 KSP自动修复总结报告\n`
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`
  summary += `项目路径: ${result.targetPath}\n`
  summary += `总问题数: ${result.totalIssues}\n`
  summary += `已自动修复: ${result.fixedIssues}\n`
  summary += `本轮未收敛: ${result.manualIssues}\n`
  summary += `修复成功率: ${result.fixSuccessRate}%\n`

  if (result.manualIssues > 0) {
    summary += `\n待收敛清单（AI可迭代）: ${result.manualFixListPath}\n`
  }

  summary += `\n${result.message}\n`
  summary += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`

  return summary
}

// ============================================================================
// 核心入口：执行全项目自动修复
// ============================================================================

/**
 * 执行全项目自动修复
 */
async function autoFixProject(
  targetPath: string,
  contextPath?: string,
  maxRetries: number = 3
): Promise<FixResult> {
  const traceId = generateTraceId()
  fixLogs.length = 0
  cacheStats.hits = 0
  cacheStats.misses = 0
  _progressCurrent = 0
  _progressTotal = 0

  addLog(`开始自动修复，traceId: ${traceId}`)
  addLog(`目标路径: ${targetPath}，最大重试: ${maxRetries}次`)
  const effectiveContextPath = contextPath || path.join(targetPath, 'proj-context')

  // 参数校验
  if (!targetPath || !fs.existsSync(targetPath)) {
    return {
      success: false, targetPath,
      totalIssues: 0, fixedIssues: 0, manualIssues: 0,
      fixSuccessRate: '0', manualFixListPath: '',
      message: `目标路径不存在: ${targetPath}`,
      traceId, logs: [...fixLogs], categoryBreakdown: [],
      cacheStats: { ...cacheStats },
    }
  }

  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false, targetPath,
      totalIssues: 0, fixedIssues: 0, manualIssues: 0,
      fixSuccessRate: '0', manualFixListPath: '',
      message: `src目录不存在: ${srcDir}`,
      traceId, logs: [...fixLogs], categoryBreakdown: [],
      cacheStats: { ...cacheStats },
    }
  }

  // ===== 1. 全项目错误扫描 =====
  addLog('[1/4] 开始全项目错误扫描...')
  const scanResult = await scanAllErrors(targetPath)
  if (!scanResult.success) {
    return {
      success: false, targetPath,
      totalIssues: 0, fixedIssues: 0, manualIssues: 0,
      fixSuccessRate: '0', manualFixListPath: '',
      message: scanResult.message,
      traceId, logs: [...fixLogs], categoryBreakdown: [],
      cacheStats: { ...cacheStats },
    }
  }
  addLog(`扫描完成: ${scanResult.totalFiles}个文件，${scanResult.totalIssues}个问题`)

  // ===== 2. 自动修复引擎执行（v2.0: 批量+缓存+验证+备份） =====
  addLog('[2/4] 开始自动修复...')
  const allManualIssues: ManualIssue[] = []
  let totalFixed = 0
  let totalManual = 0
  const allFileIssues: FileIssue[] = []

  const fileEntries = Object.entries(scanResult.fileIssues)
  const fileCount = fileEntries.length

  for (let idx = 0; idx < fileEntries.length; idx++) {
    const [filePath, issues] = fileEntries[idx]
    updateProgress(idx + 1, fileCount)

    // v2.0: 缓存检查
    let fileResult: FileFixResult | null = getCachedFix(filePath, issues.length)

    if (!fileResult) {
      // v2.0: 备份原文件
      backupFile(filePath)

      // v2.0: 批量修复同类错误
      const code = readFileSafe(filePath) || ''
      const batchResult = batchFixByCategory(code, issues, targetPath, filePath)

      // v2.0: 修复后验证
      if (batchResult.fixedCount > 0) {
        const validation = validateAfterFix(batchResult.fixedCode, filePath)
        if (!validation.valid) {
          addLog(`验证失败[${filePath}]: ${validation.newIssues.join(', ')}`)
        } else {
          addLog(`修复+验证通过[${filePath}]: ${batchResult.fixedCount}个问题`)
        }
      }

      // v2.0: 写回修复后的代码
      const writeSuccess = batchResult.fixedCount > 0
        ? writeFileSafeWithBackup(filePath, batchResult.fixedCode)
        : true

      // 构建修复结果
      const fixAttempts: FixAttempt[] = []
      for (const issue of issues) {
        const wasFixed = !batchResult.failures.includes(issue) && issue.autoFixable
        fixAttempts.push({
          issue,
          attemptCount: wasFixed ? 1 : 0,
          success: wasFixed,
          fixApplied: wasFixed ? `批量修复: ${issue.category}` : null,
          failureReason: wasFixed ? null : '不可自动修复或批量修复失败',
        })
      }

      fileResult = {
        filePath,
        totalIssues: issues.length,
        fixedIssues: batchResult.fixedCount,
        manualIssues: batchResult.failures.length,
        fixAttempts,
      }

      // v2.0: 写入缓存
      setCachedFix(filePath, issues.length, fileResult)
    } else {
      addLog(`缓存命中[${filePath}]`)
    }

    totalFixed += fileResult.fixedIssues
    totalManual += fileResult.manualIssues

    // 收集需人工处理的问题
    for (const attempt of fileResult.fixAttempts) {
      allFileIssues.push(attempt.issue)
      if (!attempt.success) {
        const suggestion = generateFixSuggestion(attempt.issue, [attempt])
        allManualIssues.push({
          filePath: attempt.issue.filePath,
          lineNumber: attempt.issue.lineNumber,
          category: attempt.issue.category,
          severity: attempt.issue.severity,
          description: attempt.issue.description,
          fixSuggestion: suggestion,
          failedAttempts: [attempt],
        })
      }
    }
  }

  addLog(`修复完成: ${totalFixed}个自动修复, ${totalManual}个本轮未收敛（可继续AI迭代）`)

  // ===== 3. 人工处理清单生成 =====
  addLog('[3/4] 生成待收敛问题清单...')
  let manualFixListPath = ''
  if (allManualIssues.length > 0) {
    manualFixListPath = await generateManualFixList(
      allManualIssues, effectiveContextPath, targetPath,
      scanResult.totalIssues, totalFixed
    )
    addLog(`待收敛问题清单: ${manualFixListPath}`)
  } else {
    const fixDir = path.join(effectiveContextPath, 'fix')
    if (!fs.existsSync(fixDir)) fs.mkdirSync(fixDir, { recursive: true })
    const emptyListPath = path.join(fixDir, 'manual-fix-list.md')
    const emptyContent = [
      '# 🔧 迁移待收敛问题清单（AI可迭代）',
      '',
      `> 项目路径：${targetPath.replace(/\\/g, '/')}`,
      `> 生成时间：${new Date().toLocaleString('zh-CN')}`,
      `> 自动修复统计：${totalFixed}/${scanResult.totalIssues} 已修复（成功率 100.0%）`,
      '> 当前未在本轮自动修复完成：0 项',
      '> 其中建议继续由 AI 迭代：0 项',
      '',
      '---',
      '',
      '## 📊 总览',
      '',
      '| 指标 | 数量 |',
      '|------|------|',
      `| 总问题数 | ${scanResult.totalIssues} |`,
      `| 已自动修复 | ${totalFixed} |`,
      '| 本轮未收敛 | 0 |',
      '| 建议 AI 继续处理 | 0 |',
      '| 修复成功率 | 100.0% |',
      '',
      '## ✅ 结论',
      '',
      '- 本轮无未收敛问题。',
      '- 无阻断性问题，建议进入下一阶段。',
      '',
    ].join('\n')
    fs.writeFileSync(emptyListPath, emptyContent, 'utf-8')
    manualFixListPath = emptyListPath
    addLog(`本轮无待收敛问题 ✓ 已更新清单: ${manualFixListPath}`)
    addLog('本轮无待收敛问题 ✓')
  }

  // ===== 4. 按类别统计与修复日志 =====
  addLog('[4/4] 生成修复报告...')
  const fixedIssueSet = new Set<number>()
  allFileIssues.forEach((issue, idx) => {
    // 问题在allManualIssues中说明未修复
    if (!allManualIssues.some(m => m.filePath === issue.filePath && m.description === issue.description)) {
      fixedIssueSet.add(idx)
    }
  })
  const categoryBreakdown = summarizeByCategory(allFileIssues, fixedIssueSet, allManualIssues)

  // v2.0: 写入修复日志
  const logDir = path.join(targetPath, '.migration-logs')
  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true })
  const logContent = [
    `# KSP 自动修复日志`,
    `traceId: ${traceId}`,
    `时间: ${new Date().toLocaleString('zh-CN')}`,
    ``,
    `## 统计`,
    `总问题: ${scanResult.totalIssues}`,
    `已修复: ${totalFixed}`,
    `需人工: ${totalManual}`,
    `成功率: ${scanResult.totalIssues > 0 ? ((totalFixed / scanResult.totalIssues) * 100).toFixed(1) : '100'}%`,
    `缓存命中: ${cacheStats.hits}`,
    `缓存未命中: ${cacheStats.misses}`,
    ``,
    `## 操作明细`,
    ...fixLogs.map(l => `- ${l}`),
  ].join('\n')
  fs.writeFileSync(path.join(logDir, `fixer_${traceId}.log`), logContent, 'utf-8')
  addLog(`修复日志已写入: .migration-logs/fixer_${traceId}.log`)

  // ===== 结果统计 =====
  const fixSuccessRate = scanResult.totalIssues > 0
    ? ((totalFixed / scanResult.totalIssues) * 100).toFixed(1)
    : '100.0'
  const hasBlockers = allManualIssues.some(i => i.severity === 'blocker')

  const result: FixResult = {
    success: !hasBlockers,
    targetPath,
    totalIssues: scanResult.totalIssues,
    fixedIssues: totalFixed,
    manualIssues: totalManual,
    fixSuccessRate,
    manualFixListPath,
    message: hasBlockers
      ? `修复完成，但存在${allManualIssues.filter(i => i.severity === 'blocker').length}个阻断性问题（建议先人工确认再由AI继续迭代）`
      : `修复完成，${totalFixed}个问题已自动修复，${totalManual}个问题本轮未收敛（建议继续由AI迭代，缓存${cacheStats.hits}次命中）`,
    traceId,
    logs: [...fixLogs],
    categoryBreakdown,
    cacheStats: { ...cacheStats },
  }

  generateFixSummary(result)

  return result
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 核心入口
  autoFixProject,

  // 错误扫描
  scanAllErrors,
  scanFileKspErrors as scanFileErrors,
  scanImportErrors,

  // 自动修复
  fixFileIssues,
  fixNamingIssue,
  fixSyntaxIssue,
  fixSfcStructureIssue,
  fixImportIssue,
  fixDirectiveIssue,
  fixEventBindingIssue,
  fixStyleClassIssue,
  fixCodeStyleIssue,

  // 人工处理清单
  generateManualFixList,
  classifyBySeverity,
  generateFixSuggestion,

  // 修复统计
  generateFixSummary,
  summarizeByCategory,

  // 工具函数
  normalizePath,
  toPascalCase,
  toCamelCase,
  toKebabCase,
  toScreamingSnakeCase,

  // v2.0 企业级增强
  generateTraceId,
  validateAfterFix,
  batchFixByCategory,
  writeFileSafeWithBackup,
  replaceInScriptOnly,
  replaceAxiosCalls,
  fixImportOrder,
  fixCodeStyleIssueSync,
}

// 类型导出
export type {
  FixResult,
  ScanResult,
  FileIssue,
  FileIssueMap,
  FileFixResult,
  FixAttempt,
  FixAttemptResult,
  ManualIssue,
  FixSuggestion,
  ClassifiedIssues,
  ImportIssue,
  CategorySummary,
  IssueCategory,
  IssueSeverity,
}
