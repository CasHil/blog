#!/usr/bin/env node
// Check a built static site before it goes live: no dead links and no slide that
// overflows its box. Used by the blog's and informatica's deploy scripts, so nothing
// with a dead link or a clipped slide gets published.
//   node tooling/lint/site-check.mjs <dist-dir> [--decks /slides/] [--known known.json] [--offline]
// - Links: crawls every page from /, every internal link must resolve, every external
//   link must answer (2xx/3xx; 401/403/429/999 mean bot blocking, not a dead page).
//   --offline skips the external ones.
// - Slides: every page under --decks that is a Slidev deck is opened slide by slide at
//   its last click; an element that sticks out of the 16:9 slide box by more than
//   2 px is reported with its text. --known names a JSON file of slides that already
//   overflowed ({"/dia/B1.9/#/4": 8}): those may stay, but never get worse; fix one and
//   take it out of the file.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const [distArg, ...rest] = process.argv.slice(2)
if (!distArg) { console.error('usage: node site-check.mjs <dist-dir> [--decks /slides/] [--offline]'); process.exit(2) }
const dist = resolve(distArg)
const deckPrefix = rest.includes('--decks') ? rest[rest.indexOf('--decks') + 1] : null
const offline = rest.includes('--offline')
const known = rest.includes('--known') ? JSON.parse(readFileSync(rest[rest.indexOf('--known') + 1], 'utf8')) : {}
const OK_EXTERNAL = new Set([401, 403, 429, 999])
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf' }

function fileFor(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0])
  const candidates = [join(dist, clean), join(dist, clean, 'index.html'), join(dist, `${clean}.html`)]
  return candidates.find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
}

const server = createServer((req, res) => {
  const file = fileFor(req.url)
  if (!file) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

function linksIn(html, page) {
  const found = []
  for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(mailto:|tel:|javascript:|data:|#)/.test(href)) continue
    try { found.push(new URL(href.replaceAll('&amp;', '&'), page).href) } catch { found.push(`bad URL: ${href}`) }
  }
  return found
}

async function crawl() {
  const seen = new Set([`${origin}/`])
  const queue = [`${origin}/`]
  const external = new Map()
  const dead = []
  while (queue.length) {
    const page = queue.shift()
    const file = fileFor(new URL(page).pathname)
    if (!file || !file.endsWith('.html')) continue
    for (const link of linksIn(readFileSync(file, 'utf8'), page)) {
      if (link.startsWith('bad URL')) { dead.push(`${page.slice(origin.length)} -> ${link}`); continue }
      const url = new URL(link)
      if (url.origin !== origin) { if (!external.has(url.href)) external.set(url.href, page); continue }
      const target = `${origin}${url.pathname}`
      if (!fileFor(url.pathname)) dead.push(`${page.slice(origin.length)} -> ${url.pathname} (no such file)`)
      else if (!seen.has(target)) { seen.add(target); queue.push(target) }
    }
  }
  return { pages: [...seen], external, dead }
}

async function answers(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const signal = AbortSignal.timeout(15000)
      let r = await fetch(url, { method: 'HEAD', redirect: 'follow', signal })
      if (r.status === 405 || r.status === 404) r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000) })
      if (r.ok || OK_EXTERNAL.has(r.status)) return null
      if (r.status < 500) return `HTTP ${r.status}`
    } catch (e) {
      if (attempt === 2) return e.cause?.code ?? e.name
    }
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)))
  }
  return 'HTTP 5xx'
}

async function checkExternal(external) {
  const dead = []
  const urls = [...external.keys()]
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8)
    const results = await Promise.all(batch.map(answers))
    batch.forEach((url, j) => { if (results[j]) dead.push(`${external.get(url).slice(origin.length)} -> ${url} (${results[j]})`) })
  }
  return dead
}

function measureSlide(n) {
  const page = document.querySelector(`.slidev-page-${n}`)
  const box = page?.closest('.slidev-slide-content')?.getBoundingClientRect()
  if (!page || !box) return null
  const clipped = (el) => {
    for (let e = el.parentElement; e && e !== page; e = e.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(e).overflow)) return true
    return false
  }
  const out = []
  for (const el of page.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden' || clipped(el)) continue
    const over = Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom)
    if (over > 2) out.push({ over: Math.round(over), text: (el.innerText || el.tagName).trim().slice(0, 50) })
  }
  return out.sort((a, b) => b.over - a.over).slice(0, 1)
}

async function checkDeck(tab, deck) {
  const problems = []
  for (let n = 1; n < 300; n++) {
    await tab.goto(`${deck}#/${n}?clicks=999`, { waitUntil: 'load' })
    const result = await tab.waitForSelector(`.slidev-page-${n}`, { timeout: 4000 }).then(() => tab.waitForTimeout(400)).then(() => tab.evaluate(measureSlide, n), () => null)
    if (result === null) return problems
    const slide = `${new URL(deck).pathname}#/${n}`
    for (const { over, text } of result.filter((r) => r.over > (known[slide] ?? 0))) problems.push(`${slide}: "${text}" sticks out ${over} px${known[slide] ? ` (known: ${known[slide]} px)` : ''}`)
  }
  return problems
}

async function checkDecks(pages) {
  const decks = pages.filter((p) => deckPrefix && new URL(p).pathname.startsWith(deckPrefix) && readFileSync(fileFor(new URL(p).pathname), 'utf8').includes('slidev'))
  if (!decks.length) return []
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const problems = []
  const worker = async () => {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    for (let deck = decks.shift(); deck; deck = decks.shift()) problems.push(...await checkDeck(tab, deck))
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  await browser.close()
  return problems.sort()
}

const { pages, external, dead } = await crawl()
const deadExternal = offline ? [] : await checkExternal(external)
const overflow = await checkDecks(pages)
server.close()

const report = [
  ...dead.map((d) => `dead link: ${d}`),
  ...deadExternal.map((d) => `dead link: ${d}`),
  ...overflow.map((o) => `slide overflow: ${o}`),
]
if (report.length) {
  console.error(`Site check failed (${report.length}):\n${report.join('\n')}\nFIX: correct or remove the link; shorten or resize what sticks out of the slide.`)
  process.exit(1)
}
console.log(`Site check: ${pages.length} pages, ${external.size} external links${offline ? ' (not checked)' : ''}, decks under ${deckPrefix ?? '(none)'}: no dead links, no slide overflow.`)
