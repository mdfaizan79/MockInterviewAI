import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const matrixDir = path.join(here, 'matrix')
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const key = r => `${r.page}|${r.device}|${r.theme}`

const map = new Map()
for (let i = 0; i < 4; i += 1) {
  for (const r of readJson(path.join(matrixDir, `shard-${i}.json`))) map.set(key(r), { ...r, pass: !r.issues.length })
}
const applyOverrides = dir => {
  const file = path.join(matrixDir, dir, 'shard-0.json')
  if (!fs.existsSync(file)) return
  for (const r of readJson(file)) map.set(key(r), { ...r, pass: !r.issues.length, rerun: dir })
}
const miscDir = path.join(matrixDir, 'rerun-misc')
if (fs.existsSync(miscDir)) {
  for (const name of fs.readdirSync(miscDir).sort()) applyOverrides(path.join('rerun-misc', name))
}
applyOverrides('rerun-test')
applyOverrides('rerun-project')

const rows = [...map.values()]
const failed = rows.filter(r => r.issues.length)
const byGroup = {}
for (const r of rows) {
  byGroup[r.group] ||= { total: 0, passed: 0 }
  byGroup[r.group].total += 1
  if (!r.issues.length) byGroup[r.group].passed += 1
}
const pages = [...new Set(rows.map(r => r.page))]
const devices = [...new Set(rows.map(r => r.device))]
const missingScreens = rows.filter(r => !r.screenshot || !fs.existsSync(path.join(here, '..', '..', r.screenshot)))
const summary = {
  generatedAt: new Date().toISOString(),
  total: rows.length,
  passed: rows.length - failed.length,
  failed: failed.length,
  pages: pages.length,
  devices: devices.length,
  themes: 2,
  byGroup,
  missingScreenshots: missingScreens.length,
  failures: failed.map(r => ({ page: r.page, device: r.device, theme: r.theme, issues: r.issues, metrics: r.metrics })),
}
fs.writeFileSync(path.join(matrixDir, 'matrix-final.json'), JSON.stringify({ summary, results: rows }, null, 2))
console.log(JSON.stringify(summary, null, 2))
