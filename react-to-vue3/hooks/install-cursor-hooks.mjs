#!/usr/bin/env node
/**
 * 在使用方仓库根执行：node .cursor/skills/react-to-vue3/hooks/install-cursor-hooks.mjs
 * 写入薄 .cursor/hooks.json（Cursor 平台要求，逻辑在 Skill 包内）
 */
import * as fs from 'fs'
import * as path from 'path'
import { fileURLToPath } from 'url'
import { getSkillRoot, getWorkspaceRoot } from './paths.mjs'

const skillRoot = getSkillRoot()
const workspace = getWorkspaceRoot(skillRoot)
const relHook = path
  .relative(workspace, path.join(skillRoot, 'hooks', 'ksp-flow-hook.mjs'))
  .replace(/\\/g, '/')
const cmd = process.platform === 'win32' ? `node ${relHook}` : `node ${relHook}`

const hooksJson = {
  version: 1,
  hooks: {
    sessionStart: [{ command: cmd, timeout: 60 }],
    postToolUse: [{ command: cmd, matcher: 'Read', timeout: 30 }],
    preToolUse: [
      {
        command: cmd,
        matcher: 'Write|StrReplace|EditNotebook',
        timeout: 30,
        failClosed: false,
      },
    ],
  },
}

const out = path.join(workspace, '.cursor', 'hooks.json')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(hooksJson, null, 2), 'utf-8')
console.log(`已写入 ${out}`)
console.log(`  command: ${cmd}`)
