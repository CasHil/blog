#!/usr/bin/env node
// Check the unlocking glossary of a built site in a browser (scripts/progress.ts, glossary-html.ts,
// site.css):
//   node lint/glossary-check.ts <dist-dir>
// What it holds each post with a glossary to is in README.md, "Glossary".
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { chromium, type Browser, type Page } from 'playwright-core'

const [distArg] = process.argv.slice(2)
if (!distArg) { console.error('usage: node glossary-check.ts <dist-dir>'); process.exit(2) }
const dist = resolve(distArg)
const TYPES: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }
const WIDTHS = [390, 1200, 1440]
const HALF_A_MINUTE = 31_000

const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent((req.url ?? '/').split(/[?#]/)[0]))
  const file = [path, join(path, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
  if (!file) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})

// Everything a reader can see of the glossary right now.
const look = (tab: Page) => tab.evaluate(() => {
  const shown = (el: Element | null) => Boolean(el?.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  const panel = document.querySelector('#glossary')
  const box = panel?.getBoundingClientRect()
  const text = document.querySelector('.post > p')?.getBoundingClientRect()
  return {
    count: Number(document.querySelector('[data-unlocked]')?.textContent),
    unlocked: [...document.querySelectorAll('#glossary [data-term]:not(.is-locked)')].map((el) => el.getAttribute('data-term')),
    meanings: [...document.querySelectorAll('#glossary dd')].filter(shown).length,
    open: shown(panel),
    button: shown(document.querySelector('.glossary-bar button')),
    covers: Boolean(box && text && box.width && box.right > text.left),
  }
})

const settle = (tab: Page) => tab.waitForTimeout(60)
const scrollBy = async (tab: Page, y: number) => { await tab.evaluate((dy) => scrollBy({ top: dy, behavior: 'instant' }), y); await settle(tab) }
// Puts an element's top at a share of the window's height.
const scrollTo = async (tab: Page, selector: string, share: number) => {
  await tab.evaluate(([s, at]) => {
    const el = document.querySelector(String(s))
    if (el) scrollBy({ top: el.getBoundingClientRect().top - innerHeight * Number(at), behavior: 'instant' })
  }, [selector, share])
  await settle(tab)
}

type Say = (when: boolean, problem: string) => void

async function unlocking(tab: Page, ids: string[], phone: boolean, say: Say) {
  const start = await look(tab)
  say(start.count > 0 || start.open, `at the top ${start.count} words are unlocked and the panel is ${start.open ? 'open' : 'closed'}: nothing may show yet`)
  for (const [i, id] of ids.entries()) {
    await scrollTo(tab, `.post a[href="#term-${id}"]`, 0.5)
    const now = await look(tab)
    say(!ids.slice(0, i + 1).every((x) => now.unlocked.includes(x)), `"${id}" is halfway up the window but not unlocked`)
    say(now.open, `the panel opened by itself at "${id}"`)
    say(phone && now.button, `the button shows while scrolling down to "${id}"`)
  }
}

async function panel(tab: Page, ids: string[], phone: boolean, say: Say) {
  await scrollBy(tab, -200)
  await scrollTo(tab, `.post a[href="#term-${ids[0]}"]`, 0.4)
  say(!(await look(tab)).button, 'the button is hidden after scrolling back up')
  await tab.click(`.post a[href="#term-${ids[0]}"]`)
  const one = await look(tab)
  say(!one.open || one.meanings !== 1, `the word "${ids[0]}" shows ${one.meanings} meanings, not its own only`)
  await tab.keyboard.press('Escape')
  say((await look(tab)).open, 'Escape does not close the panel')
  await tab.click('.glossary-bar button')
  const all = await look(tab)
  say(!phone && all.covers, 'the panel covers the text')
  say(all.meanings !== all.count, `the button shows ${all.meanings} meanings for ${all.count} unlocked words`)
  await tab.keyboard.press('Escape')
}

// Hovering a word shows its meaning beside it, not over it, and moving away closes it.
async function hovering(tab: Page, id: string, say: Say) {
  const word = `.post a[href="#term-${id}"]`
  await tab.mouse.move(1, 1)
  await tab.hover(word)
  await tab.clock.runFor(200)
  const over = await look(tab)
  say(!over.open || over.meanings !== 1, `hovering "${id}" shows ${over.meanings} meanings, not its own`)
  say(await tab.evaluate((s) => {
    const [a, b] = [s, '#glossary'].map((x) => document.querySelector(x)?.getBoundingClientRect())
    return !a || !b || (a.top < b.bottom && b.top < a.bottom) || b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight
  }, word), `the card of "${id}" covers its word or leaves the window`)
  await tab.mouse.move(1, 1)
  await tab.clock.runFor(400)
  say((await look(tab)).open, `the card of "${id}" stays after the pointer left`)
}

async function remembering(tab: Page, origin: string, path: string, ids: string[], say: Say) {
  const readMarks = async () => {
    await tab.goto(origin, { waitUntil: 'load' })
    return tab.locator(`time[data-post="${path.split('/')[2]}"] + .read-mark`).count()
  }
  const before = (await look(tab)).count
  await tab.reload({ waitUntil: 'load' })
  say((await look(tab)).count < before, 'a reload locks words again')
  await tab.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await scrollTo(tab, '#sources', 0.5)
  say((await look(tab)).count !== ids.length, `at the end ${(await look(tab)).count} of ${ids.length} words are unlocked`)
  say(await readMarks() > 0, 'the post is marked Read right after jumping to its end')
  await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
  await scrollTo(tab, '#sources', 0.5)
  await tab.clock.fastForward(HALF_A_MINUTE)
  say(await readMarks() !== 1, 'the home page does not mark the post Read')
}

async function withoutScript(browser: Browser, url: string, ids: string[], say: Say) {
  const tab = await browser.newPage({ javaScriptEnabled: false })
  await tab.goto(url, { waitUntil: 'load' })
  const plain = await look(tab)
  say(plain.meanings !== ids.length || plain.button, `without JavaScript ${plain.meanings} of ${ids.length} meanings show`)
  await tab.close()
}

async function checkPost(browser: Browser, origin: string, path: string, ids: string[], width: number) {
  const problems: string[] = []
  const say: Say = (when, problem) => { if (when) problems.push(`${path} @${width}px: ${problem}`) }
  const phone = width < 640
  const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' })
  const tab = await context.newPage()
  tab.setDefaultTimeout(5000)
  await tab.clock.install()
  await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
  await unlocking(tab, ids, phone, say)
  await panel(tab, ids, phone, say)
  if (!phone) await hovering(tab, ids[0], say)
  await remembering(tab, origin, path, ids, say)
  await context.close()
  if (phone) await withoutScript(browser, `${origin}${path}`, ids, say)
  return problems
}

await new Promise<void>((done) => { server.listen(0, '127.0.0.1', done) })
const address = server.address()
const origin = `http://127.0.0.1:${typeof address === 'object' ? address?.port : address}`
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const posts = readdirSync(join(dist, 'posts')).map((slug) => {
  const html = readFileSync(join(dist, 'posts', slug, 'index.html'), 'utf8')
  return { path: `/posts/${slug}/`, ids: [...html.matchAll(/<div id="term-([\w-]+)"/g)].map((m) => m[1]) }
}).filter((p) => p.ids.length)
const problems = (await Promise.all(posts.flatMap((p) => WIDTHS.map((w) => checkPost(browser, origin, p.path, p.ids, w))))).flat()
await browser.close()
server.close()

if (problems.length) {
  console.error(`Glossary check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the behaviour is scripts/progress.ts, the markup scripts/glossary-html.ts, the look the glossary rules in scripts/site.css.`)
  process.exit(1)
}
console.log(`Glossary check: ${posts.length} posts with a glossary at ${WIDTHS.join(', ')} px: words unlock in reading order, stay unlocked and never get in the way.`)
