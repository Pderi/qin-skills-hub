#!/usr/bin/env npx tsx
/**
 * 迁移流程 CLI — 阶段解析、ack、RST、门禁、激活目标
 * 用法见 SKILL.md §流程强制执行
 */
import * as path from 'path'
import {
  ackRead,
  ackRst,
  checkEditAllowed,
  checkMigrationClosure,
  checkPhaseReadiness,
  checkHumanGate,
  confirmHumanGate,
  formatPhaseReadingGuide,
  getSkillRoot,
  loadMigrationConfig,
  recordRunMigration,
  resolvePhase,
  resolveTargetPath,
  startMigration,
  syncPhaseInState,
  tryAckSkillRead,
  writeRuntimeGuide,
  type PhaseType,
} from './migration-flow'

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : undefined
}

function requireTarget(): string {
  const t = arg('--target') ?? arg('--targetPath')
  const resolved = t ? path.resolve(t) : resolveTargetPath()
  if (!resolved) {
    console.error('缺少 --target <targetPath>（续作时可仅 --target，或先 start）')
    process.exit(2)
  }
  return resolved
}

const cmd = process.argv[2]

if (cmd === 'start' || cmd === 'activate') {
  const target = arg('--target') ?? arg('--targetPath')
  const source = arg('--source') ?? arg('--sourcePath')
  if (!target || !source) {
    console.error('start 需要 --source <React源> --target <Vue目标> [--phase precheck]')
    process.exit(2)
  }
  const phase = (arg('--phase') ?? 'precheck') as PhaseType
  const { config, resolve: r, guidePaths } = startMigration(source, target, phase)
  console.log(`已开跑迁移`)
  console.log(`  源: ${config.sourcePath}`)
  console.log(`  目标: ${config.targetPath}`)
  console.log(`  阶段: ${r.phase}`)
  console.log(`  配置: proj-context/${'.ksp-migration.json'}`)
  console.log('')
  console.log(formatPhaseReadingGuide(r))
  console.log(`\n（导航: ${guidePaths.guide}）`)
  console.log(`\n▶ Agent：对导航中 ⬜ 项逐项 Read；RST 阶段再 \`rst\`；然后 \`assert-ready\` 通过后再改 src。`)
  process.exit(r.missingBlocking.length > 0 || r.missingProjContext.length > 0 ? 1 : 0)
}

if (cmd === 'resume') {
  const target = requireTarget()
  const cfg = loadMigrationConfig(target)
  if (!cfg) {
    console.error(`未找到 ${target}/proj-context/.ksp-migration.json，请先 start`)
    process.exit(2)
  }
  const skillRoot = getSkillRoot()
  const r = resolvePhase(target, skillRoot)
  const guidePaths = writeRuntimeGuide(r, skillRoot)
  console.log(`续作: 源=${cfg.sourcePath} 目标=${cfg.targetPath} 阶段=${r.phase}`)
  console.log('')
  console.log(formatPhaseReadingGuide(r))
  console.log(`\n（导航: ${guidePaths.guide}）`)
  process.exit(r.missingBlocking.length > 0 || r.missingProjContext.length > 0 ? 1 : 0)
}

if (cmd === 'assert-ready') {
  const target = requireTarget()
  const skillRoot = getSkillRoot()
  const r = resolvePhase(target, skillRoot)
  const g = checkPhaseReadiness(target, skillRoot)
  console.log(formatPhaseReadingGuide(r))
  if (!g.allow) {
    console.error('\n❌ assert-ready 未通过:')
    g.reasons.forEach(x => console.error(`  - ${x}`))
    console.error('\n▶ Agent：对 ⬜ 项 Read；RST 阶段执行 `ksp-flow-cli rst`；勿向用户解释 CLI。')
    process.exit(1)
  }
  console.log('\n✅ assert-ready：当前阶段读档与 proj-context 已满足，可改目标工程 `src/**`。')
  console.log('（每个 convert task 仍须读 React 源 + README §3 命中分册。）')
  process.exit(0)
}

if (cmd === 'resolve' || cmd === 'guide') {
  const target = requireTarget()
  const skillRoot = getSkillRoot()
  const r = resolvePhase(target, skillRoot)
  const paths = writeRuntimeGuide(r, skillRoot)
  console.log(formatPhaseReadingGuide(r))
  console.log(`\n（已写入 ${paths.guide}）`)
  process.exit(r.missingProjContext.length > 0 || r.missingBlocking.length > 0 ? 1 : 0)
}

if (cmd === 'ack') {
  const target = requireTarget()
  const file = arg('--file')
  if (!file) {
    console.error('缺少 --file <skill相对路径或绝对路径>')
    process.exit(2)
  }
  const skillRoot = getSkillRoot()
  const rel = path.isAbsolute(file) ? path.relative(skillRoot, file) : file
  ackRead(target, rel.replace(/\\/g, '/'))
  if (file.includes('react_source_strict_truth')) {
    const r = resolvePhase(target, skillRoot)
    ackRst(target, r.phase, `manual ack:${rel}`)
  }
  console.log(`ack: ${rel}`)
  process.exit(0)
}

if (cmd === 'rst') {
  const target = requireTarget()
  const skillRoot = getSkillRoot()
  const r = resolvePhase(target, skillRoot)
  ackRst(target, r.phase, arg('--note') ?? 'cli rst')
  ackRead(target, 'references/shared/react_source_strict_truth.md')
  console.log(`RST 已登记: phase=${r.phase}`)
  process.exit(0)
}

if (cmd === 'confirm-gate') {
  const target = requireTarget()
  const phase = (arg('--phase') ?? resolvePhase(target).phase) as PhaseType
  confirmHumanGate(target, phase, arg('--report'))
  console.log(`人工门禁已登记: ${phase}`)
  if (phase === 'deliver') {
    const c = checkMigrationClosure(target)
    console.log(c.closed ? '✅ 迁移已闭合' : `⚠ 闭合检查: ${c.reasons.join('; ')}`)
  }
  process.exit(0)
}

if (cmd === 'gate') {
  const target = requireTarget()
  const check = arg('--check') ?? 'all'
  let exit = 0
  if (check === 'rst' || check === 'all') {
    const g = checkPhaseReadiness(target)
    if (!g.allow) {
      console.error('RST/读档门禁未通过:')
      g.reasons.forEach(x => console.error(`  - ${x}`))
      exit = 1
    }
  }
  if (check === 'human' || check === 'all') {
    const phase = resolvePhase(target).phase
    const h = checkHumanGate(target, phase)
    if (!h.ok) {
      console.error(`人工门禁: ${h.reason}`)
      exit = 1
    }
  }
  if (check === 'closure' || check === 'all') {
    const c = checkMigrationClosure(target)
    if (c.closed) {
      console.log(`✅ 迁移已闭合: ${c.summaryPath ?? 'migration-summary.md'}`)
    } else {
      console.error('迁移未闭合:')
      c.reasons.forEach(r => console.error(`  - ${r}`))
      if (check === 'closure') exit = 1
      else console.log('提示: runMigration 永远不能标 productionComplete')
    }
  }
  process.exit(exit === 0 ? 0 : 1)
}

if (cmd === 'guard-edit') {
  const target = requireTarget()
  const file = arg('--file')
  if (!file) {
    console.error('缺少 --file')
    process.exit(2)
  }
  const g = checkEditAllowed(path.resolve(file), target)
  if (!g.allow) {
    console.error(JSON.stringify({ permission: 'deny', reasons: g.reasons }))
    process.exit(2)
  }
  console.log(JSON.stringify({ permission: 'allow' }))
  process.exit(0)
}

if (cmd === 'ack-read') {
  const target = requireTarget()
  const file = arg('--file')
  if (!file) {
    console.error('缺少 --file')
    process.exit(2)
  }
  const ok = tryAckSkillRead(path.resolve(file), target)
  console.log(ok ? 'acked' : 'ignored')
  process.exit(0)
}

if (cmd === 'record-run') {
  const target = requireTarget()
  const code = parseInt(arg('--exit') ?? '0', 10)
  recordRunMigration(target, code, arg('--message'))
  console.log('已记录 runMigration（productionComplete 恒为 false）')
  process.exit(0)
}

if (cmd === 'set-phase') {
  const target = requireTarget()
  const phase = arg('--phase') as PhaseType
  if (!phase) {
    console.error('缺少 --phase')
    process.exit(2)
  }
  syncPhaseInState(target, phase)
  const skillRoot = getSkillRoot()
  const r = resolvePhase(target, skillRoot)
  const paths = writeRuntimeGuide(r, skillRoot)
  console.log(`currentPhase=${phase}`)
  console.log(formatPhaseReadingGuide(r))
  console.log(`\n▶ Agent：对导航 ⬜ 逐项 Read；RST 阶段执行 rst；assert-ready 通过后再改 src。`)
  console.log(`（导航: ${paths.guide}）`)
  process.exit(r.missingBlocking.length > 0 || r.missingProjContext.length > 0 ? 1 : 0)
}

console.log(`KSP flow CLI（由 Agent 调用；用户只需 @ Skill + 路径）

命令:
  start --source <React> --target <Vue> [--phase precheck]
  resume --target <Vue>
  assert-ready --target <Vue>   # 改 src/** 前自检（Agent 调用，用户无感）
  activate  # 同 start
  resolve | guide --target <path>
  ack --target <path> --file <rel>
  rst --target <path>              # 登记 RST（convert/ui-parity/fix/assemble）
  confirm-gate --target <path> [--phase] [--report]
  gate --target <path> [--check all|rst|human|closure]
  guard-edit --target <path> --file <abs>   # hook 用
  ack-read --target <path> --file <abs>     # hook 用
  record-run --target <path> [--exit 0|1]
  set-phase --target <path> --phase <phase>

环境:
  KSP_SKILL_ROOT  KSP_WORKSPACE_ROOT（默认推断）
`)
process.exit(0)
