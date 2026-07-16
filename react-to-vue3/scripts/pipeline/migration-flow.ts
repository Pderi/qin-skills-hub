/**
 * 迁移流程强制执行 — 阶段解析、读档 ack、RST 门禁、人工门禁、runMigration 语义
 * @version 1.0.0
 */
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export type PhaseType =
  | 'precheck'
  | 'init'
  | 'analyze'
  | 'convert'
  | 'ui-parity'
  | 'fix'
  | 'assemble'
  | 'verify'
  | 'deliver'

export interface ActiveMigration {
  sourcePath: string
  targetPath: string
  workspaceRoot?: string
}

export interface PhaseManifest {
  version: number
  skillRootMarkers: string[]
  rstPhases: PhaseType[]
  phases: Record<PhaseType, PhaseManifestPhase>
}

export interface PhaseManifestPhase {
  label: string
  phaseDoc: string
  /** 改目标 src/** 前须 Read/ack（除 phaseDoc / 全局 / RST 外） */
  blockingReads?: string[]
  requiredReads: string[]
  requiredRefs: string[]
  requiredProjContext: string[]
  scripts: string[]
}

export interface MigrationStateFile {
  sourcePath?: string
  targetPath?: string
  currentPhase?: PhaseType
  completedPhases?: PhaseType[]
  migrationClosedAt?: string
  skillVersionAtClose?: string
  humanGate?: {
    pending?: boolean
    phase?: PhaseType
    report?: string
    requestedAt?: string
    confirmedAt?: string
  }
  uiParityOps?: { autoparity?: boolean }
}

/** 业务阶段顺序（含 deliver） */
export const PHASE_ORDER: PhaseType[] = [
  'precheck',
  'init',
  'analyze',
  'convert',
  'ui-parity',
  'fix',
  'assemble',
  'verify',
  'deliver',
]

const SUMMARY_FILE = 'migration-summary.md'

export interface EnforcementState {
  version: number
  lastResolveAt?: string
  readAcks: Record<string, string>
  rstAck: Partial<Record<PhaseType, { at: string; note?: string }>>
  humanGateConfirmed: Partial<Record<PhaseType, { at: string; reportPath?: string }>>
  runMigrationRuns: Array<{
    at: string
    exitCode: number
    productionComplete: false
    message: string
  }>
}

const ENFORCEMENT_FILE = '.ksp-flow-enforcement.json'
const STATE_FILE = '.migration-state.json'
const MIGRATION_CONFIG_FILE = '.ksp-migration.json'
const MANIFEST_REL = 'references/shared/phase-manifest.json'
const ACTIVE_MIGRATION_FILE = 'ksp-active-migration.json'
const GLOBAL_BLOCKING = ['SKILL.md', 'references/spec/README.md']
const RST_PATH = 'references/shared/react_source_strict_truth.md'

export function getSkillRoot(): string {
  if (process.env.KSP_SKILL_ROOT) return path.resolve(process.env.KSP_SKILL_ROOT)
  return path.resolve(__dirname, '..', '..')
}

export function getWorkspaceRoot(skillRoot: string): string {
  if (process.env.KSP_WORKSPACE_ROOT) return path.resolve(process.env.KSP_WORKSPACE_ROOT)
  return path.resolve(skillRoot, '..', '..', '..')
}

export function activeMigrationPath(skillRoot = getSkillRoot()): string {
  return path.join(skillRoot, ACTIVE_MIGRATION_FILE)
}

export function runtimeDir(skillRoot = getSkillRoot()): string {
  return path.join(skillRoot, 'runtime')
}

export function loadManifest(skillRoot = getSkillRoot()): PhaseManifest {
  const p = path.join(skillRoot, MANIFEST_REL)
  return JSON.parse(fs.readFileSync(p, 'utf-8')) as PhaseManifest
}

export function loadActiveMigration(_workspaceRoot?: string): ActiveMigration | null {
  const skillRoot = getSkillRoot()
  const p = activeMigrationPath(skillRoot)
  if (!fs.existsSync(p)) return null
  const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as ActiveMigration
  if (!data.targetPath) return null
  return {
    ...data,
    targetPath: path.resolve(data.targetPath),
    sourcePath: data.sourcePath ? path.resolve(data.sourcePath) : '',
    workspaceRoot: getWorkspaceRoot(skillRoot),
  }
}

export function saveActiveMigration(data: ActiveMigration): void {
  const skillRoot = getSkillRoot()
  fs.writeFileSync(activeMigrationPath(skillRoot), JSON.stringify(data, null, 2), 'utf-8')
}

export interface MigrationConfigFile {
  sourcePath: string
  targetPath: string
  startedAt?: string
}

export function migrationConfigPath(targetPath: string): string {
  return path.join(contextPath(targetPath), MIGRATION_CONFIG_FILE)
}

export function loadMigrationConfig(targetPath: string): MigrationConfigFile | null {
  const p = migrationConfigPath(targetPath)
  if (!fs.existsSync(p)) return null
  try {
    const raw = JSON.parse(fs.readFileSync(p, 'utf-8')) as MigrationConfigFile
    if (!raw.targetPath) return null
    return {
      sourcePath: raw.sourcePath ? path.resolve(raw.sourcePath) : '',
      targetPath: path.resolve(raw.targetPath),
      startedAt: raw.startedAt,
    }
  } catch {
    return null
  }
}

export function saveMigrationConfig(sourcePath: string, targetPath: string): MigrationConfigFile {
  const target = path.resolve(targetPath)
  const source = path.resolve(sourcePath)
  const data: MigrationConfigFile = {
    sourcePath: source,
    targetPath: target,
    startedAt: new Date().toISOString(),
  }
  fs.mkdirSync(contextPath(target), { recursive: true })
  fs.writeFileSync(migrationConfigPath(target), JSON.stringify(data, null, 2), 'utf-8')
  return data
}

/** 用户首条消息开跑：写配置、阶段 state、导航；同步 Skill 包内 active（供可选 hook） */
export function startMigration(
  sourcePath: string,
  targetPath: string,
  phase: PhaseType = 'precheck',
  skillRoot = getSkillRoot(),
): {
  config: MigrationConfigFile
  resolve: ResolveResult
  guidePaths: { bootstrap: string; guide: string }
} {
  const config = saveMigrationConfig(sourcePath, targetPath)
  saveActiveMigration({ sourcePath: config.sourcePath, targetPath: config.targetPath })
  syncPhaseInState(config.targetPath, phase)
  const resolve = resolvePhase(config.targetPath, skillRoot)
  const guidePaths = writeRuntimeGuide(resolve, skillRoot)
  return { config, resolve, guidePaths }
}

/** 续作：仅 target 时从 proj-context 读 source */
export function resolveTargetPath(explicitTarget?: string): string | null {
  if (explicitTarget) return path.resolve(explicitTarget)
  const active = loadActiveMigration()
  if (active?.targetPath) return active.targetPath
  return null
}

export function contextPath(targetPath: string): string {
  return path.join(targetPath, 'proj-context')
}

export function loadMigrationState(targetPath: string): MigrationStateFile | null {
  const p = path.join(contextPath(targetPath), STATE_FILE)
  if (!fs.existsSync(p)) return null
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as MigrationStateFile
  } catch {
    return null
  }
}

export function loadEnforcement(targetPath: string): EnforcementState {
  const p = path.join(contextPath(targetPath), ENFORCEMENT_FILE)
  if (!fs.existsSync(p)) {
    return { version: 1, readAcks: {}, rstAck: {}, humanGateConfirmed: {}, runMigrationRuns: [] }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(p, 'utf-8')) as EnforcementState
    return {
      version: 1,
      readAcks: raw.readAcks ?? {},
      rstAck: raw.rstAck ?? {},
      humanGateConfirmed: raw.humanGateConfirmed ?? {},
      runMigrationRuns: raw.runMigrationRuns ?? [],
      lastResolveAt: raw.lastResolveAt,
    }
  } catch {
    return { version: 1, readAcks: {}, rstAck: {}, humanGateConfirmed: {}, runMigrationRuns: [] }
  }
}

export function saveEnforcement(targetPath: string, state: EnforcementState): void {
  const dir = contextPath(targetPath)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, ENFORCEMENT_FILE), JSON.stringify(state, null, 2), 'utf-8')
}

function ackKey(rel: string): string {
  return rel.replace(/\\/g, '/')
}

export function ackRead(targetPath: string, skillRelativePath: string): void {
  const e = loadEnforcement(targetPath)
  e.readAcks[ackKey(skillRelativePath)] = new Date().toISOString()
  saveEnforcement(targetPath, e)
}

export function ackRst(targetPath: string, phase: PhaseType, note?: string): void {
  const e = loadEnforcement(targetPath)
  e.rstAck[phase] = { at: new Date().toISOString(), note }
  saveEnforcement(targetPath, e)
}

export function recordRunMigration(
  targetPath: string,
  exitCode: number,
  message?: string,
): void {
  const e = loadEnforcement(targetPath)
  e.runMigrationRuns.push({
    at: new Date().toISOString(),
    exitCode,
    productionComplete: false,
    message:
      message ??
      'runMigration 脚本结束仅表示编排壳执行完毕；生产迁移须各阶段报告+对话门禁闭合，禁止视为迁移完成。',
  })
  saveEnforcement(targetPath, e)
}

export function saveMigrationState(targetPath: string, state: MigrationStateFile): void {
  fs.mkdirSync(contextPath(targetPath), { recursive: true })
  fs.writeFileSync(
    path.join(contextPath(targetPath), STATE_FILE),
    JSON.stringify(state, null, 2),
    'utf-8',
  )
}

/** 阶段验证报告提交后、等待用户「确认」前调用（可选） */
export function setHumanGatePending(
  targetPath: string,
  phase: PhaseType,
  reportPath?: string,
): void {
  const mig = loadMigrationState(targetPath) ?? { targetPath }
  mig.humanGate = {
    pending: true,
    phase,
    report: reportPath,
    requestedAt: new Date().toISOString(),
  }
  saveMigrationState(targetPath, mig)
}

/**
 * 用户对话「确认」后：登记 enforcement + 原子更新 .migration-state.json
 * - 将 phase 追加到 completedPhases
 * - 清除 humanGate.pending
 * - deliver 闭合时写入 migrationClosedAt
 */
export function confirmHumanGate(
  targetPath: string,
  phase: PhaseType,
  reportPath?: string,
): void {
  const now = new Date().toISOString()
  const e = loadEnforcement(targetPath)
  e.humanGateConfirmed[phase] = { at: now, reportPath }
  saveEnforcement(targetPath, e)

  const mig = loadMigrationState(targetPath) ?? { targetPath }
  const completed = new Set<PhaseType>(mig.completedPhases ?? [])
  completed.add(phase)
  mig.completedPhases = PHASE_ORDER.filter(p => completed.has(p))
  mig.humanGate = {
    pending: false,
    phase,
    report: reportPath,
    confirmedAt: now,
  }

  if (phase === 'deliver') {
    mig.migrationClosedAt = now
    mig.currentPhase = 'deliver'
    const versionPath = path.join(getSkillRoot(), 'VERSION.md')
    if (fs.existsSync(versionPath)) {
      const ver = fs.readFileSync(versionPath, 'utf-8')
      const m = ver.match(/\*\*skill package\*\*\s*\|\s*([\d.]+)/i)
      mig.skillVersionAtClose = m?.[1] ?? undefined
    }
  }

  saveMigrationState(targetPath, mig)
}

export interface MigrationClosureResult {
  closed: boolean
  reasons: string[]
  summaryPath?: string
}

/** deliver 已 confirm + migration-summary 存在且标记已闭合 */
export function checkMigrationClosure(targetPath: string): MigrationClosureResult {
  const reasons: string[] = []
  const e = loadEnforcement(targetPath)
  const mig = loadMigrationState(targetPath)
  const summaryPath = path.join(contextPath(targetPath), SUMMARY_FILE)

  if (!e.humanGateConfirmed.deliver) {
    reasons.push('deliver 阶段尚未 confirm-gate')
  }
  if (!mig?.migrationClosedAt) {
    reasons.push('.migration-state.json 缺少 migrationClosedAt（须 confirm-gate deliver）')
  }
  if (!fs.existsSync(summaryPath)) {
    reasons.push(`缺少 ${SUMMARY_FILE}`)
  } else {
    const body = fs.readFileSync(summaryPath, 'utf-8')
    if (!/已闭合|closed/i.test(body)) {
      reasons.push(`${SUMMARY_FILE} 未标记「已闭合」`)
    }
  }

  return {
    closed: reasons.length === 0,
    reasons,
    summaryPath: fs.existsSync(summaryPath) ? summaryPath : undefined,
  }
}

function missingProjContext(targetPath: string, rels: string[]): string[] {
  const base = contextPath(targetPath)
  return rels.filter(rel => {
    const sub = path.join(base, rel)
    const root = path.join(base, path.basename(rel))
    return !fs.existsSync(sub) && !fs.existsSync(root)
  })
}

function missingReads(
  enforcement: EnforcementState,
  paths: string[],
): string[] {
  return paths.filter(p => !enforcement.readAcks[ackKey(p)])
}

export interface OnDemandEntry {
  path: string
  trigger: string
}

export interface ResolveResult {
  phase: PhaseType
  phaseDef: PhaseManifestPhase
  blockingPaths: string[]
  missingBlocking: string[]
  /** @deprecated 兼容旧 CLI */
  missingReads: string[]
  missingRefs: string[]
  onDemand: OnDemandEntry[]
  missingProjContext: string[]
  skillRoot: string
  contextDir: string
}

export function getBlockingPaths(
  manifest: PhaseManifest,
  phase: PhaseType,
  phaseDef: PhaseManifestPhase,
): string[] {
  const paths = [...GLOBAL_BLOCKING]
  if (phaseDef.phaseDoc) paths.push(phaseDef.phaseDoc)
  for (const p of phaseDef.blockingReads ?? []) paths.push(p)
  if (manifest.rstPhases.includes(phase) && !paths.includes(RST_PATH)) paths.push(RST_PATH)
  const seen = new Set<string>()
  return paths.filter(p => {
    const k = ackKey(p)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export function getOnDemandPaths(
  phaseDef: PhaseManifestPhase,
  blockingSet: Set<string>,
): OnDemandEntry[] {
  const onDemand: OnDemandEntry[] = []
  const add = (p: string, trigger: string) => {
    const k = ackKey(p)
    if (!p || blockingSet.has(k) || onDemand.some(x => x.path === k)) return
    onDemand.push({ path: k, trigger })
  }
  for (const p of phaseDef.requiredRefs ?? []) add(p, '执行到相关任务时')
  for (const p of phaseDef.requiredReads ?? []) {
    if (p !== phaseDef.phaseDoc) add(p, '阶段手册引用时')
  }
  return onDemand
}

export function resolvePhase(
  targetPath: string,
  skillRoot = getSkillRoot(),
): ResolveResult {
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = (mig?.currentPhase ?? 'precheck') as PhaseType
  const phaseDef = manifest.phases[phase]
  if (!phaseDef) {
    throw new Error(`未知阶段: ${phase}`)
  }
  const enforcement = loadEnforcement(targetPath)
  enforcement.lastResolveAt = new Date().toISOString()
  saveEnforcement(targetPath, enforcement)

  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const blockingSet = new Set(blocking.map(ackKey))
  const missingBlocking = missingReads(enforcement, blocking)
  return {
    phase,
    phaseDef,
    blockingPaths: blocking,
    missingBlocking,
    missingReads: missingBlocking,
    missingRefs: [],
    onDemand: getOnDemandPaths(phaseDef, blockingSet),
    missingProjContext: missingProjContext(targetPath, phaseDef.requiredProjContext),
    skillRoot,
    contextDir: contextPath(targetPath),
  }
}

function lineAck(pathRel: string, missing: string[]): string {
  return `- ${missing.includes(pathRel) ? '⬜' : '✅'} \`${pathRel}\``
}

export function formatPhaseReadingGuide(r: ResolveResult): string {
  const lines: string[] = []
  const miss = r.missingBlocking.map(m => ackKey(m))
  lines.push(`## 阅读导航 — 阶段 \`${r.phase}\`（${r.phaseDef.label}）`)
  lines.push('')
  lines.push('### 🔒 改目标 `src/**` 前必 Read（阻断 — 用 Read 工具打开后自动 ack）')
  for (const p of r.blockingPaths) {
    lines.push(lineAck(ackKey(p), miss))
  }
  lines.push('')
  lines.push('### 📂 按需 Read（执行任务 / 命中特征时再 Read）')
  if (!r.onDemand.length) lines.push('- （以阶段手册与专题分册索引为准）')
  for (const e of r.onDemand) lines.push(`- \`${e.path}\` — ${e.trigger}`)
  if (r.phase === 'convert') {
    lines.push(
      '- **每个 task 写 template 前**：`references/convert/README.md` §3 命中分册（如 Layout→`convert_layout_shell_checklist.md`）',
    )
  }
  lines.push('')
  lines.push('### proj-context（目标工程须存在）')
  for (const p of r.phaseDef.requiredProjContext) {
    lines.push(`- ${r.missingProjContext.includes(p) ? '⬜' : '✅'} \`${p}\``)
  }
  lines.push('')
  lines.push('### ▶ Agent 下一步（用户无感）')
  if (miss.length > 0) {
    lines.push(`1. 对上方 **⬜** 路径逐项 **Read**（勿只读 SKILL 摘要）`)
    lines.push(`2. RST 阶段：Read \`${RST_PATH}\` 后执行 \`ksp-flow-cli rst --target <Vue>\``)
    lines.push(`3. 再 \`ksp-flow-cli assert-ready --target <Vue>\` 通过后再改 \`src/**\``)
  } else {
    lines.push(`1. 可 \`ksp-flow-cli assert-ready --target <Vue>\` 自检`)
    lines.push(`2. 改 \`src/**\`；每轮首批写入前建议再 assert-ready`)
  }
  lines.push('')
  lines.push(
    '> `set-phase` 切换阶段后须重新 Read 新阶段全部 🔒 项。未 ✅ 禁止改目标工程源码（可选 hook 会拦）。',
  )
  return lines.join('\n')
}

export function writeRuntimeGuide(r: ResolveResult, skillRoot = getSkillRoot()): {
  bootstrap: string
  guide: string
} {
  const dir = runtimeDir(skillRoot)
  fs.mkdirSync(dir, { recursive: true })
  const text = formatPhaseReadingGuide(r)
  const bootstrap = path.join(dir, 'session-bootstrap.md')
  const guide = path.join(dir, 'phase-reading-guide.md')
  fs.writeFileSync(bootstrap, text, 'utf-8')
  fs.writeFileSync(guide, text, 'utf-8')
  return { bootstrap, guide }
}

export function formatResolveMarkdown(r: ResolveResult, _skillRoot = getSkillRoot()): string {
  return formatPhaseReadingGuide(r)
}

export interface EditGuardResult {
  allow: boolean
  reasons: string[]
}

const SOURCE_EXT = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.css', '.scss', '.less'])

export function isTargetSourceFile(filePath: string, targetPath: string): boolean {
  const norm = path.resolve(filePath)
  const root = path.resolve(targetPath)
  if (!norm.startsWith(root)) return false
  const rel = path.relative(root, norm).replace(/\\/g, '/')
  if (rel.startsWith('node_modules') || rel.startsWith('proj-context')) return false
  const ext = path.extname(norm).toLowerCase()
  return SOURCE_EXT.has(ext)
}

/** 当前阶段读档 / RST / 产物是否满足（不针对具体文件） */
export function checkPhaseReadiness(
  targetPath: string,
  skillRoot = getSkillRoot(),
): EditGuardResult {
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = (mig?.currentPhase ?? 'precheck') as PhaseType
  const phaseDef = manifest.phases[phase]
  const enforcement = loadEnforcement(targetPath)
  const reasons: string[] = []

  const blocking = getBlockingPaths(manifest, phase, phaseDef!)
  const miss = missingReads(enforcement, blocking)
  if (miss.length > 0) reasons.push(`未 Read/ack 阻断项: ${miss.join(', ')}`)

  const missCtx = missingProjContext(targetPath, phaseDef?.requiredProjContext ?? [])
  if (missCtx.length > 0) reasons.push(`proj-context 缺失: ${missCtx.join(', ')}`)

  if (manifest.rstPhases.includes(phase) && !enforcement.rstAck[phase]) {
    reasons.push('RST 未登记')
  }

  return { allow: reasons.length === 0, reasons }
}

export function checkEditAllowed(
  filePath: string,
  targetPath: string,
  skillRoot = getSkillRoot(),
): EditGuardResult {
  const reasons: string[] = []
  if (!isTargetSourceFile(filePath, targetPath)) {
    return { allow: true, reasons: [] }
  }

  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = (mig?.currentPhase ?? 'precheck') as PhaseType
  const phaseDef = manifest.phases[phase]
  if (!phaseDef) return { allow: true, reasons: [] }
  const enforcement = loadEnforcement(targetPath)

  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const miss = missingReads(enforcement, blocking)
  const phaseDocKey = ackKey(phaseDef.phaseDoc)
  if (miss.some(m => ackKey(m) === phaseDocKey)) {
    reasons.push(`须 Read 本阶段强制手册 \`${phaseDef.phaseDoc}\`（currentPhase=${phase}）`)
  }
  const rest = miss.filter(m => ackKey(m) !== phaseDocKey)
  if (rest.length > 0) {
    reasons.push(`未 Read/ack: ${rest.join(', ')}`)
  }

  const missCtx = missingProjContext(targetPath, phaseDef.requiredProjContext ?? [])
  if (missCtx.length > 0) {
    reasons.push(`proj-context 阻断产物缺失: ${missCtx.join(', ')}`)
  }

  if (manifest.rstPhases.includes(phase) && !enforcement.rstAck[phase]) {
    reasons.push(
      `RST 未登记：Read \`${RST_PATH}\` 后执行 ksp-flow-cli rst`,
    )
  }

  return { allow: reasons.length === 0, reasons }
}

export function tryAckSkillRead(
  readFilePath: string,
  targetPath: string,
  skillRoot = getSkillRoot(),
): boolean {
  const norm = path.resolve(readFilePath)
  const root = path.resolve(skillRoot)
  if (!norm.startsWith(root)) return false
  const rel = ackKey(path.relative(root, norm))
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = (mig?.currentPhase ?? 'precheck') as PhaseType
  const phaseDef = manifest.phases[phase]
  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const all = [
    ...blocking,
    ...(phaseDef.blockingReads ?? []),
    ...phaseDef.requiredReads,
    ...phaseDef.requiredRefs,
    RST_PATH,
  ]
  if (all.some(p => rel === ackKey(p) || rel.endsWith(ackKey(p)))) {
    ackRead(targetPath, rel)
    if (rel.includes('react_source_strict_truth')) {
      if (manifest.rstPhases.includes(phase)) ackRst(targetPath, phase, `read:${rel}`)
    }
    return true
  }
  if (manifest.skillRootMarkers.some(m => rel.includes(m.replace(/\\/g, '/')))) {
    ackRead(targetPath, rel)
    return true
  }
  return false
}

export function checkHumanGate(targetPath: string, phase: PhaseType): { ok: boolean; reason?: string } {
  const e = loadEnforcement(targetPath)
  if (e.humanGateConfirmed[phase]) return { ok: true }
  const mig = loadMigrationState(targetPath)
  if (mig?.humanGate?.pending && mig.humanGate.phase === phase) {
    return { ok: false, reason: `HUMAN_GATE_PENDING：须对话确认后再推进（报告 ${mig.humanGate.report ?? '见 validation-report'}）` }
  }
  return { ok: false, reason: `阶段 ${phase} 尚未登记人工门禁确认（对话「确认」后执行 ksp-flow-cli confirm-gate）` }
}

export function syncPhaseInState(
  targetPath: string,
  phase: PhaseType,
  completedPhases?: PhaseType[],
): void {
  const base = loadMigrationState(targetPath) ?? { targetPath }
  base.currentPhase = phase
  if (completedPhases) {
    base.completedPhases = completedPhases
  } else if (base.completedPhases?.length) {
    // 保留 confirm-gate 已写入的 completedPhases
  }
  saveMigrationState(targetPath, base)
}
