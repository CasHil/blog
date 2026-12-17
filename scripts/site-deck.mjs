#!/usr/bin/env node
// Build one deck for the public site (called by scripts/site.mjs, one process per deck).
//   node scripts/site-deck.mjs <entry.md> <outDir> <base>
// Same as `slidev build --router-mode hash`, but with all JavaScript in one bundle
// instead of a chunk per slide: that keeps the site far under the 20,000-file limit
// of Cloudflare Pages.
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const [entry, out, base] = process.argv.slice(2)
const dist = join(root, 'node_modules', '@slidev', 'cli', 'dist')
const { resolveOptions } = await import(pathToFileURL(join(dist, 'index.mjs')))
const buildFile = readdirSync(dist).find((n) => /^build-.*\.mjs$/.test(n))
const { build } = await import(pathToFileURL(join(dist, buildFile)))

const options = await resolveOptions({ entry, base, routerMode: 'hash' }, 'build')
await build(options, {
  base,
  logLevel: 'warn',
  build: { outDir: out, rollupOptions: { output: { manualChunks: (id) => (id.includes('/node_modules/') ? 'vendor' : 'deck') } } },
}, { entry, base, out })
