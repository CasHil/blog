#!/usr/bin/env node
// Plays every figure of a built site click by click and fails on what a reader would see as a
// rough edge. Each figure (lint/vis-figures.ts: the ::: vis blocks of a post, and the deck
// visuals that are only on a slide) gets a page of its own with the post's styles, on a fake clock,
// so every frame is the same on every run.
//   node lint/vis-check.ts <dist-site-dir> [--only <Name>] [--frames <dir>]
// At every settled step:
// - text that sticks out of its pill or box, or out of the stage, or covers other text
// - the step lines in another place than at the other steps
// During every step change (each step line in order, then backwards), frame by frame:
// - a blip: an element that shows although it is hidden both at the step before and after the
//   change, or a line drawn with round caps that shows as a dot before it has any length. Going back
//   to an earlier line plays that step from the one before it, so anything of a later step is a blip
// Every figure gets its step lines here, so each step can be checked. A post figure is also opened
// the way a reader sees it: at its start before it scrolls into view, then playing once to the end,
// with step lines only where post.md gives a `buttons:` reason.
// Figures in a post are checked on a phone (390px, the 440px stage) and a desktop (1280px);
// deck-only ones at desktop, which is the deck's own 980px size.
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright-core'
import { listen } from './listen.ts'
import { shareOf } from './share.ts'
import { allFigures, type Figure } from './vis-figures.ts'
import { measure } from './vis-measure.ts'

declare global { var stepsSeen: number[] }

const args = process.argv.slice(2)
const flag = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : null)
const dist = resolve(args[0] ?? 'dist/site')
const only = flag('--only')
const framesDir = flag('--frames')
const root = resolve(import.meta.dirname, '..')
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
const FRAME = 1000 / 60
const SETTLE = 1600

const built = allFigures(root).filter((f) => existsSync(join(dist, 'posts', f.slug, 'index.html')) && (!only || f.name === only))
const figures = shareOf(built, flag('--part') ?? '1/1')
if (!figures.length) { console.error(`vis-check: no figures found in ${dist}. Build the site first: pnpm run site --no-decks`); process.exit(2) }

const attr = (v: unknown) => JSON.stringify(v).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
function figurePage(f: Figure, asRead: boolean) {
  const post = readFileSync(join(dist, 'posts', f.slug, 'index.html'), 'utf8')
  const labels = ['', ...(f.labels.length ? f.labels : Array.from({ length: f.steps }, (_, i) => `Step ${i + 1}`))]
  const fig = `<figure class="vis" data-vis="${f.slug}/${f.name}" data-steps="${f.steps}"${asRead && !f.buttons ? '' : ' data-buttons'} data-props="${attr(f.props)}" data-labels="${attr(labels)}"><div class="vis-mount"></div><figcaption>${f.name}</figcaption></figure>`
  return post.replace(/<article class="post">[\s\S]*<\/article>/, `<article class="post" style="padding-top: 2000px">${fig}</article>`)
}

const server = createServer((req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split(/[?#]/)[0])
  const fig = path.match(/^\/__vis\/(\d+)\/(read\/)?$/)
  if (fig) { res.writeHead(200, { 'content-type': 'text/html' }).end(figurePage(figures[Number(fig[1])], Boolean(fig[2]))); return }
  const file = [join(dist, path), join(dist, path, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
  if (!file) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const origin = await listen(server)

type State = ReturnType<typeof measure>
// The figure being checked: its problems so far, and where its step lines were at the first step.
interface Context {
  where: string, problems: Set<string>, tag: string, change?: string
  controls: State['controls'] | null, controlsStep: number | null
}

async function shot(tab: Page, name: string) {
  if (!framesDir) return
  mkdirSync(framesDir, { recursive: true })
  await tab.locator('.vis-wrap').screenshot({ path: join(framesDir, `${name}.png`) })
}

const note = (seen: Map<string, [first: number, last: number]>, what: string, i: number) => seen.set(what, [seen.get(what)?.[0] ?? i, i])

// One step change: click, then sample every frame until it settles. Returns the settled state.
async function change(tab: Page, button: string, before: State, ctx: Context) {
  const frames: State[] = []
  await tab.click(button)
  for (let t = 0; t < SETTLE; t += FRAME) {
    await tab.clock.runFor(FRAME)
    frames.push(await tab.evaluate(measure))
    await shot(tab, `${ctx.tag}-${String(frames.length).padStart(3, '0')}`)
  }
  await tab.clock.runFor(400)
  const after = await tab.evaluate(measure)
  const seen = new Map<string, [number, number]>()
  frames.forEach((frame, i) => {
    for (const [k, e] of frame.elements.entries()) {
      if (!e.visible) continue
      if (!before.elements[k]?.visible && !after.elements[k]?.visible) note(seen, `"${e.desc}" shows although it is hidden before and after`, i)
      if (e.dot) note(seen, `"${e.desc}" shows as a dot (a round line cap before the line has length)`, i)
    }
  })
  for (const [what, [a, b]] of seen) ctx.problems.add(`${ctx.where}: blip on ${ctx.change}: ${what}, frames ${a + 1} to ${b + 1}`)
  return after
}

function settledProblems(state: State, ctx: Context) {
  for (const p of state.problems) ctx.problems.add(`${ctx.where} at step ${state.step}: ${p}`)
  if (ctx.controls && JSON.stringify(state.controls) !== JSON.stringify(ctx.controls)) ctx.problems.add(`${ctx.where}: the step lines move between steps (${JSON.stringify(ctx.controls)} at step ${ctx.controlsStep}, ${JSON.stringify(state.controls)} at step ${state.step})`)
  ctx.controls ??= state.controls
  ctx.controlsStep ??= state.step
}

async function checkFigure(browser: Browser, f: Figure, i: number, width: number) {
  const where = `${f.slug}/${f.name}${f.where === 'deck' ? ' (deck only)' : ''} at ${width}px`
  const tab = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 })
  await tab.clock.install()
  await tab.goto(`${origin}/__vis/${i}/`, { waitUntil: 'load' })
  await tab.clock.runFor(1000)
  await tab.waitForSelector(f.steps ? '.vis-stage [data-motion]' : '.vis-stage > *', { timeout: 10000 })
  await tab.evaluate(() => document.fonts.ready)
  // Scrolled into view it still is at step 0: the fake clock holds it there until a click.
  await scrollTo(tab)
  const ctx: Context = { where, problems: new Set(), controls: null, controlsStep: null, tag: '' }
  let state = await tab.evaluate(measure)
  settledProblems(state, ctx)
  const tag = `${f.name}-${width}`
  await checkSteps(tab, f, state, { ...ctx, tag })
  await tab.close()
  return [...ctx.problems]
}

// Scrolls to the figure like a reader. The browser reports it in view on its own time, not on the
// fake clock, so this waits for a report of its own, which comes after the figure's.
async function scrollTo(tab: Page) {
  await tab.locator('.vis-outer').evaluate((el) => new Promise<void>((done) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    new IntersectionObserver(([entry]) => entry.isIntersecting && done()).observe(el)
  }))
}

// A figure as a reader sees it: below the window it waits at its start, so nobody sees it finished
// before it plays. In view it plays every step and stays finished.
async function checkPlays(browser: Browser, f: Figure, i: number) {
  if (f.where !== 'post' || !f.steps) return []
  const tab = await browser.newPage({ viewport: { width: 390, height: 900 } })
  await tab.clock.install()
  // Every step the figure sets, however short it shows
  await tab.addInitScript(() => {
    globalThis.stepsSeen = []
    new MutationObserver((changes) => {
      for (const { target } of changes) if (target instanceof Element) globalThis.stepsSeen.push(Number(target.getAttribute('data-step')))
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-step'] })
  })
  await tab.goto(`${origin}/__vis/${i}/read/`, { waitUntil: 'load' })
  const waits = await tab.waitForSelector('.vis-wrap[data-step="0"]', { timeout: 5000 }).catch(() => null)
  await scrollTo(tab)
  await tab.clock.runFor(1500 + f.steps * 3000)
  const seen = await tab.evaluate(() => globalThis.stepsSeen)
  const buttons = await tab.locator('.vis-btn').count()
  await tab.close()
  const problems = buttons && !f.buttons ? [`${f.slug}/${f.name}: shows ${buttons} buttons, but post.md gives no buttons: reason`] : []
  if (!waits) problems.push(`${f.slug}/${f.name}: shows its last step while it is still below the window, so it starts over in front of the reader`)
  const wanted = Array.from({ length: f.steps + 1 }, (_, n) => n).join()
  if (!seen.join().endsWith(wanted)) problems.push(`${f.slug}/${f.name}: plays steps ${seen.join()} by itself, expected it to end with ${wanted}`)
  return problems
}

// Every step line in order, then the earlier ones from the end back to the first.
async function checkSteps(tab: Page, f: Figure, start: State, ctx: Context) {
  const { tag } = ctx
  const settled = [start]
  const play = async (s: number, what: string) => {
    Object.assign(ctx, { change: `${what} step ${s}`, tag: `${tag}-${what}${s}` })
    settled[s] = await change(tab, `.vis-steps li:nth-child(${s}) .vis-btn`, settled[s - 1], ctx)
    settledProblems(settled[s], ctx)
    if (settled[s].step !== s) ctx.problems.add(`${ctx.where}: step line ${s} ends on step ${settled[s].step}`)
  }
  for (let s = 1; s <= f.steps; s++) await play(s, 'play')
  for (let s = f.steps - 1; s > 0; s--) await play(s, 'replay')
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
// Four at a time: every figure has its own page on its own fake clock, so they can't slow each
// other into a different frame. Problems are listed in the figures' order.
const work = figures.flatMap((f, i) => (f.where === 'post' ? [390, 1280] : [1280]).map((width) => ({ f, i, width })))
const found: string[][] = work.map(() => [])
const queue = [...work.entries()]
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [n, { f, i, width }] = next
    found[n] = await checkFigure(browser, f, i, width)
    if (width === 390) found[n].push(...await checkPlays(browser, f, i))
  }
}))
const problems = found.flat()
await browser.close()
server.close()

if (problems.length) {
  console.error(`Figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: give the text room (a wider pill, a shorter label or a .vis-narrow rule), move a bare label off its line, route lines so they never cross, keep the step lines in one place, and show an element only when it has something to show.`)
  process.exit(1)
}
console.log(`Figure check: ${figures.length} of ${built.length} figures played step by step, no clipped or overlapping text, no moving step lines, no blips.`)
