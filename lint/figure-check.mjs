#!/usr/bin/env node
// Check the home page's merge gate figure in a browser: at phone and desktop width, with reduced
// motion (one still frame per mode), each mode shows the right gates in the right order, no label
// overlaps another or leaves the canvas, and no pill is cut off. The rules are in gate-figure.mjs.
//   node lint/figure-check.mjs <dist-dir>
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { gateProblems } from './gate-figure.mjs'

const dist = resolve(process.argv[2] ?? '')
if (!process.argv[2] || !existsSync(join(dist, 'index.html'))) { console.error('usage: node figure-check.mjs <dist-dir> (a built site)'); process.exit(2) }
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  let file = join(dist, decodeURIComponent(req.url.split(/[?#]/)[0]))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!file.startsWith(dist) || !existsSync(file)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const problems = []
for (const width of [360, 390, 1366]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort())
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.evaluate(() => document.fonts.ready)
  if (!await page.locator('.gate-fig').count()) problems.push(`${width}px: no .gate-fig on the home page`)
  else for (const mode of ['hand', 'checks']) {
    await page.click(`.gate-fig [data-mode=${mode}]`)
    const state = await page.locator('.gate-fig').evaluate((el) => ({ ...el.dataset }))
    problems.push(...gateProblems(mode, state).map((p) => `${width}px, ${p}`))
  }
  await page.close()
}
await browser.close()
server.close()

if (problems.length) {
  console.error(`Merge gate figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: scripts/hero.js; its layout() places the gates and labels.`)
  process.exit(1)
}
console.log('Merge gate figure: right gates in both modes, no overlapping or clipped labels, no cut-off pills, at 360, 390 and 1366 px.')
