#!/usr/bin/env node
/**
 * Validate .api-versions/workflow-state.json against the state machine.
 * Usage: node validate-workflow-state.mjs [--project-root <path>]
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  STATES,
  INTEGRATION_MODES,
  FRAMEWORKS,
  TRANSITIONS,
} from './lib/constants.mjs'
import { findProjectRoot, workflowStatePath } from './lib/paths.mjs'

const args = process.argv.slice(2)
let projectRoot = findProjectRoot()

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--project-root' && args[i + 1]) {
    projectRoot = resolve(args[i + 1])
    i++
  }
}

const statePath = workflowStatePath(projectRoot)

if (!existsSync(statePath)) {
  console.error(`❌ workflow-state.json not found: ${statePath}`)
  console.log('Expected state: FRAMEWORK_CHOOSE (new workflow)')
  process.exit(1)
}

let state
try {
  state = JSON.parse(readFileSync(statePath, 'utf8'))
} catch (e) {
  console.error(`❌ Invalid JSON in workflow-state.json: ${e.message}`)
  process.exit(1)
}

const errors = []

if (!STATES.includes(state.currentState)) {
  errors.push(`currentState "${state.currentState}" is not a valid state`)
}

if (state.framework != null && !FRAMEWORKS.includes(state.framework)) {
  errors.push(`framework "${state.framework}" must be vue3 or react`)
}

if (state.integrationMode && !INTEGRATION_MODES.includes(state.integrationMode)) {
  errors.push(`integrationMode "${state.integrationMode}" is not valid`)
}

if (typeof state.currentBatch !== 'number' || state.currentBatch < 0) {
  errors.push('currentBatch must be a non-negative number')
}

if (typeof state.totalBatches !== 'number' || state.totalBatches < 0) {
  errors.push('totalBatches must be a non-negative number')
}

if (!Array.isArray(state.completedPages)) {
  errors.push('completedPages must be an array')
}

if (state.currentBatch > state.totalBatches && state.totalBatches > 0) {
  errors.push('currentBatch cannot exceed totalBatches')
}

if (state.apiChangePhase != null && !['phase1', 'phase2'].includes(state.apiChangePhase)) {
  errors.push('apiChangePhase must be "phase1", "phase2", or null')
}

if (errors.length) {
  console.error('❌ workflow-state.json validation failed:')
  errors.forEach((e) => console.error(`  - ${e}`))
  process.exit(1)
}

console.log('✅ workflow-state.json is valid')
console.log(JSON.stringify(state, null, 2))
console.log('\nAllowed next states:', TRANSITIONS[state.currentState]?.join(', ') ?? 'none')
