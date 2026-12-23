#!/usr/bin/env node
// Check the home page's figures in a browser. The race (race-figure.ts): every step ends on its
// measured times, inside the figure, and on four cores Rust finishes while C is still running.
// The two takes: each side shows its own marks and verdicts, and it plays by itself.
// The merge gate: at phone and desktop width, with reduced
// motion (one still frame per mode), each mode shows the right gates in the right order, no label
// overlaps another or leaves the canvas, and no pill is cut off. The rules are in gate-figure.ts.
// The latest post in the band: its title is on the first screen of a phone and a laptop.
//   node lint/figure-check.ts <dist-dir>
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { gateProblems, type Mode } from './gate-figure.ts'
import { listen } from './listen.ts'
import { raceProblems } from './race-figure.ts'

const dist = resolve(process.argv[2] ?? '')
if (!process.argv[2] || !existsSync(join(dist, 'index.html'))) { console.error('usage: node figure-check.ts <dist-dir> (a built site)'); process.exit(2) }
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  let file = join(dist, decodeURIComponent((req.url ?? '/').split(/[?#]/)[0]))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!file.startsWith(dist) || !existsSync(file)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const origin = await listen(server)

// One step of the race as the page shows it, next to what its button says it should show.
const readRace = (page: Page) => page.locator('.race-fig').evaluate((fig) => {
  const dataset = fig.querySelector<HTMLElement>('[aria-pressed=true]')?.dataset ?? {}
  const text = (el: Element, selector: string) => el.querySelector(selector)?.textContent ?? ''
  const edge = fig.getBoundingClientRect()
  const texts = [...fig.querySelectorAll('button, .race-name, .race-time, .race-result')]
  return {
    times: dataset.times ?? '',
    result: text(fig, '.race-result'),
    lanes: [...fig.querySelectorAll<HTMLElement>('.race-lane')].map((l) => ({ time: text(l, '.race-time'), expected: dataset[l.dataset.lane ?? ''] ?? '', done: l.dataset.done === 'true' })),
    cores: [...fig.querySelectorAll('[data-lane=rust] .race-core')].filter((c) => c.getBoundingClientRect().width > 0).length,
    expectedCores: Number(dataset.cores),
    outside: texts.filter((t) => { const r = t.getBoundingClientRect(); return r.left < edge.left - 0.5 || r.right > edge.right + 0.5 || t.scrollWidth > t.clientWidth + 1 }).map((t) => t.textContent),
  }
})

// The two takes figure after a click on each side, next to what its marks and verdicts should say.
async function takesProblems(page: Page, where: string) {
  const out: string[] = []
  const fig = page.locator('.takes-fig')
  if (!await fig.count()) return [`${where}: no .takes-fig on the home page`]
  for (const mode of ['new', 'both']) {
    await fig.locator(`[data-mode=${mode}]`).click()
    out.push(...await fig.evaluate((el, mode) => {
      const edge = el.getBoundingClientRect().right + 0.5
      const wrong = [...el.querySelectorAll<HTMLElement>('[data-new]')].filter((t) => t.textContent !== t.dataset[mode])
      const wide = [...el.querySelectorAll<HTMLElement>('button, p')].filter((t) => t.getBoundingClientRect().right > edge || t.scrollWidth > t.clientWidth + 1)
      return [...wrong.map((t) => `"${t.textContent}" should be "${t.dataset[mode]}"`), ...wide.map((t) => `"${t.textContent}" sticks out`)]
    }, mode).then((found) => found.map((p) => `${where}, takes ${mode}: ${p}`)))
  }
  return out
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const problems: string[] = []
for (const width of [360, 390, 1366]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort())
  await page.goto(`${origin}/`)
  await page.evaluate(() => document.fonts.ready)
  if (!await page.locator('.gate-fig').count()) problems.push(`${width}px: no .gate-fig on the home page`)
  else for (const mode of ['hand', 'checks'] satisfies Mode[]) {
    await page.click(`.gate-fig [data-mode=${mode}]`)
    const state = await page.locator('.gate-fig').evaluate((el: HTMLElement) => ({ ...el.dataset }))
    problems.push(...gateProblems(mode, state).map((p) => `${width}px, ${p}`))
  }
  const race = page.locator('.race-fig')
  if (!await race.count()) problems.push(`${width}px: no .race-fig on the home page`)
  else for (const button of await race.locator('[data-mode]').all()) {
    await button.click()
    problems.push(...raceProblems(`${width}px, ${await button.textContent()}`, await readRace(page)))
  }
  problems.push(...await takesProblems(page, `${width}px`))
  await page.close()
}
// The latest post is there before any scrolling, on a phone in Safari and on a laptop.
for (const viewport of [{ width: 390, height: 664 }, { width: 1366, height: 650 }]) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
  await page.goto(`${origin}/`)
  await page.evaluate(() => document.fonts.ready)
  const bottom = await page.locator('.hero .idea h2 a').evaluateAll(([title]) => title?.getBoundingClientRect().bottom ?? Infinity)
  if (bottom > viewport.height) problems.push(`${viewport.width}x${viewport.height}: the latest post's title is not on the first screen (it ends at ${bottom}px)`)
  await page.close()
}
// The race moves: on four cores Rust is done while C still runs. It only runs in view.
const moving = await browser.newPage({ viewport: { width: 390, height: 900 } })
await moving.goto(`${origin}/`)
await moving.locator('.race-fig').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
await moving.click('.race-fig [data-mode=cores]')
await moving.waitForSelector('[data-lane=rust][data-done=true]', { timeout: 10_000 }).then(async () => {
  if (await moving.locator('[data-lane=c]').getAttribute('data-done') === 'true') problems.push('race: C was done before Rust on four cores')
}, () => problems.push('race: Rust never finished after a click on "Use 4 cores"'))
// The two takes figure starts on the new version only, and turns to both by itself.
await moving.goto(`${origin}/`)
const takes = moving.locator('.takes-fig')
if (await takes.getAttribute('data-shown') !== 'new') problems.push('takes: it shows the old version before it plays')
await takes.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
await moving.waitForSelector('.takes-fig[data-shown=both]', { timeout: 10_000 }).catch(() => problems.push('takes: it never showed the old version'))
await browser.close()
server.close()

if (problems.length) {
  console.error(`Home page figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the merge gate is scripts/hero.ts (layout() places the gates and labels), the race is scripts/race.ts and .race-fig in scripts/site.css, the two takes are TAKES in scripts/home.ts and scripts/takes.ts, the latest post is .hero .idea in scripts/site.css (or shorten the hook in site.json).`)
  process.exit(1)
}
console.log('Home page figures: the race ends on its measured times, the merge gate has the right gates in both modes, no text sticks out or overlaps, at 360, 390 and 1366 px.')
