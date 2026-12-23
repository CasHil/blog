#!/usr/bin/env node
// Lint ratchet for the code in tooling/projects: Oxlint (correctness, suspicious,
// complexity caps) and jscpd (copy-paste), counted per file and rule against
// baseline.json. A file may never gain findings; when it loses some, lower the baseline.
//   pnpm run ratchet             check
//   pnpm run ratchet -- --update write baseline.json (only ever to lower it)
//   pnpm run ratchet -- --base <ref>  also fail when baseline.json is higher than at <ref> (CI)
// Same idea as cashil.dev's scripts/lint-ratchet.ts.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

interface Diagnostic { filename: string, code: string, message: string, help?: string, labels?: { span?: { line?: number } }[] }
interface Copy { name: string, start: number }
interface Report { duplicates: { firstFile: Copy, secondFile: Copy, lines: number }[] }
interface Finding { file: string, code: string, line?: number, message: string, help?: string }
type Counts = Record<string, number>

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '..')
const TARGETS = ['.']
const BASELINE = join(here, 'baseline.json')
const update = process.argv.includes('--update')
const baseRef = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : null
const bin = (name: string) => join(here, 'node_modules/.bin', name)

function lint(config: string = join(here, '.oxlintrc.json')): Finding[] {
  const run = spawnSync(bin('oxlint'), ['-c', config, '-f', 'json', '--ignore-pattern', 'lint/**', '--ignore-pattern', 'slidev-brand/**', ...TARGETS], {
    cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  })
  if (!run.stdout) { console.error(run.stderr || 'oxlint printed nothing'); process.exit(2) }
  const { diagnostics }: { diagnostics: Diagnostic[] } = JSON.parse(run.stdout)
  return diagnostics.map((d) => ({
    file: d.filename, code: d.code, line: d.labels?.[0]?.span?.line, message: d.message, help: d.help,
  }))
}

function duplicates(target: string): Finding[] {
  const report = join(here, 'node_modules/.cache/jscpd', target, 'jscpd-report.json')
  const run = spawnSync(bin('jscpd'), ['--config', join(here, '.jscpd.json'), '--output', dirname(report), '.'], {
    cwd: join(repo, target), encoding: 'utf8',
  })
  if (run.status !== 0 || !existsSync(report)) { console.error(run.stderr || 'jscpd wrote no report'); process.exit(2) }
  const help = 'A copy drifts from its original and the next fix lands in only one of them: extract the shared part and call it from both places.'
  const path = (name: string) => join(target, name)
  const { duplicates: copies }: Report = JSON.parse(readFileSync(report, 'utf8'))
  return copies.flatMap(({ firstFile: a, secondFile: b, lines }) =>
    [[a, b], [b, a]].map(([x, y]) => ({
      file: path(x.name), code: 'jscpd(duplicate)', line: x.start,
      message: `${lines} lines duplicated in ${path(y.name)}:${y.start}`, help,
    })))
}

const ruleOf = (key: string) => key.slice(key.lastIndexOf(' ') + 1)

function rulesEnforcedAt(ref: string) {
  const { stdout } = spawnSync('git', ['show', `${ref}:lint/.oxlintrc.json`], { cwd: repo, encoding: 'utf8' })
  const config = join(here, 'node_modules/.cache/oxlintrc.base.json')
  mkdirSync(dirname(config), { recursive: true })
  writeFileSync(config, stdout)
  return new Set([...lint(config).map((f) => f.code), 'jscpd(duplicate)'])
}

const findings = [...lint(), ...TARGETS.flatMap(duplicates)]
const counts: Counts = {}
for (const f of findings) counts[`${f.file} ${f.code}`] = (counts[`${f.file} ${f.code}`] ?? 0) + 1
const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)))

if (update) {
  writeFileSync(BASELINE, `${JSON.stringify(sorted, null, 2)}\n`)
  console.log(`Wrote lint/baseline.json: ${findings.length} known findings.`)
  process.exit(0)
}

const baseline: Counts = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}

if (baseRef) {
  const old = spawnSync('git', ['show', `${baseRef}:lint/baseline.json`], { cwd: repo, encoding: 'utf8' })
  // Before the split this site lived at tooling/projects/blog/ in CasHil/home, next to
  // other sites in one baseline. Keep this site's keys, without the prefix.
  const HOME_PREFIX = 'tooling/projects/blog/'
  const rekey = (counts: Counts): Counts => Object.fromEntries(Object.entries(counts)
    .filter(([k]) => !k.startsWith('tooling/') || k.startsWith(HOME_PREFIX))
    .map(([k, v]) => [k.startsWith(HOME_PREFIX) ? k.slice(HOME_PREFIX.length) : k, v]))
  // A renamed file keeps the findings it had under its old name.
  const renames = spawnSync('git', ['diff', '--name-status', '--diff-filter=R', '-M', baseRef], { cwd: repo, encoding: 'utf8' })
  const newName = new Map(renames.stdout.split('\n').map((l) => l.split('\t')).map(([, from, to]) => [from, to]))
  const renamed = (counts: Counts): Counts => Object.fromEntries(Object.entries(counts).map(([k, v]) => {
    const [file, code] = k.split(' ')
    return [`${newName.get(file) ?? file} ${code}`, v]
  }))
  const before = old.status === 0 ? renamed(rekey(JSON.parse(old.stdout))) : {}
  const raised = Object.keys(baseline).filter((k) => baseline[k] > (before[k] ?? 0))
  const enforced = raised.length ? rulesEnforcedAt(baseRef) : new Set<string>()
  const refused = raised.filter((k) => enforced.has(ruleOf(k)))
  if (old.status === 0 && refused.length) {
    console.error('Lint ratchet: baseline.json went up. It may only go down: fix the findings instead.\n')
    for (const k of refused) console.error(`${k}  ${before[k] ?? 0} -> ${baseline[k]}`)
    process.exit(1)
  }
}
const keys = new Set([...Object.keys(baseline), ...Object.keys(sorted)])
const grew = [...keys].filter((k) => (sorted[k] ?? 0) > (baseline[k] ?? 0))
const shrank = [...keys].filter((k) => (sorted[k] ?? 0) < (baseline[k] ?? 0))

if (grew.length) {
  console.error('Lint ratchet: this change adds findings. Fix them; never raise the baseline to make them pass.\n')
  for (const key of grew) {
    console.error(`${key}  ${baseline[key] ?? 0} -> ${sorted[key]}`)
    for (const f of findings.filter((x) => `${x.file} ${x.code}` === key)) {
      console.error(`  line ${f.line ?? '?'}: ${f.message}${f.help ? `\n    ${f.help}` : ''}`)
    }
  }
  process.exit(1)
}
if (shrank.length) {
  console.error('Lint ratchet: findings went down. Lock that in with `pnpm run ratchet -- --update` in tooling/lint and commit baseline.json.\n')
  for (const key of shrank) console.error(`${key}  ${baseline[key]} -> ${sorted[key] ?? 0}`)
  process.exit(1)
}
console.log(`Lint ratchet: no new findings (${findings.length} known, tracked in lint/baseline.json).`)
