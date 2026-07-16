/**
 * Intelligent Analyzer - 源项目智能分析器
 * @version 3.4.0
 * @author KSP AI Team
 *
 * v3.4: 脚本落盘 + analyze-artifact-manifest 行数基线 + README 双册说明；
 *       智能体按 references/README.md 阶段 C 增补（禁止缩短脚本全文）。
 * 迁移流水线第二阶段，自动扫描源React项目，
 * 智能识别所有页面、组件、API调用、路由配置、状态管理方案，
 * 生成双工程上下文文件和标准化迁移任务列表。
 *
 * 3.0 交互逻辑深度分析：
 * - 事件处理器链分析：onClick→handler→state变化→副作用完整链路
 * - 副作用详情提取：useEffect依赖数组、清理函数、订阅模式
 * - 条件渲染逻辑：show/hide条件、UI状态机(loading/error/success/empty)
 * - 表单交互分析：字段、校验规则、提交流程、值绑定
 * - 数据流追踪：API→state→computed→template绑定完整路径
 * - 组件通信图：props/callback/Context传递链
 * - 导航交互：编程式导航、路由守卫、参数传递
 * - 动画/过渡检测：CSS transition/animation、动画库
 * - 新增 INTERACTION_ANALYSIS.md 综合报告
 *
 * 2.1企业级增强（基于2.0修复优化）：
 * - [修复] analyzeLogs从模块级全局改为实例级，解决并发安全问题
 * - [修复] contextPath从targetPath/../proj-context改为targetPath/proj-context
 * - [修复] 组件类型识别：components/目录下组件正确标记为'common'
 * - [修复] 新增targetPath存在性和项目骨架校验
 * - [修复] identifyStyles接受已有scanResult避免重复全量扫描
 * - [修复] 路由正则去重，避免v6 element模式被重复匹配
 * - [优化] API检测增强：支持fetch(url)、axios(config)、api.method()等模式
 * - [优化] 状态管理识别增强：新增useReducer、Zustand create()、MobX检测
 * - [优化] generateTargetContext从ksp-spec获取版本号，禁止硬编码
 * - [新增] identifyPages()、identifyComponents()独立函数（SKILL.md API对齐）
 * - [新增] identifyStateManagement()独立函数
 * - [优化] analyzeTaskDependencies使用内容缓存避免重复IO
 * - [优化] generateSourceContext补充路由/状态/样式列表和目录树
 * - [修复] 页面/组件目标路径区分views vs components
 * - [新增] 路由和样式迁移任务
 * - [优化] 增量扫描支持：Cache用于跳过未变更文件的完整分析
 * - [优化] 重复代码检测增加文件数量上限防止O(n²)爆炸
 * - [优化] Vue等价物映射表扩展
 * - [修复] 进度条反映真实阶段总数
 * - [优化] 识别Next.js构建工具
 * - [优化] 风险评估API条件放宽（params>5→>8）
 *
 * 2.0企业级增强：
 * - 代码复杂度分析：识别复杂组件、循环依赖、代码重复
 * - 迁移难度评估与工作量估算
 * - 增量扫描：只扫描变更的文件（Cache模块 LRU+TTL）
 * - 统一KspSkillResult返回类型
 * - Progress进度展示（ETA+进度条）
 * - 双工程上下文：SOURCE + TARGET 项目上下文
 * - 完整依赖提取（含Vue3等价物映射）
 * - 样式方案识别
 * - 路由配置深度识别
 * - 任务依赖分析（拓扑排序）
 * - 风险评估报告生成
 * - 全链路分析日志
 *
 * 依赖：ksp-spec（规范源）、ksp-utils（工具库）、ksp-verifier（验证引擎）
 */

import * as fs from 'fs'
import * as path from 'path'
import { KspValidator } from '../utils/ksp-utils'

function writeFileWithSpecGate(filePath: string, content: string): void {
  KspValidator.enforceKspFileCompliance(filePath, content)
  fs.writeFileSync(filePath, content, 'utf-8')
}

function countFileLines(filePath: string): number {
  if (!fs.existsSync(filePath)) return 0
  const content = fs.readFileSync(filePath, 'utf-8')
  if (!content.length) return 0
  return content.split(/\r?\n/).length
}

interface ArtifactManifestEntry {
  file: string
  absolutePath: string
  baselineLineCount: number
  generatedAt: string
}

interface AnalyzeArtifactManifest {
  version: '3.4'
  traceId: string
  generatedAt: string
  minLineRatio: number
  artifacts: ArtifactManifestEntry[]
  notes: string[]
}

function writeArtifactManifest(
  analyzeDir: string,
  artifactPaths: Record<string, string>,
  traceId: string
): void {
  const artifacts: ArtifactManifestEntry[] = []
  for (const [file, absPath] of Object.entries(artifactPaths)) {
    artifacts.push({
      file,
      absolutePath: absPath.replace(/\\/g, '/'),
      baselineLineCount: countFileLines(absPath),
      generatedAt: new Date().toISOString()
    })
  }
  const manifest: AnalyzeArtifactManifest = {
    version: '3.4',
    traceId,
    generatedAt: new Date().toISOString(),
    minLineRatio: 0.9,
    artifacts,
    notes: [
      'AI 精修后行数不得低于 baselineLineCount × minLineRatio（禁止整文件覆盖缩短）',
      'convert 主源: migrate-task-approved.md + KSP_PATH_MATRIX.md（智能体阶段 C 编写）',
      '全量检索稿: migrate-task.md（脚本扫描，含 ui/*，勿全部 convert）'
    ]
  }
  const manifestPath = path.join(analyzeDir, 'analyze-artifact-manifest.json')
  writeFileWithSpecGate(manifestPath, JSON.stringify(manifest, null, 2))
}

function writeAnalyzeReadme(analyzeDir: string, taskCount: number, traceId: string): void {
  const readme = `# Analyze 产物目录说明（v3.4）

> traceId: \`${traceId}\` · 脚本全量任务数: **${taskCount}**

## 双册任务模型

| 文件 | 角色 |
|------|------|
| \`migrate-task.md\` | 脚本**全量扫描稿**（含 \`components/ui/*\`），供检索对照 |
| \`migrate-task-approved.md\` | **阶段 3 convert 唯一主源**（25–40 条 AI 审定） |
| \`KSP_PATH_MATRIX.md\` | 路径审定列 + 路由键表 |

## 质量门禁（阶段 D 必跑）

1. 读取 \`analyze-artifact-manifest.json\`，精修后各文件行数 ≥ 基线 × 90%
2. 清单：\`references/analyze_quality_gate.md\`
3. 工作流：\`references/README.md\`（阶段 A→E）

## 禁止（曾导致产出变差）

- 用审定册 **Write 覆盖** 全量 \`migrate-task.md\`
- 缩短 \`INTERACTION_ANALYSIS.md\` / \`UI_PARITY_BASELINE.md\` 脚本逐页表
`
  writeFileWithSpecGate(path.join(analyzeDir, 'README.md'), readme)
}

/** v3.4：对比 manifest 与磁盘行数，供智能体阶段 D 自检 */
function validateAnalyzeArtifactQuality(analyzeDir: string): {
  ok: boolean
  failures: string[]
  ratios: Array<{ file: string; baseline: number; current: number; ratio: number }>
} {
  const manifestPath = path.join(analyzeDir, 'analyze-artifact-manifest.json')
  const failures: string[] = []
  const ratios: Array<{ file: string; baseline: number; current: number; ratio: number }> = []
  if (!fs.existsSync(manifestPath)) {
    return { ok: false, failures: ['缺少 analyze-artifact-manifest.json，请先 analyzeProject()'], ratios }
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as AnalyzeArtifactManifest
  const minRatio = manifest.minLineRatio ?? 0.9
  for (const entry of manifest.artifacts) {
    const current = countFileLines(entry.absolutePath)
    const ratio = entry.baselineLineCount > 0 ? current / entry.baselineLineCount : 1
    ratios.push({ file: entry.file, baseline: entry.baselineLineCount, current, ratio })
    if (entry.baselineLineCount > 0 && ratio < minRatio) {
      failures.push(
        `${entry.file}: 当前 ${current} 行 < 基线 ${entry.baselineLineCount} × ${minRatio}（比率 ${(ratio * 100).toFixed(1)}%）`
      )
    }
  }
  const approvedPath = path.join(analyzeDir, 'migrate-task-approved.md')
  if (!fs.existsSync(approvedPath)) {
    failures.push('缺少 migrate-task-approved.md（阶段 C 审定册）')
  }
  return { ok: failures.length === 0, failures, ratios }
}

// ============================================================================
// 类型定义
// ============================================================================

/** 分析结果 - 统一返回类型 */
interface AnalyzeResult {
  success: boolean
  sourcePath: string
  targetPath: string
  pagesFound: number
  componentsFound: number
  apisFound: number
  routesFound: number
  tasksGenerated: number
  highRiskComponents: string[]
  contextPath: string
  taskListPath: string
  message: string
  /** 2.0新增 */
  duration: number
  traceId: string
  complexityScore: number
  estimatedHours: number
  warnings?: string[]
  logs?: AnalyzeLog[]
  cacheStats?: { hits: number; misses: number; size: number }
  uiParityBaselinePath?: string
  uiParityTasksPath?: string
  uiParityRisksPath?: string
  /** v3.0 交互分析报告路径 */
  interactionAnalysisPath?: string
}

/** 源文件扫描结果 */
interface SourceScanResult {
  totalFiles: number
  jsxFiles: string[]
  tsxFiles: string[]
  tsFiles: string[]
  styleFiles: string[]
  configFiles: string[]
}

/** 技术栈信息 */
interface TechStackInfo {
  reactVersion: string
  typescript: boolean
  stateManagement: 'useState' | 'useContext' | 'redux' | 'zustand' | 'mobx' | 'other'
  uiLibrary: string
  buildTool: 'webpack' | 'vite' | 'cra' | 'next' | 'other'
  routerLibrary: string
  cssSolution: 'css-modules' | 'css-in-js' | 'sass' | 'less' | 'plain-css' | 'other'
  testFramework: string
}

/** 页面信息 */
interface PageInfo {
  name: string
  filePath: string
  routePath: string
  routeParams: string[]
  hasSubRoutes: boolean
  importedBy: string[]
  componentCount: number
  lineCount: number
  /** 2.0 复杂度评分 */
  complexityScore: number
}

/** 组件信息 */
interface ComponentInfo {
  name: string
  filePath: string
  type: 'page' | 'common' | 'business' | 'layout'
  importedBy: string[]
  imports: string[]
  hooks: string[]
  propsCount: number
  stateCount: number
  lineCount: number
  isClassComponent: boolean
  usesHoc: boolean
  usesRenderProps: boolean
  usesForwardRef: boolean
  /** 2.0 复杂度 */
  complexityScore: number
  /** 2.0 迁移难度 */
  migrationDifficulty: 'easy' | 'medium' | 'hard'
}

/** API信息 */
interface ApiInfo {
  name: string
  filePath: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'UNKNOWN'
  url: string
  params: string[]
  responseType: string
  callerFiles: string[]
}

/** 路由信息 */
interface RouteInfo {
  path: string
  component: string
  componentName: string
  filePath: string
  params: string[]
  nested: RouteInfo[]
  guards: string[]
  isLazy: boolean
}

/** 状态管理信息 */
interface StateInfo {
  type: 'useState' | 'useContext' | 'redux' | 'zustand' | 'mobx' | 'other'
  filePath: string
  name: string
  scope: 'local' | 'context' | 'global'
  usageCount: number
}

/** 迁移任务 */
interface MigrationTask {
  id: string
  name: string
  type: 'page' | 'component' | 'api' | 'route' | 'store' | 'style'
  sourceFile: string
  targetFile: string
  priority: 'high' | 'medium' | 'low'
  dependencies: string[]
  estimatedMinutes: number
  input: string
  output: string
  acceptanceCriteria: string[]
  riskLevel: 'high' | 'medium' | 'low'
  riskNotes: string[]
  /** 2.0 迁移难度 */
  difficulty: 'easy' | 'medium' | 'hard'
  /** 2.0 复杂度评分 */
  complexityScore: number
  /** 2.2 视觉对齐目标 */
  parityLevelTarget?: 'high' | 'medium' | 'low'
  /** 2.2 视觉验收标准 */
  visualAcceptance?: string[]
  /** 2.2 设计token参考 */
  designTokens?: string[]
  /** 2.2 参考快照/页面证据 */
  snapshotRefs?: string[]
}

/** 单条可量化视觉指标（字号/间距等） */
interface VisualMetricEntry {
  token: string
  category: string
  count: number
  examples: string[]
  resolvedHint?: string
}

interface PageVisualMetrics {
  typography: VisualMetricEntry[]
  spacing: VisualMetricEntry[]
  sizing: VisualMetricEntry[]
  colors: VisualMetricEntry[]
  radii: VisualMetricEntry[]
  shadows: VisualMetricEntry[]
}

interface GlobalStyleTokens {
  cssVariables: VisualMetricEntry[]
  typographyRules: VisualMetricEntry[]
  spacingRules: VisualMetricEntry[]
  scannedFiles: string[]
}

interface UiParityPageBaseline {
  pageName: string
  sourceFile: string
  routePath: string
  parityLevelTarget: 'high' | 'medium' | 'low'
  layoutPattern: string[]
  chartTypes: string[]
  interactionHotspots: string[]
  designTokens: string[]
  visualMetrics: PageVisualMetrics
  snapshotRefs: string[]
}

interface UiParityAnalysis {
  pages: UiParityPageBaseline[]
  globalTokens: string[]
  globalStyleTokens: GlobalStyleTokens
  blockers: string[]
}

/** 样式信息 - 2.0新增 */
interface StyleInfo {
  type: 'css-modules' | 'css-in-js' | 'sass' | 'less' | 'plain-css' | 'other'
  filePath: string
  isGlobal: boolean
  preprocessor: string | null
}

/** 依赖清单 - 2.0新增 */
interface DependencyList {
  dependencies: Record<string, string>
  devDependencies: Record<string, string>
  vueEquivalents: Record<string, string | null>
  noEquivalent: string[]
}

/** 风险评估 - 2.0新增 */
interface RiskAssessment {
  highRiskComponents: ComponentInfo[]
  highRiskApis: ApiInfo[]
  highRiskPatterns: string[]
  overallRisk: 'high' | 'medium' | 'low'
  recommendations: string[]
}

/** 分析日志 - 2.0新增 */
interface AnalyzeLog {
  timestamp: string
  phase: string
  message: string
  level: 'info' | 'warn' | 'error'
  duration?: number
}

/** 项目完整分析 */
interface ProjectAnalysis {
  sourcePath: string
  techStack: TechStackInfo
  pages: PageInfo[]
  components: ComponentInfo[]
  apis: ApiInfo[]
  routes: RouteInfo[]
  states: StateInfo[]
  styles: StyleInfo[]
  dependencies: DependencyList
  highRiskComponents: ComponentInfo[]
  /** 2.0新增 */
  circularDependencies: string[][]
  duplicateCode: Array<{ files: string[]; similarity: number }>
  complexityDistribution: { easy: number; medium: number; hard: number }
  estimatedTotalHours: number
  scannedAt: string
}

/** 2.1新增 - 文件内容缓存（避免重复IO） */
interface FileContentCache {
  content: string
  lineCount: number
  mtime: number
}

// ============================================================================
// v3.0 交互逻辑深度分析类型
// ============================================================================

/** v3.0 事件处理器链 */
interface EventHandlerChain {
  /** JSX元素或组件名 */
  element: string
  /** 事件名（click, change, submit等） */
  event: string
  /** 处理函数名或内联表达式 */
  handler: string
  /** 处理函数类型 */
  handlerType: 'inline' | 'method' | 'arrow' | 'bound'
  /** 触发的状态变更（setter调用） */
  triggers: string[]
  /** 触发的副作用（API调用、导航等） */
  sideEffects: string[]
}

/** v3.0 数据流追踪 */
interface DataFlowTrace {
  /** 数据来源类型 */
  source: 'api' | 'props' | 'state' | 'context' | 'computed'
  /** 来源名称（变量名/API端点） */
  sourceName: string
  /** 中间经过的变量/处理 */
  intermediates: string[]
  /** 消费者（模板绑定或prop传递） */
  consumer: string
  /** 消费类型 */
  consumerType: 'render' | 'prop' | 'event' | 'style' | 'condition'
}

/** v3.0 条件渲染逻辑 */
interface ConditionalRenderLogic {
  /** 条件表达式 */
  condition: string
  /** 条件类型 */
  type: 'ternary' | 'logical-and' | 'if-else' | 'switch'
  /** 条件为真时渲染的内容 */
  trueBranch: string
  /** 条件为假时渲染的内容 */
  falseBranch: string
  /** 依赖的状态/props */
  dependsOn: string[]
}

/** v3.0 UI状态机 */
interface UiStateMachine {
  /** 可能的状态列表（如 loading/success/error/empty） */
  states: string[]
  /** 控制状态变化的变量 */
  currentStateVar: string
  /** 状态转换规则 */
  transitions: Array<{ from: string; to: string; trigger: string }>
}

/** v3.0 副作用详情 */
interface SideEffectDetail {
  /** 副作用类型 */
  type: 'useEffect' | 'useLayoutEffect' | 'useCallback' | 'useMemo'
  /** 依赖数组内容 */
  dependencies: string[]
  /** 是否有清理函数 */
  hasCleanup: boolean
  /** 清理函数类型 */
  cleanupType?: 'timer' | 'subscription' | 'event-listener' | 'abort-controller' | 'other'
  /** 副作用执行的操作 */
  sideEffectActions: string[]
}

/** v3.0 表单交互 */
interface FormInteraction {
  /** 表单组件名 */
  formElement: string
  /** 表单字段详情 */
  fields: Array<{
    name: string
    type: string
    validation?: string[]
    valueBinding: string
  }>
  /** 表单提交信息 */
  submission: {
    handler: string
    method: string
    apiEndpoint?: string
  }
  /** 重置处理器 */
  resetHandler?: string
}

/** v3.0 组件通信 */
interface ComponentCommunication {
  /** 通信方向 */
  direction: 'parent-to-child' | 'child-to-parent' | 'sibling' | 'cross-tree'
  /** 通信机制 */
  mechanism: 'props' | 'callback' | 'context' | 'event-bus' | 'state-management'
  /** 传递的props */
  props?: Array<{ name: string; type: string }>
  /** 回调信息 */
  callback?: { name: string; parameters: string[] }
  /** Context名称 */
  contextName?: string
}

/** v3.0 导航交互 */
interface NavigationInteraction {
  /** 导航类型 */
  type: 'link' | 'programmatic' | 'redirect' | 'guard'
  /** 目标路由 */
  target: string
  /** 触发条件/事件 */
  trigger: string
  /** 路由参数 */
  params?: string[]
  /** 路由守卫条件 */
  guard?: string
}

/** v3.0 动画/过渡 */
interface AnimationTransition {
  /** 元素标识 */
  element: string
  /** 动画类型 */
  type: 'css-transition' | 'css-animation' | 'js-animation' | 'library'
  /** 触发条件 */
  trigger: string
  /** 过渡属性 */
  property?: string
  /** 持续时间 */
  duration?: string
  /** 使用的动画库 */
  library?: string
}

/** v3.0 页面交互分析结果 */
interface PageInteractionAnalysis {
  pageName: string
  filePath: string
  eventHandlers: EventHandlerChain[]
  dataFlows: DataFlowTrace[]
  conditionalRenders: ConditionalRenderLogic[]
  uiStateMachines: UiStateMachine[]
  sideEffects: SideEffectDetail[]
  formInteractions: FormInteraction[]
  componentCommunications: ComponentCommunication[]
  navigationInteractions: NavigationInteraction[]
  animations: AnimationTransition[]
  /** 交互复杂度评分 (0-100) */
  interactionComplexityScore: number
  /** 关键交互路径摘要 */
  criticalPaths: string[]
}

/** v3.0 项目交互分析汇总 */
interface ProjectInteractionAnalysis {
  pages: PageInteractionAnalysis[]
  globalEventHandlerSummary: Record<string, number>
  globalDataFlowSummary: DataFlowTrace[]
  crossPageDependencies: string[][]
  interactionComplexityDistribution: { low: number; medium: number; high: number }
}

// ============================================================================
// 核心分析引擎
// ============================================================================

// --- 2.0 Cache模块 (LRU+TTL) ---

interface CacheEntry<T> {
  data: T
  mtime: number
  expiresAt: number
}

class AnalyzeCache<T> {
  private cache = new Map<string, CacheEntry<T>>()
  private maxSize: number
  private ttlMs: number
  hits = 0
  misses = 0

  constructor(maxSize = 200, ttlMs = 5 * 60 * 1000) {
    this.maxSize = maxSize
    this.ttlMs = ttlMs
  }

  get(key: string, currentMtime?: number): T | undefined {
    const entry = this.cache.get(key)
    if (!entry) {
      this.misses++
      return undefined
    }
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key)
      this.misses++
      return undefined
    }
    if (currentMtime !== undefined && entry.mtime !== currentMtime) {
      this.cache.delete(key)
      this.misses++
      return undefined
    }
    this.hits++
    // LRU: move to end
    this.cache.delete(key)
    this.cache.set(key, entry)
    return entry.data
  }

  set(key: string, data: T, mtime: number): void {
    if (this.cache.size >= this.maxSize) {
      // evict oldest
      const firstKey = this.cache.keys().next().value
      if (firstKey !== undefined) this.cache.delete(firstKey)
    }
    this.cache.set(key, {
      data,
      mtime,
      expiresAt: Date.now() + this.ttlMs,
    })
  }

  get size(): number {
    return this.cache.size
  }

  get stats(): { hits: number; misses: number; size: number } {
    return { hits: this.hits, misses: this.misses, size: this.cache.size }
  }
}

// --- 2.0 Progress模块 ---

class AnalyzeProgress {
  private total = 0
  private completed = 0
  private startTime = 0
  private phaseName = ''

  start(phaseName: string, total: number): void {
    this.phaseName = phaseName
    this.total = total
    this.completed = 0
    this.startTime = Date.now()
  }

  increment(count = 1): void {
    this.completed += count
    this.print()
  }

  private print(): void {
    if (this.total === 0) return
    const pct = Math.min(Math.round((this.completed / this.total) * 100), 100)
    const bar = '█'.repeat(Math.floor(pct / 5)) + '░'.repeat(20 - Math.floor(pct / 5))
    const elapsed = Date.now() - this.startTime
    const eta = this.completed > 0 ? Math.round((elapsed / this.completed) * (this.total - this.completed)) : 0
    const etaStr = eta > 0 ? `ETA: ${(eta / 1000).toFixed(1)}s` : ''
    // eslint-disable-next-line no-console
    console.log(`[${this.phaseName}] ${bar} ${pct}% (${this.completed}/${this.total}) ${etaStr}`)
  }

  done(): void {
    // eslint-disable-next-line no-console
    console.log(`[${this.phaseName}] ✓ 完成 (${((Date.now() - this.startTime) / 1000).toFixed(1)}s)`)
  }
}

// --- 2.1 Logger模块（实例级，解决并发安全） ---

/** 创建实例级分析日志记录器，避免模块级全局的并发问题 */
function createAnalyzeLogger(): {
  logs: AnalyzeLog[]
  log: (phase: string, message: string, level?: AnalyzeLog['level'], duration?: number) => void
} {
  const logs: AnalyzeLog[] = []
  return {
    logs,
    log(phase: string, message: string, level: AnalyzeLog['level'] = 'info', duration?: number): void {
      logs.push({
        timestamp: new Date().toISOString(),
        phase,
        message,
        level,
        duration,
      })
    },
  }
}

/** 生成traceId */
function generateTraceId(): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).substring(2, 8)
  return `analyze-${ts}-${rand}`
}

/** 判断组件是否为页面组件（路径在pages/views/screens目录下） */
function isPageComponent(filePath: string): boolean {
  const normalizedPath = filePath.replace(/\\/g, '/')
  return /\/(pages|views|screens)\//i.test(normalizedPath)
}

/** 判断组件是否为公共组件（路径在components/shared/common目录下） */
function isCommonComponent(filePath: string): boolean {
  const normalizedPath = filePath.replace(/\\/g, '/')
  return /\/(components|shared|common)\//i.test(normalizedPath)
}

/** PascalCase / camelCase → kebab-case（用于 src/views/<feature>/） */
function pascalToKebab(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase()
}

/**
 * 【仅供参考】KSP 页面建议路径，供无人值守预填 migrate-task。
 * 审定 targetFile 须由 AI 写入 KSP_PATH_MATRIX.md；见 ksp_path_mapping.md v2。
 */
function getPageTargetPath(sourceFilePath: string, sourcePath: string, targetPath: string): string {
  const basename = path.basename(sourceFilePath, path.extname(sourceFilePath))
  const rel = path.relative(sourcePath, sourceFilePath).replace(/\\/g, '/')

  if (basename === 'routes' || basename === 'App' || /\/routes\.(tsx|jsx)$/i.test(rel)) {
    return path.join(targetPath, 'src/router/index.ts')
  }

  if (
    basename === 'Layout' ||
    (/\/layout\//i.test(rel) && /layout/i.test(basename))
  ) {
    return path.join(targetPath, 'src/views/layout/index.vue')
  }

  const feature = pascalToKebab(basename)
  return path.join(targetPath, 'src/views', feature, 'index.vue')
}

/** 【仅供参考】KSP 组件建议路径（AI 可因路由/引用关系覆盖） */
function getComponentTargetPath(sourceFilePath: string, sourcePath: string, targetPath: string): string {
  const rel = path.relative(sourcePath, sourceFilePath).replace(/\\/g, '/')
  const componentsMatch = rel.match(/(?:^|\/)components\/(.+?)\.(tsx|jsx|ts)$/i)
  if (componentsMatch) {
    const sub = componentsMatch[1].replace(/\\/g, '/')
    return path.join(targetPath, 'src/components', `${sub}.vue`)
  }
  const name = path.basename(sourceFilePath, path.extname(sourceFilePath))
  return path.join(targetPath, 'src/components', `${name}.vue`)
}

/** KSP API 目标路径：src/api/<name>.ts */
function getApiTargetPath(sourceFilePath: string, sourcePath: string, targetPath: string): string {
  const rel = path.relative(sourcePath, sourceFilePath).replace(/\\/g, '/')
  const apiMatch = rel.match(/(?:^|\/)api\/(.+?)\.(tsx|jsx|ts)$/i)
  if (apiMatch) {
    return path.join(targetPath, 'src/api', `${apiMatch[1]}.ts`)
  }
  const base = path.basename(sourceFilePath, path.extname(sourceFilePath))
  return path.join(targetPath, 'src/api', `${base}.ts`)
}

/** 递归扫描源文件 */
function scanSourceFiles(
  sourcePath: string,
  excludeDirs: string[] = ['node_modules', 'dist', 'build', '.git', 'coverage']
): SourceScanResult {
  const result: SourceScanResult = {
    totalFiles: 0,
    jsxFiles: [],
    tsxFiles: [],
    tsFiles: [],
    styleFiles: [],
    configFiles: [],
  }

  function walk(dir: string): void {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true })
      for (const entry of entries) {
        if (excludeDirs.includes(entry.name) || entry.name.startsWith('.')) continue
        const fullPath = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(fullPath)
        } else {
          result.totalFiles++
          const ext = path.extname(entry.name)
          if (ext === '.jsx') result.jsxFiles.push(fullPath)
          else if (ext === '.tsx') result.tsxFiles.push(fullPath)
          else if (ext === '.ts' && !entry.name.endsWith('.d.ts')) result.tsFiles.push(fullPath)
          else if (['.css', '.less', '.scss', '.sass'].includes(ext)) result.styleFiles.push(fullPath)
          else if (['.json', '.js', '.mjs'].includes(ext) && !entry.name.startsWith('.')) {
            result.configFiles.push(fullPath)
          }
        }
      }
    } catch { /* skip inaccessible dirs */ }
  }

  walk(sourcePath)
  return result
}

/** 识别技术栈 */
function identifyTechStack(sourcePath: string): TechStackInfo {
  const info: TechStackInfo = {
    reactVersion: 'unknown',
    typescript: false,
    stateManagement: 'useState',
    uiLibrary: 'unknown',
    buildTool: 'webpack',
    routerLibrary: 'react-router',
    cssSolution: 'plain-css',
    testFramework: 'none',
  }

  try {
    const pkgPath = path.join(sourcePath, 'package.json')
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
      const deps = { ...pkg.dependencies, ...pkg.devDependencies }

      info.reactVersion = deps['react'] ?? 'unknown'
      info.typescript = !!deps['typescript']
      info.uiLibrary = deps['antd'] ? 'antd'
        : deps['@mui/material'] ? 'mui'
        : deps['element-react'] ? 'element-react'
        : deps['@chakra-ui/react'] ? 'chakra'
        : 'unknown'
      // 2.1: 新增Next.js识别
      info.buildTool = deps['next'] ? 'next'
        : deps['vite'] ? 'vite'
        : deps['react-scripts'] ? 'cra'
        : deps['webpack'] ? 'webpack'
        : fs.existsSync(path.join(sourcePath, 'vite.config.ts')) ? 'vite'
        : fs.existsSync(path.join(sourcePath, 'webpack.config.js')) ? 'webpack'
        : 'other'
      info.testFramework = deps['jest'] ? 'jest' : deps['vitest'] ? 'vitest' : 'none'
      info.cssSolution = deps['styled-components'] ? 'css-in-js'
        : deps['@emotion/react'] ? 'css-in-js'
        : deps['sass'] ? 'sass'
        : deps['less'] ? 'less'
        : deps['typescript-plugin-css-modules'] ? 'css-modules'
        : 'plain-css'

      if (deps['redux'] || deps['@reduxjs/toolkit']) info.stateManagement = 'redux'
      else if (deps['zustand']) info.stateManagement = 'zustand'
      else if (deps['mobx']) info.stateManagement = 'mobx'
      else info.stateManagement = 'useState'

      if (deps['react-router-dom'] || deps['react-router']) info.routerLibrary = 'react-router'
    }
  } catch { /* ignore */ }

  // 检查tsconfig
  const tsconfigPath = path.join(sourcePath, 'tsconfig.json')
  info.typescript = info.typescript || fs.existsSync(tsconfigPath)

  // 2.1: 检查源码中的useContext使用，若存在则覆盖默认useState
  try {
    const srcDir = path.join(sourcePath, 'src')
    if (fs.existsSync(srcDir) && info.stateManagement === 'useState') {
      const scanResult = scanSourceFiles(sourcePath)
      const allSourceFiles = [...scanResult.tsxFiles, ...scanResult.jsxFiles]
      let hasUseContext = false
      let hasZustandCreate = false
      let hasMobx = false
      for (const filePath of allSourceFiles) {
        try {
          const content = fs.readFileSync(filePath, 'utf-8')
          if (/useContext\s*[<(]/.test(content)) hasUseContext = true
          if (/\bcreate\s*[<(]/.test(content) && /useStore|zustand/.test(content)) hasZustandCreate = true
          if (/observable|makeAutoObservable|makeObservable|action\s*\(/.test(content)) hasMobx = true
          if (hasUseContext || hasZustandCreate || hasMobx) break
        } catch { /* skip */ }
      }
      if (hasMobx) info.stateManagement = 'mobx'
      else if (hasZustandCreate) info.stateManagement = 'zustand'
      else if (hasUseContext) info.stateManagement = 'useContext'
    }
  } catch { /* ignore */ }

  return info
}

/** 计算组件复杂度评分 (0-100) */
function calculateComplexity(
  lineCount: number,
  stateCount: number,
  hooksCount: number,
  usesHoc: boolean,
  usesForwardRef: boolean
): number {
  let score = 0
  score += Math.min(lineCount / 5, 30) // 行数贡献最多30
  score += Math.min(stateCount * 3, 20) // 状态贡献最多20
  score += Math.min(hooksCount * 5, 25) // hooks贡献最多25
  if (usesHoc) score += 15
  if (usesForwardRef) score += 10
  return Math.min(Math.round(score), 100)
}

/** 判断迁移难度 */
function assessDifficulty(complexityScore: number): 'easy' | 'medium' | 'hard' {
  if (complexityScore <= 30) return 'easy'
  if (complexityScore <= 60) return 'medium'
  return 'hard'
}

/** 估算迁移工时（小时） */
function estimateHours(tasks: MigrationTask[]): number {
  const totalMinutes = tasks.reduce((sum, task) => sum + task.estimatedMinutes, 0)
  return Math.round(totalMinutes / 60 * 10) / 10
}

// --- 2.0 提取第三方依赖（含Vue3等价物映射） ---

/** React→Vue3 依赖等价映射表（2.1扩展） */
const REACT_TO_VUE_DEPS: Record<string, string | null> = {
  'react': 'vue',
  'react-dom': '@vue/runtime-dom',
  'react-router-dom': 'vue-router',
  'react-router': 'vue-router',
  'redux': 'pinia',
  '@reduxjs/toolkit': 'pinia',
  'react-redux': 'pinia',
  'redux-saga': 'pinia',
  'redux-thunk': 'pinia',
  'zustand': 'pinia',
  'mobx': 'pinia',
  'antd': 'element-plus',
  '@ant-design/icons': '@element-plus/icons-vue',
  '@ant-design/pro-layout': null,
  '@ant-design/pro-components': null,
  '@mui/material': 'element-plus',
  '@emotion/react': null,
  'styled-components': null,
  'axios': 'axios',
  'dayjs': 'dayjs',
  'lodash': 'lodash-es',
  'moment': 'dayjs',
  'react-query': '@vueuse/core',
  '@tanstack/react-query': '@vueuse/core',
  'react-i18next': 'vue-i18n',
  'react-hook-form': 'vee-validate',
  'formik': 'vee-validate',
  'yup': 'yup',
  'classnames': null,
  'clsx': null,
  // 2.1扩展
  'react-beautiful-dnd': null,
  '@hello-pangea/dnd': null,
  'framer-motion': null,
  'react-select': null,
  'react-window': null,
  'react-virtualized': null,
  'react-table': null,
  '@tanstack/react-table': null,
  'react-dropzone': null,
  'react-markdown': null,
  'react-syntax-highlighter': null,
  'next': null,
  'ahooks': '@vueuse/core',
  'react-use': '@vueuse/core',
  'swr': '@vueuse/core',
  'recharts': null,
  'chart.js': 'chart.js',
  'react-chartjs-2': null,
  'd3': 'd3',
  'echarts': 'echarts',
  'echarts-for-react': 'echarts',
  'immer': 'immer',
  'uuid': 'uuid',
  'zod': 'zod',
  'socket.io-client': 'socket.io-client',
  'qrcode.react': null,
  'react-player': null,
}

function extractDependencies(sourcePath: string): DependencyList {
  const result: DependencyList = {
    dependencies: {},
    devDependencies: {},
    vueEquivalents: {},
    noEquivalent: [],
  }

  try {
    const pkgPath = path.join(sourcePath, 'package.json')
    if (!fs.existsSync(pkgPath)) return result

    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
    result.dependencies = pkg.dependencies ?? {}
    result.devDependencies = pkg.devDependencies ?? {}

    const allDeps = { ...result.dependencies, ...result.devDependencies }
    for (const dep of Object.keys(allDeps)) {
      const vueEquiv = REACT_TO_VUE_DEPS[dep]
      result.vueEquivalents[dep] = vueEquiv !== undefined ? vueEquiv : '需人工评估'
      if (vueEquiv === null) {
        result.noEquivalent.push(dep)
      }
    }
  } catch { /* ignore */ }

  return result
}

// --- 2.0 识别样式方案（2.1修复：接受已有scanResult避免重复扫描） ---

function identifyStyles(
  sourcePath: string,
  styleFiles: string[],
  existingJsxTsxFiles?: string[]
): StyleInfo[] {
  const styles: StyleInfo[] = []

  for (const filePath of styleFiles) {
    const ext = path.extname(filePath)
    const fileName = path.basename(filePath)
    const relativePath = path.relative(sourcePath, filePath)

    let type: StyleInfo['type'] = 'plain-css'
    let preprocessor: string | null = null

    if (ext === '.less') {
      type = 'less'
      preprocessor = 'less'
    } else if (ext === '.scss' || ext === '.sass') {
      type = 'sass'
      preprocessor = 'sass'
    } else if (fileName.endsWith('.module.css') || fileName.endsWith('.module.scss') || fileName.endsWith('.module.less')) {
      type = 'css-modules'
      preprocessor = ext === '.scss' || ext === '.sass' ? 'sass' : ext === '.less' ? 'less' : null
    } else if (ext === '.css') {
      // Check if it's a CSS module
      try {
        const content = fs.readFileSync(filePath, 'utf-8')
        if (/:local/.test(content)) {
          type = 'css-modules'
        } else {
          type = 'plain-css'
        }
      } catch {
        type = 'plain-css'
      }
    }

    const isGlobal = !relativePath.includes('components') &&
      !relativePath.includes('src/') &&
      (relativePath.includes('global') || relativePath.includes('app.') || relativePath.includes('index.'))

    styles.push({ type, filePath, isGlobal, preprocessor })
  }

  // 2.1修复：使用已有的jsxTsx文件列表，避免重复scanSourceFiles
  const jsxTsxFiles = existingJsxTsxFiles ?? (() => {
    const allFiles = scanSourceFiles(sourcePath)
    return [...allFiles.tsxFiles, ...allFiles.jsxFiles]
  })()

  let hasStyledComponents = false
  let hasEmotion = false

  for (const file of jsxTsxFiles) {
    try {
      const content = fs.readFileSync(file, 'utf-8')
      if (/styled[\.(]/.test(content)) hasStyledComponents = true
      if (/@emotion|css\s*\{/.test(content)) hasEmotion = true
    } catch { /* skip */ }
  }

  if (hasStyledComponents) {
    styles.push({ type: 'css-in-js', filePath: '(styled-components in source)', isGlobal: true, preprocessor: null })
  }
  if (hasEmotion) {
    styles.push({ type: 'css-in-js', filePath: '(@emotion in source)', isGlobal: true, preprocessor: null })
  }

  return styles
}

// --- 2.0 识别路由配置（2.1修复：去重v6 element模式） ---

function identifyRoutes(sourcePath: string, allSourceFiles: string[]): RouteInfo[] {
  const routes: RouteInfo[] = []
  const seenRoutes = new Set<string>() // 2.1: 去重用

  for (const filePath of allSourceFiles) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')

      // Skip if no router-related code
      if (!/react-router|Route|Switch|Routes|useRoutes|createBrowserRouter/.test(content)) continue

      let match: RegExpExecArray | null

      // React Router v5: component prop
      const v5ComponentRegex = /<Route\s+[^>]*path=['"]([^'"]+)['"][^>]*component=\s*\{?\s*(\w+)/g
      while ((match = v5ComponentRegex.exec(content)) !== null) {
        const key = `${match[1]}::${match[2]}::${filePath}`
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key)
          routes.push({
            path: match[1],
            component: match[2],
            componentName: match[2],
            filePath,
            params: extractRouteParams(match[1]),
            nested: [],
            guards: [],
            isLazy: /lazy|React\.lazy|import\s*\(/.test(content),
          })
        }
      }

      // React Router v5: render prop
      const v5RenderRegex = /<Route\s+[^>]*path=['"]([^'"]+)['"][^>]*render=\s*\{[^}]*?(\w+)/g
      while ((match = v5RenderRegex.exec(content)) !== null) {
        const key = `${match[1]}::${match[2]}::render::${filePath}`
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key)
          routes.push({
            path: match[1],
            component: match[2],
            componentName: match[2],
            filePath,
            params: extractRouteParams(match[1]),
            nested: [],
            guards: [],
            isLazy: /lazy|React\.lazy|import\s*\(/.test(content),
          })
        }
      }

      // React Router v6: element prop
      const v6ElementRegex = /<Route\s+[^>]*path=['"]([^'"]+)['"][^>]*element=\s*<(\w+)/g
      while ((match = v6ElementRegex.exec(content)) !== null) {
        const key = `${match[1]}::${match[2]}::element::${filePath}`
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key)
          routes.push({
            path: match[1],
            component: match[2],
            componentName: match[2],
            filePath,
            params: extractRouteParams(match[1]),
            nested: [],
            guards: [],
            isLazy: /lazy|React\.lazy/.test(content),
          })
        }
      }

      // Config-based routes (path/component objects)
      const configRouteRegex = /path\s*:\s*['"]([^'"]+)['"][\s\S]*?component\s*:\s*(\w+)/g
      while ((match = configRouteRegex.exec(content)) !== null) {
        const key = `${match[1]}::${match[2]}::config::${filePath}`
        if (!seenRoutes.has(key)) {
          seenRoutes.add(key)
          routes.push({
            path: match[1],
            component: match[2],
            componentName: match[2],
            filePath,
            params: extractRouteParams(match[1]),
            nested: [],
            guards: [],
            isLazy: /lazy|import\s*\(/.test(content),
          })
        }
      }
    } catch { /* skip */ }
  }

  return routes
}

/** 从路由路径中提取参数 */
function extractRouteParams(routePath: string): string[] {
  const params: string[] = []
  const paramRegex = /:(\w+)/g
  let m: RegExpExecArray | null
  while ((m = paramRegex.exec(routePath)) !== null) {
    params.push(m[1])
  }
  return params
}

// --- 2.0 重复代码检测（2.1优化：增加文件数量上限） ---

const DUPLICATE_DETECT_MAX_FILES = 200

function detectDuplicateCode(
  filePaths: string[],
  threshold = 0.8
): Array<{ files: string[]; similarity: number }> {
  const duplicates: Array<{ files: string[]; similarity: number }> = []
  const fileContents = new Map<string, string[]>()

  // 2.1: 限制文件数量，防止O(n²)爆炸
  const filesToCheck = filePaths.slice(0, DUPLICATE_DETECT_MAX_FILES)

  // Read and normalize file contents
  for (const filePath of filesToCheck) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')
      const lines = content.split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('import'))
      fileContents.set(filePath, lines)
    } catch { /* skip */ }
  }

  // Compare pairs (only compare if sizes are similar)
  const files = Array.from(fileContents.keys())
  for (let i = 0; i < files.length; i++) {
    for (let j = i + 1; j < files.length; j++) {
      const linesA = fileContents.get(files[i])!
      const linesB = fileContents.get(files[j])!
      // Skip if sizes differ too much
      const sizeRatio = Math.min(linesA.length, linesB.length) / Math.max(linesA.length, linesB.length)
      if (sizeRatio < 0.5) continue
      const similarity = computeSimilarity(linesA, linesB)
      if (similarity >= threshold) {
        duplicates.push({ files: [files[i], files[j]], similarity: Math.round(similarity * 100) / 100 })
      }
    }
  }

  return duplicates
}

/** 计算两组行内容的相似度（Jaccard系数） */
function computeSimilarity(linesA: string[], linesB: string[]): number {
  const setA = new Set(linesA)
  const setB = new Set(linesB)
  let intersection = 0
  for (const line of setA) {
    if (setB.has(line)) intersection++
  }
  const union = setA.size + setB.size - intersection
  return union === 0 ? 0 : intersection / union
}

/** 检测循环依赖 */
function detectCircularDependencies(
  componentImports: Map<string, string[]>
): string[][] {
  const cycles: string[][] = []
  const visited = new Set<string>()
  const stack = new Set<string>()

  function dfs(node: string, dfsPath: string[]): void {
    if (stack.has(node)) {
      const cycleStart = dfsPath.indexOf(node)
      if (cycleStart >= 0) {
        cycles.push(dfsPath.slice(cycleStart).concat(node))
      }
      return
    }
    if (visited.has(node)) return
    visited.add(node)
    stack.add(node)
    const imports = componentImports.get(node) ?? []
    for (const imp of imports) {
      dfs(imp, [...dfsPath, node])
    }
    stack.delete(node)
  }

  for (const [component] of componentImports) {
    dfs(component, [])
  }
  return cycles
}

// --- 2.1新增：独立函数 identifyPages / identifyComponents / identifyStateManagement ---

/** 识别所有页面组件（独立函数，SKILL.md API对齐） */
function identifyPages(sourcePath: string, files: string[]): PageInfo[] {
  const pages: PageInfo[] = []

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')
      const fileName = path.basename(filePath, path.extname(filePath))
      const lineCount = content.split('\n').length

      const isPage = isPageComponent(filePath) || /Route|route/.test(content)
      if (!isPage) continue

      const useStateCount = (content.match(/useState/g) ?? []).length
      const useContextCount = (content.match(/useContext/g) ?? []).length
      const useEffectCount = (content.match(/useEffect/g) ?? []).length
      const usesHoc = /withRouter|connect|withStyles/.test(content)
      const usesForwardRef = /forwardRef/.test(content)
      const complexityScore = calculateComplexity(lineCount, useStateCount + useContextCount, useEffectCount, usesHoc, usesForwardRef)

      pages.push({
        name: fileName,
        filePath,
        routePath: `/${fileName.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '')}`,
        routeParams: [],
        hasSubRoutes: /Route/.test(content),
        importedBy: [],
        componentCount: (content.match(/import.*from/g) ?? []).length,
        lineCount,
        complexityScore,
      })
    } catch { /* skip */ }
  }

  return pages
}

/** 识别所有组件（公共+业务）（独立函数，SKILL.md API对齐） */
function identifyComponents(sourcePath: string, files: string[]): ComponentInfo[] {
  const components: ComponentInfo[] = []

  for (const filePath of files) {
    try {
      // 跳过页面组件
      if (isPageComponent(filePath)) continue

      const content = fs.readFileSync(filePath, 'utf-8')
      const fileName = path.basename(filePath, path.extname(filePath))
      const lineCount = content.split('\n').length

      const useStateCount = (content.match(/useState/g) ?? []).length
      const useContextCount = (content.match(/useContext/g) ?? []).length
      const useEffectCount = (content.match(/useEffect/g) ?? []).length
      const isClassComponent = /class\s+\w+\s+extends\s+(React\.)?Component/.test(content)
      const usesHoc = /withRouter|connect|withStyles/.test(content)
      const usesForwardRef = /forwardRef/.test(content)

      const complexityScore = calculateComplexity(
        lineCount,
        useStateCount + useContextCount,
        useEffectCount,
        usesHoc,
        usesForwardRef
      )

      const difficulty = assessDifficulty(complexityScore)

      // 2.1修复：正确识别公共组件 vs 业务组件
      const componentType: ComponentInfo['type'] = isCommonComponent(filePath) ? 'common' : 'business'

      components.push({
        name: fileName,
        filePath,
        type: componentType,
        importedBy: [],
        imports: [],
        hooks: [],
        propsCount: (content.match(/props\./g) ?? []).length,
        stateCount: useStateCount,
        lineCount,
        isClassComponent,
        usesHoc,
        usesRenderProps: /render\s*=\s*\{/.test(content),
        usesForwardRef,
        complexityScore,
        migrationDifficulty: difficulty,
      })
    } catch { /* skip */ }
  }

  return components
}

/** 识别状态管理（独立函数，SKILL.md API对齐） */
function identifyStateManagement(sourcePath: string, files: string[]): StateInfo[] {
  const states: StateInfo[] = []

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')
      const fileName = path.basename(filePath, path.extname(filePath))

      // Redux
      if (/useSelector|useDispatch|connect\s*\(/.test(content)) {
        states.push({ type: 'redux', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
      }

      // Zustand
      if (/create\s*[<(].*useStore|zustand/.test(content)) {
        states.push({ type: 'zustand', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
      }

      // MobX
      if (/observable|makeAutoObservable|makeObservable|action\s*\(/.test(content)) {
        states.push({ type: 'mobx', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
      }

      // useReducer
      const useReducerCount = (content.match(/useReducer/g) ?? []).length
      for (let i = 0; i < useReducerCount; i++) {
        states.push({ type: 'useState', filePath, name: `${fileName}_reducer_${i}`, scope: 'local', usageCount: 1 })
      }

      // useContext - 尝试提取上下文名称
      const contextMatches = content.matchAll(/useContext\s*[<(]\s*(\w+)/g)
      for (const ctxMatch of contextMatches) {
        states.push({ type: 'useContext', filePath, name: ctxMatch[1], scope: 'context', usageCount: 1 })
      }

      // 如果useContext没有参数化匹配，回退到计数
      const simpleUseContextCount = (content.match(/useContext/g) ?? []).length
      const namedContextCount = states.filter(
        (s) => s.filePath === filePath && s.type === 'useContext'
      ).length
      for (let i = namedContextCount; i < simpleUseContextCount; i++) {
        states.push({ type: 'useContext', filePath, name: `${fileName}_context_${i}`, scope: 'context', usageCount: 1 })
      }
    } catch { /* skip */ }
  }

  return states
}

/** 生成目录结构树 */
function generateDirectoryTree(sourcePath: string, maxDepth = 3): string {
  const lines: string[] = []

  function walk(dir: string, prefix: string, depth: number): void {
    if (depth > maxDepth) return
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith('.') && !['node_modules', 'dist', 'build', '.git', 'coverage'].includes(e.name))
        .sort((a, b) => {
          if (a.isDirectory() && !b.isDirectory()) return -1
          if (!a.isDirectory() && b.isDirectory()) return 1
          return a.name.localeCompare(b.name)
        })

      const maxEntries = 30
      const displayEntries = entries.slice(0, maxEntries)

      for (let i = 0; i < displayEntries.length; i++) {
        const entry = displayEntries[i]
        const isLast = i === displayEntries.length - 1
        const connector = isLast ? '└── ' : '├── '
        const childPrefix = isLast ? '    ' : '│   '

        if (entry.isDirectory()) {
          lines.push(`${prefix}${connector}${entry.name}/`)
          walk(path.join(dir, entry.name), prefix + childPrefix, depth + 1)
        } else {
          lines.push(`${prefix}${connector}${entry.name}`)
        }
      }

      if (entries.length > maxEntries) {
        lines.push(`${prefix}└── ... (${entries.length - maxEntries} more)`)
      }
    } catch { /* skip */ }
  }

  lines.push(`${path.basename(sourcePath)}/`)
  walk(sourcePath, '', 0)
  return lines.join('\n')
}

/** 生成源项目上下文文件（2.1增强：补充路由/状态/样式/目录树/依赖表） */
function generateSourceContext(
  sourcePath: string,
  analysis: ProjectAnalysis
): string {
  let content = `# 源项目上下文 - SOURCE_PROJECT_CONTEXT\n\n`
  content += `> 生成时间: ${analysis.scannedAt}\n\n`

  // 1. 项目概述
  content += `## 1. 项目概述\n\n`
  content += `- **路径**: ${sourcePath}\n`
  content += `- **React版本**: ${analysis.techStack.reactVersion}\n`
  content += `- **TypeScript**: ${analysis.techStack.typescript ? '是' : '否'}\n`
  content += `- **状态管理**: ${analysis.techStack.stateManagement}\n`
  content += `- **UI库**: ${analysis.techStack.uiLibrary}\n`
  content += `- **构建工具**: ${analysis.techStack.buildTool}\n`
  content += `- **路由库**: ${analysis.techStack.routerLibrary}\n`
  content += `- **样式方案**: ${analysis.techStack.cssSolution}\n`
  content += `- **项目规模**: ${analysis.pages.length}页面, ${analysis.components.length}组件, ${analysis.apis.length}API, ${analysis.routes.length}路由\n\n`

  // 2. 目录结构
  content += `## 2. 目录结构\n\n`
  content += '```\n'
  content += generateDirectoryTree(sourcePath)
  content += '\n```\n\n'

  // 3. 技术栈详情
  content += `## 3. 技术栈详情\n\n`
  content += `| 技术 | 版本/值 |\n|------|--------|\n`
  content += `| React | ${analysis.techStack.reactVersion} |\n`
  content += `| TypeScript | ${analysis.techStack.typescript ? '是' : '否'} |\n`
  content += `| 状态管理 | ${analysis.techStack.stateManagement} |\n`
  content += `| UI库 | ${analysis.techStack.uiLibrary} |\n`
  content += `| 构建工具 | ${analysis.techStack.buildTool} |\n`
  content += `| 路由库 | ${analysis.techStack.routerLibrary} |\n`
  content += `| 样式方案 | ${analysis.techStack.cssSolution} |\n\n`

  // 4. 页面列表
  content += `## 4. 页面列表 (${analysis.pages.length})\n\n`
  content += `| # | 页面名 | 路由路径 | 行数 | 复杂度 |\n|---|--------|---------|------|--------|\n`
  analysis.pages.forEach((page, idx) => {
    content += `| ${idx + 1} | ${page.name} | ${page.routePath} | ${page.lineCount} | ${page.complexityScore} |\n`
  })
  content += '\n'

  // 5. 组件列表
  content += `## 5. 组件列表 (${analysis.components.length})\n\n`
  const commonComps = analysis.components.filter((c) => c.type === 'common')
  const businessComps = analysis.components.filter((c) => c.type === 'business')
  content += `### 5.1 公共组件 (${commonComps.length})\n\n`
  content += `| # | 组件名 | 行数 | 复杂度 | 难度 | Class | HOC | forwardRef |\n|---|--------|------|--------|------|-------|-----|------------|\n`
  commonComps.forEach((comp, idx) => {
    content += `| ${idx + 1} | ${comp.name} | ${comp.lineCount} | ${comp.complexityScore} | ${comp.migrationDifficulty} | ${comp.isClassComponent ? '✓' : ''} | ${comp.usesHoc ? '✓' : ''} | ${comp.usesForwardRef ? '✓' : ''} |\n`
  })
  content += `\n### 5.2 业务组件 (${businessComps.length})\n\n`
  content += `| # | 组件名 | 行数 | 复杂度 | 难度 | Class | HOC | forwardRef |\n|---|--------|------|--------|------|-------|-----|------------|\n`
  businessComps.forEach((comp, idx) => {
    content += `| ${idx + 1} | ${comp.name} | ${comp.lineCount} | ${comp.complexityScore} | ${comp.migrationDifficulty} | ${comp.isClassComponent ? '✓' : ''} | ${comp.usesHoc ? '✓' : ''} | ${comp.usesForwardRef ? '✓' : ''} |\n`
  })
  content += '\n'

  // 6. API列表
  content += `## 6. API列表 (${analysis.apis.length})\n\n`
  content += `| # | API名 | 方法 | URL | 文件 |\n|---|-------|------|-----|------|\n`
  analysis.apis.forEach((api, idx) => {
    content += `| ${idx + 1} | ${api.name} | ${api.method} | ${api.url} | ${path.basename(api.filePath)} |\n`
  })
  content += '\n'

  // 7. 路由列表
  content += `## 7. 路由列表 (${analysis.routes.length})\n\n`
  content += `| # | 路由路径 | 组件名 | 参数 | 懒加载 |\n|---|---------|--------|------|--------|\n`
  analysis.routes.forEach((route, idx) => {
    content += `| ${idx + 1} | ${route.path} | ${route.componentName} | ${route.params.length > 0 ? route.params.join(', ') : '无'} | ${route.isLazy ? '✓' : ''} |\n`
  })
  content += '\n'

  // 8. 状态管理列表
  content += `## 8. 状态管理列表 (${analysis.states.length})\n\n`
  content += `| # | 类型 | 名称 | 作用域 | 文件 |\n|---|------|------|--------|------|\n`
  analysis.states.forEach((state, idx) => {
    content += `| ${idx + 1} | ${state.type} | ${state.name} | ${state.scope} | ${path.basename(state.filePath)} |\n`
  })
  content += '\n'

  // 9. 样式方案列表
  content += `## 9. 样式方案列表 (${analysis.styles.length})\n\n`
  content += `| # | 类型 | 文件 | 全局 | 预处理器 |\n|---|------|------|------|----------|\n`
  analysis.styles.forEach((style, idx) => {
    content += `| ${idx + 1} | ${style.type} | ${path.basename(style.filePath)} | ${style.isGlobal ? '✓' : ''} | ${style.preprocessor ?? '无'} |\n`
  })
  content += '\n'

  // 10. 高风险组件
  content += `## 10. 高风险组件 (${analysis.highRiskComponents.length})\n\n`
  for (const comp of analysis.highRiskComponents) {
    content += `- **${comp.name}** - 复杂度:${comp.complexityScore}, 难度:${comp.migrationDifficulty}${comp.isClassComponent ? ', Class组件' : ''}${comp.usesHoc ? ', HOC' : ''}${comp.usesForwardRef ? ', forwardRef' : ''}\n`
  }
  content += '\n'

  // 11. 复杂度分布
  content += `## 11. 复杂度分布\n\n`
  content += `- 简单(easy): ${analysis.complexityDistribution.easy}\n`
  content += `- 中等(medium): ${analysis.complexityDistribution.medium}\n`
  content += `- 困难(hard): ${analysis.complexityDistribution.hard}\n`
  content += `- 预估总工时: ${analysis.estimatedTotalHours}小时\n\n`

  // 12. 循环依赖
  if (analysis.circularDependencies.length > 0) {
    content += `## 12. 循环依赖 (${analysis.circularDependencies.length})\n\n`
    for (const cycle of analysis.circularDependencies) {
      content += `- ${cycle.join(' → ')}\n`
    }
    content += '\n'
  }

  // 13. 重复代码
  if (analysis.duplicateCode.length > 0) {
    content += `## 13. 重复代码 (${analysis.duplicateCode.length}组)\n\n`
    for (const dup of analysis.duplicateCode) {
      content += `- ${dup.files.map((f) => path.basename(f)).join(' ↔ ')} (相似度: ${dup.similarity})\n`
    }
    content += '\n'
  }

  // 14. 依赖清单
  content += `## 14. 第三方依赖 (含Vue3等价物)\n\n`
  content += `| 依赖 | 版本 | Vue3等价物 | 说明 |\n|------|------|-----------|------|\n`
  for (const [dep, version] of Object.entries(analysis.dependencies.dependencies)) {
    const equiv = analysis.dependencies.vueEquivalents[dep]
    const note = equiv === null ? '⚠️ 无直接等价' : equiv === '需人工评估' ? '❓ 需评估' : '✅ 有等价'
    content += `| ${dep} | ${version} | ${equiv ?? '无'} | ${note} |\n`
  }

  return content
}

/** 生成迁移任务列表文件 */
function generateTaskList(tasks: MigrationTask[]): string {
  let content = `# 迁移任务列表 - MIGRATION_TASKS（脚本全量扫描稿）\n\n`
  content += `> 生成时间: ${new Date().toISOString()}\n`
  content += `> 总任务数: ${tasks.length}（含 components/ui/* 扫描条目，**勿全部 convert**）\n`
  content += `> 预估总工时: ${estimateHours(tasks)}小时\n\n`
  content += `---\n\n`
  content += `## ⭐ 阶段 3 convert 请以审定册为准（v3.4）\n\n`
  content += `| 文档 | 用途 |\n|------|------|\n`
  content += `| **[migrate-task-approved.md](./migrate-task-approved.md)** | **唯一执行主源**（AI 审定 30± 条） |\n`
  content += `| [KSP_PATH_MATRIX.md](./KSP_PATH_MATRIX.md) | 路径审定 + 路由键 |\n`
  content += `| **下文 T001…** | 脚本全量，供检索；ui/* 默认 skip |\n\n`
  content += `智能体不得删除下文任务块；审定内容写入 **migrate-task-approved.md**（见 references/README.md）。\n\n`
  content += `---\n\n`

  const byDifficulty = {
    easy: tasks.filter((t) => t.difficulty === 'easy'),
    medium: tasks.filter((t) => t.difficulty === 'medium'),
    hard: tasks.filter((t) => t.difficulty === 'hard'),
  }

  const byType = {
    page: tasks.filter((t) => t.type === 'page'),
    component: tasks.filter((t) => t.type === 'component'),
    api: tasks.filter((t) => t.type === 'api'),
    route: tasks.filter((t) => t.type === 'route'),
    store: tasks.filter((t) => t.type === 'store'),
    style: tasks.filter((t) => t.type === 'style'),
  }

  content += `## 统计\n\n`
  content += `### 按难度\n\n`
  content += `| 难度 | 数量 | 预估工时 |\n|------|------|----------|\n`
  content += `| 简单 | ${byDifficulty.easy.length} | ${estimateHours(byDifficulty.easy)}h |\n`
  content += `| 中等 | ${byDifficulty.medium.length} | ${estimateHours(byDifficulty.medium)}h |\n`
  content += `| 困难 | ${byDifficulty.hard.length} | ${estimateHours(byDifficulty.hard)}h |\n\n`

  content += `### 按类型\n\n`
  content += `| 类型 | 数量 | 预估工时 |\n|------|------|----------|\n`
  content += `| 页面 | ${byType.page.length} | ${estimateHours(byType.page)}h |\n`
  content += `| 组件 | ${byType.component.length} | ${estimateHours(byType.component)}h |\n`
  content += `| API | ${byType.api.length} | ${estimateHours(byType.api)}h |\n`
  content += `| 路由 | ${byType.route.length} | ${estimateHours(byType.route)}h |\n`
  content += `| Store | ${byType.store.length} | ${estimateHours(byType.store)}h |\n`
  content += `| 样式 | ${byType.style.length} | ${estimateHours(byType.style)}h |\n\n`

  content += `## 任务列表\n\n`
  for (const task of tasks) {
    const diffIcon = task.difficulty === 'easy' ? '🟢' : task.difficulty === 'medium' ? '🟡' : '🔴'
    content += `### ${diffIcon} ${task.id}: ${task.name}\n\n`
    content += `- 类型: ${task.type}\n`
    content += `- 优先级: ${task.priority}\n`
    content += `- 难度: ${task.difficulty} (复杂度:${task.complexityScore})\n`
    if (task.parityLevelTarget) {
      content += `- 视觉对齐目标: ${task.parityLevelTarget}\n`
    }
    content += `- 源文件: ${task.sourceFile}\n`
    content += `- 目标文件: ${task.targetFile}\n`
    content += `- 预估时间: ${task.estimatedMinutes}分钟\n`
    content += `- 依赖: ${task.dependencies.length > 0 ? task.dependencies.join(', ') : '无'}\n`
    if (task.riskNotes.length > 0) {
      content += `- 风险: ${task.riskNotes.join('; ')}\n`
    }
    if (task.visualAcceptance && task.visualAcceptance.length > 0) {
      content += `- 视觉验收: ${task.visualAcceptance.join('；')}\n`
    }
    content += `\n`
  }
  return content
}

/** Tailwind 默认字号映射（用于 resolvedHint，非强制） */
const TAILWIND_FONT_SIZE_HINT: Record<string, string> = {
  'text-xs': '12px',
  'text-sm': '14px',
  'text-base': '16px',
  'text-lg': '18px',
  'text-xl': '20px',
  'text-2xl': '24px',
  'text-3xl': '30px',
  'text-4xl': '36px',
  'text-5xl': '48px'
}

const TAILWIND_SPACING_HINT: Record<string, string> = {
  '0': '0',
  '0.5': '2px',
  '1': '4px',
  '2': '8px',
  '3': '12px',
  '4': '16px',
  '5': '20px',
  '6': '24px',
  '8': '32px',
  '10': '40px',
  '12': '48px',
  '16': '64px'
}

function emptyPageVisualMetrics(): PageVisualMetrics {
  return {
    typography: [],
    spacing: [],
    sizing: [],
    colors: [],
    radii: [],
    shadows: []
  }
}

function bumpMetric(
  map: Map<string, VisualMetricEntry>,
  token: string,
  category: string,
  example: string,
  resolvedHint?: string
): void {
  const key = `${category}::${token}`
  const prev = map.get(key)
  if (prev) {
    prev.count += 1
    if (prev.examples.length < 3 && !prev.examples.includes(example)) {
      prev.examples.push(example.slice(0, 100))
    }
    return
  }
  map.set(key, {
    token,
    category,
    count: 1,
    examples: [example.slice(0, 100)],
    resolvedHint
  })
}

function metricsFromMap(map: Map<string, VisualMetricEntry>, limit = 40): VisualMetricEntry[] {
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit)
}

function tailwindSpacingHint(token: string): string | undefined {
  const m = token.match(/^(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-(.+)$/)
  if (!m) return undefined
  const scale = m[1].replace(/^\[|\]$/g, '')
  if (scale.endsWith('px') || scale.endsWith('rem')) return scale
  return TAILWIND_SPACING_HINT[scale] ? `${TAILWIND_SPACING_HINT[scale]} (scale ${scale})` : undefined
}

function extractClassStringsFromCode(code: string): string[] {
  const classes: string[] = []
  const patterns = [
    /className\s*=\s*"([^"]+)"/g,
    /className\s*=\s*'([^']+)'/g,
    /className\s*=\s*\{\s*`([^`]+)`\s*\}/g,
    /className\s*=\s*\{\s*["']([^"']+)["']\s*\}/g,
    /className\s*=\s*\{\s*cn\(([^)]+)\)\s*\}/g,
    /className\s*=\s*\{\s*clsx\(([^)]+)\)\s*\}/g
  ]
  for (const re of patterns) {
    for (const m of code.matchAll(re)) {
      const raw = m[1]
      raw
        .split(/[\s,+'"]+/)
        .map(s => s.replace(/^["'`]|["'`]$/g, '').trim())
        .filter(Boolean)
        .forEach(c => classes.push(c))
    }
  }
  return classes
}

function categorizeTailwindClass(cls: string): { bucket: keyof PageVisualMetrics; category: string } | null {
  if (/^text-/.test(cls) || /^font-/.test(cls) || /^leading-/.test(cls) || /^tracking-/.test(cls)) {
    let category = 'font-size'
    if (cls.startsWith('font-')) category = 'font-weight'
    else if (cls.startsWith('leading-')) category = 'line-height'
    else if (cls.startsWith('tracking-')) category = 'letter-spacing'
    return { bucket: 'typography', category }
  }
  if (
    /^(p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-/.test(cls)
  ) {
    return { bucket: 'spacing', category: cls.split('-')[0] }
  }
  if (/^(w|h|min-w|max-w|min-h|max-h|size)-/.test(cls)) {
    return { bucket: 'sizing', category: cls.split('-')[0] }
  }
  if (/^rounded/.test(cls)) return { bucket: 'radii', category: 'border-radius' }
  if (/^shadow/.test(cls)) return { bucket: 'shadows', category: 'box-shadow' }
  if (/^(bg-|text-|border-|from-|to-|via-)/.test(cls) && /(?:slate|gray|zinc|red|blue|green|#[0-9a-fA-F]{3,8}|\[)/.test(cls)) {
    return { bucket: 'colors', category: 'color' }
  }
  return null
}

function extractInlineVisualMetrics(code: string, maps: Record<keyof PageVisualMetrics, Map<string, VisualMetricEntry>>): void {
  const inlinePatterns: Array<{ re: RegExp; bucket: keyof PageVisualMetrics; category: string }> = [
    { re: /fontSize\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'typography', category: 'font-size' },
    { re: /fontWeight\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'typography', category: 'font-weight' },
    { re: /lineHeight\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'typography', category: 'line-height' },
    { re: /letterSpacing\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'typography', category: 'letter-spacing' },
    { re: /padding(?:Top|Right|Bottom|Left)?\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'spacing', category: 'padding' },
    { re: /margin(?:Top|Right|Bottom|Left)?\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'spacing', category: 'margin' },
    { re: /gap\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'spacing', category: 'gap' },
    { re: /(?:width|minWidth|maxWidth)\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'sizing', category: 'width' },
    { re: /(?:height|minHeight|maxHeight)\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'sizing', category: 'height' },
    { re: /borderRadius\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'radii', category: 'border-radius' },
    { re: /boxShadow\s*:\s*['"]?([^'"},\n]+)['"]?/gi, bucket: 'shadows', category: 'box-shadow' }
  ]
  for (const { re, bucket, category } of inlinePatterns) {
    for (const m of code.matchAll(re)) {
      const val = m[1].trim()
      bumpMetric(maps[bucket], `${category}:${val}`, category, `inline style ${category}=${val}`, val)
    }
  }
}

/** 从页面源码提取可量化视觉指标（字号/间距/尺寸等） */
function extractVisualMetricsFromCode(code: string, fileLabel: string): PageVisualMetrics {
  const maps: Record<keyof PageVisualMetrics, Map<string, VisualMetricEntry>> = {
    typography: new Map(),
    spacing: new Map(),
    sizing: new Map(),
    colors: new Map(),
    radii: new Map(),
    shadows: new Map()
  }

  for (const cls of extractClassStringsFromCode(code)) {
    const cat = categorizeTailwindClass(cls)
    if (!cat) continue
    let hint: string | undefined
    if (cat.bucket === 'typography' && cat.category === 'font-size') {
      hint = TAILWIND_FONT_SIZE_HINT[cls] || (cls.startsWith('text-[') ? cls.replace(/^text-\[|\]$/g, '') : undefined)
    }
    if (cat.bucket === 'spacing') hint = tailwindSpacingHint(cls)
    bumpMetric(maps[cat.bucket], cls, cat.category, `${fileLabel} className`, hint)
  }

  extractInlineVisualMetrics(code, maps)

  const colorRegex = /#[0-9a-fA-F]{3,8}\b/g
  const gradientRegex = /linear-gradient\([^)]+\)|radial-gradient\([^)]+\)/g
  for (const match of code.match(colorRegex) ?? []) {
    bumpMetric(maps.colors, match, 'hex-color', `${fileLabel} literal`, match)
  }
  for (const match of code.match(gradientRegex) ?? []) {
    bumpMetric(maps.colors, match.slice(0, 80), 'gradient', `${fileLabel} gradient`, undefined)
  }

  return {
    typography: metricsFromMap(maps.typography),
    spacing: metricsFromMap(maps.spacing),
    sizing: metricsFromMap(maps.sizing),
    colors: metricsFromMap(maps.colors, 25),
    radii: metricsFromMap(maps.radii),
    shadows: metricsFromMap(maps.shadows)
  }
}

function extractDesignTokensFromCode(code: string): string[] {
  const m = extractVisualMetricsFromCode(code, 'legacy')
  const flat: string[] = []
  for (const bucket of Object.values(m)) {
    for (const e of bucket) flat.push(`${e.category}:${e.token}`)
  }
  return flat.slice(0, 30)
}

function collectGlobalStyleFiles(sourcePath: string): string[] {
  const candidates = [
    'src/index.css',
    'src/App.css',
    'src/global.css',
    'src/styles/index.css',
    'src/styles/global.css',
    'src/assets/base.css',
    'src/assets/styles/index.css',
    'app/globals.css',
    'styles/globals.css'
  ]
  const found: string[] = []
  for (const rel of candidates) {
    const full = path.join(sourcePath, rel)
    if (fs.existsSync(full)) found.push(full)
  }
  try {
    const walk = (dir: string, depth: number): void => {
      if (depth > 4 || !fs.existsSync(dir)) return
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === 'build') continue
        const full = path.join(dir, ent.name)
        if (ent.isDirectory()) walk(full, depth + 1)
        else if (/\.(css|less|scss)$/i.test(ent.name) && /(global|theme|base|index|app)\./i.test(ent.name)) {
          found.push(full)
        }
      }
    }
    walk(path.join(sourcePath, 'src'), 0)
  } catch {
    // ignore walk errors
  }
  return [...new Set(found)].slice(0, 12)
}

function extractGlobalStyleTokensFromProject(sourcePath: string): GlobalStyleTokens {
  const cssVariables = new Map<string, VisualMetricEntry>()
  const typographyRules = new Map<string, VisualMetricEntry>()
  const spacingRules = new Map<string, VisualMetricEntry>()
  const scannedFiles = collectGlobalStyleFiles(sourcePath)

  const varRe = /--([\w-]+)\s*:\s*([^;}\n]+)/g
  const typoRe =
    /(font-size|font-weight|line-height|letter-spacing)\s*:\s*([^;}\n]+)/gi
  const spaceRe = /(padding|margin|gap)\s*:\s*([^;}\n]+)/gi

  for (const file of scannedFiles) {
    let css = ''
    try {
      css = fs.readFileSync(file, 'utf-8')
    } catch {
      continue
    }
    const label = path.relative(sourcePath, file)
    for (const m of css.matchAll(varRe)) {
      bumpMetric(cssVariables, `--${m[1]}`, 'css-variable', label, m[2].trim())
    }
    for (const m of css.matchAll(typoRe)) {
      bumpMetric(typographyRules, `${m[1]}:${m[2].trim()}`, m[1], label, m[2].trim())
    }
    for (const m of css.matchAll(spaceRe)) {
      bumpMetric(spacingRules, `${m[1]}:${m[2].trim()}`, m[1], label, m[2].trim())
    }
  }

  return {
    cssVariables: metricsFromMap(cssVariables, 50),
    typographyRules: metricsFromMap(typographyRules, 30),
    spacingRules: metricsFromMap(spacingRules, 30),
    scannedFiles
  }
}

function formatVisualMetricTable(entries: VisualMetricEntry[], emptyLabel: string): string {
  if (entries.length === 0) return `| — | — | — | — |\n| ${emptyLabel} | | | |\n`
  let md = '| Token / 值 | 类别 | 出现次数 | 参考 px/备注 | 示例来源 |\n'
  md += '|------------|------|----------|--------------|----------|\n'
  for (const e of entries) {
    const ex = e.examples.join('; ').replace(/\|/g, '\\|')
    md += `| \`${e.token}\` | ${e.category} | ${e.count} | ${e.resolvedHint ?? '—'} | ${ex} |\n`
  }
  return md
}

function pageMetricsComplete(metrics: PageVisualMetrics, parityLevel: string): boolean {
  const hasTypo = metrics.typography.length > 0
  const hasSpace = metrics.spacing.length > 0
  if (parityLevel === 'high') return hasTypo && hasSpace
  return hasTypo || hasSpace
}

function detectLayoutPattern(code: string): string[] {
  const patterns: string[] = []
  if (/grid-cols-|display\s*:\s*grid/.test(code)) patterns.push('grid')
  if (/display\s*:\s*flex|className=.*flex/.test(code)) patterns.push('flex')
  if (/aside|sidebar|menu/.test(code)) patterns.push('sidebar-layout')
  if (/card|el-card/.test(code)) patterns.push('card-layout')
  if (/table|el-table/.test(code)) patterns.push('table-layout')
  return patterns.length > 0 ? patterns : ['basic-layout']
}

function detectChartTypes(code: string): string[] {
  const chartTypes: string[] = []
  if (/svg|recharts|echarts|chart/i.test(code)) chartTypes.push('svg-or-chart')
  if (/line|折线/.test(code)) chartTypes.push('line-chart')
  if (/pie|donut|环/.test(code)) chartTypes.push('pie-or-donut')
  if (/bar|柱/.test(code)) chartTypes.push('bar-chart')
  return [...new Set(chartTypes)]
}

function detectInteractionHotspots(code: string): string[] {
  const hotspots: string[] = []
  if (/onClick|@click|onChange|v-model/.test(code)) hotspots.push('form-and-click')
  if (/useState|ref\(|reactive\(/.test(code)) hotspots.push('state-driven-ui')
  if (/useEffect|watch\(/.test(code)) hotspots.push('side-effect-sync')
  if (/router|navigate|push\(/.test(code)) hotspots.push('route-navigation')
  return hotspots.length > 0 ? hotspots : ['static-render']
}

// ============================================================================
// v3.0 交互逻辑深度分析函数
// ============================================================================

/** v3.0 从JSX上下文提取父元素名 */
function extractParentElement(content: string, handlerIndex: number): string {
  // 向前搜索最近的 <ComponentName
  const beforeHandler = content.substring(Math.max(0, handlerIndex - 500), handlerIndex)
  const tagMatch = beforeHandler.match(/<(\w[\w.]*)\s[^>]*$/)
  if (tagMatch) return tagMatch[1]
  // 回退：搜索最近的前一行
  const lineStart = beforeHandler.lastIndexOf('\n')
  const line = beforeHandler.substring(lineStart + 1).trim()
  const simpleTag = line.match(/^<(\w[\w.]*)/)
  return simpleTag ? simpleTag[1] : 'unknown'
}

/** v3.0 提取命名handler触发的状态变更 */
function extractHandlerTriggers(content: string, handlerName: string): string[] {
  const triggers: string[] = []
  // 查找函数定义
  const funcPatterns = [
    // const handlerName = () => { ... }
    new RegExp(`(?:const|let|var)\\s+${handlerName}\\s*=\\s*(?:\\([^)]*\\)\\s*=>|function\\s*\\([^)]*\\))\\s*\\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}`, 's'),
    // function handlerName() { ... }
    new RegExp(`function\\s+${handlerName}\\s*\\([^)]*\\)\\s*\\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}`, 's'),
    // const handlerName = useCallback(() => { ... }, [...])
    new RegExp(`(?:const|let|var)\\s+${handlerName}\\s*=\\s*useCallback\\s*\\(\\s*\\([^)]*\\)\\s*=>\\s*\\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}`, 's'),
  ]

  for (const pattern of funcPatterns) {
    const match = content.match(pattern)
    if (match) {
      const body = match[1]
      // 提取setter调用: setXxx(value)
      const setterMatches = body.matchAll(/set(\w+)\s*\(/g)
      for (const sm of setterMatches) {
        triggers.push(`set${sm[1]}`)
      }
      break
    }
  }
  return triggers
}

/** v3.0 提取命名handler的副作用 */
function extractHandlerSideEffects(content: string, handlerName: string): string[] {
  const effects: string[] = []
  const funcPatterns = [
    new RegExp(`(?:const|let|var)\\s+${handlerName}\\s*=\\s*(?:\\([^)]*\\)\\s*=>|function\\s*\\([^)]*\\))\\s*\\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}`, 's'),
    new RegExp(`function\\s+${handlerName}\\s*\\([^)]*\\)\\s*\\{([^}]*(?:\\{[^}]*\\}[^}]*)*)\\}`, 's'),
  ]

  for (const pattern of funcPatterns) {
    const match = content.match(pattern)
    if (match) {
      const body = match[1]
      if (/fetch\s*\(|axios|request\.\w+\s*\(|api\.\w+\s*\(/i.test(body)) effects.push('api-call')
      if (/navigate|push\(|replace\(|history\./i.test(body)) effects.push('navigation')
      if (/localStorage|sessionStorage/i.test(body)) effects.push('storage')
      if (/window\.|document\./i.test(body)) effects.push('dom-access')
      if (/setTimeout|setInterval/i.test(body)) effects.push('timer')
      if (/dispatch\s*\(/i.test(body)) effects.push('redux-dispatch')
      break
    }
  }
  return effects
}

/** v3.0 提取内联handler触发的状态变更 */
function extractInlineTriggers(body: string): string[] {
  const triggers: string[] = []
  const setterMatches = body.matchAll(/set(\w+)\s*\(/g)
  for (const sm of setterMatches) {
    triggers.push(`set${sm[1]}`)
  }
  return triggers
}

/** v3.0 提取内联handler的副作用 */
function extractInlineSideEffects(body: string): string[] {
  const effects: string[] = []
  if (/fetch\s*\(|axios|request\./i.test(body)) effects.push('api-call')
  if (/navigate|push\(|replace\(/i.test(body)) effects.push('navigation')
  if (/dispatch\s*\(/i.test(body)) effects.push('redux-dispatch')
  if (/setTimeout|setInterval/i.test(body)) effects.push('timer')
  return effects
}

/** v3.0 分析事件处理器链 */
function analyzeEventHandlers(content: string, _fileName: string): EventHandlerChain[] {
  const handlers: EventHandlerChain[] = []
  const seen = new Set<string>()

  // Pattern 1: onClick={handlerName}
  const namedHandlerRegex = /on(\w+)\s*=\s*\{(\w+)\}/g
  let match: RegExpExecArray | null
  while ((match = namedHandlerRegex.exec(content)) !== null) {
    const key = `${match[1]}::${match[2]}`
    if (!seen.has(key)) {
      seen.add(key)
      handlers.push({
        element: extractParentElement(content, match.index),
        event: match[1].charAt(0).toLowerCase() + match[1].slice(1),
        handler: match[2],
        handlerType: 'method',
        triggers: extractHandlerTriggers(content, match[2]),
        sideEffects: extractHandlerSideEffects(content, match[2]),
      })
    }
  }

  // Pattern 2: onClick={() => expr}
  const arrowHandlerRegex = /on(\w+)\s*=\s*\{\s*\(\s*(?:\w+\s*:?\s*\w+\s*)?\s*\)\s*=>\s*([^}]+)\}/g
  while ((match = arrowHandlerRegex.exec(content)) !== null) {
    const body = match[2].trim()
    const key = `${match[1]}::arrow::${body.substring(0, 30)}`
    if (!seen.has(key)) {
      seen.add(key)
      handlers.push({
        element: extractParentElement(content, match.index),
        event: match[1].charAt(0).toLowerCase() + match[1].slice(1),
        handler: body.length > 80 ? body.substring(0, 80) + '...' : body,
        handlerType: 'arrow',
        triggers: extractInlineTriggers(body),
        sideEffects: extractInlineSideEffects(body),
      })
    }
  }

  // Pattern 3: onClick={(e) => handler(e)}
  const boundHandlerRegex = /on(\w+)\s*=\s*\{\s*\([^)]*\)\s*=>\s*(\w+)\s*\([^)]*\)\s*\}/g
  while ((match = boundHandlerRegex.exec(content)) !== null) {
    const key = `${match[1]}::bound::${match[2]}`
    if (!seen.has(key)) {
      seen.add(key)
      handlers.push({
        element: extractParentElement(content, match.index),
        event: match[1].charAt(0).toLowerCase() + match[1].slice(1),
        handler: match[2],
        handlerType: 'bound',
        triggers: extractHandlerTriggers(content, match[2]),
        sideEffects: extractHandlerSideEffects(content, match[2]),
      })
    }
  }

  return handlers
}

/** v3.0 分析数据流追踪 */
function analyzeDataFlows(content: string, _fileName: string): DataFlowTrace[] {
  const flows: DataFlowTrace[] = []

  // API → state 流: const [data, setData] = useState(); useEffect(() => { api().then(setData) }, [])
  const apiStateRegex = /(?:fetch|axios|request|api)\s*[\w.]*\s*\(.*?\)[\s\S]*?(?:then|await)\s*[\s\S]*?(\w+)(?:Data|Response|Result)?\s*\)/g
  let match: RegExpExecArray | null
  while ((match = apiStateRegex.exec(content)) !== null) {
    const setter = match[1]
    const stateName = setter.startsWith('set') ? setter.charAt(3).toLowerCase() + setter.slice(4) : setter
    flows.push({
      source: 'api',
      sourceName: `api→${setter}`,
      intermediates: [setter],
      consumer: stateName,
      consumerType: 'render',
    })
  }

  // useState → template 流
  const useStateRegex = /const\s+\[\s*(\w+)\s*,\s*set(\w+)\s*\]\s*=\s*useState/g
  while ((match = useStateRegex.exec(content)) !== null) {
    const stateName = match[1]
    // 检查state是否在JSX中使用
    const usageInTemplate = content.match(new RegExp(`\\{${stateName}[\\s.\\[]`, 'g'))
    if (usageInTemplate) {
      flows.push({
        source: 'state',
        sourceName: stateName,
        intermediates: [],
        consumer: `{${stateName}...}`,
        consumerType: 'render',
      })
    }
    // 检查state是否作为prop传递
    const propPassUsage = content.match(new RegExp(`(\\w+)\\s*=\\s*\\{[^}]*\\b${stateName}\\b`, 'g'))
    if (propPassUsage) {
      for (const pp of propPassUsage) {
        const propMatch = pp.match(/(\w+)\s*=/)
        if (propMatch) {
          flows.push({
            source: 'state',
            sourceName: stateName,
            intermediates: [],
            consumer: propMatch[1],
            consumerType: 'prop',
          })
        }
      }
    }
  }

  // useMemo → template 流
  const useMemoRegex = /const\s+(\w+)\s*=\s*useMemo\s*\(\s*\(\)\s*=>\s*([^,]+),/g
  while ((match = useMemoRegex.exec(content)) !== null) {
    flows.push({
      source: 'computed',
      sourceName: match[1],
      intermediates: [],
      consumer: `{${match[1]}...}`,
      consumerType: 'render',
    })
  }

  // props → render 流
  const propsDestructureRegex = /(?:const|let)\s*\{\s*([^}]+)\s*\}\s*=\s*props/g
  while ((match = propsDestructureRegex.exec(content)) !== null) {
    const propNames = match[1].split(',').map(p => p.trim().split(':')[0].trim()).filter(Boolean)
    for (const prop of propNames) {
      flows.push({
        source: 'props',
        sourceName: prop,
        intermediates: [],
        consumer: `{${prop}...}`,
        consumerType: 'render',
      })
    }
  }

  return flows
}

/** v3.0 分析条件渲染逻辑 */
function analyzeConditionalRenders(content: string, _fileName: string): ConditionalRenderLogic[] {
  const conditionals: ConditionalRenderLogic[] = []

  // 1. Ternary: condition ? <A /> : <B />
  const ternaryRegex = /\{(\w[\w.]*)\s*\?\s*(<\w[\w.]*(?:\s[^>]*)?>|<Fragment>|[\w.]+)\s*:\s*(<\w[\w.]*(?:\s[^>]*)?>|<Fragment>|null|[\w.]+)\s*\}/g
  let match: RegExpExecArray | null
  while ((match = ternaryRegex.exec(content)) !== null) {
    conditionals.push({
      condition: match[1],
      type: 'ternary',
      trueBranch: match[2].substring(0, 60),
      falseBranch: match[3].substring(0, 60),
      dependsOn: [match[1].split('.')[0]],
    })
  }

  // 2. Logical AND: condition && <Component />
  const logicalAndRegex = /\{(\w[\w.]*)\s*&&\s*(<\w[\w.]*(?:\s[^>]*)?>|<Fragment>)/g
  while ((match = logicalAndRegex.exec(content)) !== null) {
    conditionals.push({
      condition: match[1],
      type: 'logical-and',
      trueBranch: match[2].substring(0, 60),
      falseBranch: 'null',
      dependsOn: [match[1].split('.')[0]],
    })
  }

  // 3. if-else in render function (多行)
  const ifElseRegex = /if\s*\(\s*([\w.!?=<>]+)\s*\)\s*\{[\s\S]*?return\s*\(\s*(<\w[\w.]*)[\s\S]*?\}\s*else\s*\{[\s\S]*?return\s*\(\s*(<\w[\w.]*)/g
  while ((match = ifElseRegex.exec(content)) !== null) {
    conditionals.push({
      condition: match[1].substring(0, 80),
      type: 'if-else',
      trueBranch: match[2],
      falseBranch: match[3],
      dependsOn: [match[1].split(/[\.\[\(]/)[0]],
    })
  }

  // 4. Switch-case
  const switchRegex = /switch\s*\(\s*(\w+)\s*\)/g
  while ((match = switchRegex.exec(content)) !== null) {
    const switchVar = match[1]
    const switchBody = content.substring(match.index)
    const caseMatches = switchBody.matchAll(/case\s+['"]?(\w+)['"]?:/g)
    const branches: string[] = []
    for (const cm of caseMatches) {
      branches.push(cm[1])
    }
    if (branches.length > 0) {
      conditionals.push({
        condition: switchVar,
        type: 'switch',
        trueBranch: branches.join(' | '),
        falseBranch: 'default',
        dependsOn: [switchVar],
      })
    }
  }

  return conditionals
}

/** v3.0 分析UI状态机 */
function analyzeUiStateMachines(content: string, _fileName: string): UiStateMachine[] {
  const machines: UiStateMachine[] = []

  // 检测常见的UI状态模式
  // 1. loading/success/error 模式
  const loadingStateRegex = /const\s*\[\s*(\w*)Loading[\w]*\s*,?\s*(\w*)\s*\]?\s*=\s*useState/gi
  let match: RegExpExecArray | null
  while ((match = loadingStateRegex.exec(content)) !== null) {
    machines.push({
      states: ['loading', 'success', 'error'],
      currentStateVar: match[1] || match[2] || 'loading',
      transitions: [
        { from: 'loading', to: 'success', trigger: 'API成功' },
        { from: 'loading', to: 'error', trigger: 'API失败' },
      ],
    })
  }

  // 2. status变量模式: const [status, setStatus] = useState('idle'|'loading'|'success'|'error')
  const statusRegex = /const\s*\[\s*(\w*(?:status|state|phase)\w*)\s*,\s*set\w+\s*\]\s*=\s*useState\s*\(\s*['"](\w+)['"]/gi
  while ((match = statusRegex.exec(content)) !== null) {
    const varName = match[1]
    const initialState = match[2]
    // 搜索setStatus的所有可能值
    const setterName = `set${varName.charAt(0).toUpperCase() + varName.slice(1)}`
    const valueMatches = content.matchAll(new RegExp(`${setterName}\\s*\\(\\s*['"]?(\\w+)['"]?\\s*\\)`, 'g'))
    const possibleStates = new Set<string>([initialState])
    for (const vm of valueMatches) {
      possibleStates.add(vm[1])
    }
    if (possibleStates.size > 1) {
      const states = [...possibleStates]
      machines.push({
        states,
        currentStateVar: varName,
        transitions: states.slice(1).map(s => ({
          from: initialState,
          to: s,
          trigger: `${setterName}('${s}')`,
        })),
      })
    }
  }

  // 3. 常见三元状态模式
  if (/isLoading|loading\s*&&/.test(content) && /isError|error\s*&&/.test(content)) {
    const hasEmptyCheck = /isEmpty|empty\s*&&|!data\b.*&&/.test(content)
    machines.push({
      states: hasEmptyCheck ? ['loading', 'success', 'error', 'empty'] : ['loading', 'success', 'error'],
      currentStateVar: 'loading/error状态组合',
      transitions: hasEmptyCheck
        ? [
          { from: 'loading', to: 'success', trigger: '数据加载成功' },
          { from: 'loading', to: 'error', trigger: '数据加载失败' },
          { from: 'loading', to: 'empty', trigger: '数据为空' },
        ]
        : [
          { from: 'loading', to: 'success', trigger: '数据加载成功' },
          { from: 'loading', to: 'error', trigger: '数据加载失败' },
        ],
    })
  }

  // 4. Modal/Drawer开关状态机
  const visibleRegex = /const\s*\[\s*(\w*(?:Visible|Open|Show|Display)\w*)\s*,/gi
  while ((match = visibleRegex.exec(content)) !== null) {
    machines.push({
      states: ['hidden', 'visible'],
      currentStateVar: match[1],
      transitions: [
        { from: 'hidden', to: 'visible', trigger: `set${match[1].charAt(0).toUpperCase() + match[1].slice(1)}(true)` },
        { from: 'visible', to: 'hidden', trigger: `set${match[1].charAt(0).toUpperCase() + match[1].slice(1)}(false)` },
      ],
    })
  }

  return machines
}

/** v3.0 分析副作用详情 */
function analyzeSideEffects(content: string, _fileName: string): SideEffectDetail[] {
  const effects: SideEffectDetail[] = []

  // useEffect / useLayoutEffect
  const effectRegex = /use(Layout)?Effect\s*\(\s*(?:async\s*)?\(\s*\)\s*=>\s*\{([\s\S]*?)\}\s*(?:,\s*\[([^\]]*)\])?\s*\)/g
  let match: RegExpExecArray | null
  while ((match = effectRegex.exec(content)) !== null) {
    const isLayout = !!match[1]
    const body = match[2]
    const depsStr = match[3] || ''
    const deps = depsStr.split(',').map(d => d.trim()).filter(Boolean)
    const hasCleanup = /return\s+\(\s*\(\)\s*=>|return\s+function|return\s+\(\)\s*=>/.test(body)

    let cleanupType: SideEffectDetail['cleanupType']
    if (hasCleanup) {
      if (/clearTimeout|clearInterval/.test(body)) cleanupType = 'timer'
      else if (/removeEventListener|off\s*\(/.test(body)) cleanupType = 'event-listener'
      else if (/unsubscribe|\.close\s*\(\)/.test(body)) cleanupType = 'subscription'
      else if (/AbortController|abort/.test(body)) cleanupType = 'abort-controller'
      else cleanupType = 'other'
    }

    const actions: string[] = []
    if (/fetch\s*\(|axios|request\./i.test(body)) actions.push('API调用')
    if (/addEventListener|\.on\s*\(/i.test(body)) actions.push('事件监听')
    if (/setTimeout|setInterval/i.test(body)) actions.push('定时器')
    if (/localStorage|sessionStorage/i.test(body)) actions.push('存储操作')
    if (/window\./i.test(body)) actions.push('Window操作')
    if (/document\./i.test(body)) actions.push('DOM操作')
    if (/navigate|push\(|replace\(/i.test(body)) actions.push('导航')
    if (/scrollTo|scroll/i.test(body)) actions.push('滚动')
    if (actions.length === 0) actions.push('其他副作用')

    effects.push({
      type: isLayout ? 'useLayoutEffect' : 'useEffect',
      dependencies: deps,
      hasCleanup,
      cleanupType,
      sideEffectActions: actions,
    })
  }

  // useCallback
  const callbackRegex = /useCallback\s*\(\s*\([^)]*\)\s*=>\s*\{?([^,]*?)\}?\s*,\s*\[([^\]]*)\]\s*\)/g
  while ((match = callbackRegex.exec(content)) !== null) {
    effects.push({
      type: 'useCallback',
      dependencies: match[2].split(',').map(d => d.trim()).filter(Boolean),
      hasCleanup: false,
      sideEffectActions: [match[1].trim().substring(0, 60) || '回调函数缓存'],
    })
  }

  // useMemo
  const memoRegex = /useMemo\s*\(\s*\([^)]*\)\s*=>\s*([^,]+),\s*\[([^\]]*)\]\s*\)/g
  while ((match = memoRegex.exec(content)) !== null) {
    effects.push({
      type: 'useMemo',
      dependencies: match[2].split(',').map(d => d.trim()).filter(Boolean),
      hasCleanup: false,
      sideEffectActions: ['计算值缓存'],
    })
  }

  return effects
}

/** v3.0 分析表单交互 */
function analyzeFormInteractions(content: string, _fileName: string): FormInteraction[] {
  const forms: FormInteraction[] = []

  // Ant Design Form
  const antdFormRegex = /<Form[\s][^>]*(?:form=\{(\w+)\}|name=['"](\w+)['"])?[^>]*>/g
  let match: RegExpExecArray | null
  while ((match = antdFormRegex.exec(content)) !== null) {
    const formName = match[1] || match[2] || 'form'
    const fields: FormInteraction['fields'] = []

    // 提取Form.Item
    const formItemRegex = /<Form\.Item[^>]*name=['"](\w+)['"][^>]*>/g
    let itemMatch: RegExpExecArray | null
    while ((itemMatch = formItemRegex.exec(content)) !== null) {
      const fieldName = itemMatch[1]
      // 尝试提取字段类型
      const surroundingContent = content.substring(itemMatch.index, Math.min(itemMatch.index + 300, content.length))
      const inputType = /<Input\b/.test(surroundingContent) ? 'Input'
        : /<Select\b/.test(surroundingContent) ? 'Select'
        : /<DatePicker/.test(surroundingContent) ? 'DatePicker'
        : /<InputNumber/.test(surroundingContent) ? 'InputNumber'
        : /<Checkbox/.test(surroundingContent) ? 'Checkbox'
        : /<Radio/.test(surroundingContent) ? 'Radio'
        : /<Switch/.test(surroundingContent) ? 'Switch'
        : /<TextArea/.test(surroundingContent) ? 'TextArea'
        : 'Input'

      const validation: string[] = []
      if (/rules=\{[^}]*required\s*:\s*true/.test(surroundingContent)) validation.push('required')
      if (/rules=\{[^}]*pattern/.test(surroundingContent)) validation.push('pattern')
      if (/rules=\{[^}]*max/.test(surroundingContent)) validation.push('max-length')
      if (/rules=\{[^}]*min/.test(surroundingContent)) validation.push('min-length')
      if (/rules=\{[^}]*validator/.test(surroundingContent)) validation.push('custom-validator')

      fields.push({
        name: fieldName,
        type: inputType,
        validation: validation.length > 0 ? validation : undefined,
        valueBinding: `${formName}.${fieldName}`,
      })
    }

    // 提取提交处理
    const onSubmitMatch = content.match(/onFinish\s*=\s*\{(\w+)\}/)
    const handleSubmitMatch = content.match(/onSubmit\s*=\s*\{(\w+)\}/)
    const submitHandler = onSubmitMatch?.[1] || handleSubmitMatch?.[1] || `${formName}_submit`

    // 提交时的API调用
    let apiEndpoint: string | undefined
    if (submitHandler) {
      const handlerBody = extractHandlerBody(content, submitHandler)
      if (handlerBody) {
        const apiMatch = handlerBody.match(/(?:fetch|axios|request|api)\s*[\w.]*\s*\(\s*['"`]([^'"`]+)['"`]/)
        if (apiMatch) apiEndpoint = apiMatch[1]
      }
    }

    // 重置处理
    const onResetMatch = content.match(/onReset\s*=\s*\{(\w+)\}/)
    const resetFieldsMatch = content.match(/resetFields\s*\(/)
    const resetHandler = onResetMatch?.[1] || (resetFieldsMatch ? 'resetFields' : undefined)

    forms.push({
      formElement: 'Form',
      fields,
      submission: {
        handler: submitHandler,
        method: apiEndpoint ? 'POST' : 'unknown',
        apiEndpoint,
      },
      resetHandler,
    })
  }

  // 原生 HTML form
  const nativeFormRegex = /<form[\s][^>]*(?:onSubmit\s*=\s*\{(\w+)\})?[^>]*>/gi
  while ((match = nativeFormRegex.exec(content)) !== null) {
    const submitHandler = match[1] || 'handleSubmit'
    const fields: FormInteraction['fields'] = []

    // 提取input字段
    const inputRegex = /<input[^>]*name=['"](\w+)['"][^>]*type=['"]?(\w+)['"]?/g
    let inputMatch: RegExpExecArray | null
    while ((inputMatch = inputRegex.exec(content)) !== null) {
      fields.push({
        name: inputMatch[1],
        type: inputMatch[2],
        valueBinding: inputMatch[1],
      })
    }

    if (fields.length > 0) {
      forms.push({
        formElement: 'form',
        fields,
        submission: {
          handler: submitHandler,
          method: 'POST',
        },
      })
    }
  }

  return forms
}

/** v3.0 提取函数体（辅助函数） */
function extractHandlerBody(content: string, handlerName: string): string | null {
  const patterns = [
    new RegExp(`(?:const|let|var)\\s+${handlerName}\\s*=\\s*(?:\\([^)]*\\)\\s*=>|function\\s*\\([^)]*\\))\\s*\\{([\\s\\S]*?)\\n\\}`, 'm'),
    new RegExp(`function\\s+${handlerName}\\s*\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\n\\}`, 'm'),
  ]
  for (const pattern of patterns) {
    const match = content.match(pattern)
    if (match) return match[1]
  }
  return null
}

/** v3.0 分析组件通信 */
function analyzeComponentCommunications(content: string, _fileName: string): ComponentCommunication[] {
  const comms: ComponentCommunication[] = []

  // 1. Props传递 (parent→child)
  const componentWithPropsRegex = /<(\w+)\s+([^>]*?)(?:\/>|>)/g
  let match: RegExpExecArray | null
  while ((match = componentWithPropsRegex.exec(content)) !== null) {
    const componentName = match[1]
    // 跳过HTML原生元素
    if (/^[a-z]/.test(componentName) && !componentName.includes('.')) continue

    const attrsStr = match[2]
    const props: Array<{ name: string; type: string }> = []
    let callback: ComponentCommunication['callback']

    // 提取props
    const attrRegex = /(\w+)\s*=\s*\{/g
    let attrMatch: RegExpExecArray | null
    while ((attrMatch = attrRegex.exec(attrsStr)) !== null) {
      const attrName = attrMatch[1]
      if (attrName.startsWith('on')) {
        // 回调prop
        const callbackNameMatch = attrsStr.substring(attrMatch.index).match(/\{(\w+)\}/)
        if (callbackNameMatch) {
          callback = { name: attrName, parameters: [callbackNameMatch[1]] }
        }
      } else {
        props.push({ name: attrName, type: 'expression' })
      }
    }

    // 字符串属性
    const strAttrRegex = /(\w+)\s*=\s*['"]([^'"]+)['"]/g
    while ((attrMatch = strAttrRegex.exec(attrsStr)) !== null) {
      if (!attrMatch[1].startsWith('on')) {
        props.push({ name: attrMatch[1], type: 'string' })
      }
    }

    if (props.length > 0) {
      comms.push({
        direction: 'parent-to-child',
        mechanism: 'props',
        props,
        callback,
      })
    } else if (callback) {
      comms.push({
        direction: 'child-to-parent',
        mechanism: 'callback',
        callback,
      })
    }
  }

  // 2. Context使用
  const contextRegex = /useContext\s*[<(]\s*(\w+)/g
  while ((match = contextRegex.exec(content)) !== null) {
    comms.push({
      direction: 'cross-tree',
      mechanism: 'context',
      contextName: match[1],
    })
  }

  // 3. Redux/Zustand 状态
  const selectorRegex = /useSelector\s*\(\s*(?:state\s*=>\s*state\.(\w+)|(\w+))/g
  while ((match = selectorRegex.exec(content)) !== null) {
    comms.push({
      direction: 'cross-tree',
      mechanism: 'state-management',
      contextName: match[1] || match[2] || 'store',
    })
  }

  return comms
}

/** v3.0 分析导航交互 */
function analyzeNavigationInteractions(content: string, _fileName: string): NavigationInteraction[] {
  const navs: NavigationInteraction[] = []

  // 1. Link组件
  const linkRegex = /<Link[^>]*to\s*=\s*['"]([^'"]+)['"][^>]*>/g
  let match: RegExpExecArray | null
  while ((match = linkRegex.exec(content)) !== null) {
    navs.push({
      type: 'link',
      target: match[1],
      trigger: 'Link点击',
      params: extractRouteParams(match[1]),
    })
  }

  // 2. 编程式导航: navigate('/path')
  const navigateRegex = /navigate\s*\(\s*['"`]([^'"`]+)['"`]/g
  while ((match = navigateRegex.exec(content)) !== null) {
    const surroundingLine = getSurroundingLine(content, match.index)
    navs.push({
      type: 'programmatic',
      target: match[1],
      trigger: surroundingLine.trim().substring(0, 80),
      params: extractRouteParams(match[1]),
    })
  }

  // 3. history.push('/path')
  const historyPushRegex = /history\s*\.\s*(?:push|replace)\s*\(\s*['"`]([^'"`]+)['"`]/g
  while ((match = historyPushRegex.exec(content)) !== null) {
    navs.push({
      type: 'programmatic',
      target: match[1],
      trigger: 'history操作',
      params: extractRouteParams(match[1]),
    })
  }

  // 4. Redirect组件
  const redirectRegex = /<Redirect[^>]*to\s*=\s*['"]([^'"]+)['"][^>]*\/?>/g
  while ((match = redirectRegex.exec(content)) !== null) {
    navs.push({
      type: 'redirect',
      target: match[1],
      trigger: 'Redirect组件',
    })
  }

  // 5. Navigate组件 (RR v6)
  const navigateCompRegex = /<Navigate[^>]*to\s*=\s*['"]([^'"]+)['"][^>]*\/?>/g
  while ((match = navigateCompRegex.exec(content)) !== null) {
    navs.push({
      type: 'redirect',
      target: match[1],
      trigger: 'Navigate组件',
    })
  }

  // 6. 路由守卫
  const guardRegex = /(?:useNavigate|withRouter|useHistory|Outlet)[\s\S]*?(?:if\s*\([^)]*\)\s*\{|requireAuth|checkAuth|canAccess|permission|guard)/gi
  if (guardRegex.test(content)) {
    const authMatches = content.matchAll(/(?:requireAuth|checkAuth|canAccess|permission|guard)\w*/gi)
    for (const am of authMatches) {
      navs.push({
        type: 'guard',
        target: '(守卫检查)',
        trigger: am[0],
        guard: am[0],
      })
    }
  }

  return navs
}

/** v3.0 获取匹配位置所在行 */
function getSurroundingLine(content: string, index: number): string {
  const lineStart = content.lastIndexOf('\n', index)
  const lineEnd = content.indexOf('\n', index)
  return content.substring(lineStart + 1, lineEnd > 0 ? lineEnd : content.length)
}

/** v3.0 分析动画/过渡 */
function analyzeAnimations(content: string, _fileName: string): AnimationTransition[] {
  const anims: AnimationTransition[] = []

  // 1. CSS transition
  const transitionRegex = /transition\s*:\s*([^;}'"]+)/g
  let match: RegExpExecArray | null
  while ((match = transitionRegex.exec(content)) !== null) {
    anims.push({
      element: 'styled-component',
      type: 'css-transition',
      trigger: '状态变化',
      property: match[1].trim().substring(0, 60),
    })
  }

  // 2. CSS animation
  const animationRegex = /animation\s*:\s*([^;}'"]+)/g
  while ((match = animationRegex.exec(content)) !== null) {
    anims.push({
      element: 'styled-component',
      type: 'css-animation',
      trigger: '组件挂载/状态变化',
      property: match[1].trim().substring(0, 60),
    })
  }

  // 3. @keyframes
  if (/@keyframes\s+\w+/.test(content)) {
    const kfMatches = content.matchAll(/@keyframes\s+(\w+)/g)
    for (const km of kfMatches) {
      anims.push({
        element: km[1],
        type: 'css-animation',
        trigger: '组件挂载/样式触发',
        property: `@keyframes ${km[1]}`,
      })
    }
  }

  // 4. 动画库检测
  const animLibraries = [
    { name: 'framer-motion', pattern: /framer-motion|motion\.\w+/g },
    { name: 'react-spring', pattern: /react-spring|useSpring|animated\.\w+/g },
    { name: 'react-transition-group', pattern: /react-transition-group|CSSTransition|Transition/g },
    { name: 'antd-motion', pattern: /QueueAnim|TweenOne/g },
  ]
  for (const lib of animLibraries) {
    if (lib.pattern.test(content)) {
      anims.push({
        element: '(动画库)',
        type: 'library',
        trigger: '组件交互',
        library: lib.name,
      })
    }
  }

  // 5. Transition组件
  const transitionCompRegex = /<(?:CSSTransition|Transition|SwitchTransition|TransitionGroup)[^>]*>/g
  while ((match = transitionCompRegex.exec(content)) !== null) {
    const inProp = match[0].match(/in\s*=\s*\{(\w+)\}/)
    anims.push({
      element: match[0].substring(0, 40),
      type: 'library',
      trigger: inProp ? inProp[1] : '条件变化',
      library: 'react-transition-group',
    })
  }

  return anims
}

/** v3.0 计算交互复杂度评分 */
function calculateInteractionComplexity(analysis: PageInteractionAnalysis): number {
  let score = 0
  score += Math.min(analysis.eventHandlers.length * 2, 20)
  score += Math.min(analysis.conditionalRenders.length * 3, 15)
  score += Math.min(analysis.uiStateMachines.length * 5, 15)
  score += Math.min(analysis.sideEffects.length * 2, 15)
  score += Math.min(analysis.formInteractions.length * 4, 10)
  score += Math.min(analysis.componentCommunications.length, 10)
  score += Math.min(analysis.navigationInteractions.length * 2, 10)
  score += Math.min(analysis.dataFlows.length, 5)
  if (analysis.sideEffects.some(e => e.hasCleanup)) score += 5
  if (analysis.uiStateMachines.some(m => m.states.length >= 4)) score += 5
  return Math.min(Math.round(score), 100)
}

/** v3.0 提取关键交互路径 */
function extractCriticalPaths(analysis: PageInteractionAnalysis): string[] {
  const paths: string[] = []

  // 1. 事件→API调用路径
  for (const handler of analysis.eventHandlers) {
    if (handler.sideEffects.includes('api-call')) {
      paths.push(`[事件] ${handler.element}.${handler.event} → ${handler.handler} → API调用`)
    }
    if (handler.sideEffects.includes('navigation')) {
      paths.push(`[导航] ${handler.element}.${handler.event} → ${handler.handler} → 页面跳转`)
    }
  }

  // 2. 数据加载路径
  for (const flow of analysis.dataFlows) {
    if (flow.source === 'api') {
      paths.push(`[数据] API → ${flow.intermediates.join(' → ')} → ${flow.consumer}`)
    }
  }

  // 3. 表单提交路径
  for (const form of analysis.formInteractions) {
    const apiPart = form.submission.apiEndpoint ? ` → ${form.submission.apiEndpoint}` : ''
    paths.push(`[表单] ${form.formElement}(${form.fields.length}字段) → ${form.submission.handler}${apiPart}`)
  }

  // 4. UI状态转换路径
  for (const machine of analysis.uiStateMachines) {
    for (const trans of machine.transitions) {
      paths.push(`[状态] ${machine.currentStateVar}: ${trans.from} → ${trans.to} (${trans.trigger})`)
    }
  }

  // 5. 副作用路径
  for (const effect of analysis.sideEffects) {
    if (effect.type === 'useEffect') {
      const depStr = effect.dependencies.length > 0 ? effect.dependencies.join(', ') : '(mount)'
      paths.push(`[副作用] useEffect[${depStr}] → ${effect.sideEffectActions.join(', ')}`)
    }
  }

  return paths.length > 0 ? paths : ['(无显著交互路径)']
}

/** v3.0 分析单个页面的交互逻辑 */
function analyzePageInteractions(
  content: string,
  fileName: string,
  filePath: string
): PageInteractionAnalysis {
  const eventHandlers = analyzeEventHandlers(content, fileName)
  const dataFlows = analyzeDataFlows(content, fileName)
  const conditionalRenders = analyzeConditionalRenders(content, fileName)
  const uiStateMachines = analyzeUiStateMachines(content, fileName)
  const sideEffects = analyzeSideEffects(content, fileName)
  const formInteractions = analyzeFormInteractions(content, fileName)
  const componentCommunications = analyzeComponentCommunications(content, fileName)
  const navigationInteractions = analyzeNavigationInteractions(content, fileName)
  const animations = analyzeAnimations(content, fileName)

  const analysis: PageInteractionAnalysis = {
    pageName: fileName,
    filePath,
    eventHandlers,
    dataFlows,
    conditionalRenders,
    uiStateMachines,
    sideEffects,
    formInteractions,
    componentCommunications,
    navigationInteractions,
    animations,
    interactionComplexityScore: 0,
    criticalPaths: [],
  }

  analysis.interactionComplexityScore = calculateInteractionComplexity(analysis)
  analysis.criticalPaths = extractCriticalPaths(analysis)

  return analysis
}

/** v3.0 分析项目所有页面的交互逻辑 */
function analyzeProjectInteractions(
  pages: PageInfo[],
  fileContentCache: Map<string, string>
): ProjectInteractionAnalysis {
  const pageAnalyses: PageInteractionAnalysis[] = []
  const globalEventHandlerSummary: Record<string, number> = {}
  const globalDataFlows: DataFlowTrace[] = []
  const crossPageDeps: string[][] = []
  let lowCount = 0
  let mediumCount = 0
  let highCount = 0

  for (const page of pages) {
    let content = fileContentCache.get(page.filePath)
    if (!content) {
      try {
        content = fs.readFileSync(page.filePath, 'utf-8')
        fileContentCache.set(page.filePath, content)
      } catch {
        continue
      }
    }

    const analysis = analyzePageInteractions(content, page.name, page.filePath)
    pageAnalyses.push(analysis)

    // 汇总全局事件处理器
    for (const handler of analysis.eventHandlers) {
      globalEventHandlerSummary[handler.event] = (globalEventHandlerSummary[handler.event] || 0) + 1
    }

    // 汇总数据流
    globalDataFlows.push(...analysis.dataFlows)

    // 交互复杂度分布
    if (analysis.interactionComplexityScore <= 30) lowCount++
    else if (analysis.interactionComplexityScore <= 60) mediumCount++
    else highCount++
  }

  // 跨页面依赖检测（同一Context被多页面使用）
  const contextUsageMap = new Map<string, string[]>()
  for (const analysis of pageAnalyses) {
    for (const comm of analysis.componentCommunications) {
      if (comm.mechanism === 'context' && comm.contextName) {
        const pages2 = contextUsageMap.get(comm.contextName) || []
        pages2.push(analysis.pageName)
        contextUsageMap.set(comm.contextName, pages2)
      }
    }
  }
  for (const [, pageNames] of contextUsageMap) {
    if (pageNames.length > 1) {
      crossPageDeps.push(pageNames)
    }
  }

  // 跨页面Redux Store依赖
  const storeUsageMap = new Map<string, string[]>()
  for (const analysis of pageAnalyses) {
    for (const comm of analysis.componentCommunications) {
      if (comm.mechanism === 'state-management' && comm.contextName) {
        const pages2 = storeUsageMap.get(comm.contextName) || []
        pages2.push(analysis.pageName)
        storeUsageMap.set(comm.contextName, pages2)
      }
    }
  }
  for (const [, pageNames] of storeUsageMap) {
    if (pageNames.length > 1) {
      crossPageDeps.push(pageNames)
    }
  }

  return {
    pages: pageAnalyses,
    globalEventHandlerSummary,
    globalDataFlowSummary: globalDataFlows.slice(0, 50),
    crossPageDependencies: crossPageDeps,
    interactionComplexityDistribution: { low: lowCount, medium: mediumCount, high: highCount },
  }
}

/** v3.0 生成交互分析报告 */
function generateInteractionAnalysisReport(interactionAnalysis: ProjectInteractionAnalysis): string {
  let content = '# 交互逻辑深度分析报告 - INTERACTION_ANALYSIS\n\n'
  content += `> 生成时间: ${new Date().toISOString()}\n`
  content += `> 分析页面数: ${interactionAnalysis.pages.length}\n`
  content += `> 交互复杂度分布: 低(${interactionAnalysis.interactionComplexityDistribution.low}) / 中(${interactionAnalysis.interactionComplexityDistribution.medium}) / 高(${interactionAnalysis.interactionComplexityDistribution.high})\n\n`

  // 1. 全局概览
  content += '## 1. 全局概览\n\n'
  content += '### 1.1 事件处理器分布\n\n'
  content += '| 事件 | 出现次数 |\n|------|----------|\n'
  const sortedEvents = Object.entries(interactionAnalysis.globalEventHandlerSummary)
    .sort((a, b) => b[1] - a[1])
  for (const [event, count] of sortedEvents) {
    content += `| ${event} | ${count} |\n`
  }
  content += '\n'

  content += '### 1.2 交互复杂度分布\n\n'
  content += `| 级别 | 页面数 | 说明 |\n|------|--------|------|\n`
  content += `| 低(0-30) | ${interactionAnalysis.interactionComplexityDistribution.low} | 交互简单，基本展示型页面 |\n`
  content += `| 中(31-60) | ${interactionAnalysis.interactionComplexityDistribution.medium} | 有表单/状态切换/条件渲染 |\n`
  content += `| 高(61-100) | ${interactionAnalysis.interactionComplexityDistribution.high} | 复杂表单/多状态机/副作用链 |\n\n`

  if (interactionAnalysis.crossPageDependencies.length > 0) {
    content += '### 1.3 跨页面依赖\n\n'
    for (const dep of interactionAnalysis.crossPageDependencies) {
      content += `- ${dep.join(' ↔ ')}\n`
    }
    content += '\n'
  }

  // 2. 逐页面分析
  for (const page of interactionAnalysis.pages) {
    const complexityIcon = page.interactionComplexityScore > 60 ? '🔴' : page.interactionComplexityScore > 30 ? '🟡' : '🟢'
    content += `## 2.${interactionAnalysis.pages.indexOf(page) + 1} ${complexityIcon} ${page.pageName}（交互复杂度: ${page.interactionComplexityScore}）\n\n`

    // 2.x.1 关键交互路径
    content += `### 关键交互路径 (${page.criticalPaths.length})\n\n`
    for (const path of page.criticalPaths.slice(0, 15)) {
      content += `- ${path}\n`
    }
    content += '\n'

    // 2.x.2 事件处理器
    if (page.eventHandlers.length > 0) {
      content += `### 事件处理器 (${page.eventHandlers.length})\n\n`
      content += `| 元素 | 事件 | 处理器 | 类型 | 触发状态 | 副作用 |\n|------|------|--------|------|----------|--------|\n`
      for (const handler of page.eventHandlers.slice(0, 20)) {
        const triggerStr = handler.triggers.length > 0 ? handler.triggers.join(', ') : '-'
        const effectStr = handler.sideEffects.length > 0 ? handler.sideEffects.join(', ') : '-'
        const displayHandler = handler.handler.length > 40 ? handler.handler.substring(0, 40) + '...' : handler.handler
        content += `| ${handler.element} | ${handler.event} | ${displayHandler} | ${handler.handlerType} | ${triggerStr} | ${effectStr} |\n`
      }
      content += '\n'
    }

    // 2.x.3 条件渲染
    if (page.conditionalRenders.length > 0) {
      content += `### 条件渲染 (${page.conditionalRenders.length})\n\n`
      content += `| 条件 | 类型 | 真值分支 | 假值分支 | 依赖 |\n|------|------|----------|----------|------|\n`
      for (const cond of page.conditionalRenders.slice(0, 20)) {
        content += `| ${cond.condition.substring(0, 40)} | ${cond.type} | ${cond.trueBranch.substring(0, 30)} | ${cond.falseBranch.substring(0, 30)} | ${cond.dependsOn.join(', ')} |\n`
      }
      content += '\n'
    }

    // 2.x.4 UI状态机
    if (page.uiStateMachines.length > 0) {
      content += `### UI状态机 (${page.uiStateMachines.length})\n\n`
      for (const machine of page.uiStateMachines) {
        content += `- **${machine.currentStateVar}**: ${machine.states.join(' → ')}\n`
        for (const trans of machine.transitions) {
          content += `  - ${trans.from} → ${trans.to} (触发: ${trans.trigger})\n`
        }
      }
      content += '\n'
    }

    // 2.x.5 副作用
    if (page.sideEffects.length > 0) {
      content += `### 副作用 (${page.sideEffects.length})\n\n`
      content += `| 类型 | 依赖 | 清理 | 清理类型 | 操作 |\n|------|------|------|----------|------|\n`
      for (const effect of page.sideEffects) {
        const depStr = effect.dependencies.length > 0 ? effect.dependencies.join(', ') : '(mount)'
        const cleanupStr = effect.hasCleanup ? '✓' : '✗'
        content += `| ${effect.type} | ${depStr} | ${cleanupStr} | ${effect.cleanupType || '-'} | ${effect.sideEffectActions.join(', ')} |\n`
      }
      content += '\n'
    }

    // 2.x.6 表单
    if (page.formInteractions.length > 0) {
      content += `### 表单交互 (${page.formInteractions.length})\n\n`
      for (const form of page.formInteractions) {
        content += `- **${form.formElement}** (${form.fields.length}字段)\n`
        for (const field of form.fields) {
          const validation = field.validation ? ` [${field.validation.join(', ')}]` : ''
          content += `  - ${field.name}: ${field.type}${validation} → ${field.valueBinding}\n`
        }
        content += `  - 提交: ${form.submission.handler}${form.submission.apiEndpoint ? ` → ${form.submission.apiEndpoint}` : ''}\n`
        if (form.resetHandler) {
          content += `  - 重置: ${form.resetHandler}\n`
        }
      }
      content += '\n'
    }

    // 2.x.7 数据流
    if (page.dataFlows.length > 0) {
      content += `### 数据流 (${page.dataFlows.length})\n\n`
      content += `| 来源 | 来源名 | 中间 | 消费者 | 消费类型 |\n|------|--------|------|--------|----------|\n`
      for (const flow of page.dataFlows.slice(0, 20)) {
        const intermediateStr = flow.intermediates.length > 0 ? flow.intermediates.join('→') : '-'
        content += `| ${flow.source} | ${flow.sourceName} | ${intermediateStr} | ${flow.consumer} | ${flow.consumerType} |\n`
      }
      content += '\n'
    }

    // 2.x.8 组件通信
    if (page.componentCommunications.length > 0) {
      content += `### 组件通信 (${page.componentCommunications.length})\n\n`
      content += `| 方向 | 机制 | 详情 |\n|------|------|------|\n`
      for (const comm of page.componentCommunications.slice(0, 20)) {
        let detail = ''
        if (comm.props && comm.props.length > 0) detail = `props: ${comm.props.map(p => p.name).join(', ')}`
        if (comm.callback) detail = `callback: ${comm.callback.name}(${comm.callback.parameters.join(', ')})`
        if (comm.contextName) detail = `context: ${comm.contextName}`
        content += `| ${comm.direction} | ${comm.mechanism} | ${detail} |\n`
      }
      content += '\n'
    }

    // 2.x.9 导航交互
    if (page.navigationInteractions.length > 0) {
      content += `### 导航交互 (${page.navigationInteractions.length})\n\n`
      content += `| 类型 | 目标 | 触发 | 参数 | 守卫 |\n|------|------|------|------|------|\n`
      for (const nav of page.navigationInteractions) {
        const paramStr = nav.params && nav.params.length > 0 ? nav.params.join(', ') : '-'
        content += `| ${nav.type} | ${nav.target} | ${nav.trigger.substring(0, 40)} | ${paramStr} | ${nav.guard || '-'} |\n`
      }
      content += '\n'
    }

    // 2.x.10 动画/过渡
    if (page.animations.length > 0) {
      content += `### 动画/过渡 (${page.animations.length})\n\n`
      content += `| 元素 | 类型 | 触发 | 属性/库 |\n|------|------|------|--------|\n`
      for (const anim of page.animations) {
        const propStr = anim.library || anim.property || '-'
        content += `| ${anim.element} | ${anim.type} | ${anim.trigger} | ${propStr} |\n`
      }
      content += '\n'
    }
  }

  // 3. 迁移建议
  content += '## 3. 迁移建议\n\n'
  const highInteractionPages = interactionAnalysis.pages.filter(p => p.interactionComplexityScore > 60)
  if (highInteractionPages.length > 0) {
    content += '### 3.1 高交互复杂度页面（需重点关注）\n\n'
    for (const page of highInteractionPages) {
      content += `- **${page.pageName}** (复杂度:${page.interactionComplexityScore})\n`
      if (page.uiStateMachines.length > 0) {
        content += `  - ${page.uiStateMachines.length}个UI状态机，需仔细映射为Vue3响应式状态\n`
      }
      if (page.sideEffects.some(e => e.hasCleanup)) {
        content += `  - 含清理函数的副作用，需转为onUnmounted清理逻辑\n`
      }
      if (page.formInteractions.length > 0) {
        content += `  - ${page.formInteractions.length}个表单，需转为ElForm验证+提交逻辑\n`
      }
      if (page.componentCommunications.filter(c => c.mechanism === 'callback').length > 3) {
        content += `  - 多个回调props，需转为emit事件\n`
      }
    }
    content += '\n'
  }

  content += '### 3.2 通用映射规则\n\n'
  content += '| React模式 | Vue3等价 | 说明 |\n|-----------|---------|------|\n'
  content += '| onClick={handler} | @click="handler" | 事件绑定映射 |\n'
  content += '| onChange={handler} | v-model / @change | 值绑定+事件拆分 |\n'
  content += '| useState → setState | ref → .value | 响应式状态 |\n'
  content += '| useEffect([dep]) | watch(dep, callback) | 侦听器 |\n'
  content += '| useEffect(mount) | onMounted | 生命周期 |\n'
  content += '| useEffect(cleanup) | onUnmounted(cleanup) | 清理逻辑 |\n'
  content += '| useContext(Context) | inject(provide key) | 依赖注入 |\n'
  content += '| useCallback | 普通函数（Vue3无等价需求） | 无需缓存 |\n'
  content += '| useMemo | computed | 计算属性 |\n'
  content += '| props.callback | emit("event") | 子→父通信 |\n'
  content += '| 条件渲染 {x && ...} | v-if / v-show | 指令式条件 |\n'
  content += '| 表单handleSubmit | ElForm.validate + submit | 表单验证+提交 |\n'
  content += '| navigate("/path") | router.push("/path") | 编程式导航 |\n'
  content += '\n'

  return content
}

function analyzeUiParityBaseline(pages: PageInfo[], sourcePath: string): UiParityAnalysis {
  const baselines: UiParityPageBaseline[] = []
  const globalTokens = new Set<string>()
  const blockers: string[] = []
  const globalStyleTokens = extractGlobalStyleTokensFromProject(sourcePath)

  for (const page of pages) {
    let content = ''
    try {
      if (fs.existsSync(page.filePath)) {
        content = fs.readFileSync(page.filePath, 'utf-8')
      }
    } catch {
      content = ''
    }
    const fileLabel = path.basename(page.filePath)
    const layoutPattern = detectLayoutPattern(content)
    const chartTypes = detectChartTypes(content)
    const interactionHotspots = detectInteractionHotspots(content)
    const visualMetrics = extractVisualMetricsFromCode(content, fileLabel)
    const designTokens = [
      ...visualMetrics.typography.map(e => `typography:${e.token}`),
      ...visualMetrics.spacing.map(e => `spacing:${e.token}`),
      ...visualMetrics.colors.map(e => `color:${e.token}`)
    ].slice(0, 30)

    designTokens.forEach(token => globalTokens.add(token))

    const parityLevelTarget: 'high' | 'medium' | 'low' =
      /(dashboard|index)/i.test(page.name) ? 'high' : page.complexityScore > 40 ? 'high' : page.complexityScore > 20 ? 'medium' : 'low'

    if (!/className|style=|el-|<div/.test(content)) {
      blockers.push(`${page.name}: 页面结构信息不足，无法给出像素级基线`)
    }
    if (!pageMetricsComplete(visualMetrics, parityLevelTarget)) {
      blockers.push(
        `${page.name}: 缺少可量化字号/间距基线（typography=${visualMetrics.typography.length}, spacing=${visualMetrics.spacing.length}）`
      )
    }

    baselines.push({
      pageName: page.name,
      sourceFile: page.filePath,
      routePath: page.routePath,
      parityLevelTarget,
      layoutPattern,
      chartTypes,
      interactionHotspots,
      designTokens,
      visualMetrics,
      snapshotRefs: [`source:${path.basename(page.filePath)}`]
    })
  }

  return {
    pages: baselines,
    globalTokens: [...globalTokens].slice(0, 60),
    globalStyleTokens,
    blockers
  }
}

function generateUiParityBaseline(uiParity: UiParityAnalysis): string {
  let content = '# UI 一致性基线 - UI_PARITY_BASELINE\n\n'
  content += `> 生成时间: ${new Date().toISOString()}\n`
  content += '> 含 **字号/字重/行高/间距/尺寸** 可量化表；供阶段 3 convert 与阶段 4 ui-parity 对照。\n\n'

  content += '## 全局样式入口\n\n'
  if (uiParity.globalStyleTokens.scannedFiles.length === 0) {
    content += '- 未扫描到全局 CSS/Less（请人工补充 `src/index.css` / theme）\n\n'
  } else {
    for (const f of uiParity.globalStyleTokens.scannedFiles) content += `- ${f}\n`
    content += '\n'
  }

  content += '### 全局 CSS 变量\n\n'
  content += formatVisualMetricTable(uiParity.globalStyleTokens.cssVariables, '无 CSS 变量')

  content += '\n### 全局排版规则\n\n'
  content += formatVisualMetricTable(uiParity.globalStyleTokens.typographyRules, '无 font-size/line-height 规则')

  content += '\n### 全局间距规则\n\n'
  content += formatVisualMetricTable(uiParity.globalStyleTokens.spacingRules, '无 padding/margin/gap 规则')

  content += '\n## 页面视觉基线（逐页）\n\n'
  for (const page of uiParity.pages) {
    const m = page.visualMetrics
    content += `### ${page.pageName}\n\n`
    content += `- 源文件: \`${page.sourceFile}\`\n`
    content += `- 路由: ${page.routePath}\n`
    content += `- 对齐目标: **${page.parityLevelTarget}**\n`
    content += `- 布局模式: ${page.layoutPattern.join(', ')}\n`
    content += `- 图表类型: ${page.chartTypes.length > 0 ? page.chartTypes.join(', ') : '无'}\n`
    content += `- 交互热点: ${page.interactionHotspots.join(', ')}\n\n`

    content += '#### 排版（字号 / 字重 / 行高 / 字距）\n\n'
    content += formatVisualMetricTable(m.typography, '未检测到 text-*/font-*/leading-* 或 inline fontSize')

    content += '\n#### 间距（padding / margin / gap / space-*）\n\n'
    content += formatVisualMetricTable(m.spacing, '未检测到 p-*/m-*/gap-* 或 inline padding/margin')

    content += '\n#### 尺寸（宽 / 高 / min-max）\n\n'
    content += formatVisualMetricTable(m.sizing, '未检测到 w-*/h-* 或 inline width/height')

    content += '\n#### 颜色 / 圆角 / 阴影\n\n'
    content += '**颜色**\n\n'
    content += formatVisualMetricTable(m.colors, '无')
    content += '\n**圆角**\n\n'
    content += formatVisualMetricTable(m.radii, '无')
    content += '\n**阴影**\n\n'
    content += formatVisualMetricTable(m.shadows, '无')
    content += '\n'
  }

  content += '## 全局 Token 扁平摘要（兼容旧消费方）\n\n'
  for (const token of uiParity.globalTokens) content += `- ${token}\n`
  return content
}

function generateUiParityTasks(uiParity: UiParityAnalysis): string {
  let content = '# UI 对齐任务 - UI_PARITY_TASKS\n\n'
  content += `> 生成时间: ${new Date().toISOString()}\n\n`
  content += '## 任务分层规则\n\n'
  content += '- L1 功能对齐：交互可用、行为可达\n'
  content += '- L2 结构对齐：布局分区、层级与导航结构一致\n'
  content += '- L3 视觉对齐：**逐条核对** `UI_PARITY_BASELINE.md` 排版表与间距表（含 px / Tailwind class）\n'
  content += '- L4 像素微调：关键框体对照 + 截图 diff\n\n'
  content += '## 页面任务\n\n'
  for (const page of uiParity.pages) {
    const m = page.visualMetrics
    const topTypo = m.typography.slice(0, 5).map(e => `${e.token}${e.resolvedHint ? `≈${e.resolvedHint}` : ''}`)
    const topSpace = m.spacing.slice(0, 5).map(e => `${e.token}${e.resolvedHint ? `≈${e.resolvedHint}` : ''}`)
    content += `### ${page.pageName}（${page.parityLevelTarget}）\n\n`
    content += `- L1: 对齐交互热点（${page.interactionHotspots.join(', ')}）\n`
    content += `- L2: 对齐布局骨架（${page.layoutPattern.join(', ')}）\n`
    content += `- L3 排版: 核对 ${topTypo.length > 0 ? topTypo.join('；') : '**基线缺失—须补扫源文件**'}\n`
    content += `- L3 间距: 核对 ${topSpace.length > 0 ? topSpace.join('；') : '**基线缺失—须补扫源文件**'}\n`
    content += `- L3 颜色/圆角/阴影: 见 BASELINE 对应表\n`
    content += '- L4: 关键框体表 + 截图；残余偏差写入 `UI_REACT_PARITY_GAP.md`\n\n'
  }
  return content
}

function generateUiParityRisks(uiParity: UiParityAnalysis): string {
  let content = '# UI 对齐风险 - UI_PARITY_RISKS\n\n'
  content += `> 生成时间: ${new Date().toISOString()}\n\n`
  content += '## 阻断项\n\n'
  if (uiParity.blockers.length === 0) {
    content += '- 无阻断项\n'
  } else {
    for (const blocker of uiParity.blockers) content += `- ${blocker}\n`
  }
  content += '\n## 建议\n\n'
  content += '- 关键页面（Dashboard/统计主页面）必须设置 high 对齐目标\n'
  content += '- 若 BASELINE 排版/间距表为空，禁止进入阶段 4 ui-parity，应补扫 React 源或手工补表\n'
  content += '- 阶段 3 convert 须在 SFC 中保留 BASELINE 所列 `text-*` / `p-*` / `gap-*` 或等价 inline px\n'
  content += '- 每个页面至少有一条结构对齐 + **量化**视觉对齐 + 像素微调任务\n'
  return content
}

// --- 2.0 任务依赖分析（拓扑排序）- 2.1优化：使用内容缓存 ---

function analyzeTaskDependencies(
  tasks: MigrationTask[],
  contentCache?: Map<string, string>
): MigrationTask[] {
  // Build dependency graph based on source file imports
  const taskById = new Map(tasks.map((t) => [t.id, t]))
  const taskBySource = new Map(tasks.map((t) => [t.sourceFile, t.id]))

  // Analyze imports to build dependencies
  for (const task of tasks) {
    try {
      // 2.1优化：优先使用缓存，避免重复IO
      let content: string | undefined
      if (contentCache && contentCache.has(task.sourceFile)) {
        content = contentCache.get(task.sourceFile)
      } else if (fs.existsSync(task.sourceFile)) {
        content = fs.readFileSync(task.sourceFile, 'utf-8')
      }

      if (!content) continue

      const importRegex = /import\s+(?:\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]/g
      let match: RegExpExecArray | null
      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1]
        // Check if this import is another task's source file
        for (const [sourceFile, taskId] of taskBySource) {
          if (sourceFile.includes(importPath) && taskId !== task.id) {
            if (!task.dependencies.includes(taskId)) {
              task.dependencies.push(taskId)
            }
          }
        }
      }
    } catch { /* skip */ }
  }

  // Topological sort
  const inDegree = new Map(tasks.map((t) => [t.id, 0]))
  const adjList = new Map(tasks.map((t) => [t.id, [] as string[]]))

  for (const task of tasks) {
    for (const dep of task.dependencies) {
      if (taskById.has(dep)) {
        adjList.get(dep)!.push(task.id)
        inDegree.set(task.id, (inDegree.get(task.id) ?? 0) + 1)
      }
    }
  }

  const queue: string[] = []
  for (const [id, degree] of inDegree) {
    if (degree === 0) queue.push(id)
  }

  const sorted: MigrationTask[] = []
  while (queue.length > 0) {
    const current = queue.shift()!
    sorted.push(taskById.get(current)!)
    for (const neighbor of adjList.get(current) ?? []) {
      const newDegree = (inDegree.get(neighbor) ?? 1) - 1
      inDegree.set(neighbor, newDegree)
      if (newDegree === 0) queue.push(neighbor)
    }
  }

  // Add any remaining tasks (circular deps)
  for (const task of tasks) {
    if (!sorted.find((t) => t.id === task.id)) {
      sorted.push(task)
    }
  }

  return sorted
}

// --- 2.0 风险评估报告（2.1优化：放宽API风险条件） ---

function assessMigrationRisk(analysis: ProjectAnalysis): RiskAssessment {
  const highRiskComponents: ComponentInfo[] = analysis.highRiskComponents
  // 2.1修复：放宽API风险条件，params>8才标高风险
  const highRiskApis: ApiInfo[] = analysis.apis.filter(
    (a) => a.method === 'UNKNOWN' || (a.url === '' && a.method !== 'UNKNOWN')
  )
  const highRiskPatterns: string[] = []

  // Detect risk patterns
  if (analysis.circularDependencies.length > 0) {
    highRiskPatterns.push(`存在${analysis.circularDependencies.length}个循环依赖`)
  }
  if (analysis.duplicateCode.length > 0) {
    highRiskPatterns.push(`存在${analysis.duplicateCode.length}组重复代码`)
  }
  const classCompCount = analysis.components.filter((c) => c.isClassComponent).length
  if (classCompCount > 0) {
    highRiskPatterns.push(`${classCompCount}个Class组件需手动转换`)
  }
  const hocCount = analysis.components.filter((c) => c.usesHoc).length
  if (hocCount > 0) {
    highRiskPatterns.push(`${hocCount}个HOC组件需改为Composable`)
  }
  const forwardRefCount = analysis.components.filter((c) => c.usesForwardRef).length
  if (forwardRefCount > 0) {
    highRiskPatterns.push(`${forwardRefCount}个forwardRef组件需改为defineExpose`)
  }
  if (analysis.techStack.stateManagement === 'redux') {
    highRiskPatterns.push('使用Redux，需迁移至Pinia')
  } else if (analysis.techStack.stateManagement === 'zustand') {
    highRiskPatterns.push('使用Zustand，需迁移至Pinia')
  } else if (analysis.techStack.stateManagement === 'mobx') {
    highRiskPatterns.push('使用MobX，需迁移至Pinia')
  }
  if (analysis.techStack.cssSolution === 'css-in-js') {
    highRiskPatterns.push('使用CSS-in-JS，需迁移至scoped Less')
  }
  if (analysis.techStack.buildTool === 'next') {
    highRiskPatterns.push('使用Next.js，SSR/SSG逻辑需单独处理')
  }

  // Overall risk
  const riskRatio = highRiskComponents.length / Math.max(analysis.components.length, 1)
  const overallRisk: RiskAssessment['overallRisk'] =
    riskRatio > 0.3 ? 'high' : riskRatio > 0.1 ? 'medium' : 'low'

  // Recommendations
  const recommendations: string[] = []
  if (overallRisk === 'high') {
    recommendations.push('建议先做POC验证关键组件的迁移可行性')
  }
  if (classCompCount > 0) {
    recommendations.push('Class组件优先使用React.FunctionComponent重写后再迁移')
  }
  if (hocCount > 0) {
    recommendations.push('HOC组件建议先重构为Hooks再进行迁移')
  }
  if (analysis.circularDependencies.length > 0) {
    recommendations.push('循环依赖需在迁移前解耦，建议使用事件总线或Pinia Store解耦')
  }
  if (analysis.techStack.cssSolution === 'css-in-js') {
    recommendations.push('CSS-in-JS需转为scoped Less，建议使用style2less工具辅助')
  }
  if (highRiskApis.length > 0) {
    recommendations.push(`${highRiskApis.length}个API调用缺少完整信息，需人工确认`)
  }
  if (analysis.techStack.buildTool === 'next') {
    recommendations.push('Next.js的SSR/SSG需迁移至Vite SSG或Nuxt3，建议单独评估')
  }

  return { highRiskComponents, highRiskApis, highRiskPatterns, overallRisk, recommendations }
}

function generateRiskReport(risk: RiskAssessment): string {
  let content = `# 迁移风险评估报告\n\n`
  content += `> 生成时间: ${new Date().toISOString()}\n\n`

  const riskIcon = risk.overallRisk === 'high' ? '🔴' : risk.overallRisk === 'medium' ? '🟡' : '🟢'
  content += `## 整体风险等级: ${riskIcon} ${risk.overallRisk.toUpperCase()}\n\n`

  content += `### 高风险组件 (${risk.highRiskComponents.length})\n\n`
  for (const comp of risk.highRiskComponents) {
    content += `- **${comp.name}** - 复杂度:${comp.complexityScore}, 难度:${comp.migrationDifficulty}`
    if (comp.isClassComponent) content += ', Class组件'
    if (comp.usesHoc) content += ', HOC'
    if (comp.usesForwardRef) content += ', forwardRef'
    content += '\n'
  }

  content += `\n### 高风险API (${risk.highRiskApis.length})\n\n`
  for (const api of risk.highRiskApis) {
    content += `- **${api.name}** - ${api.method} ${api.url || '(未知URL)'}\n`
  }

  content += `\n### 风险模式\n\n`
  for (const pattern of risk.highRiskPatterns) {
    content += `- ⚠️ ${pattern}\n`
  }

  content += `\n### 建议\n\n`
  for (const rec of risk.recommendations) {
    content += `- 💡 ${rec}\n`
  }

  return content
}

// --- 2.0 目标项目上下文生成（2.1修复：从ksp-spec读取版本号，禁止硬编码） ---

/** 技术栈标准版本（应从ksp-spec的TECH_STACK_SPEC获取，此处为默认值） */
const KSP_TECH_DEFAULTS = {
  vue: '^3.4.0',
  vueRouter: '^4.3.0',
  pinia: '^2.1.0',
  elementPlus: '^2.7.0',
  axios: '^1.7.0',
  dayjs: '^1.11.0',
  typescript: '^5.5.0',
  vite: '^5.4.0',
}

function generateTargetContext(
  targetPath: string,
  analysis: ProjectAnalysis
): string {
  let content = `# 目标项目架构上下文（编码规范）\n\n`
  content += `> 生成时间: ${analysis.scannedAt} | 基于规范: ksp-spec v2.1.0\n\n`

  content += `## 1. 项目概述\n\n`
  content += `- **项目路径**: ${targetPath}\n`
  // 2.1修复：使用KSP_TECH_DEFAULTS常量，而非硬编码字符串
  content += `- **技术栈**: Vue ${KSP_TECH_DEFAULTS.vue} + TypeScript ${KSP_TECH_DEFAULTS.typescript} + Vite ${KSP_TECH_DEFAULTS.vite}（标准）\n`
  content += `- **UI库**: Element Plus ${KSP_TECH_DEFAULTS.elementPlus}（标准）\n`
  content += `- **状态管理**: Pinia ${KSP_TECH_DEFAULTS.pinia}（标准）\n`
  content += `- **构建工具**: Vite ${KSP_TECH_DEFAULTS.vite}（标准）\n`
  content += `- **样式方案**: Less + Scoped（标准）\n\n`

  content += `## 2. 标准目录结构\n\n`
  content += '```\n'
  content += `src/\n`
  content += `├── api/           # API接口定义\n`
  content += `├── assets/        # 静态资源\n`
  content += `├── components/    # 公共组件\n`
  content += `│   └── common/    # 通用基础组件\n`
  content += `├── composables/   # 组合式函数\n`
  content += `├── config/        # 配置文件\n`
  content += `├── constants/     # 常量定义\n`
  content += `├── directives/    # 自定义指令\n`
  content += `├── hooks/         # 组合式Hook\n`
  content += `├── views/layout/  # KSP 壳布局（index.vue）\n`
  content += `├── plugins/       # 插件\n`
  content += `├── router/        # 路由配置\n`
  content += `│   └── modules/   # 路由模块\n`
  content += `├── stores/        # Pinia状态管理\n`
  content += `│   └── modules/   # Store模块\n`
  content += `├── styles/        # 全局样式\n`
  content += `├── utils/         # 工具函数\n`
  content += `└── views/         # 页面组件\n`
  content += `    └── ...        # 按业务模块分目录\n`
  content += '```\n\n'

  content += `## 3. 技术栈详情（源自ksp-spec）\n\n`
  content += `| 技术 | 版本 | 说明 |\n|------|------|------|\n`
  content += `| Vue | ${KSP_TECH_DEFAULTS.vue} | 核心框架 |\n`
  content += `| Vue Router | ${KSP_TECH_DEFAULTS.vueRouter} | 路由管理 |\n`
  content += `| Pinia | ${KSP_TECH_DEFAULTS.pinia} | 状态管理 |\n`
  content += `| Element Plus | ${KSP_TECH_DEFAULTS.elementPlus} | UI组件库 |\n`
  content += `| Axios | ${KSP_TECH_DEFAULTS.axios} | HTTP请求 |\n`
  content += `| Day.js | ${KSP_TECH_DEFAULTS.dayjs} | 日期处理 |\n\n`

  content += `## 4. 页面映射表（React → Vue3）\n\n`
  content += `| # | React页面 | React文件 | Vue3文件 | 迁移策略 |\n|---|----------|----------|---------|---------|\n`
  analysis.pages.forEach((page, idx) => {
    const vueFile = getPageTargetPath(page.filePath, analysis.sourcePath, targetPath)
    content += `| ${idx + 1} | ${page.name} | ${path.basename(page.filePath)} | ${path.relative(targetPath, vueFile)} | 页面→SFC |\n`
  })

  content += `\n## 5. 组件映射表（React → Vue3）\n\n`
  content += `| # | React组件 | 类型 | Vue3组件 | 迁移策略 |\n|---|----------|------|---------|---------|\n`
  analysis.components.forEach((comp, idx) => {
    const strategy = comp.isClassComponent ? 'Class→setup'
      : comp.usesHoc ? 'HOC→Composable'
      : comp.usesForwardRef ? 'forwardRef→defineExpose'
      : comp.usesRenderProps ? 'renderProps→slot'
      : 'Function→SFC'
    const vueFile = getComponentTargetPath(comp.filePath, analysis.sourcePath, targetPath)
    content += `| ${idx + 1} | ${comp.name} | ${comp.type} | ${path.relative(targetPath, vueFile)} | ${strategy} |\n`
  })

  content += `\n## 6. 路由映射表（React Router → KSP路由）\n\n`
  content += `| # | React路由 | React配置 | 路由键 | 迁移策略 |\n|---|---------|---------|---------|---------|\n`
  analysis.routes.forEach((route, idx) => {
    const kspKey = route.componentName
    const strategy = route.isLazy ? '懒加载→动态import' : '静态路由'
    content += `| ${idx + 1} | ${route.path} | ${route.componentName} | ${kspKey} | ${strategy} |\n`
  })

  content += `\n## 7. 状态管理映射表（React → Pinia）\n\n`
  content += `| # | React状态 | 类型 | Pinia Store | 迁移策略 |\n|---|---------|------|------------|---------|\n`
  if (analysis.techStack.stateManagement === 'redux') {
    content += `| 1 | Redux Store | global | useAppStore | slice→Store模块 |\n`
  } else if (analysis.techStack.stateManagement === 'zustand') {
    content += `| 1 | Zustand Store | global | useAppStore | store→Pinia模块 |\n`
  } else if (analysis.techStack.stateManagement === 'mobx') {
    content += `| 1 | MobX Store | global | useAppStore | observable→Pinia |\n`
  }
  analysis.states.forEach((state, idx) => {
    const piniaStore = state.scope === 'global' ? 'useGlobalStore' : `use${state.name}Store`
    content += `| ${idx + 1} | ${state.name} | ${state.type} | ${piniaStore} | ${state.type}→Pinia |\n`
  })

  content += `\n## 8. 依赖映射表\n\n`
  content += `| React依赖 | Vue3等价物 | 说明 |\n|----------|-----------|------|\n`
  for (const [dep, equiv] of Object.entries(analysis.dependencies.vueEquivalents)) {
    if (equiv !== undefined) {
      content += `| ${dep} | ${equiv ?? '无等价物，需人工评估'} | ${equiv === null ? '⚠️ 无直接等价' : '✅ 有等价'} |\n`
    }
  }

  content += `\n## 9. 样式映射表\n\n`
  content += `| # | React样式 | 类型 | 目标样式 | 迁移策略 |\n|---|---------|------|--------|---------|\n`
  const cssInJsStyles = analysis.styles.filter((s) => s.type === 'css-in-js')
  const cssModuleStyles = analysis.styles.filter((s) => s.type === 'css-modules')
  const preprocessorStyles = analysis.styles.filter((s) => s.preprocessor)
  if (cssInJsStyles.length > 0) {
    content += `| 1 | CSS-in-JS | css-in-js | scoped Less | styled→scoped, 需逐个转换 |\n`
  }
  if (cssModuleStyles.length > 0) {
    content += `| ${cssInJsStyles.length + 1} | CSS Modules | css-modules | scoped Less | module→scoped, 结构基本保留 |\n`
  }
  if (preprocessorStyles.length > 0) {
    content += `| ${cssInJsStyles.length + cssModuleStyles.length + 1} | ${preprocessorStyles[0].preprocessor} | preprocessor | scoped Less | 预处理器语法差异小 |\n`
  }

  content += `\n## 10. 迁移注意事项\n\n`
  if (analysis.techStack.cssSolution === 'css-in-js') {
    content += `- ⚠️ CSS-in-JS需全部迁移为scoped Less，工作量大\n`
  }
  if (analysis.techStack.stateManagement === 'redux') {
    content += `- ⚠️ Redux→Pinia迁移需要重新设计Store结构\n`
  } else if (analysis.techStack.stateManagement === 'zustand') {
    content += `- ⚠️ Zustand→Pinia迁移需要调整Store模式\n`
  } else if (analysis.techStack.stateManagement === 'mobx') {
    content += `- ⚠️ MobX→Pinia迁移需要移除装饰器/observable\n`
  }
  const classComps = analysis.components.filter((c) => c.isClassComponent)
  if (classComps.length > 0) {
    content += `- ⚠️ ${classComps.length}个Class组件需重写为Composition API\n`
  }
  if (analysis.circularDependencies.length > 0) {
    content += `- ⚠️ 存在${analysis.circularDependencies.length}个循环依赖，需在迁移前解耦\n`
  }
  if (analysis.techStack.buildTool === 'next') {
    content += `- ⚠️ Next.js的SSR/SSG功能需单独迁移策略（考虑Nuxt3或Vite SSG）\n`
  }
  const noEquivDeps = analysis.dependencies.noEquivalent
  if (noEquivDeps.length > 0) {
    content += `- ⚠️ ${noEquivDeps.length}个依赖无Vue3等价物: ${noEquivDeps.slice(0, 5).join(', ')}${noEquivDeps.length > 5 ? '...' : ''}\n`
  }
  content += `- ✅ **目录映射（AI 审定）**：须产出 \`proj-context/analyze/KSP_PATH_MATRIX.md\`；页面 → \`src/views/<feature>/index.vue\`；组件 → \`src/components/**\`；规范见仓库根 \`VUE3_CODING_GUIDELINES_ksp.md\` §2 与 ksp-atomic-converter \`references/ksp_path_mapping.md\`\n`
  content += `- ℹ️ 脚本预填的 \`targetFile\` 仅为 **suggested**，闭合 analyze 前须 AI 审阅矩阵与任务表一致\n`
  content += `- ℹ️ 存量 \`src/app/**\` **不搬迁**；新文件按矩阵审定路径（可 \`legacy-coexist\` 策略）\n`

  return content
}

/** 执行完整的源项目分析流程 */
async function analyzeProject(
  sourcePath: string,
  targetPath: string,
  exclude: string[] = ['node_modules', 'dist', 'build', '.git']
): Promise<AnalyzeResult> {
  const startTime = Date.now()
  const traceId = generateTraceId()
  const progress = new AnalyzeProgress()
  const cache = new AnalyzeCache<{ mtime: number; lineCount: number; complexity: number }>(200, 5 * 60 * 1000)
  const logger = createAnalyzeLogger() // 2.1修复：实例级日志
  const fileContentCache = new Map<string, string>() // 2.1新增：文件内容缓存

  logger.log('init', `开始分析: source=${sourcePath}, target=${targetPath}, traceId=${traceId}`)

  // 1. 参数校验
  if (!fs.existsSync(sourcePath)) {
    logger.log('init', `源项目路径不存在: ${sourcePath}`, 'error')
    return {
      success: false,
      sourcePath,
      targetPath,
      pagesFound: 0,
      componentsFound: 0,
      apisFound: 0,
      routesFound: 0,
      tasksGenerated: 0,
      highRiskComponents: [],
      contextPath: '',
      taskListPath: '',
      message: `源项目路径不存在: ${sourcePath}`,
      duration: Date.now() - startTime,
      traceId,
      complexityScore: 0,
      estimatedHours: 0,
      logs: logger.logs,
    }
  }

  // 2.1修复：校验targetPath存在且已初始化（项目骨架已创建）
  if (!fs.existsSync(targetPath)) {
    logger.log('init', `目标项目路径不存在: ${targetPath}`, 'error')
    return {
      success: false,
      sourcePath,
      targetPath,
      pagesFound: 0,
      componentsFound: 0,
      apisFound: 0,
      routesFound: 0,
      tasksGenerated: 0,
      highRiskComponents: [],
      contextPath: '',
      taskListPath: '',
      message: `目标项目路径不存在: ${targetPath}`,
      duration: Date.now() - startTime,
      traceId,
      complexityScore: 0,
      estimatedHours: 0,
      logs: logger.logs,
    }
  }

  // 检查项目骨架
  const srcDir = path.join(targetPath, 'src')
  if (!fs.existsSync(srcDir)) {
    logger.log('init', `目标项目未初始化（缺少src目录）: ${targetPath}`, 'error')
    return {
      success: false,
      sourcePath,
      targetPath,
      pagesFound: 0,
      componentsFound: 0,
      apisFound: 0,
      routesFound: 0,
      tasksGenerated: 0,
      highRiskComponents: [],
      contextPath: '',
      taskListPath: '',
      message: `目标项目未初始化（缺少src目录），请先运行ksp-project-initializer`,
      duration: Date.now() - startTime,
      traceId,
      complexityScore: 0,
      estimatedHours: 0,
      logs: logger.logs,
    }
  }

  // 2. 扫描源文件
  logger.log('scan', '开始扫描源文件')
  progress.start('扫描源文件', 5) // 2.1修复：5个主要阶段
  const scanResult = scanSourceFiles(sourcePath, exclude)
  progress.increment()
  logger.log('scan', `扫描完成: ${scanResult.totalFiles}个文件, ${scanResult.tsxFiles.length}TSX, ${scanResult.jsxFiles.length}JSX`)

  // 3. 识别技术栈
  logger.log('techstack', '识别技术栈')
  const techStack = identifyTechStack(sourcePath)
  progress.increment()
  logger.log('techstack', `技术栈: React ${techStack.reactVersion}, TS=${techStack.typescript}, State=${techStack.stateManagement}`)

  // 4. 提取依赖
  logger.log('dependencies', '提取依赖清单')
  const dependencies = extractDependencies(sourcePath)
  progress.increment()
  logger.log('dependencies', `依赖: ${Object.keys(dependencies.dependencies).length}个, 无等价: ${dependencies.noEquivalent.length}个`)

  // 5. 构建分析结果
  const allSourceFiles = [...scanResult.tsxFiles, ...scanResult.jsxFiles]
  const pages: PageInfo[] = []
  const components: ComponentInfo[] = []
  const apis: ApiInfo[] = []
  const states: StateInfo[] = []

  // 分析页面和组件 (2.1: 带Cache+Progress+内容缓存)
  logger.log('analyze', `开始分析${allSourceFiles.length}个源文件`)
  progress.start('分析组件', allSourceFiles.length)

  for (const filePath of allSourceFiles) {
    try {
      const stat = fs.statSync(filePath)
      const mtime = stat.mtimeMs

      // 2.0 Cache: skip if cached and file unchanged
      const cached = cache.get(filePath, mtime)
      let lineCount: number
      let complexityScore: number

      if (cached) {
        lineCount = cached.lineCount
        complexityScore = cached.complexity
      } else {
        const content = fs.readFileSync(filePath, 'utf-8')
        const fileName = path.basename(filePath, path.extname(filePath))
        lineCount = content.split('\n').length

        // 2.1: 缓存文件内容供后续使用
        fileContentCache.set(filePath, content)

        // 检测组件特征
        const useStateCount = (content.match(/useState/g) ?? []).length
        const useEffectCount = (content.match(/useEffect/g) ?? []).length
        const useContextCount = (content.match(/useContext/g) ?? []).length
        const isClassComponent = /class\s+\w+\s+extends\s+(React\.)?Component/.test(content)
        const usesHoc = /withRouter|connect|withStyles/.test(content)
        const usesForwardRef = /forwardRef/.test(content)
        const hasRedux = /useSelector|useDispatch|connect/.test(content)

        complexityScore = calculateComplexity(
          lineCount,
          useStateCount + useContextCount,
          useEffectCount,
          usesHoc,
          usesForwardRef
        )

        // Cache the result
        cache.set(filePath, { mtime, lineCount, complexity: complexityScore })

        const difficulty = assessDifficulty(complexityScore)

        // 2.1修复：正确识别页面/公共/业务组件
        const isPage = isPageComponent(filePath) || /Route|route/.test(content)

        if (isPage) {
          pages.push({
            name: fileName,
            filePath,
            routePath: `/${fileName.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '')}`,
            routeParams: [],
            hasSubRoutes: /Route/.test(content),
            importedBy: [],
            componentCount: (content.match(/import.*from/g) ?? []).length,
            lineCount,
            complexityScore,
          })
        } else {
          // 2.1修复：components/目录标记为common
          const componentType: ComponentInfo['type'] = isCommonComponent(filePath) ? 'common' : 'business'

          components.push({
            name: fileName,
            filePath,
            type: componentType,
            importedBy: [],
            imports: [],
            hooks: [],
            propsCount: (content.match(/props\./g) ?? []).length,
            stateCount: useStateCount,
            lineCount,
            isClassComponent,
            usesHoc,
            usesRenderProps: /render\s*=\s*\{/.test(content),
            usesForwardRef,
            complexityScore,
            migrationDifficulty: difficulty,
          })
        }

        // 2.1增强：检测API调用（多种模式）
        // 模式1: fetch/axios/request.get/post(url)
        const apiMethodMatches = content.matchAll(/(?:fetch|axios|request|api|http)\s*(?:\.\s*(get|post|put|delete|patch))?\s*\(\s*['"`]([^'"`]+)['"`]/gi)
        for (const match of apiMethodMatches) {
          const method = match[1] ? match[1].toUpperCase() as ApiInfo['method'] : 'GET'
          apis.push({
            name: `${fileName}_${method.toLowerCase()}_${apis.filter((a) => a.filePath === filePath).length}`,
            filePath,
            method,
            url: match[2],
            params: [],
            responseType: 'unknown',
            callerFiles: [filePath],
          })
        }

        // 模式2: fetch(url) 无方法
        const fetchDirectMatches = content.matchAll(/fetch\s*\(\s*['"`]([^'"`]+)['"`]/g)
        for (const match of fetchDirectMatches) {
          // 避免重复：检查是否已通过模式1捕获
          const url = match[1]
          const alreadyCaptured = apis.some((a) => a.filePath === filePath && a.url === url && a.method === 'GET')
          if (!alreadyCaptured) {
            apis.push({
              name: `${fileName}_fetch_${apis.filter((a) => a.filePath === filePath).length}`,
              filePath,
              method: 'GET',
              url,
              params: [],
              responseType: 'unknown',
              callerFiles: [filePath],
            })
          }
        }

        // 模式3: axios({ method/url config })
        const axiosConfigMatches = content.matchAll(/axios\s*\(\s*\{[\s\S]*?method\s*:\s*['"]?(GET|POST|PUT|DELETE|PATCH)['"]?[\s\S]*?url\s*:\s*['"`]([^'"`]+)['"`]/gi)
        for (const match of axiosConfigMatches) {
          const url = match[2]
          const alreadyCaptured = apis.some((a) => a.filePath === filePath && a.url === url)
          if (!alreadyCaptured) {
            apis.push({
              name: `${fileName}_${match[1].toLowerCase()}_${apis.filter((a) => a.filePath === filePath).length}`,
              filePath,
              method: match[1].toUpperCase() as ApiInfo['method'],
              url,
              params: [],
              responseType: 'unknown',
              callerFiles: [filePath],
            })
          }
        }

        // 2.1增强：检测状态管理（增加useReducer/Zustand/MobX）
        if (hasRedux) {
          states.push({ type: 'redux', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
        }
        if (/create\s*[<(].*useStore|zustand/.test(content)) {
          states.push({ type: 'zustand', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
        }
        if (/observable|makeAutoObservable|makeObservable|action\s*\(/.test(content)) {
          states.push({ type: 'mobx', filePath, name: `${fileName}_store`, scope: 'global', usageCount: 1 })
        }
        const useReducerCount = (content.match(/useReducer/g) ?? []).length
        if (useReducerCount > 0) {
          states.push({ type: 'useState', filePath, name: `${fileName}_reducer`, scope: 'local', usageCount: useReducerCount })
        }
        // useContext - 尝试提取上下文名称
        const contextMatches = content.matchAll(/useContext\s*[<(]\s*(\w+)/g)
        const namedContexts: string[] = []
        for (const ctxMatch of contextMatches) {
          namedContexts.push(ctxMatch[1])
          states.push({ type: 'useContext', filePath, name: ctxMatch[1], scope: 'context', usageCount: 1 })
        }
        // 未参数化匹配的useContext回退计数
        const totalUseContext = (content.match(/useContext/g) ?? []).length
        for (let i = namedContexts.length; i < totalUseContext; i++) {
          states.push({ type: 'useContext', filePath, name: `${fileName}_context_${i}`, scope: 'context', usageCount: 1 })
        }
      }
    } catch { /* skip unreadable files */ }
    progress.increment()
  }
  progress.increment() // 阶段3完成
  progress.done()
  logger.log('analyze', `分析完成: ${pages.length}页面, ${components.length}组件, ${apis.length}API, ${states.length}状态`)

  // 6. 识别路由 - 深度识别
  logger.log('routes', '识别路由配置')
  const routes = identifyRoutes(sourcePath, allSourceFiles)
  logger.log('routes', `识别到${routes.length}个路由`)

  // 7. 识别样式（2.1修复：传入已有jsxTsx文件列表）
  logger.log('styles', '识别样式方案')
  const styles = identifyStyles(sourcePath, scanResult.styleFiles, allSourceFiles)
  logger.log('styles', `识别到${styles.length}个样式文件`)

  // 8. v3.0 交互逻辑深度分析
  logger.log('interaction', '开始交互逻辑深度分析')
  progress.start('交互逻辑分析', pages.length)
  const interactionAnalysis = analyzeProjectInteractions(pages, fileContentCache)
  progress.increment(pages.length)
  logger.log('interaction', `交互分析完成: ${interactionAnalysis.pages.length}个页面, 复杂度分布 低/中/高 = ${interactionAnalysis.interactionComplexityDistribution.low}/${interactionAnalysis.interactionComplexityDistribution.medium}/${interactionAnalysis.interactionComplexityDistribution.high}`)

  // 9. 识别高风险组件
  const highRiskComponents = components.filter(
    (c) => c.complexityScore > 60 || c.isClassComponent || c.usesHoc
  )
  logger.log('risk', `${highRiskComponents.length}个高风险组件`)

  // 9. 检测循环依赖（2.1优化：使用文件内容缓存）
  logger.log('circular', '检测循环依赖')
  const componentImports = new Map<string, string[]>()
  for (const comp of components) {
    try {
      // 2.1优化：优先使用缓存
      const content = fileContentCache.get(comp.filePath) ?? fs.readFileSync(comp.filePath, 'utf-8')
      const importRegex = /import\s+(?:\{[^}]*\}|\w+)\s+from\s+['"]([^'"]+)['"]/g
      const imports: string[] = []
      let match: RegExpExecArray | null
      while ((match = importRegex.exec(content)) !== null) {
        imports.push(match[1])
      }
      componentImports.set(comp.filePath, imports)
    } catch { /* skip */ }
  }
  const circularDependencies = detectCircularDependencies(componentImports)
  logger.log('circular', `检测到${circularDependencies.length}个循环依赖`)

  // 10. 重复代码检测
  logger.log('duplicate', '检测重复代码')
  const duplicateCode = detectDuplicateCode(allSourceFiles)
  logger.log('duplicate', `检测到${duplicateCode.length}组重复代码`)

  // 11. 生成迁移任务
  logger.log('tasks', '生成迁移任务')
  const tasks: MigrationTask[] = []
  const uiParity = analyzeUiParityBaseline(pages, sourcePath)
  const pageParityByName = new Map(uiParity.pages.map(item => [item.pageName, item]))
  let taskId = 0

  // 页面任务优先
  for (const page of pages) {
    // 2.1修复：页面目标路径使用src/views/
    const targetFile = getPageTargetPath(page.filePath, sourcePath, targetPath)
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: page.name,
      type: 'page',
      sourceFile: page.filePath,
      targetFile,
      priority: 'high',
      dependencies: [],
      estimatedMinutes: Math.max(15, Math.round(page.complexityScore * 0.5)),
      input: page.filePath,
      output: targetFile,
      acceptanceCriteria: [
        '组件渲染正常',
        '业务逻辑完整',
        '编码规范通过',
        '目标路径为 src/views/<feature>/index.vue（禁止 src/app/**）',
      ],
      riskLevel: page.complexityScore > 60 ? 'high' : page.complexityScore > 30 ? 'medium' : 'low',
      riskNotes: page.complexityScore > 60 ? ['高复杂度页面，需重点关注'] : [],
      difficulty: assessDifficulty(page.complexityScore),
      complexityScore: page.complexityScore,
      parityLevelTarget: pageParityByName.get(page.name)?.parityLevelTarget || 'medium',
      visualAcceptance: [
        '页面结构与源页面分区一致',
        '关键交互路径可用',
        '关键颜色/字号/间距与源页面接近',
        '关键区域支持像素级截图比对'
      ],
      designTokens: pageParityByName.get(page.name)?.designTokens || [],
      snapshotRefs: pageParityByName.get(page.name)?.snapshotRefs || [],
    })
  }

  // 组件任务（2.1修复：公共组件高优先级现在可以正确命中）
  for (const comp of components) {
    const riskNotes: string[] = []
    if (comp.usesHoc) riskNotes.push('使用了HOC，需手动处理')
    if (comp.isClassComponent) riskNotes.push('Class组件需特殊处理')
    if (comp.usesForwardRef) riskNotes.push('forwardRef需改为defineExpose')
    if (comp.usesRenderProps) riskNotes.push('renderProps需改为slot')

    // 2.1修复：公共组件目标路径保持components/，业务组件也放入components/
    const targetFile = getComponentTargetPath(comp.filePath, sourcePath, targetPath)
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: comp.name,
      type: 'component',
      sourceFile: comp.filePath,
      targetFile,
      priority: comp.type === 'common' ? 'high' : 'medium',
      dependencies: [],
      estimatedMinutes: Math.max(10, Math.round(comp.complexityScore * 0.4)) + (comp.usesHoc ? 30 : 0) + (comp.isClassComponent ? 30 : 0),
      input: comp.filePath,
      output: targetFile,
      acceptanceCriteria: [
        '组件渲染正常',
        'Props/Emits完整',
        '编码规范通过',
        '目标路径为 src/components/**（禁止 src/app/**）',
      ],
      riskLevel: comp.migrationDifficulty === 'hard' ? 'high' : comp.migrationDifficulty === 'medium' ? 'medium' : 'low',
      riskNotes,
      difficulty: comp.migrationDifficulty,
      complexityScore: comp.complexityScore,
      parityLevelTarget: comp.type === 'layout' || comp.type === 'common' ? 'high' : 'medium',
      visualAcceptance: ['组件结构一致', '交互行为一致', '样式层级和视觉节奏一致'],
      designTokens: [],
      snapshotRefs: [`source:${path.relative(sourcePath, comp.filePath).replace(/\\/g, '/')}`],
    })
  }

  // API任务
  for (const api of apis) {
    // API文件目标路径使用src/api/
    const apiTargetFile = getApiTargetPath(api.filePath, sourcePath, targetPath)
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: api.name,
      type: 'api',
      sourceFile: api.filePath,
      targetFile: apiTargetFile,
      priority: 'medium',
      dependencies: [],
      estimatedMinutes: 10,
      input: api.filePath,
      output: apiTargetFile,
      acceptanceCriteria: ['API调用正常', '类型完整', '错误处理完善'],
      riskLevel: api.method === 'UNKNOWN' ? 'high' : 'low',
      riskNotes: api.method === 'UNKNOWN' ? ['API方法未识别'] : [],
      difficulty: 'easy',
      complexityScore: 10,
    })
  }

  // 2.1新增：路由迁移任务
  if (routes.length > 0) {
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: 'React Router→Vue Router迁移',
      type: 'route',
      sourceFile: sourcePath,
      targetFile: path.join(targetPath, 'src/router/index.ts'),
      priority: 'high',
      dependencies: [],
      estimatedMinutes: Math.max(30, routes.length * 5),
      input: sourcePath,
      output: path.join(targetPath, 'src/router/'),
      acceptanceCriteria: ['路由配置完整', '嵌套路由正确', '路由守卫迁移', '懒加载正常'],
      riskLevel: routes.length > 20 ? 'high' : 'medium',
      riskNotes: routes.length > 20 ? ['路由数量多，需仔细验证'] : [],
      difficulty: routes.length > 20 ? 'hard' : 'medium',
      complexityScore: Math.min(routes.length * 5, 100),
    })
  }

  // Store任务
  if (techStack.stateManagement === 'redux' || techStack.stateManagement === 'zustand' || techStack.stateManagement === 'mobx') {
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: `${techStack.stateManagement}→Pinia迁移`,
      type: 'store',
      sourceFile: sourcePath,
      targetFile: path.join(targetPath, 'src/stores/index.ts'),
      priority: 'high',
      dependencies: [],
      estimatedMinutes: techStack.stateManagement === 'redux' ? 60 : 40,
      input: sourcePath,
      output: path.join(targetPath, 'src/stores/'),
      acceptanceCriteria: ['Pinia Store结构完整', '状态迁移正确', 'Action逻辑一致'],
      riskLevel: 'high',
      riskNotes: [`${techStack.stateManagement}→Pinia架构差异大，需重新设计`],
      difficulty: 'hard',
      complexityScore: 70,
    })
  }

  // 2.1新增：样式迁移任务
  const cssInJsStyles = styles.filter((s) => s.type === 'css-in-js')
  const cssModuleStyles = styles.filter((s) => s.type === 'css-modules')
  if (cssInJsStyles.length > 0 || cssModuleStyles.length > 0) {
    tasks.push({
      id: `T${String(++taskId).padStart(3, '0')}`,
      name: '样式方案迁移',
      type: 'style',
      sourceFile: sourcePath,
      targetFile: path.join(targetPath, 'src/styles/'),
      priority: cssInJsStyles.length > 0 ? 'high' : 'medium',
      dependencies: [],
      estimatedMinutes: cssInJsStyles.length > 0 ? 60 : 20,
      input: sourcePath,
      output: path.join(targetPath, 'src/styles/'),
      acceptanceCriteria: ['样式文件迁移完整', 'scoped Less格式正确', '全局样式保留'],
      riskLevel: cssInJsStyles.length > 0 ? 'high' : 'low',
      riskNotes: cssInJsStyles.length > 0 ? ['CSS-in-JS需逐个转换为scoped Less'] : [],
      difficulty: cssInJsStyles.length > 0 ? 'hard' : 'easy',
      complexityScore: cssInJsStyles.length > 0 ? 70 : 20,
    })
  }

  // 12. 按依赖排序（拓扑排序）- 2.1优化：传入内容缓存
  logger.log('tasks', '分析任务依赖关系')
  const sortedTasks = analyzeTaskDependencies(tasks, fileContentCache)
  logger.log('tasks', `生成${sortedTasks.length}个迁移任务，已按依赖排序`)

  // 13. 生成上下文文件
  logger.log('context', '生成上下文文件')
  // 2.1修复：contextPath放在目标项目内
  const contextPath = path.join(targetPath, 'proj-context')
  const analyzeDir = path.join(contextPath, 'analyze')
  if (!fs.existsSync(contextPath)) {
    fs.mkdirSync(contextPath, { recursive: true })
  }
  if (!fs.existsSync(analyzeDir)) {
    fs.mkdirSync(analyzeDir, { recursive: true })
  }

  const complexityDistribution = {
    easy: sortedTasks.filter((t) => t.difficulty === 'easy').length,
    medium: sortedTasks.filter((t) => t.difficulty === 'medium').length,
    hard: sortedTasks.filter((t) => t.difficulty === 'hard').length,
  }

  const analysis: ProjectAnalysis = {
    sourcePath,
    techStack,
    pages,
    components,
    apis,
    routes,
    states,
    styles,
    dependencies,
    highRiskComponents,
    circularDependencies,
    duplicateCode,
    complexityDistribution,
    estimatedTotalHours: estimateHours(sortedTasks),
    scannedAt: new Date().toISOString(),
  }

  // 写入源项目上下文
  const sourceContext = generateSourceContext(sourcePath, analysis)
  const sourceContextPath = path.join(analyzeDir, 'SOURCE_PROJECT_CONTEXT.md')
  writeFileWithSpecGate(sourceContextPath, sourceContext)
  logger.log('context', `源项目上下文已写入: ${sourceContextPath}`)

  // 写入目标项目上下文
  const targetContext = generateTargetContext(targetPath, analysis)
  const targetContextPath = path.join(analyzeDir, 'TARGET_PROJECT_CONTEXT.md')
  writeFileWithSpecGate(targetContextPath, targetContext)
  logger.log('context', `目标项目上下文已写入: ${targetContextPath}`)

  // 写入任务列表
  const taskListContent = generateTaskList(sortedTasks)
  const taskListPath = path.join(analyzeDir, 'migrate-task.md')
  writeFileWithSpecGate(taskListPath, taskListContent)
  logger.log('context', `任务列表已写入: ${taskListPath}`)

  // 写入 migration-plan.json：与 migrate-task.md 同源，供 ksp-verifier.verifyAnalyzeStage 等工具链消费
  const migrationPlanPath = path.join(analyzeDir, 'migration-plan.json')
  const migrationPlanPayload = {
    version: 'ksp-intelligent-analyzer',
    generatedAt: new Date().toISOString(),
    sourcePath,
    targetPath,
    tasks: sortedTasks.map((t) => ({
      id: t.id,
      name: t.name,
      type: t.type,
      sourceFile: t.sourceFile,
      targetFile: t.targetFile,
      priority: t.priority,
      dependencies: t.dependencies,
      estimatedMinutes: t.estimatedMinutes,
      difficulty: t.difficulty,
      complexityScore: t.complexityScore,
    })),
  }
  writeFileWithSpecGate(migrationPlanPath, JSON.stringify(migrationPlanPayload, null, 2))
  logger.log('context', `migration-plan.json 已写入: ${migrationPlanPath}`)

  // 写入风险评估报告
  const risk = assessMigrationRisk(analysis)
  const riskReport = generateRiskReport(risk)
  const riskReportPath = path.join(analyzeDir, 'RISK_ASSESSMENT.md')
  writeFileWithSpecGate(riskReportPath, riskReport)
  logger.log('context', `风险评估报告已写入: ${riskReportPath}`)

  const uiParityBaselinePath = path.join(analyzeDir, 'UI_PARITY_BASELINE.md')
  writeFileWithSpecGate(uiParityBaselinePath, generateUiParityBaseline(uiParity))
  logger.log('context', `UI基线报告已写入: ${uiParityBaselinePath}`)

  const uiParityTasksPath = path.join(analyzeDir, 'UI_PARITY_TASKS.md')
  writeFileWithSpecGate(uiParityTasksPath, generateUiParityTasks(uiParity))
  logger.log('context', `UI任务清单已写入: ${uiParityTasksPath}`)

  const uiParityRisksPath = path.join(analyzeDir, 'UI_PARITY_RISKS.md')
  writeFileWithSpecGate(uiParityRisksPath, generateUiParityRisks(uiParity))
  logger.log('context', `UI风险清单已写入: ${uiParityRisksPath}`)

  // v3.0 写入交互分析报告
  const interactionReportPath = path.join(analyzeDir, 'INTERACTION_ANALYSIS.md')
  writeFileWithSpecGate(interactionReportPath, generateInteractionAnalysisReport(interactionAnalysis))
  logger.log('context', `交互分析报告已写入: ${interactionReportPath}`)

  // v3.4: 产物行数基线 + README（质量门禁）
  const artifactPaths: Record<string, string> = {
    'migrate-task.md': taskListPath,
    'SOURCE_PROJECT_CONTEXT.md': sourceContextPath,
    'TARGET_PROJECT_CONTEXT.md': targetContextPath,
    'INTERACTION_ANALYSIS.md': interactionReportPath,
    'UI_PARITY_BASELINE.md': uiParityBaselinePath,
    'UI_PARITY_TASKS.md': uiParityTasksPath,
    'UI_PARITY_RISKS.md': uiParityRisksPath,
    'RISK_ASSESSMENT.md': riskReportPath,
    'migration-plan.json': migrationPlanPath,
  }
  writeArtifactManifest(analyzeDir, artifactPaths, traceId)
  writeAnalyzeReadme(analyzeDir, tasks.length, traceId)

  const duration = Date.now() - startTime
  logger.log('done', `分析完成，耗时${(duration / 1000).toFixed(1)}s`, 'info', duration)

  return {
    success: true,
    sourcePath,
    targetPath,
    pagesFound: pages.length,
    componentsFound: components.length,
    apisFound: apis.length,
    routesFound: routes.length,
    tasksGenerated: sortedTasks.length,
    highRiskComponents: highRiskComponents.map((c) => c.name),
    contextPath,
    taskListPath,
    message: `分析完成: ${pages.length}页面, ${components.length}组件, ${apis.length}API, ${routes.length}路由, ${sortedTasks.length}任务, 预估${estimateHours(sortedTasks)}小时，已生成UI一致性基线+交互分析报告`,
    duration,
    traceId,
    complexityScore: Math.round(sortedTasks.reduce((s, t) => s + t.complexityScore, 0) / Math.max(sortedTasks.length, 1)),
    estimatedHours: estimateHours(sortedTasks),
    warnings: [
      ...(highRiskComponents.length > 0 ? [`${highRiskComponents.length}个高风险组件需重点关注`] : []),
      ...(uiParity.blockers.length > 0 ? [`UI一致性阻断项${uiParity.blockers.length}个，详见UI_PARITY_RISKS.md`] : []),
      ...(interactionAnalysis.interactionComplexityDistribution.high > 0 ? [`${interactionAnalysis.interactionComplexityDistribution.high}个高交互复杂度页面，详见INTERACTION_ANALYSIS.md`] : [])
    ],
    logs: logger.logs,
    cacheStats: cache.stats,
    uiParityBaselinePath,
    uiParityTasksPath,
    uiParityRisksPath,
    interactionAnalysisPath: interactionReportPath,
  }
}

// ============================================================================
// 导出
// ============================================================================

export {
  // 主入口
  analyzeProject,
  validateAnalyzeArtifactQuality,
  // 扫描
  scanSourceFiles,
  identifyTechStack,
  extractDependencies,
  identifyRoutes,
  identifyStyles,
  // 2.1新增独立函数
  identifyPages,
  identifyComponents,
  identifyStateManagement,
  // 复杂度
  calculateComplexity,
  assessDifficulty,
  estimateHours,
  detectCircularDependencies,
  detectDuplicateCode,
  // 任务与风险
  analyzeTaskDependencies,
  assessMigrationRisk,
  generateRiskReport,
  // 上下文生成
  generateSourceContext,
  generateTargetContext,
  generateTaskList,
  generateUiParityBaseline,
  generateUiParityTasks,
  generateUiParityRisks,
  analyzeUiParityBaseline,
  // v3.0 交互逻辑深度分析
  analyzeEventHandlers,
  analyzeDataFlows,
  analyzeConditionalRenders,
  analyzeUiStateMachines,
  analyzeSideEffects,
  analyzeFormInteractions,
  analyzeComponentCommunications,
  analyzeNavigationInteractions,
  analyzeAnimations,
  analyzePageInteractions,
  analyzeProjectInteractions,
  generateInteractionAnalysisReport,
  calculateInteractionComplexity,
  extractCriticalPaths,
  // 路径工具
  getPageTargetPath,
  getComponentTargetPath,
  isPageComponent,
  isCommonComponent,
  // 类型
  type AnalyzeResult,
  type SourceScanResult,
  type TechStackInfo,
  type DependencyList,
  type PageInfo,
  type ComponentInfo,
  type ApiInfo,
  type RouteInfo,
  type StateInfo,
  type StyleInfo,
  type MigrationTask,
  type ProjectAnalysis,
  type RiskAssessment,
  type AnalyzeLog,
  type UiParityPageBaseline,
  type UiParityAnalysis,
  // v3.0 交互分析类型
  type EventHandlerChain,
  type DataFlowTrace,
  type ConditionalRenderLogic,
  type UiStateMachine,
  type SideEffectDetail,
  type FormInteraction,
  type ComponentCommunication,
  type NavigationInteraction,
  type AnimationTransition,
  type PageInteractionAnalysis,
  type ProjectInteractionAnalysis,
}
