/**
 * KSP 流程门禁（Skill 包内）
 * 改码前强制：全局规范 + 当前阶段 phases 手册 +（若适用）RST
 */
import * as fs from 'fs'
import * as path from 'path'
import { activeMigrationPath, getSkillRoot, runtimeDir } from './paths.mjs'

const MANIFEST_REL = 'references/shared/phase-manifest.json'
const ENFORCEMENT_FILE = '.ksp-flow-enforcement.json'
const STATE_FILE = '.migration-state.json'
const SOURCE_EXT = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.css', '.scss', '.less'])
const GLOBAL_BLOCKING = ['SKILL.md', 'references/spec/README.md']
const RST_PATH = 'references/shared/react_source_strict_truth.md'

export function ackKey(rel) {
  return rel.replace(/\\/g, '/').replace(/^\.\//, '')
}

function uniquePaths(paths) {
  const seen = new Set()
  const out = []
  for (const p of paths) {
    const k = ackKey(p)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(k)
    }
  }
  return out
}

export function contextPath(targetPath) {
  return path.join(targetPath, 'proj-context')
}

export function loadManifest(skillRoot = getSkillRoot()) {
  return JSON.parse(fs.readFileSync(path.join(skillRoot, MANIFEST_REL), 'utf-8'))
}

export function loadActiveMigration(skillRoot = getSkillRoot()) {
  const p = activeMigrationPath(skillRoot)
  if (!fs.existsSync(p)) return null
  try {
    const j = JSON.parse(fs.readFileSync(p, 'utf-8'))
    if (!j.targetPath) return null
    return {
      ...j,
      targetPath: path.resolve(j.targetPath),
      sourcePath: j.sourcePath ? path.resolve(j.sourcePath) : '',
    }
  } catch {
    return null
  }
}

export function loadMigrationState(targetPath) {
  const p = path.join(contextPath(targetPath), STATE_FILE)
  if (!fs.existsSync(p)) return null
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8'))
  } catch {
    return null
  }
}

export function loadEnforcement(targetPath) {
  const p = path.join(contextPath(targetPath), ENFORCEMENT_FILE)
  if (!fs.existsSync(p)) {
    return { version: 1, readAcks: {}, rstAck: {}, humanGateConfirmed: {}, runMigrationRuns: [] }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(p, 'utf-8'))
    return {
      version: raw.version ?? 1,
      readAcks: raw.readAcks ?? {},
      rstAck: raw.rstAck ?? {},
      humanGateConfirmed: raw.humanGateConfirmed ?? {},
      runMigrationRuns: raw.runMigrationRuns ?? [],
    }
  } catch {
    return { version: 1, readAcks: {}, rstAck: {}, humanGateConfirmed: {}, runMigrationRuns: [] }
  }
}

export function saveEnforcement(targetPath, state) {
  const dir = contextPath(targetPath)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, ENFORCEMENT_FILE), JSON.stringify(state, null, 2), 'utf-8')
}

function missingProjContext(targetPath, required) {
  if (!required?.length) return []
  const ctx = contextPath(targetPath)
  return required.filter(rel => {
    const sub = path.join(ctx, rel)
    const root = path.join(ctx, path.basename(rel))
    return !fs.existsSync(sub) && !fs.existsSync(root)
  })
}

function missingReads(enforcement, paths) {
  return paths.filter(p => !enforcement.readAcks[ackKey(p)])
}

/** 改码前阻断：全局 + phaseDoc + blockingReads + RST */
export function getBlockingPaths(manifest, phase, phaseDef) {
  const paths = [...GLOBAL_BLOCKING]
  if (phaseDef?.phaseDoc) paths.push(phaseDef.phaseDoc)
  for (const p of phaseDef?.blockingReads ?? []) paths.push(p)
  if (manifest.rstPhases?.includes(phase) && !paths.includes(RST_PATH)) paths.push(RST_PATH)
  return uniquePaths(paths)
}

export function getOnDemandPaths(phaseDef, blockingSet) {
  const onDemand = []
  const add = (p, trigger) => {
    const k = ackKey(p)
    if (!p || blockingSet.has(k)) return
    if (onDemand.some(x => x.path === k)) return
    onDemand.push({ path: k, trigger: trigger || '见阶段手册' })
  }
  for (const p of phaseDef?.requiredRefs ?? []) add(p, '执行到相关任务时')
  for (const p of phaseDef?.requiredReads ?? []) {
    if (p !== phaseDef?.phaseDoc) add(p, '阶段手册引用时')
  }
  return onDemand
}

export function isTargetSourceFile(filePath, targetPath) {
  const norm = path.resolve(filePath)
  const root = path.resolve(targetPath)
  if (!norm.startsWith(root)) return false
  const rel = path.relative(root, norm).replace(/\\/g, '/')
  if (rel.startsWith('node_modules') || rel.startsWith('proj-context')) return false
  return SOURCE_EXT.has(path.extname(norm).toLowerCase())
}

export function checkEditAllowed(filePath, targetPath, skillRoot = getSkillRoot()) {
  if (!isTargetSourceFile(filePath, targetPath)) return { allow: true, reasons: [] }
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = mig?.currentPhase ?? 'precheck'
  const phaseDef = manifest.phases?.[phase]
  if (!phaseDef) return { allow: true, reasons: [] }
  const enforcement = loadEnforcement(targetPath)
  const reasons = []
  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const miss = missingReads(enforcement, blocking)
  const phaseDocKey = ackKey(phaseDef.phaseDoc)
  if (miss.some(m => ackKey(m) === phaseDocKey)) {
    reasons.push(
      `须 Read 本阶段强制手册 \`${phaseDef.phaseDoc}\`（currentPhase=${phase}）`,
    )
  }
  const rest = miss.filter(m => ackKey(m) !== phaseDocKey)
  if (rest.length) reasons.push(`未 Read/ack: ${rest.join(', ')}`)
  const missCtx = missingProjContext(targetPath, phaseDef.requiredProjContext ?? [])
  if (missCtx.length) reasons.push(`proj-context 缺失: ${missCtx.join(', ')}`)
  if (manifest.rstPhases?.includes(phase) && !enforcement.rstAck[phase]) {
    reasons.push(`RST 未登记（Read \`${RST_PATH}\` 后执行 ksp-flow-cli rst）`)
  }
  return { allow: reasons.length === 0, reasons }
}

export function ackRead(targetPath, relPath) {
  const e = loadEnforcement(targetPath)
  e.readAcks[ackKey(relPath)] = new Date().toISOString()
  saveEnforcement(targetPath, e)
}

export function ackRst(targetPath, phase, note) {
  const e = loadEnforcement(targetPath)
  e.rstAck[phase] = { at: new Date().toISOString(), note }
  saveEnforcement(targetPath, e)
}

export function tryAckSkillRead(readFilePath, targetPath, skillRoot = getSkillRoot()) {
  const norm = path.resolve(readFilePath)
  const root = path.resolve(skillRoot)
  if (!norm.startsWith(root)) return false
  const rel = ackKey(path.relative(root, norm))
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = mig?.currentPhase ?? 'precheck'
  const phaseDef = manifest.phases?.[phase]
  if (!phaseDef) return false
  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const onDemand = [...(phaseDef.blockingReads ?? []), ...(phaseDef.requiredRefs ?? []), ...(phaseDef.requiredReads ?? [])]
  const all = [...blocking, ...onDemand, RST_PATH]
  if (all.some(p => rel === ackKey(p) || rel.endsWith(ackKey(p)))) {
    ackRead(targetPath, rel)
    if (rel.includes('react_source_strict_truth') && manifest.rstPhases?.includes(phase)) {
      ackRst(targetPath, phase, `read:${rel}`)
    }
    return true
  }
  if (manifest.skillRootMarkers?.some(m => rel.includes(m.replace(/\\/g, '/')))) {
    ackRead(targetPath, rel)
    return true
  }
  return false
}

export function resolvePhase(targetPath, skillRoot = getSkillRoot()) {
  const manifest = loadManifest(skillRoot)
  const mig = loadMigrationState(targetPath)
  const phase = mig?.currentPhase ?? 'precheck'
  const phaseDef = manifest.phases[phase]
  if (!phaseDef) throw new Error(`未知阶段: ${phase}`)
  const enforcement = loadEnforcement(targetPath)
  enforcement.lastResolveAt = new Date().toISOString()
  saveEnforcement(targetPath, enforcement)
  const blocking = getBlockingPaths(manifest, phase, phaseDef)
  const blockingSet = new Set(blocking.map(ackKey))
  return {
    phase,
    phaseDef,
    blockingPaths: blocking,
    missingBlocking: missingReads(enforcement, blocking),
    missingProjContext: missingProjContext(targetPath, phaseDef.requiredProjContext ?? []),
    onDemand: getOnDemandPaths(phaseDef, blockingSet),
    manifest,
    targetPath,
    skillRoot,
  }
}

function lineAck(pathRel, missing) {
  return `- ${missing.includes(pathRel) ? '⬜' : '✅'} \`${pathRel}\``
}

export function formatPhaseReadingGuide(r) {
  const lines = []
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
  for (const p of r.phaseDef.requiredProjContext ?? []) {
    lines.push(`- ${r.missingProjContext.includes(p) ? '⬜' : '✅'} \`${p}\``)
  }
  lines.push('')
  lines.push('### ▶ Agent 下一步（用户无感）')
  if (miss.length > 0) {
    lines.push('1. 对上方 **⬜** 路径逐项 **Read**（勿只读 SKILL 摘要）')
    lines.push(`2. RST 阶段：Read \`${RST_PATH}\` 后执行 \`ksp-flow-cli rst --target <Vue>\``)
    lines.push('3. 再 `ksp-flow-cli assert-ready --target <Vue>` 通过后再改 `src/**`')
  } else {
    lines.push('1. 可 `ksp-flow-cli assert-ready --target <Vue>` 自检')
    lines.push('2. 改 `src/**`；每轮首批写入前建议再 assert-ready')
  }
  lines.push('')
  lines.push(
    '> `set-phase` 切换阶段后须重新 Read 新阶段全部 🔒 项。未 ✅ 禁止改目标工程源码（可选 hook 会拦）。',
  )
  return lines.join('\n')
}

export function writeRuntimeGuide(r, skillRoot = getSkillRoot()) {
  const dir = runtimeDir(skillRoot)
  fs.mkdirSync(dir, { recursive: true })
  const text = formatPhaseReadingGuide(r)
  const bootstrap = path.join(dir, 'session-bootstrap.md')
  const guide = path.join(dir, 'phase-reading-guide.md')
  fs.writeFileSync(bootstrap, text, 'utf-8')
  fs.writeFileSync(guide, text, 'utf-8')
  return { bootstrap, guide, dir }
}
