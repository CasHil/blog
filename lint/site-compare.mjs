#!/usr/bin/env node
// Before/after on staging: shoots every page of a build on its staging URL and the same
// page on the live site, and writes a report with only the pages that look different,
// live (before) next to staging (after). The blog's and informatica's deploy scripts run
// it after uploading to staging; production waits for --promote, after someone checked
// that every page on the list was meant to change.
//   node lint/site-compare.mjs <dist-dir> <staging-url> <live-url> [--out dir] [--skip /slides/]
// A page whose HTML and files are identical on both is skipped without a screenshot
// (same-page.mjs). A page that doesn't load or a screenshot that fails twice puts the page under "Not compared" in
// the report instead of stopping the run (retry.mjs).
// Pages are the .html files in <dist-dir>; --skip leaves out a path prefix (the decks,
// which site-check.mjs already checks slide by slide). Default --out: <dist-dir>/../changes.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import pixelmatch from 'pixelmatch'
import { retryOnce } from './retry.mjs'
import { pageExists, samePage } from './same-page.mjs'
import { PNG } from 'pngjs'

const VIEWPORT = { width: 1280, height: 900 }
const TABS = 4
const MIN_CHANGED = 0.0005

async function shoot(tab, url) {
  const response = await tab.goto(url, { waitUntil: 'load' })
  if (!pageExists(response?.status())) return null
  await tab.evaluate(() => document.fonts.ready)
  await tab.waitForTimeout(300)
  return PNG.sync.read(await tab.screenshot({ fullPage: true, animations: 'disabled' }))
}

function changedShare(before, after) {
  if (before.width !== after.width || before.height !== after.height) return 1
  const differing = pixelmatch(before.data, after.data, null, before.width, before.height, { threshold: 0.1 })
  return differing / (before.width * before.height)
}

async function comparePage(tab, path, built, live, out, cache) {
  if (await samePage({ path, built, live, cache })) return null
  let after, before
  try {
    after = await retryOnce(() => shoot(tab, built + path), `screenshot of ${path} on staging`)
    before = await retryOnce(() => shoot(tab, live + path), `screenshot of ${path} live`)
  } catch (e) {
    return { path, notCompared: `${e.name}: ${e.message.split('\n')[0]}` }
  }
  if (!after) return null
  if (before && changedShare(before, after) < MIN_CHANGED) return null
  const name = path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home'
  writeFileSync(join(out, `${name}-after.png`), PNG.sync.write(after))
  if (before) writeFileSync(join(out, `${name}-before.png`), PNG.sync.write(before))
  return { path, name, isNew: !before }
}

function reportHtml(live, changes) {
  const missed = changes.filter((c) => c.notCompared)
  const rows = changes.filter((c) => !c.notCompared).map(({ path, name, isNew }) => `<h2><a href="${live}${path}">${path}</a>${isNew ? ' (new page)' : ''}</h2>
<div class="pair">${isNew ? '<p>not on the live site</p>' : `<img src="${name}-before.png" alt="live">`}<img src="${name}-after.png" alt="build"></div>`)
  return `<!doctype html><meta charset="utf-8"><title>Changed pages</title>
<style>body{font:14px system-ui;margin:2rem}.pair{display:grid;grid-template-columns:1fr 1fr;gap:1rem;align-items:start}img{width:100%;border:1px solid #ccc}</style>
<h1>${rows.length} page(s) differ from ${live}</h1><p>Left: live now. Right: this build.</p>
${missed.length ? `<h2>Not compared (${missed.length}): open these yourself</h2><ul>${missed.map((c) => `<li><a href="${live}${c.path}">${c.path}</a>: ${c.notCompared}</li>`).join('')}</ul>\n` : ''}${rows.join('\n')}`
}

async function comparePages({ browser, pages, built, live, out }) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  const queue = [...pages]
  const total = queue.length
  const changes = []
  const cache = new Map()
  const worker = async () => {
    const tab = await browser.newPage({ viewport: VIEWPORT, reducedMotion: 'reduce' })
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      const change = await comparePage(tab, path, built, live, out, cache)
      if (change) changes.push(change)
    }
    await tab.close()
  }
  await Promise.all(Array.from({ length: TABS }, worker))
  changes.sort((a, b) => a.path.localeCompare(b.path))
  writeFileSync(join(out, 'index.html'), reportHtml(live, changes))
  return { total, changes }
}

function pagesIn(dist, skip) {
  return readdirSync(dist, { recursive: true })
    .filter((f) => f.endsWith('.html'))
    .map((f) => `/${relative(dist, join(dist, f)).replaceAll('\\', '/')}`.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''))
    .filter((p) => !skip || !p.startsWith(skip))
    .sort()
}

const [distArg, stagingArg, liveArg, ...rest] = process.argv.slice(2)
if (!liveArg) { console.error('usage: node site-compare.mjs <dist-dir> <staging-url> <live-url> [--out dir] [--skip /slides/]'); process.exit(2) }
const dist = resolve(distArg)
const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : null)
const out = resolve(option('--out') ?? join(dist, '..', 'changes'))
const [built, live] = [stagingArg, liveArg].map((u) => u.replace(/\/$/, ''))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const { total, changes } = await comparePages({ browser, pages: pagesIn(dist, option('--skip')), built, live, out })
await browser.close()
const missed = changes.filter((c) => c.notCompared)
const differ = changes.filter((c) => !c.notCompared)
console.log(`Before/after: ${differ.length} of ${total} pages on ${built} look different from ${live}.`)
for (const { path, isNew } of differ) console.log(`  ${path}${isNew ? ' (new page)' : ''}`)
if (missed.length) console.log(`Not compared (${missed.length}), the page or its screenshot failed twice; open these yourself:\n${missed.map((c) => `  ${c.path} (${c.notCompared})`).join('\n')}`)
if (changes.length) console.log(`Side by side: ${join(out, 'index.html')}`)
