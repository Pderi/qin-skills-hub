/**
 * Auto Assembler - 项目自动组装器
 * @version 3.0.0
 * @author KSP AI Team
 *
 * 迁移流水线第五阶段（总控阶段 5：组装），在自动修复完成后，自动完成全项目组装：
 * - 路由整合：遍历页面组件，生成标准路由表（含嵌套/动态路由）
 * - API聚合：扫描接口请求，归集到src/api/按模块分文件
 * - 全局状态整合：识别全局状态，生成Pinia store模块
 * - 全局组件注册：扫描components目录，生成统一注册代码
 * - 入口文件补齐：规范main.ts/lib.ts等核心文件
 * - 依赖与引用修复：修复导入路径、替换禁止API
 *
 * 2.0企业级增强：
 * - 嵌套路由：多级目录自动生成 children 嵌套结构
 * - 动态路由：[param] 目录约定自动生成 :param 动态路由
 * - 循环依赖检测：扫描导入图，检测并报告循环引用
 * - 统一KspSkillResult返回类型 + traceId全链路追踪
 * - 组装日志自动生成
 * - ksp.config.json自定义配置支持
 * - 文件操作备份机制
 * - 路由守卫自动检测与集成
 *
 * 3.0 样式完整性验证（像素级对齐关键）：
 * - 样式扫描与聚合（scanAndAggregateStyles）：扫描所有组件<style>块，提取CSS变量/@media/::v-deep信息
 * - CSS变量迁移（migrateCssVariables）：聚合CSS变量到src/assets/css-vars.css统一管理
 * - 样式隔离验证（validateStyleIsolation）：确保所有组件style scoped，检测潜在样式泄漏
 * - 响应式布局验证（validateResponsiveLayout）：确保media query断点完整迁移
 * - Element属性对齐验证（validateElementPropAlignment）：React Element UI → Vue Element Plus 属性名/事件名映射检查
 * - 全局样式完整性（validateGlobalStyleIntegrity）：base.css/element-plus样式导入/残留antd样式检查
 *
 * 依赖：ksp-spec（规范源）、ksp-utils（工具库）、ksp-verifier（验证引擎）
 */

import * as fs from 'fs'
import * as path from 'path'
import { KspValidator } from '../../ksp-utils/scripts/ksp-utils'

// ============================================================================
// v2.0 依赖接口声明（来自 ksp-spec / ksp-utils 的企业级模块）
// ============================================================================

/** 循环依赖检测结果 */
interface CircularDependencyResult {
  hasCircular: boolean
  cycles: string[][]
  cycleFiles: string[]
}

/** ksp.config.json 组装配置 */
interface AssembleConfig {
  maxNestingDepth: number
  backupBeforeWrite: boolean
  detectCircularDeps: boolean
  dynamicRouteNaming: 'bracket' | 'colon'
  skipDirectories: string[]
}

// ============================================================================
// 类型定义
// ============================================================================

/** 组装结果（v2.0: 增加 traceId、logs、circularDeps） */
interface AssembleResult {
  success: boolean
  targetPath: string
  routeGenerated: boolean
  apiModuleCount: number
  storeModuleCount: number
  globalComponentCount: number
  assembledFiles: string[]
  message: string
  /** v2.0: 全链路追踪ID */
  traceId: string
  /** v2.0: 组装日志 */
  logs: string[]
  /** v2.0: 嵌套路由数量 */
  nestedRouteCount?: number
  /** v2.0: 动态路由数量 */
  dynamicRouteCount?: number
  /** v2.0: 循环依赖 */
  circularDeps?: CircularDependencyResult
}

/** 路由表生成结果 */
interface RouteTableResult {
  success: boolean
  routeFilePath: string
  routeCount: number
  routes: RouteInfo[]
  message: string
}

/** 路由信息（v2.0: 支持 children 嵌套和动态路由） */
interface RouteInfo {
  key: string
  path: string
  name: string
  componentPath: string
  isLayout: boolean
  /** v2.0: 是否为动态路由（含:param） */
  isDynamic: boolean
  /** v2.0: 动态参数名列表 */
  dynamicParams: string[]
  /** v2.0: 子路由 */
  children: RouteInfo[]
}

/** API聚合结果 */
interface ApiAggregateResult {
  success: boolean
  moduleCount: number
  modules: ApiModuleFile[]
  totalApiCount: number
  message: string
}

/** API调用信息 */
interface ApiCallInfo {
  url: string
  method: 'get' | 'post' | 'put' | 'delete' | 'patch'
  functionName: string
  paramsType: string | null
  responseType: string | null
  sourceFile: string
  serviceName: string
}

/** API模块文件 */
interface ApiModuleFile {
  moduleName: string
  filePath: string
  content: string
  apiCount: number
  types: string
}

/** 状态聚合结果 */
interface StoreAggregateResult {
  success: boolean
  moduleCount: number
  modules: StoreModuleFile[]
  conflicts: string[]
  message: string
}

/** 状态使用信息 */
interface StateUsageInfo {
  stateName: string
  stateType: string
  initialValue: string
  actions: StateAction[]
  sourceFile: string
}

/** 状态操作 */
interface StateAction {
  name: string
  params: { name: string; type: string }[]
  body: string
}

/** Store模块文件 */
interface StoreModuleFile {
  moduleName: string
  filePath: string
  content: string
  hasConflict: boolean
}

/** 命名冲突检测结果 */
interface ConflictCheckResult {
  hasConflict: boolean
  conflictingNames: string[]
  builtinNames: string[]
}

/** 全局组件注册结果 */
interface ComponentRegistrationResult {
  success: boolean
  componentCount: number
  registrationFilePath: string
  componentNames: string[]
  message: string
}

/** 文件补丁结果 */
interface FilePatchResult {
  success: boolean
  filePath: string
  patched: boolean
  changes: string[]
  message: string
}

/** 导入修复结果 */
interface ImportFixResult {
  success: boolean
  totalFixes: number
  fileDetails: ImportFixDetail[]
  message: string
}

/** 导入修复详情 */
interface ImportFixDetail {
  filePath: string
  fixes: string[]
  fixedCount: number
}

/** 验证结果 */
interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

// --- v3.0 样式完整性验证类型 ---

/** 样式信息（从组件 <style> 块提取） */
interface StyleBlockInfo {
  filePath: string
  lang: string          // 'css' | 'less' | 'scss' | ''
  scoped: boolean
  content: string
  lineCount: number
  hasCssVars: boolean   // 是否包含 CSS 变量 (--*)
  hasMediaQuery: boolean // 是否包含 @media
  hasDeepSelector: boolean // 是否包含 ::v-deep / :deep()
  importRefs: string[]   // @import 引用的文件路径
}

/** 样式聚合结果（v3.0） */
interface StyleAggregateResult {
  success: boolean
  totalStyleBlocks: number
  scopedStyleBlocks: number
  unscopedStyleBlocks: number
  totalCssVars: number
  extractedCssVars: Record<string, string>  // CSS变量名 → 默认值
  mediaQueryCount: number
  deepSelectorCount: number
  globalStyles: string[]    // 全局样式文件列表
  componentStyles: StyleBlockInfo[]
  warnings: string[]
  message: string
}

/** CSS变量迁移结果（v3.0） */
interface CssVarMigrationResult {
  success: boolean
  totalVars: number
  migratedVars: number
  unmappedVars: string[]    // React中存在但Vue中未映射的变量
  cssVarFilePath: string   // 生成的CSS变量文件路径
  message: string
}

/** 样式隔离验证结果（v3.0） */
interface StyleIsolationVerifyResult {
  passed: boolean
  totalComponents: number
  scopedComponents: number
  unscopedComponents: string[]  // 未scoped的组件文件路径
  potentialLeaks: string[]      // 潜在样式泄漏（全局选择器过于宽泛）
  message: string
}

/** 响应式布局验证结果（v3.0） */
interface ResponsiveLayoutVerifyResult {
  passed: boolean
  totalMediaQueries: number
  migratedMediaQueries: number
  missingMediaQueries: string[]  // React中有但Vue中缺失的断点
  flexGridUsage: { flexCount: number; gridCount: number; tableCount: number }
  message: string
}

/** 元素组件属性对齐验证结果（v3.0） */
interface ElementPropAlignResult {
  passed: boolean
  totalChecked: number
  aligned: number
  misaligned: { component: string; reactProp: string; vueProp: string; issue: string }[]
  message: string
}

// ============================================================================
// 常量
// ============================================================================

/** 框架内置Store名（禁止业务模块使用） */
const BUILTIN_STORE_NAMES: readonly string[] = ['user', 'permission', 'app']

/** KSP服务前缀映射 */
const SERVICE_PREFIX_MAP: Record<string, string> = {
  '/api': 'serviceApi',
  '/auth': 'serviceAuth',
  '/flow': 'serviceFlow',
  '/file': 'serviceFile',
}

/** 禁止API模式 */
const BANNED_API_PATTERNS: RegExp[] = [
  /import\s+.*\s+from\s+['"]axios['"]/,
  /window\.alert\s*\(/,
  /window\.confirm\s*\(/,
  /createRouter\s*\(/,
]

/** Vue文件匹配正则 */
const VUE_FILE_REGEX = /\.vue$/

/** 页面index.vue匹配正则 */
const PAGE_INDEX_REGEX = /index\.vue$/

// ============================================================================
// 工具函数
// ============================================================================

/** 标准化路径（正斜杠） */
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

/** 检测Store命名冲突 */
function checkStoreNameConflicts(moduleName: string): ConflictCheckResult {
  const normalizedName = moduleName.toLowerCase()
  const conflicting = BUILTIN_STORE_NAMES.filter(
    builtin => builtin.toLowerCase() === normalizedName
  )
  return {
    hasConflict: conflicting.length > 0,
    conflictingNames: conflicting,
    builtinNames: [...BUILTIN_STORE_NAMES],
  }
}

/** 判断URL对应的服务前缀名 */
function resolveServiceName(url: string): string {
  for (const [prefix, serviceName] of Object.entries(SERVICE_PREFIX_MAP)) {
    if (url.startsWith(prefix)) {
      return serviceName
    }
  }
  return 'serviceApi'
}

/** 从views路径推导路由path */
function deriveRoutePath(relativePath: string): string {
  const dirPath = relativePath.replace(/\/index\.vue$/, '').replace(/\\/g, '/')
  if (!dirPath || dirPath === '.') return '/dashboard'
  return '/' + toKebabCase(dirPath)
}

/** 从views路径推导路由name/key */
function deriveRouteName(relativePath: string): string {
  const dirPath = relativePath.replace(/\/index\.vue$/, '').replace(/\\/g, '/')
  if (!dirPath || dirPath === '.') return 'Dashboard'
  return toPascalCase(dirPath)
}

/** 安全读取文件 */
function readFileSafe(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf-8')
  } catch {
    return null
  }
}

/** 安全写入文件（自动创建目录） */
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

/** 递归读取目录 */
function readDirRecursive(dir: string): string[] {
  const results: string[] = []
  if (!fs.existsSync(dir)) return results

  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...readDirRecursive(fullPath))
    } else {
      results.push(fullPath)
    }
  }
  return results
}

// ============================================================================
// v2.0 企业级增强模块
// ============================================================================

/** 生成 traceId */
function generateTraceId(): string {
  return `ksp-assembler_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`
}

/** 组装日志收集器 */
const assembleLogs: string[] = []

function addLog(msg: string): void {
  const timestamp = new Date().toLocaleString('zh-CN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  assembleLogs.push(`[${timestamp}] ${msg}`)
}

/** 默认配置 */
const defaultAssembleConfig: AssembleConfig = {
  maxNestingDepth: 5,
  backupBeforeWrite: true,
  detectCircularDeps: true,
  dynamicRouteNaming: 'colon',
  skipDirectories: ['node_modules', '.git', 'dist', '.migration-logs'],
}

let runtimeAssembleConfig: AssembleConfig = { ...defaultAssembleConfig }

/** v2.0: 加载 ksp.config.json 组装配置 */
async function loadAssembleConfig(targetPath: string): Promise<void> {
  const configPaths = [
    path.join(targetPath, 'ksp.config.json'),
    path.join(targetPath, '.ksp', 'config.json'),
  ]
  for (const p of configPaths) {
    try {
      if (fs.existsSync(p)) {
        const content = fs.readFileSync(p, 'utf-8')
        const parsed = JSON.parse(content)
        if (parsed.assembler) {
          runtimeAssembleConfig = { ...defaultAssembleConfig, ...parsed.assembler }
          addLog(`已加载组装配置: ${p}`)
        }
        return
      }
    } catch { /* 使用默认配置 */ }
  }
}

/** v2.0: 备份文件（操作前自动备份） */
function backupFile(filePath: string): boolean {
  if (!runtimeAssembleConfig.backupBeforeWrite) return true
  try {
    if (!fs.existsSync(filePath)) return true
    const backupDir = path.join(path.dirname(filePath), '.assembler-backups')
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }
    const backupName = `${path.basename(filePath)}.${Date.now().toString(36)}.bak`
    const backupPath = path.join(backupDir, backupName)
    fs.copyFileSync(filePath, backupPath)
    addLog(`备份: ${filePath} → ${backupName}`)
    return true
  } catch {
    return false
  }
}

/** v2.0: 安全写入（含备份） */
function writeFileSafeWithBackup(filePath: string, content: string): boolean {
  if (fs.existsSync(filePath)) {
    backupFile(filePath)
  }
  return writeFileSafe(filePath, content)
}

// ============================================================================
// v2.0: 嵌套路由构建
// ============================================================================

/**
 * 从views目录的文件结构中构建嵌套路由树（v2.0优化：修复__files__ key碰撞）
 */
function buildNestedRouteTree(
  allVueFiles: string[],
  viewsDir: string,
  basePath: string,
  depth: number = 0
): RouteInfo[] {
  if (depth >= runtimeAssembleConfig.maxNestingDepth) return []

  const routes: RouteInfo[] = []
  // 使用唯一Symbol作为文件分组key，避免与实际目录名碰撞
  const FILES_KEY = Symbol('__files__')
  const dirMap = new Map<string | symbol, string[]>()

  // 按目录分组
  for (const filePath of allVueFiles) {
    const relativePath = path.relative(basePath, filePath)
    const normalizedPath = normalizePath(relativePath)
    const dirParts = normalizedPath.split('/')

    if (dirParts.length === 1) {
      // 当前层级的文件
      if (!dirMap.has(FILES_KEY)) dirMap.set(FILES_KEY, [])
      dirMap.get(FILES_KEY)!.push(filePath)
    } else {
      // 有子目录
      const dirName = dirParts[0]
      if (!dirMap.has(dirName)) dirMap.set(dirName, [])
      dirMap.get(dirName)!.push(filePath)
    }
  }

  // 处理当前层级的文件
  const currentFiles = dirMap.get(FILES_KEY) || []
  for (const filePath of currentFiles) {
    const route = parsePageRoute(filePath, viewsDir)
    if (route) routes.push(route)
  }

  // 递归处理子目录
  for (const [dirNameOrKey, dirFiles] of dirMap) {
    if (typeof dirNameOrKey === 'symbol') continue // 跳过文件分组key
    if (dirNameOrKey === 'layout') continue

    const subDir = path.join(basePath, dirNameOrKey)

    // 如果子目录有 index.vue，作为父路由
    const parentIndexPath = path.join(subDir, 'index.vue')
    const hasParent = fs.existsSync(parentIndexPath)

    const childRoutes = buildNestedRouteTree(
      dirFiles,
      viewsDir,
      subDir,
      depth + 1
    )

    if (hasParent && childRoutes.length > 0) {
      // 有父页面 + 子路由 → 嵌套结构
      const parentRoute = parsePageRoute(parentIndexPath, viewsDir)
      if (parentRoute) {
        parentRoute.children = childRoutes
        routes.push(parentRoute)
      } else {
        routes.push(...childRoutes)
      }
    } else if (hasParent) {
      const parentRoute = parsePageRoute(parentIndexPath, viewsDir)
      if (parentRoute) routes.push(parentRoute)
    } else {
      routes.push(...childRoutes)
    }
  }

  return routes
}

/** v2.0: 检测动态路由参数（[param] 目录命名约定） */
function detectDynamicParams(dirPath: string): string[] {
  const params: string[] = []
  const segments = normalizePath(dirPath).split('/')

  for (const segment of segments) {
    // [id] 或 [paramName] 约定
    const match = segment.match(/^\[(.+)\]$/)
    if (match) {
      params.push(match[1])
    }
  }

  return params
}

/** v2.0: 生成嵌套路由代码（优化：动态路由注释位置修正） */
function generateNestedRouteCode(routes: RouteInfo[], indent: number = 0): string {
  const pad = '  '.repeat(indent)
  const entries: string[] = []

  for (const route of routes) {
    const entryLines: string[] = []

    // 动态路由参数注释放在路由key之前
    if (route.isDynamic && route.dynamicParams.length > 0) {
      entryLines.push(`${pad}// 动态路由参数: ${route.dynamicParams.join(', ')}`)
    }

    entryLines.push(`${pad}${route.key}: {`)
    entryLines.push(`${pad}  path: '${route.path}',`)
    entryLines.push(`${pad}  name: '${route.name}',`)
    entryLines.push(`${pad}  component: () => import('${route.componentPath}')`)

    if (route.children && route.children.length > 0) {
      const childCode = generateNestedRouteCode(route.children, indent + 2)
      entryLines.push(`${pad}  children: {\n${childCode}\n${pad}  }`)
    }

    entryLines.push(`${pad}}`)
    entries.push(entryLines.join('\n'))
  }

  return entries.join(',\n')
}

function parseAppPageRoute(componentPath: string, pagesDir: string): RouteInfo | null {
  const relativePath = normalizePath(path.relative(pagesDir, componentPath))
  if (!VUE_FILE_REGEX.test(relativePath)) return null

  const withoutExt = relativePath.replace(/\.vue$/, '')
  const routePath = `/${toKebabCase(withoutExt)}`
  const routeKey = toPascalCase(withoutExt)
  const componentImportPath = `@/app/pages/${relativePath}`

  return {
    key: routeKey,
    path: routePath,
    name: routeKey,
    componentPath: componentImportPath,
    isLayout: false,
    isDynamic: false,
    dynamicParams: [],
    children: [],
  }
}

function mergeFlatRoutes(routes: RouteInfo[]): RouteInfo[] {
  const mergedByPath = new Map<string, RouteInfo>()
  for (const route of routes) {
    if (!route.path || !route.key) continue
    mergedByPath.set(route.path, { ...route, children: [] })
  }
  return [...mergedByPath.values()]
}

// ============================================================================
// v2.0: 循环依赖检测
// ============================================================================

/**
 * 构建导入依赖图并检测循环依赖
 */
function detectCircularDependencies(targetPath: string): CircularDependencyResult {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir) || !runtimeAssembleConfig.detectCircularDeps) {
    return { hasCircular: false, cycles: [], cycleFiles: [] }
  }

  // 构建导入图
  const importGraph = new Map<string, string[]>()
  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith('.vue') || f.endsWith('.ts') || f.endsWith('.js')
  )

  for (const filePath of allFiles) {
    const content = readFileSafe(filePath)
    if (!content) continue

    const relativePath = normalizePath(path.relative(srcDir, filePath))
    const imports: string[] = []

    // 提取 import ... from '...'
    // 支持: import X from 'Y', import { X } from 'Y', import * as X from 'Y', import X, { Y } from 'Z'
    const importRegex = /import\s+(?:type\s+)?(?:(?:\*\s+as\s+\w+|\w+)\s*,?\s*(?:\{[^}]*\})?)\s+from\s+['"]([^'"]+)['"]/g
    let match: RegExpExecArray | null

    while ((match = importRegex.exec(content)) !== null) {
      const importPath = match[1]
      if (importPath.startsWith('.') || importPath.startsWith('@/')) {
        // 解析为相对于src的路径
        let resolved = importPath
        if (resolved.startsWith('@/')) {
          resolved = resolved.slice(2)
        } else if (resolved.startsWith('.')) {
          const fileDir = path.dirname(filePath)
          const absolutePath = path.resolve(fileDir, resolved)
          resolved = normalizePath(path.relative(srcDir, absolutePath))
        }
        // 去除扩展名
        resolved = resolved.replace(/\.(vue|ts|js)$/, '')
        if (resolved && !imports.includes(resolved)) {
          imports.push(resolved)
        }
      }
    }

    importGraph.set(relativePath.replace(/\.(vue|ts|js)$/, ''), imports)
  }

  // DFS检测循环
  const visited = new Set<string>()
  const recursionStack = new Set<string>()
  const cycles: string[][] = []
  const cycleFiles = new Set<string>()

  function dfs(node: string, path: string[]): void {
    visited.add(node)
    recursionStack.add(node)
    path.push(node)

    const neighbors = importGraph.get(node) || []
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        dfs(neighbor, [...path])
      } else if (recursionStack.has(neighbor)) {
        // 发现循环
        const cycleStart = path.indexOf(neighbor)
        if (cycleStart >= 0) {
          const cycle = path.slice(cycleStart)
          cycle.push(neighbor) // 闭合循环
          cycles.push(cycle)
          cycle.forEach(f => cycleFiles.add(f))
        }
      }
    }

    recursionStack.delete(node)
  }

  for (const node of importGraph.keys()) {
    if (!visited.has(node)) {
      dfs(node, [])
    }
  }

  return {
    hasCircular: cycles.length > 0,
    cycles,
    cycleFiles: [...cycleFiles],
  }
}

// ============================================================================
// v2.0: 路由守卫检测与集成
// ============================================================================

/**
 * 扫描已有路由守卫逻辑
 */
function scanExistingGuards(targetPath: string): string[] {
  const guardPatterns: string[] = []
  const routerDir = path.join(targetPath, 'src/router')

  if (!fs.existsSync(routerDir)) return guardPatterns

  const files = readDirRecursive(routerDir).filter(f => f.endsWith('.ts') || f.endsWith('.js'))

  for (const file of files) {
    const content = readFileSafe(file)
    if (!content) continue

    if (content.includes('beforeEach')) guardPatterns.push('beforeEach')
    if (content.includes('afterEach')) guardPatterns.push('afterEach')
    if (content.includes('beforeResolve')) guardPatterns.push('beforeResolve')
    if (content.includes('router.addRoute')) guardPatterns.push('动态路由注册(addRoute)')
    if (content.includes('hasPermission')) guardPatterns.push('权限守卫(hasPermission)')
    if (content.includes('getUserInfo') || content.includes('isAuthenticated')) guardPatterns.push('登录态守卫')
  }

  return [...new Set(guardPatterns)]
}

/**
 * v2.0: 根据已有的守卫逻辑，增强 router/hooks.ts
 */
function generateEnhancedRouterHooks(existingGuards: string[]): string {
  const imports: string[] = ["import { router } from 'KspBasePlus'"]
  const hooks: string[] = []

  if (existingGuards.length > 0) {
    imports.push("import { hasPermission } from '@/utils/permission'")
  }

  if (existingGuards.includes('登录态守卫')) {
    imports.push("import { useUserStore } from '@/store/modules/user'")
  }

  hooks.push('export function initRouterHooks() {')

  // 登录态守卫
  if (existingGuards.includes('登录态守卫')) {
    hooks.push('  // 登录态检查')
    hooks.push("  const { isAuthenticated, getUserInfo } = useUserStore()")
    hooks.push('  if (!isAuthenticated) {')
    hooks.push('    getUserInfo()')
    hooks.push('  }')
  }

  // beforeEach
  hooks.push('  router.beforeEach((to, from, next) => {')

  if (existingGuards.includes('权限守卫(hasPermission)')) {
    hooks.push("    if (to.meta?.permission && !hasPermission(to.meta.permission as string)) {")
    hooks.push("      next('/403')")
    hooks.push('      return')
    hooks.push('    }')
  }

  if (existingGuards.includes('登录态守卫')) {
    hooks.push("    if (to.meta?.requiresAuth !== false && !isAuthenticated) {")
    hooks.push("      next({ name: 'Login', query: { redirect: to.fullPath } })")
    hooks.push('      return')
    hooks.push('    }')
  }

  hooks.push('    next()')
  hooks.push('  })')

  // afterEach
  if (existingGuards.includes('afterEach')) {
    hooks.push('')
    hooks.push('  router.afterEach((to) => {')
    hooks.push('    // 页面标题更新')
    hooks.push("    document.title = `${to.meta?.title || 'KSP'} - KSP`")
    hooks.push('  })')
  }

  hooks.push('}')

  return `${imports.join('\n')}\n\n${hooks.join('\n')}\n`
}

// ============================================================================
// v2.0: 组装日志生成
// ============================================================================

/**
 * 生成并写入组装日志
 */
async function writeAssembleLog(
  targetPath: string,
  traceId: string,
  result: Partial<AssembleResult>
): Promise<string> {
  const logDir = path.join(targetPath, '.migration-logs')
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true })
  }

  const logContent = [
    `# 项目组装日志`,
    `traceId: ${traceId}`,
    `目标路径: ${targetPath}`,
    `组装时间: ${new Date().toLocaleString('zh-CN')}`,
    ``,
    `## 组装统计`,
    `路由生成: ${result.routeGenerated ? '成功' : '失败'}`,
    `API模块: ${result.apiModuleCount || 0}个`,
    `Store模块: ${result.storeModuleCount || 0}个`,
    `全局组件: ${result.globalComponentCount || 0}个`,
    `组装文件: ${(result.assembledFiles || []).length}个`,
    ``,
    `## 操作明细`,
    ...assembleLogs.map(l => `- ${l}`),
    ``,
    `## 配置`,
    `备份模式: ${runtimeAssembleConfig.backupBeforeWrite ? '开启' : '关闭'}`,
    `循环依赖检测: ${runtimeAssembleConfig.detectCircularDeps ? '开启' : '关闭'}`,
    `最大嵌套深度: ${runtimeAssembleConfig.maxNestingDepth}`,
    `动态路由命名: ${runtimeAssembleConfig.dynamicRouteNaming}`,
  ].join('\n')

  const logPath = path.join(logDir, `assemble_${traceId}.log`)
  fs.writeFileSync(logPath, logContent, 'utf-8')
  return logPath
}


/**
 * 解析单个页面组件的路由信息
 */
function parsePageRoute(componentPath: string, viewsDir: string): RouteInfo | null {
  const relativePath = path.relative(viewsDir, componentPath)
  const normalizedRelative = normalizePath(relativePath)

  // 排除layout目录
  if (normalizedRelative.startsWith('layout')) return null

  // 只处理index.vue文件
  if (!PAGE_INDEX_REGEX.test(normalizedRelative)) return null

  // v2.0: 检测动态路由参数（[param] 目录命名约定）
  const dynamicParams = detectDynamicParams(path.dirname(normalizedRelative))

  let routeKey = deriveRouteName(normalizedRelative)
  let routePath = deriveRoutePath(normalizedRelative)

  // 处理动态参数：将 /user/[id] 转为 /user/:id
  for (const param of dynamicParams) {
    routePath = routePath.replace(`[${param}]`, `:${param}`)
  }

  // v2.0: 动态路由的key添加前缀避免冲突
  if (dynamicParams.length > 0) {
    routeKey = `${routeKey}_Dynamic`
  }

  const componentImportPath = `@/views/${normalizedRelative.replace(/\\/g, '/')}`

  return {
    key: routeKey,
    path: routePath,
    name: routeKey,
    componentPath: componentImportPath,
    isLayout: false,
    isDynamic: dynamicParams.length > 0,
    dynamicParams,
    children: [],
  }
}

/**
 * 生成路由表代码（v2.0: 支持嵌套路由）
 */
function generateRouteCode(routes: RouteInfo[]): string {
  const layoutEntry = `  layout: {
    path: '/main',
    name: 'main',
    component: () => import('@/views/layout/index.vue')
  }`

  const flatRoutes = mergeFlatRoutes(flattenRoutes(routes))
  const entries = flatRoutes.map(route => `  ${route.key}: {
    path: '${route.path}',
    name: '${route.name}',
    component: () => import('${route.componentPath}')
  }`)
  const routeBody = entries.length > 0 ? `\n${entries.join(',\n\n')}\n` : ''

  if (routeBody) {
    return `export default {
${layoutEntry},
${routeBody}
}
`
  }

  return `export default {
${layoutEntry}
}
`
}

/**
 * 扫描页面组件并生成路由表（v2.0: 支持嵌套和动态路由）
 */
async function generateRouteTable(
  targetPath: string,
  _contextPath?: string
): Promise<RouteTableResult> {
  const viewsDir = path.join(targetPath, 'src/views')
  const appPagesDir = path.join(targetPath, 'src/app/pages')
  const routeFilePath = path.join(targetPath, 'src/router/index.ts')

  if (!fs.existsSync(viewsDir)) {
    return {
      success: false,
      routeFilePath,
      routeCount: 0,
      routes: [],
      message: `views目录不存在: ${viewsDir}`,
    }
  }

  const viewVueFiles = readDirRecursive(viewsDir).filter(f => VUE_FILE_REGEX.test(f))
  addLog(`扫描到 ${viewVueFiles.length} 个views目录.vue文件`)

  // 构建嵌套路由树
  const viewRoutes = buildNestedRouteTree(viewVueFiles, viewsDir, viewsDir)
  const appPageFiles = fs.existsSync(appPagesDir)
    ? readDirRecursive(appPagesDir).filter(f => VUE_FILE_REGEX.test(f))
    : []
  const appRoutes = appPageFiles
    .map(file => parseAppPageRoute(file, appPagesDir))
    .filter((route): route is RouteInfo => route !== null)

  addLog(`扫描到 ${appRoutes.length} 个app/pages页面组件`)
  const routes = mergeFlatRoutes([...flattenRoutes(viewRoutes), ...appRoutes])

  // 统计
  const flatRoutes = routes
  const dynamicRouteCount = flatRoutes.filter(r => r.isDynamic).length
  const nestedRouteCount = flatRoutes.filter(r => r.children && r.children.length > 0).length

  addLog(`路由构建完成: ${flatRoutes.length}个路由 (${nestedRouteCount}个嵌套, ${dynamicRouteCount}个动态)`)

  // 生成路由表代码
  const routeCode = generateRouteCode(routes)

  // v2.0: 备份后写入
  const written = writeFileSafeWithBackup(routeFilePath, routeCode)
  if (!written) {
    return {
      success: false,
      routeFilePath,
      routeCount: flatRoutes.length,
      routes: flatRoutes,
      message: `路由文件写入失败: ${routeFilePath}`,
    }
  }

  return {
    success: true,
    routeFilePath,
    routeCount: flatRoutes.length,
    routes: flatRoutes,
    message: `路由表生成成功，共${flatRoutes.length}个业务路由（${nestedRouteCount}个嵌套，${dynamicRouteCount}个动态）`,
  }
}

/** v2.0: 展平路由树用于统计 */
function flattenRoutes(routes: RouteInfo[]): RouteInfo[] {
  const result: RouteInfo[] = []
  for (const route of routes) {
    result.push(route)
    if (route.children && route.children.length > 0) {
      result.push(...flattenRoutes(route.children))
    }
  }
  return result
}

// ============================================================================
// 2. API接口组装
// ============================================================================

/**
 * 从组件代码提取API调用信息（v2.0优化：增加fetch检测+request method提取+去重key）
 */
function extractApiCalls(componentCode: string, componentPath: string): ApiCallInfo[] {
  const apiCalls: ApiCallInfo[] = []
  const seenKeys = new Set<string>()

  function addUnique(call: ApiCallInfo): void {
    const key = `${call.url}::${call.method}`
    if (!seenKeys.has(key)) {
      seenKeys.add(key)
      apiCalls.push(call)
    }
  }

  // 匹配 axios.get/post/put/delete 模式
  const axiosMethodRegex =
    /axios\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/g
  let match: RegExpExecArray | null

  while ((match = axiosMethodRegex.exec(componentCode)) !== null) {
    const method = match[1] as ApiCallInfo['method']
    const url = match[2]
    const serviceName = resolveServiceName(url)
    const functionName = toCamelCase(
      url
        .replace(/^\//, '')
        .replace(/[/-]/g, '_')
        .replace(/_{2,}/g, '_')
    ) + method.charAt(0).toUpperCase() + method.slice(1)

    addUnique({
      url,
      method,
      functionName,
      paramsType: null,
      responseType: null,
      sourceFile: componentPath,
      serviceName,
    })
  }

  // 匹配 request({url: '...', method: '...'}) 模式
  const requestUrlRegex = /request(?:Auto)?\s*\(\s*\{\s*url\s*:\s*['"`]([^'"`]+)['"`](?:\s*,\s*method\s*:\s*['"`](get|post|put|delete|patch)['"`])?/g
  while ((match = requestUrlRegex.exec(componentCode)) !== null) {
    const url = match[1]
    const method = (match[2] || 'get') as ApiCallInfo['method']
    const serviceName = resolveServiceName(url)
    const pathSegment = url.split('/').filter(Boolean).pop() || 'unknown'
    const functionName = toCamelCase(pathSegment) + method.charAt(0).toUpperCase() + method.slice(1)

    addUnique({
      url,
      method,
      functionName,
      paramsType: null,
      responseType: null,
      sourceFile: componentPath,
      serviceName,
    })
  }

  // 匹配 fetch('url', {...}) 模式（i标志：POST/Post/post均匹配）
  const fetchRegex = /fetch\s*\(\s*['"`]([^'"`]+)['"`]\s*(?:,\s*\{[^}]*method\s*:\s*['"`](get|post|put|delete|patch)['"`])?/gi
  while ((match = fetchRegex.exec(componentCode)) !== null) {
    const url = match[1]
    const method = (match[2] || 'get').toLowerCase() as ApiCallInfo['method']
    const serviceName = resolveServiceName(url)
    const pathSegment = url.split('/').filter(Boolean).pop() || 'unknown'
    const functionName = toCamelCase(pathSegment) + method.charAt(0).toUpperCase() + method.slice(1)

    addUnique({
      url,
      method,
      functionName,
      paramsType: null,
      responseType: null,
      sourceFile: componentPath,
      serviceName,
    })
  }

  return apiCalls
}

/**
 * 跨组件API调用去重（v2.0新增：同一url+method只保留一条）
 */
function deduplicateApiCalls(apiCalls: ApiCallInfo[]): ApiCallInfo[] {
  const seen = new Map<string, ApiCallInfo>()
  for (const call of apiCalls) {
    const key = `${call.url}::${call.method}`
    if (!seen.has(key)) {
      seen.set(key, call)
    }
  }
  return [...seen.values()]
}

/**
 * 按模块分组API调用
 */
function groupApiCallsByModule(apiCalls: ApiCallInfo[]): Map<string, ApiCallInfo[]> {
  const moduleMap = new Map<string, ApiCallInfo[]>()

  for (const call of apiCalls) {
    // 按URL路径的第一段作为模块名
    const segments = call.url.replace(/^\//, '').split('/')
    const moduleName = segments.length > 1 ? segments[0] : 'common'
    const kebabModuleName = toKebabCase(moduleName)

    if (!moduleMap.has(kebabModuleName)) {
      moduleMap.set(kebabModuleName, [])
    }
    moduleMap.get(kebabModuleName)!.push(call)
  }

  return moduleMap
}

/**
 * 生成标准API模块文件（v2.0优化：URL双斜杠修复+PageResult导入+函数去重）
 */
function generateApiModule(moduleName: string, apiCalls: ApiCallInfo[]): ApiModuleFile {
  const types: string[] = []
  const functions: string[] = []
  const importedServices = new Set<string>()
  const seenFunctions = new Set<string>()

  for (const call of apiCalls) {
    importedServices.add(call.serviceName)

    // 去重：同名函数只生成一次
    if (seenFunctions.has(call.functionName)) continue
    seenFunctions.add(call.functionName)

    // 生成入参类型
    const paramsTypeName = `${toPascalCase(call.functionName)}Params`
    const responseTypeName = `${toPascalCase(call.functionName)}Response`

    types.push(`interface ${paramsTypeName} {
  // TODO: 定义请求参数
}`)

    // 修复URL双斜杠：确保 api.serviceApi 和 url 之间只有一个 /
    const urlWithLeadingSlash = call.url.startsWith('/') ? call.url : `/${call.url}`
    const safeUrl = `\${api.${call.serviceName}}${urlWithLeadingSlash}`

    // 生成API函数
    const paramKey = call.method === 'get' ? 'params' : 'data'
    functions.push(
      `export function ${call.functionName}(${paramKey}: ${paramsTypeName}): Promise<ApiResponse<${responseTypeName}>> {
  return requestAuto({
    url: \`${safeUrl}\`,
    method: '${call.method}',
    ${paramKey}
  })
}`
    )
  }

  // 组装模块文件
  const content = `import api from '@/api'
import requestAuto from '@/utils/request'
import type { ApiResponse, PageResult } from '@/api'

${types.join('\n\n')}

${functions.join('\n\n')}
`

  return {
    moduleName,
    filePath: `src/api/${moduleName}.ts`,
    content,
    apiCount: functions.length,
    types: types.join('\n'),
  }
}

/**
 * 生成src/api/index.ts类型定义
 */
function generateApiIndexContent(): string {
  return `export interface ApiResponse<T> {
  code: string
  message: string
  data: T
}

export interface PageResult<T> {
  list: T[]
  total: number
  pageNum: number
  pageSize: number
}

const serviceApi = window.tplSysConfig?.serviceApi || '/api'
const serviceAuth = window.tplSysConfig?.serviceAuth || '/auth'
const serviceFlow = window.tplSysConfig?.serviceFlow || '/flow'
const serviceFile = window.tplSysConfig?.serviceFile || '/file'

export default {
  serviceApi,
  serviceAuth,
  serviceFlow,
  serviceFile,
}
`
}

/**
 * 扫描所有组件的API请求并归集
 */
async function scanAndAggregateApi(
  targetPath: string,
  _contextPath?: string
): Promise<ApiAggregateResult> {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      moduleCount: 0,
      modules: [],
      totalApiCount: 0,
      message: `src目录不存在: ${srcDir}`,
    }
  }

  // 扫描所有.vue和.ts文件
  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith('.vue') || f.endsWith('.ts')
  )

  const allApiCalls: ApiCallInfo[] = []

  for (const filePath of allFiles) {
    // 排除api目录本身和utils/request.ts
    const relativePath = path.relative(srcDir, filePath)
    if (relativePath.startsWith('api') || relativePath.includes('request.ts')) continue

    const code = readFileSafe(filePath)
    if (!code) continue

    const calls = extractApiCalls(code, filePath)
    allApiCalls.push(...calls)
  }

  // 按模块分组（去重：同一url+method只保留一个）
  const dedupedApiCalls = deduplicateApiCalls(allApiCalls)
  const moduleMap = groupApiCallsByModule(dedupedApiCalls)
  const modules: ApiModuleFile[] = []

  for (const [moduleName, calls] of moduleMap) {
    const moduleFile = generateApiModule(moduleName, calls)
    const fullFilePath = path.join(targetPath, moduleFile.filePath)
    writeFileSafe(fullFilePath, moduleFile.content)
    modules.push(moduleFile)
  }

  // 更新src/api/index.ts类型定义
  const apiIndexPath = path.join(targetPath, 'src/api/index.ts')
  const existingApiIndex = readFileSafe(apiIndexPath)
  if (!existingApiIndex || !existingApiIndex.includes('ApiResponse')) {
    writeFileSafe(apiIndexPath, generateApiIndexContent())
  }

  return {
    success: true,
    moduleCount: modules.length,
    modules,
    totalApiCount: dedupedApiCalls.length,
    message: `API聚合完成，共${modules.length}个模块，${dedupedApiCalls.length}个接口（去重前${allApiCalls.length}个）`,
  }
}

// ============================================================================
// 3. 全局状态组装
// ============================================================================

/**
 * 从组件代码提取状态使用信息
 */
function extractStateUsage(componentCode: string, componentPath: string): StateUsageInfo[] {
  const stateUsages: StateUsageInfo[] = []

  // 匹配 useStore('xxx') 模式
  const useStoreRegex = /useStore\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g
  let match: RegExpExecArray | null

  while ((match = useStoreRegex.exec(componentCode)) !== null) {
    const storeName = match[1]
    stateUsages.push({
      stateName: storeName,
      stateType: 'useStore',
      initialValue: 'undefined',
      actions: [],
      sourceFile: componentPath,
    })
  }

  // 匹配 useState 模式（React遗留）
  const useStateRegex = /const\s+\[(\w+),\s*set(\w+)\]\s*=\s*useState(?:<[^>]*>)?\s*\(([^)]*)\)/g
  while ((match = useStateRegex.exec(componentCode)) !== null) {
    const name = match[1]
    const initialValue = match[3] || 'null'
    stateUsages.push({
      stateName: toCamelCase(name),
      stateType: 'useState',
      initialValue,
      actions: [
        {
          name: `set${toPascalCase(name)}`,
          params: [{ name: 'value', type: 'unknown' }],
          body: `this.${toCamelCase(name)} = value`,
        },
      ],
      sourceFile: componentPath,
    })
  }

  return stateUsages
}

/**
 * 按模块分组状态
 */
function groupStateByModule(
  stateUsages: StateUsageInfo[]
): Map<string, StateUsageInfo[]> {
  const moduleMap = new Map<string, StateUsageInfo[]>()

  for (const usage of stateUsages) {
    // useStore类型按store名分组
    if (usage.stateType === 'useStore') {
      const moduleName = toKebabCase(usage.stateName)
      if (!moduleMap.has(moduleName)) {
        moduleMap.set(moduleName, [])
      }
      moduleMap.get(moduleName)!.push(usage)
    } else {
      // useState等按来源文件目录分组
      const dirName = path.dirname(usage.sourceFile).split(path.sep).pop() || 'common'
      const moduleName = toKebabCase(dirName)
      if (!moduleMap.has(moduleName)) {
        moduleMap.set(moduleName, [])
      }
      moduleMap.get(moduleName)!.push(usage)
    }
  }

  return moduleMap
}

/**
 * 生成标准Store模块文件
 */
function generateStoreModule(moduleName: string, stateUsages: StateUsageInfo[]): StoreModuleFile {
  const conflictCheck = checkStoreNameConflicts(moduleName)
  const effectiveName = conflictCheck.hasConflict ? `biz${toPascalCase(moduleName)}` : moduleName

  // 生成state
  const stateEntries = stateUsages
    .filter(s => s.stateType !== 'useStore') // useStore类型不需要重新生成state
    .map(s => `    ${s.stateName}: ${s.initialValue || 'null'}`)
    .join(',\n')

  // 生成actions
  const allActions = stateUsages
    .filter(s => s.stateType !== 'useStore')
    .flatMap(s => s.actions)

  const actionEntries = allActions
    .map(
      a =>
        `    ${a.name}(${a.params.map(p => `${p.name}: ${p.type}`).join(', ')}) {
      ${a.body}
    }`
    )
    .join(',\n')

  const stateBlock = stateEntries ? `\n${stateEntries}\n  ` : ' '
  const actionsBlock = actionEntries ? `\n${actionEntries}\n  ` : ' '

  const content = `export default {
  state: () => ({${stateBlock}}),
  actions: {${actionsBlock}}
}
`

  return {
    moduleName: effectiveName,
    filePath: `src/store/modules/${toKebabCase(effectiveName)}.ts`,
    content,
    hasConflict: conflictCheck.hasConflict,
  }
}

/**
 * 生成store/index.ts glob聚合代码
 */
function generateStoreIndexContent(): string {
  return `const modules = import.meta.glob('./modules/*.ts', { eager: true })

export default Object.keys(modules).reduce((acc, key) => {
  const name = key.match(/\\.\\/modules\\/(.+)\\.ts/)?.[1]
  if (name) {
    acc[name] = (modules[key] as Record<string, unknown>).default
  }
  return acc
}, {} as Record<string, unknown>)
`
}

/**
 * 扫描所有组件的全局状态使用并归集
 */
async function scanAndAggregateStore(
  targetPath: string,
  _contextPath?: string
): Promise<StoreAggregateResult> {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      moduleCount: 0,
      modules: [],
      conflicts: [],
      message: `src目录不存在: ${srcDir}`,
    }
  }

  // 扫描所有.vue和.ts文件
  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith('.vue') || f.endsWith('.ts')
  )

  const allStateUsages: StateUsageInfo[] = []
  const conflicts: string[] = []

  for (const filePath of allFiles) {
    // 排除store目录本身
    const relativePath = path.relative(srcDir, filePath)
    if (relativePath.startsWith('store')) continue

    const code = readFileSafe(filePath)
    if (!code) continue

    const usages = extractStateUsage(code, filePath)
    allStateUsages.push(...usages)
  }

  // 按模块分组
  const moduleMap = groupStateByModule(allStateUsages)
  const modules: StoreModuleFile[] = []

  for (const [moduleName, usages] of moduleMap) {
    const moduleFile = generateStoreModule(moduleName, usages)

    if (moduleFile.hasConflict) {
      conflicts.push(moduleName)
    }

    const fullFilePath = path.join(targetPath, moduleFile.filePath)
    writeFileSafe(fullFilePath, moduleFile.content)
    modules.push(moduleFile)
  }

  // 更新src/store/index.ts glob聚合
  const storeIndexPath = path.join(targetPath, 'src/store/index.ts')
  const existingStoreIndex = readFileSafe(storeIndexPath)
  if (!existingStoreIndex || !existingStoreIndex.includes('import.meta.glob')) {
    writeFileSafe(storeIndexPath, generateStoreIndexContent())
  }

  return {
    success: true,
    moduleCount: modules.length,
    modules,
    conflicts,
    message: `状态组装完成，共${modules.length}个模块${conflicts.length > 0 ? `，${conflicts.length}个命名冲突已自动处理` : ''}`,
  }
}

// ============================================================================
// 4. 全局组件注册
// ============================================================================

/**
 * 扫描全局组件并生成注册代码
 */
async function generateComponentRegistration(
  targetPath: string
): Promise<ComponentRegistrationResult> {
  const componentsDir = path.join(targetPath, 'src/components')
  const registrationFilePath = path.join(targetPath, 'src/components/index.ts')

  if (!fs.existsSync(componentsDir)) {
    return {
      success: false,
      componentCount: 0,
      registrationFilePath,
      componentNames: [],
      message: `components目录不存在: ${componentsDir}`,
    }
  }

  // 扫描直接子级的.vue文件
  const entries = fs.readdirSync(componentsDir)
  const vueFiles = entries.filter(e => e.endsWith('.vue'))
  const componentNames = vueFiles.map(f => f.replace('.vue', ''))

  // 生成注册代码
  const content = `import type { App } from 'vue'

const components = import.meta.glob('./*.vue', { eager: true })

export function registerComponents(app: App) {
  for (const path in components) {
    const name = path.match(/\\.\\/(\\w+)\\.vue/)?.[1]
    if (name) {
      app.component(name, (components[path] as Record<string, unknown>).default)
    }
  }
}
`

  writeFileSafe(registrationFilePath, content)

  return {
    success: true,
    componentCount: componentNames.length,
    registrationFilePath,
    componentNames,
    message: `全局组件注册完成，共${componentNames.length}个组件`,
  }
}

// ============================================================================
// 5. 入口文件补齐
// ============================================================================

/**
 * 生成标准main.ts内容
 */
function generateMainTsContent(): string {
  return `import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import { registerComponents } from '@/components'
import KspBasePlus from 'KspBasePlus'
import ksaComponents from 'ksaComponents'
import lib from './lib'
import { initRouterHooks } from '@/router/hooks'
import 'dayjs/locale/zh-cn'
import '@/assets/base.css'

const app = createApp(App)

app.use(ElementPlus, { locale: zhCn })

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

registerComponents(app)

app.use(KspBasePlus, lib)
app.use(ksaComponents)

KspBasePlus.init().then(() => {
  app.mount('#app')
  initRouterHooks()
})
`
}

/**
 * 生成标准lib.ts内容
 */
function generateLibTsContent(): string {
  return `import routers from '@/router'
import store from '@/store'

export default {
  routers,
  store
}
`
}

/**
 * 生成标准router/hooks.ts内容
 */
function generateRouterHooksContent(): string {
  return `import { router } from 'KspBasePlus'

export function initRouterHooks() {
  router.beforeEach((to, from, next) => {
    // TODO: 添加路由守卫逻辑
    next()
  })
}
`
}

/**
 * 补齐main.ts（v2.0优化：增量补齐而非全量覆盖，保留自定义内容）
 */
async function patchMainTs(targetPath: string): Promise<FilePatchResult> {
  const filePath = path.join(targetPath, 'src/main.ts')
  const existing = readFileSafe(filePath)

  // 不存在则生成标准文件
  if (!existing) {
    writeFileSafe(filePath, generateMainTsContent())
    return {
      success: true,
      filePath,
      patched: true,
      changes: ['生成标准main.ts'],
      message: 'main.ts已生成标准内容',
    }
  }

  // 已存在但不包含createApp，可能不是Vue入口，覆盖
  if (!existing.includes('createApp')) {
    writeFileSafe(filePath, generateMainTsContent())
    return {
      success: true,
      filePath,
      patched: true,
      changes: ['生成标准main.ts'],
      message: 'main.ts已覆盖为标准内容',
    }
  }

  // 已有createApp，增量补齐缺失项
  const changes: string[] = []
  let content = existing

  // 1. 补齐 registerComponents
  if (!content.includes('registerComponents')) {
    // 在 createApp 之后插入
    const appVarMatch = content.match(/const\s+(\w+)\s*=\s*createApp/)
    const appVar = appVarMatch ? appVarMatch[1] : 'app'

    if (!content.includes("import { registerComponents } from '@/components'")) {
      content = `import { registerComponents } from '@/components'\n` + content
    }
    // 在 app.use 之前插入
    content = content.replace(
      new RegExp(`(${appVar}\\.use\\()`),
      `registerComponents(${appVar})\n$1`
    )
    changes.push('添加registerComponents注册')
  }

  // 2. 补齐 KspBasePlus
  if (!content.includes('KspBasePlus')) {
    if (!content.includes("from 'KspBasePlus'")) {
      content = `import KspBasePlus from 'KspBasePlus'\n` + content
    }
    const appVarMatch = content.match(/const\s+(\w+)\s*=\s*createApp/)
    const appVar = appVarMatch ? appVarMatch[1] : 'app'
    content = content.replace(
      new RegExp(`(${appVar}\\.mount)`),
      `${appVar}.use(KspBasePlus, lib)\n$1`
    )
    changes.push('添加KspBasePlus注册')
  }

  // 3. 补齐 ksaComponents
  if (!content.includes('ksaComponents')) {
    if (!content.includes("from 'ksaComponents'")) {
      content = `import ksaComponents from 'ksaComponents'\n` + content
    }
    const appVarMatch = content.match(/const\s+(\w+)\s*=\s*createApp/)
    const appVar = appVarMatch ? appVarMatch[1] : 'app'
    content = content.replace(
      new RegExp(`(${appVar}\\.use\\(KspBasePlus)`),
      `${appVar}.use(ksaComponents)\n$1`
    )
    changes.push('添加ksaComponents注册')
  }

  // 4. 补齐 lib.ts 导入
  if (!content.includes("from './lib'")) {
    content = `import lib from './lib'\n` + content
    changes.push('添加lib导入')
  }

  // 5. 补齐 initRouterHooks
  if (!content.includes('initRouterHooks')) {
    if (!content.includes("from '@/router/hooks'")) {
      content = `import { initRouterHooks } from '@/router/hooks'\n` + content
    }
    // 在 mount 之后插入
    content = content.replace(
      /(\.mount\s*\(\s*['"]#app['"]\s*\))/,
      '$1\n  initRouterHooks()'
    )
    changes.push('添加initRouterHooks调用')
  }

  if (changes.length === 0) {
    return {
      success: true,
      filePath,
      patched: false,
      changes: [],
      message: 'main.ts已符合编码规范，无需修改',
    }
  }

  writeFileSafeWithBackup(filePath, content)
  return {
    success: true,
    filePath,
    patched: true,
    changes,
    message: `main.ts已增量补齐: ${changes.join(', ')}`,
  }
}

/**
 * 补齐lib.ts
 */
async function patchLibTs(targetPath: string): Promise<FilePatchResult> {
  const filePath = path.join(targetPath, 'src/lib.ts')
  const existing = readFileSafe(filePath)

  if (existing && existing.includes('routers') && existing.includes('store')) {
    return {
      success: true,
      filePath,
      patched: false,
      changes: [],
      message: 'lib.ts已符合编码规范，无需修改',
    }
  }

  writeFileSafe(filePath, generateLibTsContent())
  return {
    success: true,
    filePath,
    patched: true,
    changes: ['生成标准lib.ts'],
    message: 'lib.ts已生成标准内容',
  }
}

/**
 * 校验api/index.ts类型定义
 */
function validateApiTypes(targetPath: string): ValidationResult {
  const filePath = path.join(targetPath, 'src/api/index.ts')
  const content = readFileSafe(filePath)

  if (!content) {
    return {
      valid: false,
      errors: ['src/api/index.ts不存在'],
      warnings: [],
    }
  }

  const errors: string[] = []
  const warnings: string[] = []

  if (!content.includes('ApiResponse')) {
    errors.push('缺少ApiResponse类型定义')
  }
  if (!content.includes('PageResult')) {
    warnings.push('建议添加PageResult类型定义')
  }
  if (!content.includes('serviceApi')) {
    warnings.push('建议添加serviceApi等API前缀配置')
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * 校验store/index.ts聚合完整性
 */
function validateStoreAggregation(targetPath: string): ValidationResult {
  const filePath = path.join(targetPath, 'src/store/index.ts')
  const content = readFileSafe(filePath)

  if (!content) {
    return {
      valid: false,
      errors: ['src/store/index.ts不存在'],
      warnings: [],
    }
  }

  const errors: string[] = []
  const warnings: string[] = []

  if (!content.includes('import.meta.glob')) {
    errors.push('缺少glob聚合逻辑')
  }

  return { valid: errors.length === 0, errors, warnings }
}

// ============================================================================
// 6. 依赖与引用修复
// ============================================================================

/**
 * 查找匹配的右括号位置（支持嵌套括号、花括号、方括号、字符串）
 */
function findMatchingParen(code: string, startIdx: number): number {
  let depth = 0
  let inString: string | null = null
  let i = startIdx

  while (i < code.length) {
    const ch = code[i]

    // 处理字符串
    if (inString) {
      if (ch === '\\' && i + 1 < code.length) {
        i += 2 // 跳过转义字符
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

  return -1 // 未找到匹配
}

/**
 * 替换axios方法调用为requestAuto格式（支持嵌套对象参数）
 * axios.get('/url', { params: { id: 1 } }) → requestAuto({ url: '/url', method: 'get', params: { id: 1 } })
 * axios.post('/url', data) → requestAuto({ url: '/url', method: 'post', data })
 */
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

      // 提取括号内的完整参数文本
      const argsText = result.slice(openParenIdx + 1, closeParenIdx).trim()

      // 解析第一个参数（URL字符串）
      const urlMatch = argsText.match(/^['"`]([^'"`]+)['"`]/)
      if (!urlMatch) {
        searchFrom = closeParenIdx + 1
        continue
      }
      const url = urlMatch[1]
      const restArgs = argsText.slice(urlMatch[0].length).trim()

      // 构建requestAuto参数
      let requestAutoArgs = `url: '${url}', method: '${method}'`

      if (restArgs.startsWith(',')) {
        const afterComma = restArgs.slice(1).trim()
        if (afterComma) {
          if (method === 'get' || method === 'delete') {
            // GET/DELETE: 第二个参数是config对象，提取params
            // axios.get('/url', { params: { id: 1 } }) → requestAuto({ url: '/url', method: 'get', params: { id: 1 } })
            const paramsMatch = afterComma.match(/^\{\s*params\s*:\s*([\s\S]+)\s*\}$/)
            if (paramsMatch) {
              requestAutoArgs += `, params: ${paramsMatch[1].trim()}`
            } else if (afterComma.startsWith('{')) {
              // config对象但无法提取params，尝试用spread保持语义
              requestAutoArgs += `, ...${afterComma}`
            } else {
              // 变量引用，直接作为params
              requestAutoArgs += `, params: ${afterComma}`
            }
          } else {
            // POST/PUT/PATCH: 第二个参数作为data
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

/**
 * 替换禁止API调用（v2.0优化：完整替换axios方法+注入缺失导入）
 */
function replaceBannedApis(code: string): string {
  let result = code

  // 替换 import axios（带解构）
  result = result.replace(
    /import\s+axios\s*,\s*\{[^}]*\}\s*from\s+['"]axios['"];?/g,
    "import requestAuto from '@/utils/request'"
  )
  // 替换 import axios（默认导入）
  result = result.replace(
    /import\s+axios\s+from\s+['"]axios['"];?/g,
    "import requestAuto from '@/utils/request'"
  )

  // 替换 window.alert → ElMessage.warning
  const hasAlert = /window\.alert\s*\(/.test(result)
  result = result.replace(
    /window\.alert\s*\(/g,
    'ElMessage.warning('
  )

  // 替换 window.confirm → ElMessageBox.confirm
  const hasConfirm = /window\.confirm\s*\(/.test(result)
  result = result.replace(
    /window\.confirm\s*\(/g,
    'ElMessageBox.confirm('
  )

  // 替换 axios.get/post 等直接调用（使用括号匹配替代正则，解决嵌套对象问题）
  // axios.get('/api/list', { params: { id: 1 } }) → requestAuto({ url: '/api/list', method: 'get', params: { id: 1 } })
  result = replaceAxiosCalls(result)

  // 注入缺失的 ElMessage / ElMessageBox 导入
  const needsElMessage = hasAlert && !result.includes("import { ElMessage }") && !result.includes("from 'element-plus'")
  const needsElMessageBox = hasConfirm && !result.includes("import { ElMessageBox }") && !result.includes("from 'element-plus'")

  if (needsElMessage || needsElMessageBox) {
    const imports: string[] = []
    if (needsElMessage) imports.push('ElMessage')
    if (needsElMessageBox) imports.push('ElMessageBox')
    const importLine = `import { ${imports.join(', ')} } from 'element-plus'`
    // 插入到第一个import之后
    const firstImportIdx = result.search(/import\s+/)
    if (firstImportIdx >= 0) {
      const lineEnd = result.indexOf('\n', firstImportIdx)
      result = result.slice(0, lineEnd + 1) + importLine + '\n' + result.slice(lineEnd + 1)
    } else {
      result = importLine + '\n' + result
    }
  }

  return result
}

/**
 * 导入排序分类权重（Vue核心 → 第三方 → @/ → 相对路径）
 */
function getImportCategory(importLine: string): number {
  if (/from\s+['"]vue['"]/.test(importLine) || /from\s+['"]vue-router['"]/.test(importLine)) return 1
  if (/from\s+['"]@vue\//.test(importLine)) return 1
  if (/from\s+['"]\./.test(importLine)) return 4
  if (/from\s+['"]@\//.test(importLine)) return 3
  return 2 // 第三方库
}

/**
 * 对导入语句按编码规范排序（Vue → 第三方 → @/ → 相对）
 */
function sortImports(content: string): string {
  const lines = content.split('\n')
  const importLineInfos: Array<{ line: string; category: number; origIdx: number }> = []
  const importLineIndices: number[] = []

  // 识别import行及其位置
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*import\s+/.test(lines[i])) {
      importLineInfos.push({ line: lines[i], category: getImportCategory(lines[i]), origIdx: i })
      importLineIndices.push(i)
    }
  }

  // 没有导入或只有一个，无需排序
  if (importLineInfos.length <= 1) return content

  // 检查是否已排序
  const sorted = [...importLineInfos].sort((a, b) => a.category - b.category || a.origIdx - b.origIdx)
  const alreadySorted = sorted.every((item, idx) => item.origIdx === importLineInfos[idx].origIdx)
  if (alreadySorted) return content

  // 按分类排序，同类保持原序
  importLineInfos.sort((a, b) => a.category - b.category || a.origIdx - b.origIdx)

  // 将排序后的import行放回原始import行的位置
  for (let i = 0; i < importLineIndices.length; i++) {
    lines[importLineIndices[i]] = importLineInfos[i].line
  }

  return lines.join('\n')
}

/**
 * 修复单文件导入（v2.0优化：增加导入排序）
 */
function fixFileImports(filePath: string, targetPath: string): ImportFixDetail {
  const fixes: string[] = []
  let content = readFileSafe(filePath) || ''

  if (!content) {
    return { filePath, fixes, fixedCount: 0 }
  }

  const srcDir = path.join(targetPath, 'src')

  // 1. 修复相对导入路径为@/别名
  const relativeImportRegex = /from\s+['"](\.\.?\/[^'"]+)['"]/g
  let match: RegExpExecArray | null

  const replacements: Array<{ from: string; to: string }> = []

  while ((match = relativeImportRegex.exec(content)) !== null) {
    const importPath = match[1]
    const fileDir = path.dirname(filePath)

    // 计算绝对路径
    const absoluteImportPath = path.resolve(fileDir, importPath)
    const relativeToSrc = path.relative(srcDir, absoluteImportPath)

    // 如果在src目录下，替换为@/别名
    if (!relativeToSrc.startsWith('..') && !path.isAbsolute(relativeToSrc)) {
      const aliasPath = `@/${normalizePath(relativeToSrc)}`
      const oldImport = match[0]
      const newImport = `from '${aliasPath}'`
      replacements.push({ from: oldImport, to: newImport })
      fixes.push(`${importPath} → ${aliasPath}`)
    }
  }

  for (const { from, to } of replacements) {
    content = content.replace(from, to)
  }

  // 2. 添加.vue扩展名（如果缺失）
  content = content.replace(
    /from\s+['"](@\/[^'"]+)['"]/g,
    (fullMatch, importPath: string) => {
      // 只对@/views和@/components下的导入添加.vue
      if (
        (importPath.includes('/views/') || importPath.includes('/components/')) &&
        !importPath.endsWith('.vue') &&
        !importPath.endsWith('.ts') &&
        !importPath.endsWith('.js')
      ) {
        fixes.push(`${importPath} → ${importPath}.vue`)
        return `from '${importPath}.vue'`
      }
      return fullMatch
    }
  )

  // 3. 替换禁止API
  const beforeReplace = content
  content = replaceBannedApis(content)
  if (content !== beforeReplace) {
    fixes.push('替换禁止API调用（axios → @/utils/request, window.alert → ElMessage）')
  }

  // 4. 导入排序（Vue → 第三方 → @/ → 相对）
  const beforeSort = content
  content = sortImports(content)
  if (content !== beforeSort) {
    fixes.push('导入语句按编码规范排序')
  }

  // 5. 写回文件
  if (fixes.length > 0) {
    writeFileSafe(filePath, content)
  }

  return { filePath, fixes, fixedCount: fixes.length }
}

/**
 * 修复所有文件的导入路径和引用
 */
async function fixAllImports(targetPath: string): Promise<ImportFixResult> {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      totalFixes: 0,
      fileDetails: [],
      message: `src目录不存在: ${srcDir}`,
    }
  }

  // 扫描所有.vue和.ts文件
  const allFiles = readDirRecursive(srcDir).filter(
    f => f.endsWith('.vue') || f.endsWith('.ts')
  )

  const fileDetails: ImportFixDetail[] = []
  let totalFixes = 0

  for (const filePath of allFiles) {
    const detail = fixFileImports(filePath, targetPath)
    fileDetails.push(detail)
    totalFixes += detail.fixedCount
  }

  return {
    success: true,
    totalFixes,
    fileDetails,
    message: `引用修复完成，共修复${totalFixes}处`,
  }
}

// ============================================================================
// 核心入口：执行完整的项目组装
// ============================================================================

/**
 * 执行完整的目标项目组装（v2.0企业级增强版）
 */
async function assembleProject(
  targetPath: string,
  contextPath?: string
): Promise<AssembleResult> {
  const traceId = generateTraceId()
  assembleLogs.length = 0 // 重置日志

  addLog(`开始项目组装，traceId: ${traceId}`)
  addLog(`目标路径: ${targetPath}`)
  const assembledFiles: string[] = []

  // v2.0: 加载组装配置
  await loadAssembleConfig(targetPath)

  // 参数校验
  if (!targetPath || !fs.existsSync(targetPath)) {
    return {
      success: false,
      targetPath,
      routeGenerated: false,
      apiModuleCount: 0,
      storeModuleCount: 0,
      globalComponentCount: 0,
      assembledFiles: [],
      message: `目标路径不存在: ${targetPath}`,
      traceId,
      logs: [...assembleLogs],
    }
  }

  // 验证src目录
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      targetPath,
      routeGenerated: false,
      apiModuleCount: 0,
      storeModuleCount: 0,
      globalComponentCount: 0,
      assembledFiles: [],
      message: `src目录不存在: ${srcDir}`,
      traceId,
      logs: [...assembleLogs],
    }
  }

  const effectiveContextPath = contextPath || path.join(targetPath, 'proj-context')

  // v2.0: 循环依赖检测（在修改文件之前执行）
  let circularDeps: CircularDependencyResult = { hasCircular: false, cycles: [], cycleFiles: [] }
  if (runtimeAssembleConfig.detectCircularDeps) {
    addLog('执行循环依赖检测...')
    circularDeps = detectCircularDependencies(targetPath)
    if (circularDeps.hasCircular) {
      addLog(`⚠ 检测到 ${circularDeps.cycles.length} 个循环依赖: ${circularDeps.cycles.map(c => c.join(' → ')).join('; ')}`)
    } else {
      addLog('未检测到循环依赖 ✓')
    }
  }

  // ===== 1. 路由组装（v2.0: 嵌套/动态路由） =====
  addLog('[1/8] 开始路由组装...')
  const routeResult = await generateRouteTable(targetPath, effectiveContextPath)
  if (routeResult.success) {
    assembledFiles.push(routeResult.routeFilePath)
    addLog(`路由组装完成: ${routeResult.routeCount}个路由`)
  } else {
    addLog(`路由组装失败: ${routeResult.message}`)
  }

  // ===== 2. API接口组装 =====
  addLog('[2/8] 开始API接口组装...')
  const apiResult = await scanAndAggregateApi(targetPath, contextPath)
  if (apiResult.success) {
    for (const mod of apiResult.modules) {
      assembledFiles.push(path.join(targetPath, mod.filePath))
    }
    addLog(`API组装完成: ${apiResult.moduleCount}个模块, ${apiResult.totalApiCount}个接口`)
  } else {
    addLog(`API组装失败: ${apiResult.message}`)
  }

  // ===== 3. 全局状态组装 =====
  addLog('[3/8] 开始全局状态组装...')
  const storeResult = await scanAndAggregateStore(targetPath, effectiveContextPath)
  if (storeResult.success) {
    for (const mod of storeResult.modules) {
      assembledFiles.push(path.join(targetPath, mod.filePath))
    }
    addLog(`状态组装完成: ${storeResult.moduleCount}个模块${storeResult.conflicts.length > 0 ? `，${storeResult.conflicts.length}个冲突已处理` : ''}`)
  } else {
    addLog(`状态组装失败: ${storeResult.message}`)
  }

  // ===== 4. 全局组件注册 =====
  addLog('[4/8] 开始全局组件注册...')
  const componentResult = await generateComponentRegistration(targetPath)
  if (componentResult.success) {
    assembledFiles.push(componentResult.registrationFilePath)
    addLog(`组件注册完成: ${componentResult.componentCount}个组件`)
  } else {
    addLog(`组件注册失败: ${componentResult.message}`)
  }

  // ===== 5. 入口文件补齐（v2.0: 增强路由守卫检测） =====
  addLog('[5/8] 开始入口文件补齐...')
  const mainTsResult = await patchMainTs(targetPath)
  if (mainTsResult.patched) {
    assembledFiles.push(mainTsResult.filePath)
    addLog(`main.ts: ${mainTsResult.message}`)
  }

  const libTsResult = await patchLibTs(targetPath)
  if (libTsResult.patched) {
    assembledFiles.push(libTsResult.filePath)
    addLog(`lib.ts: ${libTsResult.message}`)
  }

  // v2.0: 增强路由守卫生成（扫描已有守卫）
  const hooksFilePath = path.join(targetPath, 'src/router/hooks.ts')
  if (!fs.existsSync(hooksFilePath)) {
    const existingGuards = scanExistingGuards(targetPath)
    const hooksContent = existingGuards.length > 0
      ? generateEnhancedRouterHooks(existingGuards)
      : generateRouterHooksContent()
    writeFileSafeWithBackup(hooksFilePath, hooksContent)
    assembledFiles.push(hooksFilePath)
    addLog(`router/hooks.ts: 已生成${existingGuards.length > 0 ? `（检测到 ${existingGuards.join(', ')} 守卫）` : ''}`)
  }

  // ===== 6. 依赖与引用修复 =====
  addLog('[6/8] 开始依赖与引用修复...')
  const importFixResult = await fixAllImports(targetPath)
  for (const detail of importFixResult.fileDetails) {
    if (detail.fixedCount > 0) {
      assembledFiles.push(detail.filePath)
    }
  }
  addLog(`引用修复完成: ${importFixResult.totalFixes}处`)

  // ===== 7. 样式完整性验证与聚合（v3.0: 像素级对齐关键） =====
  addLog('[7/8] 开始样式完整性验证与聚合...')
  const styleAggregateResult = await scanAndAggregateStyles(targetPath)
  if (styleAggregateResult.success) {
    addLog(`样式扫描完成: ${styleAggregateResult.totalStyleBlocks}个样式块, ${styleAggregateResult.scopedStyleBlocks}个scoped, ${styleAggregateResult.totalCssVars}个CSS变量`)

    // 生成CSS变量文件（如有变量需聚合）
    if (styleAggregateResult.totalCssVars > 0) {
      const cssVarResult = await migrateCssVariables(targetPath, styleAggregateResult.extractedCssVars)
      if (cssVarResult.success) {
        assembledFiles.push(cssVarResult.cssVarFilePath)
        addLog(`CSS变量迁移: ${cssVarResult.migratedVars}/${cssVarResult.totalVars}个变量已聚合到 ${cssVarResult.cssVarFilePath}`)
      } else {
        addLog(`CSS变量迁移: ${cssVarResult.message}`)
      }
    }

    // 样式隔离验证
    const isolationResult = validateStyleIsolation(targetPath)
    if (!isolationResult.passed) {
      addLog(`⚠ 样式隔离问题: ${isolationResult.unscopedComponents.length}个组件缺少scoped, ${isolationResult.potentialLeaks.length}个潜在泄漏`)
      for (const unc of isolationResult.unscopedComponents) {
        addLog(`  未scoped: ${unc}`)
      }
    } else {
      addLog(`样式隔离验证通过: ${isolationResult.scopedComponents}/${isolationResult.totalComponents}个组件scoped ✓`)
    }

    // 响应式布局验证
    const responsiveResult = validateResponsiveLayout(targetPath)
    if (!responsiveResult.passed) {
      addLog(`⚠ 响应式布局问题: ${responsiveResult.missingMediaQueries.length}个缺失断点`)
      for (const mq of responsiveResult.missingMediaQueries) {
        addLog(`  缺失: ${mq}`)
      }
    } else {
      addLog(`响应式布局验证通过: ${responsiveResult.migratedMediaQueries}/${responsiveResult.totalMediaQueries}个断点 ✓`)
    }

    // Element组件属性对齐验证
    const propAlignResult = validateElementPropAlignment(targetPath)
    if (!propAlignResult.passed) {
      addLog(`⚠ Element属性对齐问题: ${propAlignResult.misaligned.length}处属性未对齐`)
      for (const m of propAlignResult.misaligned) {
        addLog(`  ${m.component}: ${m.reactProp} → ${m.vueProp} (${m.issue})`)
      }
    } else {
      addLog(`Element属性对齐验证通过: ${propAlignResult.aligned}/${propAlignResult.totalChecked}处 ✓`)
    }
  } else {
    addLog(`样式扫描: ${styleAggregateResult.message}`)
  }

  // ===== 8. 全局样式整合（v3.0: 确保完整迁移） =====
  addLog('[8/8] 开始全局样式整合验证...')
  const globalStyleResult = await validateGlobalStyleIntegrity(targetPath)
  if (!globalStyleResult.valid) {
    for (const err of globalStyleResult.errors) {
      addLog(`✗ 全局样式问题: ${err}`)
    }
  } else {
    addLog(`全局样式整合验证通过 ✓`)
  }
  if (globalStyleResult.warnings.length > 0) {
    for (const warn of globalStyleResult.warnings) {
      addLog(`⚠ ${warn}`)
    }
  }

  // 去重
  const uniqueAssembledFiles = [...new Set(assembledFiles)]

  // v2.0: 写入组装日志
  const resultBase = {
    targetPath,
    routeGenerated: routeResult.success,
    apiModuleCount: apiResult.moduleCount,
    storeModuleCount: storeResult.moduleCount,
    globalComponentCount: componentResult.componentCount,
    assembledFiles: uniqueAssembledFiles,
  }
  const logPath = await writeAssembleLog(targetPath, traceId, resultBase)
  addLog(`组装日志已写入: ${logPath}`)

  // 统计嵌套和动态路由数
  const flatRoutes = flattenRoutes(routeResult.routes)
  const nestedRouteCount = flatRoutes.filter(r => r.children && r.children.length > 0).length
  const dynamicRouteCount = flatRoutes.filter(r => r.isDynamic).length

  return {
    success: true,
    ...resultBase,
    message: [
      `项目组装完成`,
      `路由: ${routeResult.success ? `${routeResult.routeCount}个（${nestedRouteCount}嵌套, ${dynamicRouteCount}动态）` : '失败'}`,
      `API: ${apiResult.moduleCount}个模块`,
      `Store: ${storeResult.moduleCount}个模块${storeResult.conflicts.length > 0 ? `（${storeResult.conflicts.length}个冲突已处理）` : ''}`,
      `全局组件: ${componentResult.componentCount}个`,
      `引用修复: ${importFixResult.totalFixes}处`,
      circularDeps.hasCircular ? `⚠ 循环依赖: ${circularDeps.cycles.length}个` : '',
    ].filter(Boolean).join(' | '),
    traceId,
    logs: [...assembleLogs],
    nestedRouteCount,
    dynamicRouteCount,
    circularDeps,
  }
}

// ============================================================================
// 导出
// ============================================================================

// ============================================================================
// v3.0 样式完整性验证与聚合（像素级对齐关键）
// ============================================================================

/**
 * 扫描所有组件的 <style> 块，聚合样式信息
 * @param targetPath 目标Vue3项目根路径
 */
/** 主题语义令牌：禁止 assemble 聚合写入 :root（须保留 init/ui-parity 浅色真值） */
const LOCKED_THEME_CSS_VAR_NAMES = new Set([
  '--background',
  '--foreground',
  '--card',
  '--card-foreground',
  '--popover',
  '--popover-foreground',
  '--primary',
  '--primary-foreground',
  '--secondary',
  '--secondary-foreground',
  '--muted',
  '--muted-foreground',
  '--accent',
  '--accent-foreground',
  '--destructive',
  '--destructive-foreground',
  '--border',
  '--input',
  '--ring',
  '--sidebar',
  '--sidebar-foreground',
  '--sidebar-primary',
  '--sidebar-primary-foreground',
  '--sidebar-accent',
  '--sidebar-accent-foreground',
  '--sidebar-border',
  '--sidebar-ring',
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-5',
])

function isMergeableCssVarName(name: string): boolean {
  return name.startsWith('--ksp-') || name.startsWith('--el-')
}

/** 仅从 :root { } 块提取变量，避免 .dark 暗色值污染全局 */
function extractCssVarsFromRootBlocks(content: string): Record<string, string> {
  const vars: Record<string, string> = {}
  const rootBlockRegex = /:root\s*\{([^}]*)\}/gs
  let blockMatch: RegExpExecArray | null
  while ((blockMatch = rootBlockRegex.exec(content)) !== null) {
    const cssVarRegex = /--([\w-]+)\s*:\s*([^;]+)/g
    let varMatch: RegExpExecArray | null
    while ((varMatch = cssVarRegex.exec(blockMatch[1])) !== null) {
      vars[`--${varMatch[1]}`] = varMatch[2].trim()
    }
  }
  return vars
}

function extractMergeableCssVarsFromStyle(styleContent: string): Record<string, string> {
  const vars: Record<string, string> = {}
  const cssVarRegex = /--([\w-]+)\s*:\s*([^;]+)/g
  let varMatch: RegExpExecArray | null
  while ((varMatch = cssVarRegex.exec(styleContent)) !== null) {
    const name = `--${varMatch[1]}`
    if (isMergeableCssVarName(name)) {
      vars[name] = varMatch[2].trim()
    }
  }
  return vars
}

function isEstablishedCssVarsFile(content: string): boolean {
  return (
    content.includes('T-S-GLOBAL') ||
    content.includes('React theme.css') ||
    /\.dark\s*\{/.test(content)
  )
}

async function scanAndAggregateStyles(targetPath: string): Promise<StyleAggregateResult> {
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    return {
      success: false,
      totalStyleBlocks: 0,
      scopedStyleBlocks: 0,
      unscopedStyleBlocks: 0,
      totalCssVars: 0,
      extractedCssVars: {},
      mediaQueryCount: 0,
      deepSelectorCount: 0,
      globalStyles: [],
      componentStyles: [],
      warnings: [],
      message: `src目录不存在: ${srcDir}`,
    }
  }

  const componentStyles: StyleBlockInfo[] = []
  const globalStyles: string[] = []
  const allCssVars: Record<string, string> = {}
  const warnings: string[] = []
  let mediaQueryCount = 0
  let deepSelectorCount = 0

  // 扫描所有 .vue 文件
  const vueFiles = readDirRecursive(srcDir).filter(f => VUE_FILE_REGEX.test(f))

  for (const filePath of vueFiles) {
    const content = readFileSafe(filePath)
    if (!content) continue

    // 提取 <style> 块
    const styleBlockRegex = /<style\s*([^>]*)>([\s\S]*?)<\/style>/g
    let match: RegExpExecArray | null
    while ((match = styleBlockRegex.exec(content)) !== null) {
      const attrs = match[1]
      const styleContent = match[2]

      const scoped = /\bscoped\b/.test(attrs)
      const langMatch = attrs.match(/lang=["']?(\w+)/)
      const lang = langMatch ? langMatch[1] : ''

      // 仅从组件样式提取可合并的 --ksp-* / --el-*（禁止扫入主题语义令牌）
      const componentVars = extractMergeableCssVarsFromStyle(styleContent)
      Object.assign(allCssVars, componentVars)

      const hasCssVars = Object.keys(componentVars).length > 0

      const hasMediaQuery = /@media\s/.test(styleContent)
      if (hasMediaQuery) mediaQueryCount++

      const hasDeepSelector = /::v-deep|:deep\(/.test(styleContent)
      if (hasDeepSelector) deepSelectorCount++

      // 提取 @import 引用
      const importRefs: string[] = []
      const importRegex = /@import\s+['"]([^'"]+)['"]/g
      let importMatch: RegExpExecArray | null
      while ((importMatch = importRegex.exec(styleContent)) !== null) {
        importRefs.push(importMatch[1])
      }

      componentStyles.push({
        filePath,
        lang,
        scoped,
        content: styleContent,
        lineCount: styleContent.split('\n').length,
        hasCssVars,
        hasMediaQuery,
        hasDeepSelector,
        importRefs,
      })

      if (!scoped) {
        warnings.push(`组件 ${path.relative(srcDir, filePath)} 有未scoped的样式块`)
      }
    }
  }

  // 扫描全局样式文件
  const assetsDir = path.join(srcDir, 'assets')
  if (fs.existsSync(assetsDir)) {
    const styleExts = ['.css', '.less', '.scss']
    const assetFiles = readDirRecursive(assetsDir)
    for (const af of assetFiles) {
      if (styleExts.some(ext => af.endsWith(ext))) {
        globalStyles.push(af)

        // css-vars.css 由 init/ui-parity 维护；仅 :root 块参与合并，且跳过整文件重写源
        const content = readFileSafe(af)
        if (content) {
          const baseName = path.basename(af)
          if (baseName === 'css-vars.css') {
            Object.assign(allCssVars, extractCssVarsFromRootBlocks(content))
          } else {
            Object.assign(allCssVars, extractCssVarsFromRootBlocks(content))
            Object.assign(allCssVars, extractMergeableCssVarsFromStyle(content))
          }
        }
      }
    }
  }

  const scopedStyleBlocks = componentStyles.filter(s => s.scoped).length
  const unscopedStyleBlocks = componentStyles.filter(s => !s.scoped).length

  return {
    success: true,
    totalStyleBlocks: componentStyles.length,
    scopedStyleBlocks,
    unscopedStyleBlocks,
    totalCssVars: Object.keys(allCssVars).length,
    extractedCssVars: allCssVars,
    mediaQueryCount,
    deepSelectorCount,
    globalStyles,
    componentStyles,
    warnings,
    message: `样式扫描完成: ${componentStyles.length}个样式块, ${Object.keys(allCssVars).length}个CSS变量, ${globalStyles.length}个全局样式文件`,
  }
}

/**
 * 迁移CSS变量到统一的变量文件
 * @param targetPath 目标Vue3项目根路径
 * @param cssVars 提取到的CSS变量映射
 */
async function migrateCssVariables(
  targetPath: string,
  cssVars: Record<string, string>
): Promise<CssVarMigrationResult> {
  if (Object.keys(cssVars).length === 0) {
    return {
      success: true,
      totalVars: 0,
      migratedVars: 0,
      unmappedVars: [],
      cssVarFilePath: '',
      message: '无需迁移CSS变量',
    }
  }

  const assetsDir = path.join(targetPath, 'src/assets')
  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true })
  }

  const cssVarFilePath = path.join(assetsDir, 'css-vars.css')
  const existingContent = fs.existsSync(cssVarFilePath) ? readFileSafe(cssVarFilePath) : ''

  // 已存在 React theme 真值文件时：禁止整文件覆盖（ui-parity 已闭合的浅色 :root + .dark 分块）
  if (existingContent && isEstablishedCssVarsFile(existingContent)) {
    return {
      success: true,
      totalVars: Object.keys(cssVars).length,
      migratedVars: 0,
      unmappedVars: Object.keys(cssVars).filter(
        name => !isMergeableCssVarName(name) && !LOCKED_THEME_CSS_VAR_NAMES.has(name)
      ),
      cssVarFilePath,
      message:
        'css-vars.css 已存在（React theme 真值），跳过 migrateCssVariables；请使用 ksp-global.css 追加 --el-*',
    }
  }

  const safeVars = Object.fromEntries(
    Object.entries(cssVars).filter(([name]) => !LOCKED_THEME_CSS_VAR_NAMES.has(name))
  )
  const varEntries = Object.entries(safeVars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n')

  const content = [
    '/**',
    ' * KSP CSS 变量聚合文件（由 ksp-auto-assembler v3.0 自动生成）',
    ' * 用于统一管理项目级 CSS 变量，确保 React→Vue3 样式一致性',
    ' */',
    ':root {',
    varEntries,
    '}',
    '',
  ].join('\n')

  writeFileSafeWithBackup(cssVarFilePath, content)

  return {
    success: true,
    totalVars: Object.keys(safeVars).length,
    migratedVars: Object.keys(safeVars).length,
    unmappedVars: [],
    cssVarFilePath,
    message: `CSS变量迁移完成: ${Object.keys(safeVars).length}个变量已写入 ${path.relative(targetPath, cssVarFilePath)}`,
  }
}

/**
 * 验证样式隔离——确保所有组件 <style> 都有 scoped
 * @param targetPath 目标Vue3项目根路径
 */
function validateStyleIsolation(targetPath: string): StyleIsolationVerifyResult {
  const srcDir = path.join(targetPath, 'src')
  const vueFiles = readDirRecursive(srcDir).filter(f => VUE_FILE_REGEX.test(f))

  const unscopedComponents: string[] = []
  const potentialLeaks: string[] = []
  let scopedComponents = 0

  for (const filePath of vueFiles) {
    const content = readFileSafe(filePath)
    if (!content) continue

    // 检查是否有 <style> 块
    const styleBlockRegex = /<style\s*([^>]*)>/g
    let match: RegExpExecArray | null
    let hasStyle = false
    let hasScoped = false

    while ((match = styleBlockRegex.exec(content)) !== null) {
      hasStyle = true
      if (/\bscoped\b/.test(match[1])) {
        hasScoped = true
      }
    }

    if (hasStyle) {
      if (hasScoped) {
        scopedComponents++
      } else {
        unscopedComponents.push(path.relative(targetPath, filePath))
      }
    }

    // 检测潜在泄漏：非scoped样式中的宽泛选择器
    const unscopedStyleRegex = /<style(?![^>]*\bscoped\b)[^>]*>([\s\S]*?)<\/style>/g
    let unscopedMatch: RegExpExecArray | null
    while ((unscopedMatch = unscopedStyleRegex.exec(content)) !== null) {
      const styleContent = unscopedMatch[1]
      // 检测过于宽泛的选择器（如直接标签选择器，不含class约束）
      const broadSelectorRegex = /^\s*(body|html|div|span|p|h[1-6]|ul|ol|li|table|tr|td|th|a|button|input|select|textarea)\s*\{[^}]*\}/gm
      if (broadSelectorRegex.test(styleContent)) {
        potentialLeaks.push(`${path.relative(targetPath, filePath)}: 含宽泛标签选择器`)
      }
    }
  }

  return {
    passed: unscopedComponents.length === 0 && potentialLeaks.length === 0,
    totalComponents: vueFiles.length,
    scopedComponents,
    unscopedComponents,
    potentialLeaks,
    message: unscopedComponents.length === 0
      ? `样式隔离验证通过: ${scopedComponents}个组件均scoped`
      : `${unscopedComponents.length}个组件缺少scoped, ${potentialLeaks.length}个潜在泄漏`,
  }
}

/**
 * 验证响应式布局完整性——确保 media query 和 flex/grid 完整迁移
 * @param targetPath 目标Vue3项目根路径
 */
function validateResponsiveLayout(targetPath: string): ResponsiveLayoutVerifyResult {
  const srcDir = path.join(targetPath, 'src')
  const vueFiles = readDirRecursive(srcDir).filter(f => VUE_FILE_REGEX.test(f))

  let totalMediaQueries = 0
  const missingMediaQueries: string[] = []
  let flexCount = 0
  let gridCount = 0
  let tableCount = 0

  for (const filePath of vueFiles) {
    const content = readFileSafe(filePath)
    if (!content) continue

    // 统计 media query
    const mediaMatches = content.match(/@media\s[^{]+/g) || []
    totalMediaQueries += mediaMatches.length

    // 检查是否有 template 中使用了响应式 class 但 style 中缺少对应断点
    const templateMatch = content.match(/<template>([\s\S]*?)<\/template>/)
    if (templateMatch) {
      const templateContent = templateMatch[1]

      // 检测常见的响应式 class（如 hidden-md, visible-lg 等）
      const responsiveClassRegex = /\b(hidden|visible|show|hide)-(xs|sm|md|lg|xl|xxl)\b/gi
      const responsiveClasses = templateContent.match(responsiveClassRegex) || []

      if (responsiveClasses.length > 0) {
        // 检查对应的 style 块中是否有对应断点
        const styleContent = content.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []
        const allStyle = styleContent.join(' ')

        for (const rc of [...new Set(responsiveClasses)]) {
          const breakpoint = rc.match(/(xs|sm|md|lg|xl|xxl)/i)?.[1]?.toLowerCase()
          if (breakpoint && !allStyle.includes(breakpoint)) {
            missingMediaQueries.push(`${path.relative(targetPath, filePath)}: 使用了${rc}但style中缺少对应断点`)
          }
        }
      }
    }

    // 统计布局方式
    const allStyle = (content.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join(' ')
    flexCount += (allStyle.match(/display\s*:\s*flex/g) || []).length
    gridCount += (allStyle.match(/display\s*:\s*grid/g) || []).length
    tableCount += (allStyle.match(/display\s*:\s*table/g) || []).length
  }

  return {
    passed: missingMediaQueries.length === 0,
    totalMediaQueries,
    migratedMediaQueries: totalMediaQueries - missingMediaQueries.length,
    missingMediaQueries,
    flexGridUsage: { flexCount, gridCount, tableCount },
    message: missingMediaQueries.length === 0
      ? `响应式布局验证通过: ${totalMediaQueries}个断点, flex=${flexCount}, grid=${gridCount}`
      : `${missingMediaQueries.length}个响应式断点缺失`,
  }
}

/**
 * 验证Element Plus组件属性对齐——确保React版Element UI属性完整映射到Vue版
 * @param targetPath 目标Vue3项目根路径
 */
function validateElementPropAlignment(targetPath: string): ElementPropAlignResult {
  const srcDir = path.join(targetPath, 'src')
  const vueFiles = readDirRecursive(srcDir).filter(f => VUE_FILE_REGEX.test(f))

  // React Element UI → Vue Element Plus 常见属性映射差异
  const propMappings: Record<string, { react: string; vue: string; issue: string }[]> = {
    'ElTable': [
      { react: 'bordered', vue: 'border', issue: '属性名不同' },
      { react: 'rowClassName', vue: 'row-class-name', issue: '命名风格不同' },
      { react: 'headerRowClassName', vue: 'header-row-class-name', issue: '命名风格不同' },
    ],
    'ElButton': [
      { react: 'type="primary"', vue: 'type="primary"', issue: '相同但需验证' },
    ],
    'ElInput': [
      { react: 'onPressEnter', vue: '@keyup.enter', issue: '事件名不同' },
      { react: 'allowClear', vue: 'clearable', issue: '属性名不同' },
    ],
    'ElSelect': [
      { react: 'onSearch', vue: '@visible-change / filterable', issue: '事件机制不同' },
      { react: 'onDropdownVisibleChange', vue: '@visible-change', issue: '事件名不同' },
    ],
    'ElForm': [
      { react: 'validateTrigger', vue: 'validate-event', issue: '验证触发机制不同' },
    ],
    'ElDialog': [
      { react: 'visible', vue: 'model-value / v-model', issue: '受控模式不同' },
      { react: 'onClose', vue: '@close', issue: '事件名不同' },
      { react: 'afterClose', vue: '@closed', issue: '事件时序不同' },
    ],
    'ElTabs': [
      { react: 'onChange', vue: '@tab-change', issue: '事件名不同' },
      { react: 'activeKey', vue: 'model-value / v-model', issue: '受控模式不同' },
    ],
    'ElPagination': [
      { react: 'onChange', vue: '@current-change', issue: '事件名不同' },
      { react: 'showSizeChanger', vue: ':page-sizes', issue: '实现方式不同' },
    ],
  }

  const misaligned: ElementPropAlignResult['misaligned'] = []
  let totalChecked = 0

  for (const filePath of vueFiles) {
    const content = readFileSafe(filePath)
    if (!content) continue

    const templateMatch = content.match(/<template>([\s\S]*?)<\/template>/)
    if (!templateMatch) continue

    const templateContent = templateMatch[1]

    for (const [component, mappings] of Object.entries(propMappings)) {
      // 检查是否使用了该组件
      const componentRegex = new RegExp(`<${component}[\\s>]`, 'g')
      if (!componentRegex.test(templateContent)) continue

      for (const mapping of mappings) {
        totalChecked++
        // 检查是否仍有React风格的属性
        const reactAttrRegex = new RegExp(`${mapping.react}(?!=)`, 'i')
        if (reactAttrRegex.test(templateContent)) {
          misaligned.push({
            component,
            reactProp: mapping.react,
            vueProp: mapping.vue,
            issue: mapping.issue,
          })
        }
      }
    }
  }

  return {
    passed: misaligned.length === 0,
    totalChecked,
    aligned: totalChecked - misaligned.length,
    misaligned,
    message: misaligned.length === 0
      ? `Element属性对齐验证通过: ${totalChecked}处已检查`
      : `${misaligned.length}处Element属性未对齐`,
  }
}

/**
 * 验证全局样式完整性——确保 base.css / theme.css 等全局样式文件存在且内容正确
 * @param targetPath 目标Vue3项目根路径
 */
async function validateGlobalStyleIntegrity(targetPath: string): Promise<ValidationResult> {
  const errors: string[] = []
  const warnings: string[] = []

  const assetsDir = path.join(targetPath, 'src/assets')

  // 检查关键全局样式文件
  const requiredFiles: { path: string; desc: string }[] = [
    { path: path.join(assetsDir, 'base.css'), desc: '基础样式（KSP必需）' },
  ]

  for (const req of requiredFiles) {
    if (!fs.existsSync(req.path)) {
      errors.push(`${req.desc}缺失: ${req.path}`)
    }
  }

  // 检查 main.ts 中是否导入了全局样式
  const mainTsPath = path.join(targetPath, 'src/main.ts')
  if (fs.existsSync(mainTsPath)) {
    const mainTsContent = readFileSafe(mainTsPath)
    if (mainTsContent && !mainTsContent.includes("import 'element-plus/dist/index.css'")) {
      warnings.push('main.ts 未导入 element-plus/dist/index.css')
    }
    if (mainTsContent && !mainTsContent.includes("import 'element-plus/theme-chalk/dark/css-vars.css'")) {
      warnings.push('main.ts 未导入 element-plus/theme-chalk/dark/css-vars.css（暗黑模式支持）')
    }
    if (mainTsContent && !mainTsContent.includes('@/assets/base.css')) {
      warnings.push('main.ts 未导入 @/assets/base.css')
    }
  }

  // 检查 CSS 变量文件是否已导入
  const cssVarsPath = path.join(assetsDir, 'css-vars.css')
  if (fs.existsSync(cssVarsPath) && mainTsPath) {
    const mainTsContent = readFileSafe(mainTsPath)
    if (mainTsContent && !mainTsContent.includes('css-vars.css')) {
      warnings.push('CSS变量文件已生成但未在main.ts中导入')
    }
  }

  // 检查是否有残留的 React 样式导入
  const srcDir = path.join(targetPath, 'src')
  const allFiles = readDirRecursive(srcDir)
  for (const f of allFiles) {
    if (!f.endsWith('.vue') && !f.endsWith('.ts') && !f.endsWith('.js')) continue
    const content = readFileSafe(f)
    if (!content) continue
    if (/import\s+.*['"]\.css$/m.test(content) && content.includes('antd') || content.includes('ant-design')) {
      errors.push(`${path.relative(targetPath, f)} 可能残留了 antd 样式导入`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

export {
  // 核心入口
  assembleProject,

  // 路由组装
  generateRouteTable,
  parsePageRoute,
  generateRouteCode,

  // API组装
  scanAndAggregateApi,
  extractApiCalls,
  generateApiModule,
  generateApiTypes,

  // 状态组装
  scanAndAggregateStore,
  extractStateUsage,
  generateStoreModule,
  checkStoreNameConflicts,

  // 全局组件注册
  generateComponentRegistration,

  // 入口文件补齐
  patchMainTs,
  patchLibTs,
  validateApiTypes,
  validateStoreAggregation,

  // 引用修复
  fixAllImports,
  fixFileImports,
  replaceBannedApis,
  sortImports,

  // 工具函数
  normalizePath,
  toPascalCase,
  toCamelCase,
  toKebabCase,

  // v2.0 企业级增强
  generateTraceId,
  loadAssembleConfig,
  buildNestedRouteTree,
  generateNestedRouteCode,
  detectDynamicParams,
  flattenRoutes,
  detectCircularDependencies,
  scanExistingGuards,
  generateEnhancedRouterHooks,
  writeAssembleLog,
  writeFileSafeWithBackup,
  backupFile,

  // v3.0 样式完整性验证（像素级对齐关键）
  scanAndAggregateStyles,
  migrateCssVariables,
  validateStyleIsolation,
  validateResponsiveLayout,
  validateElementPropAlignment,
  validateGlobalStyleIntegrity,
}

// 类型导出
export type {
  AssembleResult,
  RouteTableResult,
  RouteInfo,
  ApiAggregateResult,
  ApiCallInfo,
  ApiModuleFile,
  StoreAggregateResult,
  StateUsageInfo,
  StateAction,
  StoreModuleFile,
  ConflictCheckResult,
  ComponentRegistrationResult,
  FilePatchResult,
  ImportFixResult,
  ImportFixDetail,
  ValidationResult,
  StyleBlockInfo,
  StyleAggregateResult,
  CssVarMigrationResult,
  StyleIsolationVerifyResult,
  ResponsiveLayoutVerifyResult,
  ElementPropAlignResult,
  CircularDependencyResult,
  AssembleConfig,
}

/**
 * API类型生成辅助函数
 */
function generateApiTypes(apiCalls: ApiCallInfo[]): string {
  const types: string[] = []

  for (const call of apiCalls) {
    const pascalName = toPascalCase(call.functionName)
    types.push(`interface ${pascalName}Params {
  // TODO: 定义请求参数
}`)
    types.push(`interface ${pascalName}Response {
  // TODO: 定义响应类型
}`)
  }

  return types.join('\n\n')
}
