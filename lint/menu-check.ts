#!/usr/bin/env node
// Check the phone menu of a built site in a browser (scripts/menu.ts, menu-button.ts, site.css):
//   node lint/menu-check.ts <dist-dir>
// On every page, at 320, 360 and 390 px wide as a phone: the links are hidden behind a Menu
// button of at least 48 x 48 px beside the name (a link at least 44 px tall), and nothing
// scrolls sideways. Pressing it sets aria-expanded, says Close and shows every link as a row
// of 48 px or more with 18 px text, under the header and pushing the page down; the current
// page is bold with a 4 px sunflower bar; Tab goes from the button to the first link; Escape
// closes it and puts focus back on the button; following a link closes it. With reduced
// motion the icon doesn't animate, otherwise it takes at most 200 ms. Without JavaScript the
// links show and the button doesn't. At 1280 px there is no button and the links are visible.
import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { listen } from './listen.ts'
import { chromium, type Browser, type Page } from 'playwright-core'

const [distArg] = process.argv.slice(2)
if (!distArg) { console.error('usage: node menu-check.ts <dist-dir>'); process.exit(2) }
const dist = resolve(distArg)
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' }
const PHONES = [320, 360, 390]
const MIN_BUTTON = 48
const MIN_ROW = 48
const MIN_NAME = 44
const MIN_TEXT = 18
const MAX_MS = 200

function fileFor(urlPath: string) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0])
  return [join(dist, clean), join(dist, clean, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
}

// Pages with the site header: every index.html except the Slidev decks.
function pagesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name)
    if (e.isDirectory()) return pagesIn(path)
    return e.name === 'index.html' && readFileSync(path, 'utf8').includes('class="top"') ? [`/${relative(dist, dir).split(sep).join('/')}/`.replace('//', '/')] : []
  })
}

function measure() {
  const shown = (el: Element | null | undefined) => { const r = el?.getBoundingClientRect(); return Boolean(el && r && r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') }
  const box = (el: Element): DOMRect => el.getBoundingClientRect().toJSON()
  const header = document.querySelector('.top')
  const button = header?.querySelector<HTMLElement>('.menu-btn')
  const nav = header?.querySelector('.top-nav')
  const brand = header?.querySelector('.brand')
  const main = document.querySelector('main')
  if (!nav || !brand || !main) throw new Error('the page has no .top-nav, .brand or main')
  const links = [...nav.querySelectorAll('a')]
  const root = document.scrollingElement ?? document.documentElement
  const focused = document.activeElement as HTMLElement | null
  return {
    expanded: button?.getAttribute('aria-expanded') ?? null,
    controls: button?.getAttribute('aria-controls') ?? null,
    navId: nav.id,
    label: button?.innerText.trim() ?? '',
    button: button && shown(button) ? box(button) : null,
    brand: box(brand),
    nav: shown(nav) ? box(nav) : null,
    navPosition: getComputedStyle(nav).position,
    main: box(main),
    links: links.map((a) => ({ text: a.innerText.trim(), href: a.getAttribute('href'), shown: shown(a), box: box(a), size: parseFloat(getComputedStyle(a).fontSize), weight: Number(getComputedStyle(a).fontWeight), current: a.getAttribute('aria-current'), bar: getComputedStyle(a, '::before').width, barColour: getComputedStyle(a, '::before').backgroundColor })),
    icon: [...(button?.querySelectorAll('.menu-icon span') ?? [])].map((s) => getComputedStyle(s).transitionDuration),
    sideways: root.scrollWidth > root.clientWidth + 1 ? `${root.scrollWidth}px wide in a ${root.clientWidth}px window` : null,
    focus: focused?.matches('.menu-btn') ? 'button' : focused?.closest('.top-nav') ? `link ${focused.innerText.trim()}` : focused?.tagName.toLowerCase(),
  }
}

const routes = (html: string) => [...html.match(/<nav class="top-nav"[^]*?<\/nav>/)?.[0].matchAll(/href="([^"]+)"/g) ?? []].map((m) => m[1])
const seconds = (d: string) => Math.max(...d.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000)))

async function phoneClosed(tab: Page, width: number, problems: string[]) {
  const m = await tab.evaluate(measure)
  if (!m.button) { problems.push(`@${width}px: no Menu button on a phone`); return false }
  if (m.button.width < MIN_BUTTON - 0.5 || m.button.height < MIN_BUTTON - 0.5) problems.push(`@${width}px: Menu button is ${Math.round(m.button.width)} x ${Math.round(m.button.height)}px, under ${MIN_BUTTON} x ${MIN_BUTTON}px`)
  if (m.brand.height < MIN_NAME - 0.5) problems.push(`@${width}px: the name link is ${Math.round(m.brand.height)}px tall, under ${MIN_NAME}px`)
  if (m.button.top >= m.brand.bottom) problems.push(`@${width}px: Menu button wrapped under the name instead of beside it`)
  if (m.label !== 'Menu') problems.push(`@${width}px: closed button reads "${m.label}", not "Menu"`)
  if (m.expanded !== 'false') problems.push(`@${width}px: closed button has aria-expanded=${m.expanded}`)
  if (m.controls !== m.navId || !m.navId) problems.push(`@${width}px: button's aria-controls (${m.controls}) doesn't name the nav (#${m.navId})`)
  for (const l of m.links.filter((x) => x.shown)) problems.push(`@${width}px: link "${l.text}" visible while the menu is closed`)
  if (m.sideways) problems.push(`@${width}px: closed, the page scrolls sideways: ${m.sideways}`)
  return true
}

async function phoneOpen(tab: Page, width: number, expected: string[], problems: string[]) {
  await tab.click('.menu-btn')
  const m = await tab.evaluate(measure)
  if (m.expanded !== 'true') problems.push(`@${width}px: after a press aria-expanded is ${m.expanded}, not true`)
  if (m.label !== 'Close') problems.push(`@${width}px: open button reads "${m.label}", not "Close"`)
  const hrefs = m.links.filter((l) => l.shown).map((l) => l.href)
  for (const href of expected.filter((h) => !hrefs.includes(h))) problems.push(`@${width}px: open menu doesn't show the link to ${href}`)
  for (const l of m.links.filter((x) => x.shown)) {
    if (l.box.height < MIN_ROW - 0.5) problems.push(`@${width}px: row "${l.text}" is ${Math.round(l.box.height)}px tall, under ${MIN_ROW}px`)
    if (l.size < MIN_TEXT - 0.05) problems.push(`@${width}px: row "${l.text}" text is ${l.size}px, under ${MIN_TEXT}px`)
  }
  const current = m.links.filter((l) => l.current)
  for (const l of current.filter((x) => x.weight < 700 || x.bar !== '4px' || x.barColour !== 'rgb(242, 183, 5)')) problems.push(`@${width}px: current page "${l.text}" isn't marked bold with a 4px sunflower bar (weight ${l.weight}, bar ${l.bar} ${l.barColour})`)
  if (m.nav && (m.nav.top < m.brand.bottom - 0.5 || m.main.top < m.nav.bottom - 0.5 || /fixed|absolute/.test(m.navPosition))) problems.push(`@${width}px: open menu isn't a list under the header that pushes the page down`)
  if (m.sideways) problems.push(`@${width}px: open, the page scrolls sideways: ${m.sideways}`)
  await tab.keyboard.press('Tab')
  const first = m.links.find((l) => l.shown)?.text
  const afterTab = (await tab.evaluate(measure)).focus
  if (afterTab !== `link ${first}`) problems.push(`@${width}px: Tab from the Menu button goes to ${afterTab}, not to the first link "${first}"`)
  await tab.keyboard.press('Escape')
  const closed = await tab.evaluate(measure)
  if (closed.expanded !== 'false' || closed.links.some((l) => l.shown)) problems.push(`@${width}px: Escape doesn't close the menu`)
  if (closed.focus !== 'button') problems.push(`@${width}px: after Escape focus is on ${closed.focus}, not on the Menu button`)
}

async function followCloses(tab: Page, problems: string[]) {
  await tab.click('.menu-btn')
  await tab.evaluate(() => document.querySelector('.top-nav a')?.addEventListener('click', (e) => e.preventDefault()))
  await tab.click('.top-nav a')
  if ((await tab.evaluate(measure)).expanded !== 'false') problems.push('@390px: following a link leaves the menu open')
}

async function motion(browser: Browser, origin: string, path: string, problems: string[]) {
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    const tab = await browser.newPage({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true, reducedMotion })
    await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
    const ms = (await tab.evaluate(measure)).icon.map(seconds)
    if (reducedMotion === 'reduce' && ms.some((x) => x > 0)) problems.push('@390px: the icon still animates with prefers-reduced-motion: reduce')
    if (ms.some((x) => x > MAX_MS)) problems.push(`@390px: the icon animates for ${Math.max(...ms)}ms, over ${MAX_MS}ms`)
    await tab.close()
  }
}

async function checkPage(browser: Browser, origin: string, path: string) {
  const problems: string[] = []
  const expected = routes(readFileSync(fileFor(path) ?? path, 'utf8'))
  for (const width of PHONES) {
    const tab = await browser.newPage({ viewport: { width, height: 760 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
    await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
    await tab.evaluate(() => document.fonts.ready)
    if (await phoneClosed(tab, width, problems)) await phoneOpen(tab, width, expected, problems)
    if (width === 390 && problems.length === 0) await followCloses(tab, problems)
    await tab.close()
  }
  await motion(browser, origin, path, problems)
  const noJs = await browser.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, javaScriptEnabled: false })
  const plain = await noJs.newPage()
  await plain.goto(`${origin}${path}`, { waitUntil: 'load' })
  const p = await plain.evaluate(measure)
  if (p.button) problems.push('@390px without JavaScript: the Menu button shows, but it can\'t work')
  if (p.links.some((l) => !l.shown)) problems.push('@390px without JavaScript: the links are hidden')
  await noJs.close()
  const desk = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await desk.goto(`${origin}${path}`, { waitUntil: 'load' })
  const d = await desk.evaluate(measure)
  if (d.button) problems.push('@1280px: the Menu button shows on a wide screen')
  if (d.links.some((l) => !l.shown)) problems.push('@1280px: links are hidden on a wide screen')
  await desk.close()
  return problems.map((x) => `${path} ${x}`)
}

const server = createServer((req, res) => {
  const file = fileFor(req.url ?? '/')
  if (!file) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})
const origin = await listen(server)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const pages = pagesIn(dist).sort()
const problems: string[] = []
for (const path of pages) problems.push(...await checkPage(browser, origin, path))
await browser.close()
server.close()

if (problems.length) {
  console.error(`Menu check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the header is scripts/menu.ts, its behaviour scripts/menu-button.ts, its look the phone rules in scripts/site.css.`)
  process.exit(1)
}
console.log(`Menu check: ${pages.length} pages at ${PHONES.join(', ')} and 1280 px: the links fold into a 48px Menu button on phones, open as full-size rows, close with Escape and stay visible without JavaScript.`)
