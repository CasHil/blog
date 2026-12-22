#!/usr/bin/env node
// Check the home page's figures in a browser. The race (race-figure.ts): every step ends on its
// measured times, inside the figure, and on four cores Rust finishes while C is still running.
// The merge gate: at phone and desktop width, with reduced
// motion (one still frame per mode), each mode shows the right gates in the right order, no label
// overlaps another or leaves the canvas, and no pill is cut off. The rules are in gate-figure.mjs.
//   node lint/figure-check.mjs <dist-dir>
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { gateProblems } from './gate-figure.mjs'
import { mazeProblems } from './maze-figure.ts'
import { raceProblems } from './race-figure.ts'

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

// One step of the race as the page shows it, next to what its button says it should show.
const readRace = (page) => page.locator('.race-fig').evaluate((fig) => {
  const { dataset } = fig.querySelector('[aria-pressed=true]')
  const edge = fig.getBoundingClientRect()
  const texts = [...fig.querySelectorAll('button, .race-name, .race-time, .race-result')]
  return {
    times: dataset.times,
    result: fig.querySelector('.race-result').textContent,
    lanes: [...fig.querySelectorAll('.race-lane')].map((l) => ({ time: l.querySelector('.race-time').textContent, expected: dataset[l.dataset.lane], done: l.dataset.done === 'true' })),
    cores: [...fig.querySelectorAll('[data-lane=rust] .race-core')].filter((c) => c.getBoundingClientRect().width > 0).length,
    expectedCores: Number(dataset.cores),
    outside: texts.filter((t) => { const r = t.getBoundingClientRect(); return r.left < edge.left - 0.5 || r.right > edge.right + 0.5 || t.scrollWidth > t.clientWidth + 1 }).map((t) => t.textContent),
  }
})

// One finished way through the maze: how many places are lit, and any text outside the figure.
const readMaze = (page) => page.locator('.maze-fig').evaluate((fig) => {
  const edge = fig.getBoundingClientRect()
  const nodes = [...fig.querySelectorAll('.maze-node')]
  return {
    mode: fig.dataset.mode,
    done: fig.dataset.done === 'true',
    lit: nodes.filter((n) => n.classList.contains('is-lit')).length,
    nodes: nodes.length,
    goalLit: fig.querySelector('.maze-goal').classList.contains('is-lit'),
    outside: [...fig.querySelectorAll('button, .maze-result, .maze-node')].filter((t) => { const r = t.getBoundingClientRect(); return r.left < edge.left - 0.5 || r.right > edge.right + 0.5 }).map((t) => t.textContent || t.getAttribute('class')),
  }
})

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
  const race = page.locator('.race-fig')
  if (!await race.count()) problems.push(`${width}px: no .race-fig on the home page`)
  else for (const button of await race.locator('[data-mode]').all()) {
    await button.click()
    problems.push(...raceProblems(`${width}px, ${await button.textContent()}`, await readRace(page)))
  }
  // The maze is only there once its post is (a preview with drafts, or after publishing).
  for (const button of await page.locator('.maze-fig button').all()) {
    await button.click()
    problems.push(...mazeProblems(`${width}px, ${await button.textContent()}`, await readMaze(page)))
  }
  await page.close()
}
// The race moves: on four cores Rust is done while C still runs. It only runs in view.
const moving = await browser.newPage({ viewport: { width: 390, height: 900 } })
await moving.goto(`http://127.0.0.1:${server.address().port}/`)
await moving.locator('.race-fig').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
await moving.click('.race-fig [data-mode=cores]')
await moving.waitForSelector('[data-lane=rust][data-done=true]', { timeout: 10_000 }).then(async () => {
  if (await moving.locator('[data-lane=c]').getAttribute('data-done') === 'true') problems.push('race: C was done before Rust on four cores')
}, () => problems.push('race: Rust never finished after a click on "Use 4 cores"'))
await browser.close()
server.close()

if (problems.length) {
  console.error(`Home page figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the merge gate is scripts/hero.js (layout() places the gates and labels), the race is scripts/race.ts and .race-fig in scripts/site.css.`)
  process.exit(1)
}
console.log('Home page figures: the race ends on its measured times, the merge gate has the right gates in both modes, no text sticks out or overlaps, at 360, 390 and 1366 px.')
