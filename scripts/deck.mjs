#!/usr/bin/env node
// Start the Slidev dev server for one post's deck.
//   pnpm run dev brakes-were-the-accelerator
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './posts.mjs'

const [slug, ...rest] = process.argv.slice(2)
const entry = slug && join(root, 'posts', slug, 'slides.md')
if (!entry || !existsSync(entry)) {
  console.error('usage: pnpm run dev <post slug with a slides.md>')
  process.exit(1)
}
// Slidev's own JS entry, so this also works on Windows (node_modules/.bin/slidev is a shell script).
const bin = join(root, 'node_modules', '@slidev', 'cli', 'bin', 'slidev.mjs')
const r = spawnSync(process.execPath, [bin, entry, '--open', ...rest], { stdio: 'inherit', cwd: root })
process.exit(r.status ?? 1)
