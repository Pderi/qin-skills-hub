/** Skill 包路径（hooks / CLI 共用） */
import * as path from 'path'
import { fileURLToPath } from 'url'

const __hooksDir = path.dirname(fileURLToPath(import.meta.url))

export function getSkillRoot() {
  if (process.env.KSP_SKILL_ROOT) return path.resolve(process.env.KSP_SKILL_ROOT)
  return path.resolve(__hooksDir, '..')
}

/** 打开 Cursor 的工作区根（含 .cursor/skills 的仓库根） */
export function getWorkspaceRoot(skillRoot = getSkillRoot()) {
  if (process.env.KSP_WORKSPACE_ROOT) return path.resolve(process.env.KSP_WORKSPACE_ROOT)
  return path.resolve(skillRoot, '..', '..', '..')
}

export const ACTIVE_MIGRATION_FILE = 'ksp-active-migration.json'

export function activeMigrationPath(skillRoot = getSkillRoot()) {
  return path.join(skillRoot, ACTIVE_MIGRATION_FILE)
}

export function runtimeDir(skillRoot = getSkillRoot()) {
  return path.join(skillRoot, 'runtime')
}
