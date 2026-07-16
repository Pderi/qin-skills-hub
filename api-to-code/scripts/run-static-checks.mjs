#!/usr/bin/env node
/**
 * Run static checks after code generation (no network).
 * Usage: node run-static-checks.mjs [--project-root <path>]
 */
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
import { findProjectRoot } from './lib/paths.mjs'

const args = process.argv.slice(2)
let projectRoot = findProjectRoot()

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--project-root' && args[i + 1]) {
    projectRoot = resolve(args[i + 1])
    i++
  }
}

const results = []
let failed = false

function run(name, cmd) {
  try {
    execSync(cmd, { cwd: projectRoot, stdio: 'pipe', encoding: 'utf8' })
    results.push({ name, ok: true, detail: 'passed' })
  } catch (e) {
    failed = true
    results.push({
      name,
      ok: false,
      detail: (e.stdout || e.stderr || e.message).slice(0, 2000),
    })
  }
}

const pkgPath = join(projectRoot, 'package.json')
if (!existsSync(pkgPath)) {
  console.log('⚠️ No package.json — skipping TypeScript/eslint checks')
  process.exit(0)
}

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
const scripts = pkg.scripts ?? {}

if (existsSync(join(projectRoot, 'tsconfig.json'))) {
  if (scripts.typecheck) {
    run('typecheck (npm run typecheck)', 'npm run typecheck')
  } else {
    run('tsc --noEmit', 'npx tsc --noEmit')
  }
}

if (scripts.lint) {
  run('lint (npm run lint)', 'npm run lint')
}

console.log('Static check results:')
for (const r of results) {
  console.log(`${r.ok ? '✅' : '❌'} ${r.name}: ${r.ok ? 'OK' : 'FAILED'}`)
  if (!r.ok) console.log(r.detail)
}

process.exit(failed ? 1 : 0)
