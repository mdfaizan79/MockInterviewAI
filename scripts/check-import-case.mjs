// Case-sensitive relative import checker. Linux production hosts (Docker,
// Fly.io) treat `./Foo` and `./foo` as different files; macOS does not.
// This catches mismatches before deploy.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SCAN_DIRS = ['client/src', 'server', 'scripts']
const SKIP_DIRS = new Set(['node_modules', 'dist', 'uploads', '.git', 'coverage'])
const EXTS = ['', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css']
const IMPORT_RE = /(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+[^'"]*?\s+from\s+|import\s*\(\s*)['"]([^'"]+)['"]/g

const walk = (dir, files = []) => {
  if (!fs.existsSync(dir)) return files
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      walk(path.join(dir, entry.name), files)
    } else if (/\.(m?js|jsx|cjs)$/.test(entry.name)) {
      files.push(path.join(dir, entry.name))
    }
  }
  return files
}

const pathExistsExact = (absolutePath) => {
  const rel = path.relative(ROOT, absolutePath)
  if (!rel || rel.startsWith('..')) return false
  const parts = rel.split(path.sep)
  let current = ROOT
  for (const part of parts) {
    let entries
    try {
      entries = fs.readdirSync(current)
    } catch {
      return false
    }
    if (!entries.includes(part)) return false
    current = path.join(current, part)
  }
  try {
    return fs.statSync(current).isFile()
  } catch {
    return false
  }
}

// Resolve relative to the file system; also detect paths that exist only with
// different casing (lowercased segment lookup) so we can report the real cause.
const pathExistsIgnoringCase = (absolutePath) => {
  const rel = path.relative(ROOT, absolutePath)
  if (!rel || rel.startsWith('..')) return false
  const parts = rel.split(path.sep)
  let current = ROOT
  for (const part of parts) {
    let entries
    try {
      entries = fs.readdirSync(current)
    } catch {
      return false
    }
    const found = entries.find(entry => entry.toLowerCase() === part.toLowerCase())
    if (!found) return false
    current = path.join(current, found)
  }
  try {
    return fs.statSync(current).isFile()
  } catch {
    return false
  }
}

export const checkImportCase = () => {
  const problems = []
  const files = SCAN_DIRS.flatMap(dir => walk(path.join(ROOT, dir)))

  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    for (const match of source.matchAll(IMPORT_RE)) {
      const specifier = match[1]
      if (!specifier.startsWith('.')) continue
      const base = path.resolve(path.dirname(file), specifier.replace(/[?#].*$/, ''))
      const candidates = [
        ...EXTS.map(ext => base + ext),
        ...EXTS.filter(Boolean).map(ext => path.join(base, `index${ext}`)),
      ]
      if (candidates.some(pathExistsExact)) continue
      const caseOnly = candidates.some(pathExistsIgnoringCase)
      problems.push(
        `${path.relative(ROOT, file)}: "${specifier}" ${caseOnly ? 'has a case mismatch (works on macOS, fails on Linux)' : 'does not resolve to a file'}`,
      )
    }
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const problems = checkImportCase()
  if (problems.length) {
    console.error(`Import case check FAILED (${problems.length}):`)
    for (const problem of problems) console.error(`  - ${problem}`)
    process.exit(1)
  }
  console.log('Import case check PASSED')
}
