#!/usr/bin/env node
// Plays every figure of a built site click by click and fails on what a reader would see as a
// rough edge. Each figure (lint/vis-figures.mjs: the ::: vis blocks of a post, and the deck
// visuals that are only on a slide) gets a page of its own with the post's styles, on a fake clock,
// so every frame is the same on every run.
//   node lint/vis-check.mjs <dist-site-dir> [--only <Name>] [--frames <dir>]
// At every settled step:
// - text that sticks out of its pill or box, or out of the stage, or covers other text
// - the Back and Next buttons in another place than at the other steps
// During every step change (Back, Next, and Next on the last step), frame by frame:
// - a blip: an element that shows although it is hidden both before and after the change, or a
//   line drawn with round caps that shows as a dot before it has any length
// - Next on the last step must go straight back to step 0, without playing the steps backwards
// Figures in a post are checked on a phone (390px, the 440px stage) and a desktop (1280px);
// deck-only ones at desktop, which is the deck's own 980px size.
import { createServer } from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { allFigures } from './vis-figures.mjs'
import { measure } from './vis-measure.mjs'

const args = process.argv.slice(2)
const flag = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null)
const dist = resolve(args[0] ?? 'dist/site')
const only = flag('--only')
const framesDir = flag('--frames')
const root = resolve(import.meta.dirname, '..')
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
const FRAME = 1000 / 60
const SETTLE = 1600

const figures = allFigures(root).filter((f) => existsSync(join(dist, 'posts', f.slug, 'index.html')) && (!only || f.name === only))
if (!figures.length) { console.error(`vis-check: no figures found in ${dist}. Build the site first: pnpm run site --no-decks`); process.exit(2) }

const attr = (v) => JSON.stringify(v).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
function figurePage(f) {
  const post = readFileSync(join(dist, 'posts', f.slug, 'index.html'), 'utf8')
  const labels = ['', ...(f.labels.length ? f.labels : Array.from({ length: f.steps }, (_, i) => `Step ${i + 1}`))]
  const fig = `<figure class="vis" data-vis="${f.slug}/${f.name}" data-steps="${f.steps}" data-props="${attr(f.props)}" data-labels="${attr(labels)}"><div class="vis-mount"></div><figcaption>${f.name}</figcaption></figure>`
  return post.replace(/<article class="post">[\s\S]*<\/article>/, `<article class="post">${fig}</article>`)
}

const server = createServer((req, res) => {
  const path = decodeURIComponent(req.url.split(/[?#]/)[0])
  const fig = path.match(/^\/__vis\/(\d+)\/$/)
  if (fig) { res.writeHead(200, { 'content-type': 'text/html' }).end(figurePage(figures[Number(fig[1])])); return }
  const file = [join(dist, path), join(dist, path, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
  if (!file) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

const sameVisible = (a, b) => a.length === b.length && a.every((e, i) => e.visible === b[i].visible && Math.abs(e.opacity - b[i].opacity) < 0.02 && Math.abs(e.x - b[i].x) < 0.5 && Math.abs(e.y - b[i].y) < 0.5)

async function shot(tab, name) {
  if (!framesDir) return
  mkdirSync(framesDir, { recursive: true })
  await tab.locator('.vis-wrap').screenshot({ path: join(framesDir, `${name}.png`) })
}

const note = (seen, what, i) => seen.set(what, [seen.get(what)?.[0] ?? i, i])

// One step change: click, then sample every frame until it settles. Returns the settled state.
async function change(tab, button, before, ctx) {
  const frames = []
  await tab.click(button)
  for (let t = 0; t < SETTLE; t += FRAME) {
    await tab.clock.runFor(FRAME)
    frames.push(await tab.evaluate(measure))
    await shot(tab, `${ctx.tag}-${String(frames.length).padStart(3, '0')}`)
  }
  await tab.clock.runFor(400)
  const after = await tab.evaluate(measure)
  const seen = new Map()
  frames.forEach((frame, i) => {
    for (const [k, e] of frame.elements.entries()) {
      if (!e.visible) continue
      if (!before.elements[k]?.visible && !after.elements[k]?.visible) note(seen, `"${e.desc}" shows although it is hidden before and after`, i)
      if (e.dot) note(seen, `"${e.desc}" shows as a dot (a round line cap before the line has length)`, i)
    }
  })
  for (const [what, [a, b]] of seen) ctx.problems.add(`${ctx.where}: blip on ${ctx.change}: ${what}, frames ${a + 1} to ${b + 1}`)
  return { after, frames }
}

function settledProblems(state, ctx) {
  for (const p of state.problems) ctx.problems.add(`${ctx.where} at step ${state.step}: ${p}`)
  if (ctx.controls && JSON.stringify(state.controls) !== JSON.stringify(ctx.controls)) ctx.problems.add(`${ctx.where}: the Back and Next buttons move between steps (${JSON.stringify(ctx.controls)} at step ${ctx.controlsStep}, ${JSON.stringify(state.controls)} at step ${state.step})`)
  ctx.controls ??= state.controls
  ctx.controlsStep ??= state.step
}

async function checkFigure(browser, f, i, width) {
  const where = `${f.slug}/${f.name}${f.where === 'deck' ? ' (deck only)' : ''} at ${width}px`
  const tab = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 })
  await tab.clock.install()
  await tab.goto(`${origin}/__vis/${i}/`, { waitUntil: 'load' })
  await tab.clock.runFor(1000)
  await tab.waitForSelector('.vis-stage [data-motion]', { timeout: 10000 })
  await tab.evaluate(() => document.fonts.ready)
  await tab.clock.runFor(SETTLE)
  const ctx = { where, problems: new Set(), controls: null, controlsStep: null, tag: '' }
  let state = await tab.evaluate(measure)
  settledProblems(state, ctx)
  const tag = `${f.name}-${width}`
  if (f.steps === 1) await checkReplay(tab, state, { ...ctx, tag })
  else await checkSteps(tab, f, state, { ...ctx, tag })
  await tab.close()
  return [...ctx.problems]
}

// A figure with one step: no Back, no counter and no step line (nothing to step through, and the
// caption already says it), only a Replay button that plays the one step again and ends on it.
async function checkReplay(tab, state, ctx) {
  if (state.dead.length) ctx.problems.add(`${ctx.where}: a one-step figure shows controls that do nothing (${state.dead.join(', ')}); it gets only Replay`)
  Object.assign(ctx, { change: 'Replay', tag: `${ctx.tag}-replay` })
  const { after, frames } = await change(tab, 'button.vis-btn.fill', state, ctx)
  settledProblems(after, ctx)
  if (after.step !== 1) ctx.problems.add(`${ctx.where}: Replay ends on step ${after.step}, not on the figure's one step`)
  if (frames.every((fr) => sameVisible(fr.elements, after.elements))) ctx.problems.add(`${ctx.where}: Replay doesn't play anything`)
}

async function checkSteps(tab, f, state, ctx) {
  const { tag, where } = ctx
  for (let s = f.steps; s > 0; s--) {
    Object.assign(ctx, { change: `Back to step ${s - 1}`, tag: `${tag}-back${s - 1}` })
    state = (await change(tab, 'button.vis-btn:not(.fill)', state, ctx)).after
    settledProblems(state, ctx)
  }
  for (let s = 0; s < f.steps; s++) {
    Object.assign(ctx, { change: `Next to step ${s + 1}`, tag: `${tag}-next${s + 1}` })
    state = (await change(tab, 'button.vis-btn.fill', state, ctx)).after
    settledProblems(state, ctx)
  }
  if (f.steps > 0) {
    const atEnd = state
    Object.assign(ctx, { change: 'Next on the last step', tag: `${tag}-restart` })
    const { after, frames } = await change(tab, 'button.vis-btn.fill', atEnd, ctx)
    settledProblems(after, ctx)
    if (after.step !== 0) ctx.problems.add(`${where}: Next on the last step ends on step ${after.step}, not step 0`)
    else if (!sameVisible(frames[0].elements, after.elements)) ctx.problems.add(`${where}: Next on the last step plays the figure backwards before it starts again; it should show step 0 at once`)
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
// Four at a time: every figure has its own page on its own fake clock, so they can't slow each
// other into a different frame. Problems are listed in the figures' order.
const work = figures.flatMap((f, i) => (f.where === 'post' ? [390, 1280] : [1280]).map((width) => ({ f, i, width })))
const found = work.map(() => [])
const queue = [...work.entries()]
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [n, { f, i, width }] = next
    found[n] = await checkFigure(browser, f, i, width)
  }
}))
const problems = found.flat()
await browser.close()
server.close()

if (problems.length) {
  console.error(`Figure check failed (${problems.length}):\n${problems.join('\n')}\nFIX: give the text room (a wider pill, a shorter label or a .vis-narrow rule), move a bare label off its line, route lines so they never cross, keep the buttons in one place, and show an element only when it has something to show.`)
  process.exit(1)
}
console.log(`Figure check: ${figures.length} figures played step by step, no clipped or overlapping text, no moving buttons, no blips.`)
