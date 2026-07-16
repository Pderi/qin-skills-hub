#!/usr/bin/env node
/**
 * Field-level diff between two OpenAPI 3.x JSON files.
 * Usage:
 *   node diff-openapi.mjs --from .api-versions/v1.0.0/openapi.json --to .api-versions/v1.1.0/openapi.json
 *   node diff-openapi.mjs --from ... --to ... --out .api-versions/v1.1.0/diff-from-v1.0.0.json
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const args = process.argv.slice(2)
let fromPath = null
let toPath = null
let outPath = null

for (let i = 0; i < args.length; i++) {
  const a = args[i]
  const next = args[i + 1]
  if (a === '--from' && next) {
    fromPath = resolve(next)
    i++
  } else if (a === '--to' && next) {
    toPath = resolve(next)
    i++
  } else if (a === '--out' && next) {
    outPath = resolve(next)
    i++
  }
}

if (!fromPath || !toPath) {
  console.error('Usage: node diff-openapi.mjs --from <old.json> --to <new.json> [--out diff.json]')
  process.exit(1)
}

function loadJson(path) {
  if (!existsSync(path)) {
    console.error(`❌ File not found: ${path}`)
    process.exit(1)
  }
  return JSON.parse(readFileSync(path, 'utf8'))
}

function parseVersionFromPath(path) {
  const m = path.replace(/\\/g, '/').match(/v(\d+\.\d+\.\d+)/)
  return m ? m[1] : 'unknown'
}

function collectOperations(spec) {
  const ops = new Map()
  const paths = spec.paths ?? {}
  for (const [path, item] of Object.entries(paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']) {
      if (item[method]) {
        const key = `${method.toUpperCase()} ${path}`
        ops.set(key, item[method])
      }
    }
  }
  return ops
}

function schemaRefName(ref) {
  if (!ref || typeof ref !== 'string') return null
  const m = ref.match(/#\/components\/schemas\/(.+)$/)
  return m ? m[1] : ref
}

function extractResponseSchema(operation) {
  const res = operation.responses?.['200'] ?? operation.responses?.['201'] ?? operation.responses?.default
  if (!res) return null
  const content = res.content?.['application/json'] ?? res.content?.['*/*']
  return content?.schema ?? null
}

function flattenSchema(schema, prefix = '', out = []) {
  if (!schema) return out
  if (schema.$ref) {
    out.push({ path: prefix || '$ref', type: 'ref', value: schemaRefName(schema.$ref) })
    return out
  }
  const type = schema.type
  if (type === 'object' && schema.properties) {
    for (const [k, v] of Object.entries(schema.properties)) {
      const p = prefix ? `${prefix}.${k}` : k
      if (v.$ref) {
        out.push({ path: p, type: 'ref', value: schemaRefName(v.$ref) })
      } else if (v.type === 'object' || v.properties) {
        flattenSchema(v, p, out)
      } else if (v.type === 'array' && v.items) {
        flattenSchema(v.items, `${p}[]`, out)
      } else {
        out.push({ path: p, type: v.type ?? 'unknown', format: v.format, enum: v.enum })
      }
    }
  } else if (type === 'array' && schema.items) {
    flattenSchema(schema.items, `${prefix}[]`, out)
  } else {
    out.push({ path: prefix || 'root', type: type ?? 'unknown', format: schema.format })
  }
  return out
}

const oldSpec = loadJson(fromPath)
const newSpec = loadJson(toPath)
const fromVersion = parseVersionFromPath(fromPath)
const toVersion = parseVersionFromPath(toPath)

const oldOps = collectOperations(oldSpec)
const newOps = collectOperations(newSpec)
const changes = []

for (const [key, op] of newOps) {
  if (!oldOps.has(key)) {
    changes.push({
      type: 'added',
      endpoint: key,
      summary: op.summary ?? '',
    })
  }
}

for (const [key, op] of oldOps) {
  if (!newOps.has(key)) {
    changes.push({
      type: 'removed',
      endpoint: key,
      summary: op.summary ?? '',
    })
  }
}

for (const [key, newOp] of newOps) {
  const oldOp = oldOps.get(key)
  if (!oldOp) continue

  const oldFields = flattenSchema(extractResponseSchema(oldOp), 'response')
  const newFields = flattenSchema(extractResponseSchema(newOp), 'response')
  const oldMap = new Map(oldFields.map((f) => [f.path, f]))
  const newMap = new Map(newFields.map((f) => [f.path, f]))

  for (const [path, nf] of newMap) {
    const of = oldMap.get(path)
    if (!of) {
      changes.push({
        type: 'field_added',
        endpoint: key,
        field: path,
        to: nf,
      })
    } else if (JSON.stringify(of) !== JSON.stringify(nf)) {
      changes.push({
        type: 'field_modified',
        endpoint: key,
        field: path,
        from: of,
        to: nf,
      })
    }
  }

  for (const [path, of] of oldMap) {
    if (!newMap.has(path)) {
      changes.push({
        type: 'field_removed',
        endpoint: key,
        field: path,
        from: of,
      })
    }
  }
}

const result = {
  fromVersion,
  toVersion,
  timestamp: new Date().toISOString(),
  summary: {
    added: changes.filter((c) => c.type === 'added').length,
    removed: changes.filter((c) => c.type === 'removed').length,
    fieldChanges: changes.filter((c) => c.type.startsWith('field_')).length,
    total: changes.length,
  },
  changes,
}

const json = JSON.stringify(result, null, 2)
if (outPath) {
  writeFileSync(outPath, json + '\n', 'utf8')
  console.log(`✅ Diff written to ${outPath}`)
}

console.log(json)

if (changes.length === 0) {
  console.log('\n(No structural changes detected between endpoint sets and response fields)')
}
