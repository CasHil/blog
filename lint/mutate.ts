#!/usr/bin/env node
// Mutation testing on the changed lines of the blog's and informatica's scripts: StrykerJS
// breaks each changed line in small ways (a flipped condition, a removed call) and the
// project's tests (node:test files in test/) must fail for every mutant. A survivor fails
// and names the line: write a test in test/ that catches it. CI runs it once a week
// (.github/workflows/mutation.yml), on the lines changed since the last run that passed.
//   node mutate.ts [--base <ref>]   default base: origin/main
// Only scripts/**/*.ts counts (not Vue components or the site's own browser code
// under scripts/vis or scripts/article). A truly equivalent mutant gets
// `// Stryker disable next-line <mutator>: <reason>`.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '..')
const TARGETS = ['.']
const SOURCE = /^scripts\/(?!vis\/|article\/)[^/]+\.ts$/
const base = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : 'origin/main'

function changedRanges(target: string) {
  const diff = spawnSync('git', ['diff', '--unified=0', `${base}...HEAD`, '--', target], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (diff.status !== 0) { console.error(diff.stderr); process.exit(2) }
  const ranges: string[] = []
  let file: string | null = null
  for (const line of diff.stdout.split('\n')) {
    const name = line.match(/^\+\+\+ b\/(.+)$/)?.[1]
    if (name !== undefined) { file = target === '.' ? name : name.slice(target.length + 1); continue }
    const hunk = line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/)
    if (!hunk || !file || !SOURCE.test(file)) continue
    const [start, count] = [Number(hunk[1]), Number(hunk[2] ?? 1)]
    if (count > 0) ranges.push(`${file}:${start}-${start + count - 1}`)
  }
  return ranges
}

function mutate(target: string, ranges: string[]) {
  const config = join(here, 'node_modules/.cache/stryker', target, 'stryker.config.json')
  mkdirSync(dirname(config), { recursive: true })
  writeFileSync(config, JSON.stringify({
    testRunner: 'command',
    commandRunner: { command: 'node --test "test/**/*.test.ts"' },
    mutate: ranges,
    ignorePatterns: ['/*', '!/scripts', '!/test', '!/package.json', '!/site.json',
      // The paths the scripts point at, so a test can see that they exist.
      '!/lint', '/lint/*', '!/lint/site-check.ts',
      '!/slidev-brand', '/slidev-brand/*', '!/slidev-brand/theme', '/slidev-brand/theme/*', '!/slidev-brand/theme/package.json', '!/slidev-brand/theme/layouts'],
    thresholds: { high: 100, low: 100, break: 100 },
    reporters: ['clear-text'],
    clearTextReporter: { reportTests: false, reportMutants: true, reportScoreTable: false },
    tempDirName: '.stryker-tmp',
    cleanTempDir: 'always',
    concurrency: 2,
  }))
  console.log(`${target}: mutating ${ranges.join(', ')}`)
  return spawnSync(join(here, 'node_modules/.bin/stryker'), ['run', config], { cwd: join(repo, target), stdio: 'inherit' }).status
}

let failed = false
for (const target of TARGETS) {
  const ranges = changedRanges(target)
  if (ranges.length && mutate(target, ranges) !== 0) failed = true
}
if (failed) {
  console.error('Mutation testing: a changed line has a mutant no test catches. FIX: add a node:test case in the project\'s test/ folder that fails for that mutant; never delete the line\'s test or lower the threshold.')
  process.exit(1)
}
console.log('Mutation testing: every mutant on the changed lines is caught (or there were no changed script lines).')
