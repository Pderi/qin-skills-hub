#!/usr/bin/env node
/**
 * Transition workflow state with validation.
 * Usage:
 *   node transition-state.mjs --to DOC_CONFIRM [--project-root <path>]
 *   node transition-state.mjs --to BATCH_INTEGRATE --batch 1 --total 4 --active-page UserList
 *   node transition-state.mjs --to API_CHANGE --api-change-phase phase1
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  TRANSITIONS,
  DEFAULT_WORKFLOW_STATE,
  INTEGRATION_MODES,
  FRAMEWORKS,
} from './lib/constants.mjs'
import {
  findProjectRoot,
  workflowStatePath,
  apiVersionsDir,
} from './lib/paths.mjs'

const args = process.argv.slice(2)
let projectRoot = findProjectRoot()
let toState = null
let batch = null
let total = null
let activePage = null
let integrationMode = null
let apiChangePhase = null
let completedPage = null
let framework = null

for (let i = 0; i < args.length; i++) {
  const a = args[i]
  const next = args[i + 1]
  if (a === '--project-root' && next) {
    projectRoot = resolve(next)
    i++
  } else if (a === '--to' && next) {
    toState = next
    i++
  } else if (a === '--batch' && next) {
    batch = Number(next)
    i++
  } else if (a === '--total' && next) {
    total = Number(next)
    i++
  } else if (a === '--active-page' && next) {
    activePage = next
    i++
  } else if (a === '--integration-mode' && next) {
    integrationMode = next
    i++
  } else if (a === '--api-change-phase' && next) {
    apiChangePhase = next
    i++
  } else if (a === '--complete-page' && next) {
    completedPage = next
    i++
  } else if (a === '--framework' && next) {
    framework = next
    i++
  }
}

if (!toState) {
  console.error('Usage: node transition-state.mjs --to <STATE> [options]')
  process.exit(1)
}

const versionsDir = apiVersionsDir(projectRoot)
if (!existsSync(versionsDir)) {
  mkdirSync(versionsDir, { recursive: true })
}

const statePath = workflowStatePath(projectRoot)
let state = { ...DEFAULT_WORKFLOW_STATE }

if (existsSync(statePath)) {
  try {
    state = { ...DEFAULT_WORKFLOW_STATE, ...JSON.parse(readFileSync(statePath, 'utf8')) }
  } catch (e) {
    console.error(`❌ Cannot parse existing workflow-state.json: ${e.message}`)
    process.exit(1)
  }
}

const fromState = state.currentState
const allowed = TRANSITIONS[fromState] ?? []

if (fromState !== toState && !allowed.includes(toState)) {
  console.error(
    `❌ Invalid transition: ${fromState} → ${toState}\nAllowed: ${allowed.join(', ')}`,
  )
  process.exit(1)
}

if (integrationMode && !INTEGRATION_MODES.includes(integrationMode)) {
  console.error(`❌ Invalid integrationMode: ${integrationMode}`)
  process.exit(1)
}

if (framework && !FRAMEWORKS.includes(framework)) {
  console.error(`❌ Invalid framework: ${framework} (use vue3 or react)`)
  process.exit(1)
}

state.currentState = toState
state.lastUpdated = new Date().toISOString()

if (batch != null) state.currentBatch = batch
if (total != null) state.totalBatches = total
if (activePage != null) state.activePage = activePage
if (integrationMode) state.integrationMode = integrationMode
if (framework) state.framework = framework
if (apiChangePhase !== null) {
  state.apiChangePhase = apiChangePhase === 'null' ? null : apiChangePhase
}
if (completedPage) {
  if (!state.completedPages.includes(completedPage)) {
    state.completedPages = [...state.completedPages, completedPage]
  }
}

writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n', 'utf8')

console.log(`✅ State transition: ${fromState} → ${toState}`)
console.log(JSON.stringify(state, null, 2))
