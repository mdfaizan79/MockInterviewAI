// Lightweight lint for CI (no heavyweight ESLint config required):
//  - syntax-check every server/serverless JS file with `node --check`
//  - verify case-sensitive relative imports in client + server
//  - fail on accidental console.* statements in server runtime code
//  - validate JSON config files parse
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkImportCase } from './check-import-case.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKIP_DIRS = new Set(['node_modules', 'dist', 'uploads', '.git', 'coverage'])
const problems = []

const walk = (dir, predicate, files = []) => {
  if (!fs.existsSync(dir)) return files
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      walk(path.join(dir, entry.name), predicate, files)
    } else if (predicate(entry.name)) {
      files.push(path.join(dir, entry.name))
    }
  }
  return files
}

// 1. Syntax check server + scripts.
const serverJs = [
  ...walk(path.join(ROOT, 'server'), name => /\.(m?js|cjs)$/.test(name)),
  ...walk(path.join(ROOT, 'scripts'), name => /\.(m?js|cjs)$/.test(name)),
]
for (const file of serverJs) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
  } catch (error) {
    problems.push(`Syntax error in ${path.relative(ROOT, file)}: ${String(error.stderr || error.message).split('\n')[0]}`)
  }
}

// 2. Case-sensitive imports.
for (const problem of checkImportCase()) problems.push(problem)

// 3. Server runtime code must use the structured logger, not console.*.
const runtimeFiles = walk(path.join(ROOT, 'server'), name => /\.(m?js|cjs)$/.test(name))
  .filter(file => {
    const rel = path.relative(ROOT, file)
    return !rel.startsWith(`server${path.sep}tests${path.sep}`)
      && !rel.startsWith(`server${path.sep}scripts${path.sep}`)
      && !rel.includes(`${path.sep}seed-`)
  })
for (const file of runtimeFiles) {
  const source = fs.readFileSync(file, 'utf8')
  if (/\bconsole\.(log|info|warn|error|debug|trace)\s*\(/.test(source)) {
    problems.push(`console.* found in ${path.relative(ROOT, file)} — use utils/logger.js`)
  }
}

// 4. JSON config files parse.
for (const file of ['client/package.json', 'server/package.json', 'client/public/manifest.webmanifest']) {
  try {
    JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'))
  } catch (error) {
    problems.push(`Invalid JSON in ${file}: ${error.message}`)
  }
}

if (problems.length) {
  console.error(`Lint FAILED (${problems.length} problem${problems.length === 1 ? '' : 's'}):`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(`Lint PASSED (${serverJs.length} files syntax-checked, imports case-checked)`)
