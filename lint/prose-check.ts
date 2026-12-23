#!/usr/bin/env node
// Check the typography and voice of a built site, every page but the decks:
//   node lint/prose-check.ts <dist-dir>
// The rules are in scripts/prose.ts (tested in test/prose.test.ts): curly quotes, a citation
// attached to the word before it, a pull quote's speaker in a <cite>, no semicolons, no filler
// words outside a quote, names spelled one way.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { pageProblems } from '../scripts/prose.ts'

const dist = resolve(process.argv[2] ?? '')
if (!process.argv[2] || !existsSync(dist)) { console.error('usage: node lint/prose-check.ts <dist-dir>'); process.exit(2) }

const pages = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n)
  if (statSync(p).isDirectory()) return p === join(dist, 'slides') ? [] : pages(p)
  return n.endsWith('.html') ? [p] : []
})

const all = pages(dist)
const problems = all.flatMap((p) => pageProblems(readFileSync(p, 'utf8')).map((m) => `${relative(dist, p).split(sep).join('/')}: ${m}`))
if (problems.length) {
  console.error(`Typography and voice check failed (${problems.length}):\n  ${problems.join('\n  ')}\nFIX: change the text in the post, site.json or the template; quote other people word for word inside “ ” or a <cite>.`)
  process.exit(1)
}
console.log(`Typography and voice: ${all.length} pages, curly quotes, attached citations, no semicolons or filler words.`)
