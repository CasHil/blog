#!/usr/bin/env node
// Check a built site for accessibility on phones, every page, before it goes live:
//   node lint/a11y-check.ts <dist-dir> [--only /path/]
// Each page is opened at 320, 360, 390 px and 1280 px wide and checked with axe-core
// (WCAG 2.0 to 2.2 A and AA plus best practices: contrast, names, headings in order,
// landmarks, 24 px targets), then with the rules axe can't see, in a11y-rules.ts: 44 px
// tap targets for navigation and buttons, 16 px text on phones, no sideways scroll, a focus
// ring on everything Tab reaches, nothing moving with reduced motion, link text that says
// where it goes. On phones the header's Menu is then opened and the same rules run again.
// Slidev decks (pages that load the slidev app) get axe and the overflow
// check only: a deck scales a 16:9 slide, so its type follows the slide, not the phone.
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { extname, join, relative, resolve, sep } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright-core'
import { axeProblems, groupByWidth, focusProblems, linkProblems, motionProblems, overflowProblem, ringProblems, skipLinkProblems, targetProblems, textProblems, type Problem } from './a11y-rules.ts'
import { listen } from './listen.ts'
import { sideBySide } from './side-by-side.ts'
import { SIDEWAYS_WIDTHS, sidewaysProblems } from './sideways.ts'

declare global { interface Window { axe: typeof import('axe-core') } }

const [distArg, ...rest] = process.argv.slice(2)
if (!distArg) { console.error('usage: node a11y-check.ts <dist-dir> [--only /path/]'); process.exit(2) }
const dist = resolve(distArg)
const only = rest.includes('--only') ? rest[rest.indexOf('--only') + 1] : null
const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.xml': 'application/xml' }
const PHONES = [320, 360, 390]
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

function fileFor(urlPath: string) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0])
  const candidates = [join(dist, clean), join(dist, clean, 'index.html')]
  return candidates.find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
}

function pagesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return pagesIn(path)
    return e.name === 'index.html' ? [`/${relative(dist, dir).split(sep).join('/')}/`.replace('//', '/')] : []
  })
}

// The page Cloudflare Pages serves for an address it has no file for. Without it, a mistyped
// address got the home page with status 200.
const NOT_FOUND = '/404.html'

function measure(phone: boolean) {
  const shown = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
  const name = (el: HTMLElement) => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40)
  const targets = [...document.querySelectorAll<HTMLElement>(`header a, button, .button, [role="button"]${phone ? ', nav a' : ''}`)].filter(shown)
    .map((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, text: name(el) } })
  const texts: { size: number, text: string, where: string }[] = []
  if (phone) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement
      const text = (n.textContent ?? '').trim()
      if (!text || !el || el.closest('sup, .cite, [aria-hidden="true"], svg, .vis-stage') || !shown(el)) continue
      texts.push({ size: parseFloat(getComputedStyle(el).fontSize), text: text.slice(0, 30), where: el.className ? `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}` : el.tagName.toLowerCase() })
    }
  }
  const root = document.scrollingElement ?? document.documentElement
  let widest = 'none'
  for (const el of document.body.querySelectorAll('*')) if (el.getBoundingClientRect().right > root.clientWidth + 1 && shown(el)) { widest = `${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).split(' ')[0]}` : ''}`; break }
  const links = [...document.querySelectorAll<HTMLElement>('a[href]')].map((a) => ({ text: a.innerText || a.getAttribute('aria-label') || '', href: a.getAttribute('href') }))
  return { targets, texts, overflow: { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth, widest }, links }
}

// fromTop: Tab starts at the top of the page, so its first stop must be the skip link.
interface Stop { name: string, id: string, hasRing: boolean, ring: string, href: string | null, target: boolean }
async function focusRings(tab: Page, fromTop = true) {
  const unmarked: string[] = []
  const rings: Stop[] = []
  let first: Stop | null = null
  const seen = new Set<string>()
  await tab.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.scrollTo(0, 0) })
  for (let i = 0; i < 300; i++) {
    await tab.keyboard.press('Tab')
    const step: Stop | null = await tab.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      // In an iframe the focus is on the embedded page, so its frame here has to show the ring
      const embedded = el.tagName === 'IFRAME'
      const s = getComputedStyle((embedded && el.parentElement) || el)
      const hasRing = (embedded || el.matches(':focus-visible')) && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none')
      const href = el.getAttribute('href')
      return { name: (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40), id: el.outerHTML.slice(0, 200), hasRing, ring: `${s.outlineStyle} ${s.outlineWidth} +${s.outlineOffset}`, href, target: href?.startsWith('#') ? Boolean(document.getElementById(href.slice(1))) : false }
    })
    if (!step || seen.has(step.id)) break
    first ??= step
    seen.add(step.id)
    if (!step.hasRing) unmarked.push(step.name)
    else rings.push(step)
  }
  return [...focusProblems(unmarked), ...ringProblems(rings), ...(fromTop ? skipLinkProblems(first) : [])]
}

async function moving(tab: Page) {
  await tab.waitForTimeout(1200)
  return tab.evaluate(async () => {
    const target = (a: Animation) => (a.effect instanceof KeyframeEffect ? a.effect.target?.tagName.toLowerCase() : null) ?? 'element'
    const kind = (a: Animation) => (a instanceof CSSAnimation ? a.animationName : a instanceof CSSTransition ? a.transitionProperty : '')
    const running = document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${target(a)} animation ${kind(a)}`.trim())
    const canvases = [...document.querySelectorAll('canvas')]
    const snap = () => canvases.map((c) => { try { return c.toDataURL() } catch { return '' } })
    const before = snap()
    await new Promise((r) => setTimeout(r, 600))
    const after = snap()
    return [...running, ...canvases.filter((_, i) => before[i] !== after[i]).map(() => 'canvas')]
  })
}

// On a phone the header's links sit behind the Menu button (scripts/menu.ts): open it and run
// axe, the tap target, text size, overflow and focus rules again, so the links in it are checked too.
async function openMenu(tab: Page) {
  const button = tab.locator('.menu-btn')
  if (!(await button.count()) || !(await button.isVisible())) return []
  await tab.evaluate(() => window.scrollTo(0, 0))
  await button.click()
  const axe = await tab.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), AXE_TAGS)
  const m = await tab.evaluate(measure, true)
  return [...axeProblems(axe.violations), ...overflowProblem(m.overflow), ...targetProblems(m.targets), ...textProblems(m.texts), ...(await focusRings(tab, false))]
}

async function checkPage(browser: Browser, origin: string, path: string) {
  const problems: Problem[] = []
  const deck = readFileSync(fileFor(path) ?? path, 'utf8').includes('property="slidev:version"')
  for (const width of [...PHONES, 1280]) {
    const phone = width < 640
    const tab = await browser.newPage({ viewport: { width, height: phone ? 760 : 900 }, reducedMotion: 'reduce' })
    await tab.route((url) => !url.href.startsWith(origin), (route) => route.abort())
    await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
    await tab.evaluate(() => document.fonts.ready)
    await tab.waitForTimeout(deck ? 1200 : 300)
    const at = (list: string[]) => list.map((message) => ({ path, width, message }))
    await tab.addScriptTag({ content: axeSource })
    const axe = await tab.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }), AXE_TAGS)
    problems.push(...at(axeProblems(axe.violations)))
    const m = await tab.evaluate(measure, phone && !deck)
    problems.push(...at(overflowProblem(m.overflow)))
    if (!deck) {
      problems.push(...at(targetProblems(m.targets)), ...at(textProblems(m.texts)), ...at(linkProblems(m.links)))
      if (width === 390) problems.push(...at(await focusRings(tab)), ...at(motionProblems(await moving(tab))))
      if (phone) problems.push(...(await openMenu(tab)).map((message) => ({ path, width, message: `menu open: ${message}` })))
    }
    await tab.close()
  }
  if (deck) return problems
  const sideways = await Promise.all(SIDEWAYS_WIDTHS.map(async (width) => (await sidewaysProblems(browser, `${origin}${path}`, width)).map((message) => ({ path, width, message }))))
  return [...problems, ...sideways.flat()]
}

const server = createServer((req, res) => {
  const file = fileFor(req.url ?? '/')
  if (!file) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const origin = await listen(server)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
if (!existsSync(join(dist, NOT_FOUND))) { console.error(`Accessibility check failed: no ${NOT_FOUND} in ${distArg}. FIX: build one (notFound in scripts/shell.ts), or every unknown address answers with the home page.`); process.exit(1) }
const pages = [...pagesIn(dist), NOT_FOUND].filter((p) => !only || p === only).sort()
const problems: Problem[] = []
for (const found of await sideBySide(pages, (path) => checkPage(browser, origin, path))) problems.push(...found)
await browser.close()
server.close()

const report = groupByWidth(problems)
if (report.length) {
  console.error(`Accessibility check failed (${report.length}):\n${report.join('\n')}\nFIX: each line names the page, the widths and the element; an axe rule's fix is at https://dequeuniversity.com/rules/axe/4.14/<rule>.`)
  process.exit(1)
}
console.log(`Accessibility check: ${pages.length} pages at ${[...PHONES, 1280].join(', ')} px: no axe violation, tap targets, text size, overflow, focus and motion fine.`)
