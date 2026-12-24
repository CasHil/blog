#!/usr/bin/env node
// Check the home page's figures in a browser. The race (race-figure.ts): every step ends on its
// measured times, inside the figure, and on four cores Rust finishes while C is still running.
// The tea shop: each version shows its own results, and it plays by itself.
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
import { mazeProblems } from './maze-figure.ts'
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

// One finished way through the maze: how many places are lit, and any text outside the figure.
const readMaze = (page: Page) => page.locator('.maze-fig').evaluate((fig: HTMLElement) => {
  const edge = fig.getBoundingClientRect()
  const nodes = [...fig.querySelectorAll('.maze-node')]
  return {
    mode: fig.dataset.mode ?? '',
    done: fig.dataset.done === 'true',
    lit: nodes.filter((n) => n.classList.contains('is-lit')).length,
    nodes: nodes.length,
    goalLit: fig.querySelector('.maze-goal')?.classList.contains('is-lit') ?? false,
    outside: [...fig.querySelectorAll('button, .maze-result, .maze-node')].filter((t) => { const r = t.getBoundingClientRect(); return r.left < edge.left - 0.5 || r.right > edge.right + 0.5 }).map((t) => t.textContent || (t.getAttribute('class') ?? '')),
  }
})

// The tea shop figure after a click on each version, next to what its results should say.
async function payProblems(page: Page, where: string) {
  const out: string[] = []
  const fig = page.locator('.pay-fig')
  if (!await fig.count()) return [`${where}: no .pay-fig on the home page`]
  for (const mode of ['old', 'new']) {
    await fig.locator(`[data-mode=${mode}]`).click()
    out.push(...await fig.evaluate((el, mode) => {
      const edge = el.getBoundingClientRect().right + 0.5
      const wrong = [...el.querySelectorAll<HTMLElement>('[data-old]')].filter((t) => t.textContent !== t.dataset[mode])
      const wide = [...el.querySelectorAll<HTMLElement>('button, p')].filter((t) => t.getBoundingClientRect().right > edge || t.scrollWidth > t.clientWidth + 1)
      return [...wrong.map((t) => `"${t.textContent}" should be "${t.dataset[mode]}"`), ...wide.map((t) => `"${t.textContent}" sticks out`)]
    }, mode).then((found) => found.map((p) => `${where}, tea shop ${mode}: ${p}`)))
  }
  return out
}

async function orderProblems(page: Page, where: string) {
  const out: string[] = []
  const fig = page.locator('.order-fig')
  if (!await fig.count()) return out
  const turns = [['One ID higher', '1042', 'It works'], ['One ID lower', '1041', 'That’s somebody else’s order'], ['One ID lower', '1040', 'That’s somebody else’s order']]
  for (const [button, id, result] of turns) {
    await fig.getByRole('button', { name: button }).click()
    const seen = await fig.evaluate((el) => {
      const edge = el.getBoundingClientRect().right + 0.5
      const shown = [...el.querySelectorAll<HTMLElement>('button, p > span, .roll > [aria-hidden=false]')]
      return {
        id: el.querySelector('[role=img]')?.getAttribute('aria-label'),
        result: el.querySelector('.order-result [aria-hidden=false]')?.textContent,
        wide: shown.filter((t) => t.getBoundingClientRect().right > edge || t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).display !== 'inline').map((t) => t.textContent),
      }
    })
    if (seen.id !== id || seen.result !== result) out.push(`${where}, order page: "${button}" shows ${seen.id} "${seen.result}", not ${id} "${result}"`)
    out.push(...seen.wide.map((text) => `${where}, order page ${id}: "${text}" sticks out`))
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
  // The home page shows the three latest posts, so the merge gate is only there while its post is one of them.
  const gates = await page.locator('.gate-fig').count()
  if (!gates && await page.locator('.idea a[href*="brakes-were-the-accelerator"]').count()) problems.push(`${width}px: no .gate-fig on the home page`)
  if (gates) for (const mode of ['hand', 'checks'] satisfies Mode[]) {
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
  // The maze is only there once its post is (a preview with drafts, or after publishing).
  for (const button of await page.locator('.maze-fig button').all()) {
    await button.click()
    problems.push(...mazeProblems(`${width}px, ${await button.textContent()}`, await readMaze(page)))
  }
  problems.push(...await payProblems(page, `${width}px`))
  problems.push(...await orderProblems(page, `${width}px`))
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
// The tea shop figure starts on the old version, and turns to the new one by itself.
await moving.goto(`${origin}/`)
const shop = moving.locator('.pay-fig')
if (await shop.getAttribute('data-shown') !== 'old') problems.push('tea shop: it shows the new version before it plays')
await shop.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
await moving.waitForSelector('.pay-fig[data-shown=new]', { timeout: 10_000 }).catch(() => problems.push('tea shop: it never showed the new version'))
await moving.goto(`${origin}/`)
const orderPage = moving.locator('.order-fig')
if (await orderPage.count()) {
  if (await orderPage.getAttribute('data-at') !== '0') problems.push('order page: it shows the other order before it plays')
  await orderPage.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await moving.waitForSelector('.order-fig[data-at="1"]', { timeout: 10_000 }).catch(() => problems.push('order page: it never turned to the other order'))
}
await browser.close()
server.close()

if (problems.length) {
  console.error(`Home page figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the merge gate is scripts/hero.ts (layout() places the gates and labels), the race is scripts/race.ts and .race-fig in scripts/site.css, the tea shop is PAY in scripts/home.ts and scripts/versions.ts, the order page is ORDERS in scripts/home.ts and scripts/dial.ts, the latest post is .hero .idea in scripts/site.css (or shorten the hook in site.json).`)
  process.exit(1)
}
console.log('Home page figures: the race ends on its measured times, the merge gate has the right gates in both modes, no text sticks out or overlaps, at 360, 390 and 1366 px.')
