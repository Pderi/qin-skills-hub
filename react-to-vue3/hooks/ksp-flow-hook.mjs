#!/usr/bin/env node
import * as fs from 'fs'
import {
  checkEditAllowed,
  formatPhaseReadingGuide,
  loadActiveMigration,
  resolvePhase,
  tryAckSkillRead,
  writeRuntimeGuide,
} from './ksp-flow-lib.mjs'
import { getSkillRoot } from './paths.mjs'

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf-8')
  } catch {
    return ''
  }
}

function extractFilePath(input) {
  const t = input.tool_input ?? input.args ?? input
  if (typeof t === 'string') {
    try {
      const j = JSON.parse(t)
      return j.path ?? j.file_path ?? j.target_path ?? j.filePath
    } catch {
      return null
    }
  }
  if (t && typeof t === 'object') {
    return t.path ?? t.file_path ?? t.target_path ?? t.filePath
  }
  return null
}

let payload = {}
try {
  const raw = readStdin()
  if (raw.trim()) payload = JSON.parse(raw)
} catch {
  payload = {}
}

const hookName = payload.hook_event_name || process.env.CURSOR_HOOK_EVENT || 'unknown'
const SKILL_ROOT = getSkillRoot()

try {
  if (hookName === 'sessionStart') {
    const active = loadActiveMigration(SKILL_ROOT)
    let ctx = '## 迁移会话\n\n'
    if (!active?.targetPath) {
      ctx +=
        '尚无进行中的迁移。用户 @ 本 Skill 并提供源/目标路径后，Agent 应执行 `ksp-flow-cli start`（无需用户手动跑命令）。\n'
    } else {
      const r = resolvePhase(active.targetPath, SKILL_ROOT)
      const paths = writeRuntimeGuide(r, SKILL_ROOT)
      ctx = formatPhaseReadingGuide(r) + `\n\n（已写入 \`${paths.guide}\`）\n`
    }
    console.log(
      JSON.stringify({
        additional_context: ctx + '\n@ react-to-vue3：先 Read 🔒 ⬜ 项（含本阶段 phases 手册）。',
      }),
    )
    process.exit(0)
  }

  if (hookName === 'postToolUse') {
    const active = loadActiveMigration(SKILL_ROOT)
    const tool = payload.tool_name || ''
    if (active?.targetPath && /Read/i.test(tool)) {
      const fp = extractFilePath(payload)
      if (fp && fs.existsSync(fp)) {
        tryAckSkillRead(path.resolve(fp), active.targetPath, SKILL_ROOT)
      }
    }
    console.log(JSON.stringify({}))
    process.exit(0)
  }

  if (hookName === 'preToolUse') {
    const active = loadActiveMigration(SKILL_ROOT)
    const tool = payload.tool_name || ''
    if (!active?.targetPath || !/Write|StrReplace|EditNotebook/i.test(tool)) {
      console.log(JSON.stringify({ permission: 'allow' }))
      process.exit(0)
    }
    const fp = extractFilePath(payload)
    if (!fp) {
      console.log(JSON.stringify({ permission: 'allow' }))
      process.exit(0)
    }
    const g = checkEditAllowed(path.resolve(fp), active.targetPath, SKILL_ROOT)
    if (!g.allow) {
      console.log(
        JSON.stringify({
          permission: 'deny',
          user_message: 'KSP：须先 Read 本阶段 phases 手册与全局规范后再改目标工程。',
          agent_message: g.reasons.join('; '),
        }),
      )
      process.exit(0)
    }
    console.log(JSON.stringify({ permission: 'allow' }))
    process.exit(0)
  }

  console.log(JSON.stringify({}))
  process.exit(0)
} catch (err) {
  if (hookName === 'preToolUse') {
    console.log(JSON.stringify({ permission: 'allow' }))
    process.exit(0)
  }
  console.log(JSON.stringify({ additional_context: `KSP hook 异常: ${err?.message || err}` }))
  process.exit(0)
}
