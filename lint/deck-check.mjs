#!/usr/bin/env node
// Opens every public deck of a built site the way a reader does and fails on what still shows of
// Slidev's speaker defaults, or of the deck's own rough edges:
// - the tab title is the post's title, without " - Slidev"; the favicon is the site's own
// - the deck loads nothing from another host (Slidev's favicon came from a CDN)
// - the nav has no pen, recorder, editor or sync button, and no Presenter view on a phone
// - the nav never covers the slide: it sits in its own strip, at desktop and phone landscape
// - every slide, at its last click: no "25x" where the deck writes "×", no text outside the slide
//   (the brand's 16:9 box), and in the post's frame no Slidev nav at all
//   node lint/deck-check.mjs <dist-site-dir>
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { deckProblems } from './deck-rules.mjs'

const dist = resolve(process.argv[2] ?? 'dist/site')
const slidesDir = join(dist, 'slides')
const decks = existsSync(slidesDir) ? readdirSync(slidesDir).filter((n) => existsSync(join(slidesDir, n, 'index.html'))) : []
if (!decks.length) { console.error(`deck-check: no decks in ${slidesDir}. Build them first: pnpm run site`); process.exit(2) }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(req.url.split(/[?#]/)[0])
  const file = [join(dist, path), join(dist, path, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
  if (!file) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

const VIEWS = [
  { name: 'desktop', viewport: { width: 1366, height: 768 } },
  { name: 'phone landscape', viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
]

// Everything deck-rules.mjs judges, read from the page as it is now.
function readSlide() {
  const rect = (el) => { const r = el?.getBoundingClientRect(); return r && r.width && r.height ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null }
  const nav = document.querySelector('#slide-container>.absolute.bottom-0.left-0')
  const shown = (el) => el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  const slide = document.querySelector('#slide-content')
  const texts = []
  for (const el of slide?.querySelectorAll('*') ?? []) {
    if (!shown(el) || Number(getComputedStyle(el).opacity) < 0.05) continue
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) if (r.width && r.height) texts.push({ text: node.textContent.trim().slice(0, 40), left: r.left, top: r.top, right: r.right, bottom: r.bottom })
    }
  }
  return {
    title: document.title,
    icon: document.querySelector('link[rel~="icon"]')?.getAttribute('href') ?? null,
    nav: shown(nav) ? rect(nav) : null,
    buttons: shown(nav) ? [...nav.querySelectorAll('button[title], a[title]')].filter(shown).map((b) => b.getAttribute('title')) : [],
    slide: rect(slide),
    text: slide?.innerText ?? '',
    texts,
  }
}

async function openDeck(browser, slug, view, frame) {
  const tab = await browser.newPage({ ...view, deviceScaleFactor: 1 })
  const hosts = new Set()
  tab.on('request', (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol)) hosts.add(u.host) })
  const url = `${origin}/slides/${slug}/#/1`
  if (frame) await tab.setContent(`<iframe src="${url}" style="border:0;width:800px;height:450px"></iframe>`)
  else await tab.goto(url, { waitUntil: 'networkidle' })
  const target = frame ? tab.frames()[1] : tab.mainFrame()
  await target.waitForSelector('#slide-content .slidev-layout', { timeout: 30000 })
  await target.evaluate(() => document.fonts.ready)
  return { tab, target, hosts }
}

async function slideCount(target) {
  return Number(await target.evaluate(() => document.querySelector('nav')?.textContent.match(/\/\s*(\d+)/)?.[1] ?? 0))
}

async function checkView(browser, slug, view) {
  const { tab, target, hosts } = await openDeck(browser, slug, view, false)
  const total = await slideCount(target)
  const states = []
  const every = view.name === 'desktop'
  for (let n = 1; n <= total; n++) {
    if (!every && n > 1 && n < total) continue
    await target.evaluate((h) => { location.hash = h }, `#/${n}?clicks=99`)
    await tab.waitForTimeout(900)
    states.push({ n, ...(await target.evaluate(readSlide)) })
  }
  await tab.close()
  return { view: view.name, states, hosts: [...hosts], origin: new URL(origin).host }
}

async function checkFrame(browser, slug) {
  const { tab, target } = await openDeck(browser, slug, VIEWS[0], true)
  await tab.waitForTimeout(500)
  const state = await target.evaluate(readSlide)
  await tab.close()
  return state
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const problems = []
for (const slug of decks) {
  const post = join(dist, 'posts', slug, 'index.html')
  const title = existsSync(post) ? readFileSync(post, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').trim() : null
  const views = []
  for (const view of VIEWS) views.push(await checkView(browser, slug, view))
  problems.push(...deckProblems({ slug, title, views, frame: await checkFrame(browser, slug) }))
}
await browser.close()
server.close()

if (problems.length) {
  console.error(`Deck check failed (${problems.length}):\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`Deck check: ${decks.length} deck(s) with the post's title and the site's favicon, nothing from other hosts, only reader controls, and a nav that never covers a slide.`)
