#!/usr/bin/env node
// Check a built static site before it goes live: no dead links and no slide that
// overflows its box. Used by the blog's and informatica's deploy scripts, so nothing
// with a dead link or a clipped slide gets published.
//   node lint/site-check.ts <dist-dir> [--decks /slides/] [--known known.json] [--offline]
// - Links: crawls every page from /, every internal link must resolve, every external
//   link must answer (2xx/3xx; 401/403/429/999 mean bot blocking, not a dead page).
//   A link to a host in BOT_BLOCKED (external-links.ts) that fails is printed as a
//   warning and doesn't fail the run. --offline skips the external ones.
// - Slides: every page under --decks that is a Slidev deck is opened slide by slide at
//   its last click; an element that sticks out of the 16:9 slide box by more than
//   2 px is reported with its text. --known names a JSON file of slides that already
//   overflowed ({"/dia/B1.9/#/4": 8}): those may stay, but never get worse; fix one and
//   take it out of the file.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { checkExternal } from './external-links.ts'
import { listen } from './listen.ts'
import { retryOnce } from './retry.ts'

const [distArg, ...rest] = process.argv.slice(2)
if (!distArg) { console.error('usage: node site-check.ts <dist-dir> [--decks /slides/] [--offline]'); process.exit(2) }
const dist = resolve(distArg)
const deckPrefix = rest.includes('--decks') ? rest[rest.indexOf('--decks') + 1] : null
const offline = rest.includes('--offline')
const known: Record<string, number> = rest.includes('--known') ? JSON.parse(readFileSync(rest[rest.indexOf('--known') + 1], 'utf8')) : {}
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf' }

function fileFor(urlPath: string) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0])
  const candidates = [join(dist, clean), join(dist, clean, 'index.html'), join(dist, `${clean}.html`)]
  return candidates.find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
}

const server = createServer((req, res) => {
  const file = fileFor(req.url ?? '/')
  if (!file) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const origin = await listen(server)

function linksIn(html: string, page: string) {
  const found: string[] = []
  for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(mailto:|tel:|javascript:|data:|#)/.test(href)) continue
    try { found.push(new URL(href.replaceAll('&amp;', '&'), page).href) } catch { found.push(`bad URL: ${href}`) }
  }
  return found
}

async function crawl() {
  const seen = new Set([`${origin}/`])
  const queue = [`${origin}/`]
  const external = new Map<string, string>()
  const dead: string[] = []
  for (let page = queue.shift(); page !== undefined; page = queue.shift()) {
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

function measureSlide(n: number) {
  const page = document.querySelector(`.slidev-page-${n}`)
  const box = page?.closest('.slidev-slide-content')?.getBoundingClientRect()
  if (!page || !box) return null
  const clipped = (el: Element) => {
    for (let e = el.parentElement; e && e !== page; e = e.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(e).overflow)) return true
    return false
  }
  const out: { over: number, text: string }[] = []
  for (const el of page.querySelectorAll<HTMLElement>('*')) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden' || clipped(el)) continue
    const over = Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom)
    if (over > 2) out.push({ over: Math.round(over), text: (el.innerText || el.tagName).trim().slice(0, 50) })
  }
  return out.sort((a, b) => b.over - a.over).slice(0, 1)
}

async function checkDeck(tab: Page, deck: string) {
  const problems: string[] = []
  for (let n = 1; n < 300; n++) {
    await retryOnce(() => tab.goto(`${deck}#/${n}?clicks=999`, { waitUntil: 'load' }), `loading ${new URL(deck).pathname}#/${n}`)
    const result = await tab.waitForSelector(`.slidev-page-${n}`, { timeout: 4000 }).then(() => tab.waitForTimeout(400)).then(() => tab.evaluate(measureSlide, n), () => null)
    if (result === null) return problems
    const slide = `${new URL(deck).pathname}#/${n}`
    for (const { over, text } of result.filter((r) => r.over > (known[slide] ?? 0))) problems.push(`${slide}: "${text}" sticks out ${over} px${known[slide] ? ` (known: ${known[slide]} px)` : ''}`)
  }
  return problems
}

async function checkDecks(pages: string[]) {
  const decks = pages.filter((p) => deckPrefix && new URL(p).pathname.startsWith(deckPrefix) && readFileSync(fileFor(new URL(p).pathname) ?? p, 'utf8').includes('slidev'))
  if (!decks.length) return []
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const problems: string[] = []
  const worker = async () => {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    for (let deck = decks.shift(); deck; deck = decks.shift()) problems.push(...await checkDeck(tab, deck))
  }
  // 4 decks at a time, not 6: with 6 a slide sometimes took over 30 s to load (18 December 2026).
  await Promise.all(Array.from({ length: 4 }, worker))
  await browser.close()
  return problems.sort()
}

const { pages, external, dead } = await crawl()
const pageOf = new Map([...external].map(([url, page]) => [url, page.slice(origin.length)]))
const { dead: deadExternal, warnings } = offline ? { dead: [], warnings: [] } : await checkExternal(pageOf)
const overflow = await checkDecks(pages)
server.close()

if (warnings.length) console.warn(`Site check warnings (${warnings.length}), bot-blocked hosts that didn't answer; check them in a browser:\n${warnings.map((w) => `bot-blocked link: ${w}`).join('\n')}`)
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
