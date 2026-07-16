import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

export function findProjectRoot(startDir = process.cwd()) {
  let dir = resolve(startDir)
  for (let i = 0; i < 12; i++) {
    if (existsSync(join(dir, '.api-versions')) || existsSync(join(dir, 'package.json'))) {
      return dir
    }
    const parent = resolve(dir, '..')
    if (parent === dir) break
    dir = parent
  }
  return resolve(startDir)
}

export function apiVersionsDir(projectRoot) {
  return join(projectRoot, '.api-versions')
}

export function workflowStatePath(projectRoot) {
  return join(apiVersionsDir(projectRoot), 'workflow-state.json')
}

export function conversationSummaryPath(projectRoot) {
  return join(apiVersionsDir(projectRoot), 'conversation-summary.md')
}
