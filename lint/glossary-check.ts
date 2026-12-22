#!/usr/bin/env node
// Check the explained words of a built site's posts in a browser (scripts/progress.ts,
// glossary-html.ts, site.css):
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
const WIDTHS = [390, 1100, 1440]
const HALF_A_MINUTE = 31_000

const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent((req.url ?? '/').split(/[?#]/)[0]))
  const file = [path, join(path, 'index.html')].find((p) => p.startsWith(dist) && existsSync(p) && statSync(p).isFile())
  if (!file) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
})

// Everything a reader can see of the words right now.
const look = (tab: Page) => tab.evaluate(() => ({
  marked: [...document.querySelectorAll('.post a[href^="#term-"]')].filter((a) => getComputedStyle(a).backgroundColor !== 'rgba(0, 0, 0, 0)').length,
  cards: [...document.querySelectorAll('.glossary-card')].filter((el) => el.checkVisibility()).map((el) => el.id.slice('term-'.length)),
}))

// Puts an element's top at a share of the window's height.
const scrollTo = async (tab: Page, selector: string, share: number) => {
  await tab.evaluate(([s, at]) => {
    const el = document.querySelector(String(s))
    if (el) scrollBy({ top: el.getBoundingClientRect().top - innerHeight * Number(at), behavior: 'instant' })
  }, [selector, share])
  await tab.waitForTimeout(60)
}

type Say = (when: boolean, problem: string) => void
const wordOf = (id: string) => `.post a[href="#term-${id}"]`

async function reading(tab: Page, ids: string[], say: Say) {
  const { marked } = await look(tab)
  say(marked !== ids.length, `${marked} of ${ids.length} words are marked from the start`)
  for (const id of ids) {
    await scrollTo(tab, wordOf(id), 0.5)
    say((await look(tab)).cards.length > 0, `something opened by itself at "${id}"`)
  }
}

async function tapping(tab: Page, ids: string[], say: Say) {
  for (const id of ids) {
    await scrollTo(tab, wordOf(id), 0.4)
    await tab.click(wordOf(id))
    const { cards } = await look(tab)
    say(cards.join() !== id, `the word "${id}" opens ${cards.join(' and ') || 'nothing'}, not its own meaning`)
    await tab.keyboard.press('Escape')
    say((await look(tab)).cards.length > 0, `Escape does not close the card of "${id}"`)
  }
}

// Hovering a word shows its meaning beside it, not over it, and moving away closes it.
async function hovering(tab: Page, id: string, say: Say) {
  await tab.mouse.move(1, 1)
  await scrollTo(tab, wordOf(id), 0.4)
  await tab.hover(wordOf(id))
  await tab.clock.runFor(200)
  const { cards } = await look(tab)
  say(cards.join() !== id, `hovering "${id}" shows ${cards.join(' and ') || 'nothing'}, not its own meaning`)
  say(await tab.evaluate(([s, c]) => {
    const [a, b] = [s, c].map((x) => document.querySelector(x)?.getBoundingClientRect())
    return !a || !b || (a.top < b.bottom && b.top < a.bottom) || b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight
  }, [wordOf(id), `#term-${id}`]), `the card of "${id}" covers its word or leaves the window`)
  await tab.mouse.move(1, 1)
  await tab.clock.runFor(400)
  say((await look(tab)).cards.length > 0, `the card of "${id}" stays after the pointer left`)
}

async function remembering(tab: Page, origin: string, path: string, say: Say) {
  const readMarks = async () => {
    await tab.goto(origin, { waitUntil: 'load' })
    return tab.locator(`time[data-post="${path.split('/')[2]}"] + .read-mark`).count()
  }
  await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
  await scrollTo(tab, '#sources', 0.5)
  say(await readMarks() > 0, 'the post is marked Read right after jumping to its end')
  await tab.goto(`${origin}${path}`, { waitUntil: 'load' })
  await scrollTo(tab, '#sources', 0.5)
  await tab.clock.fastForward(HALF_A_MINUTE)
  say(await readMarks() !== 1, 'the home page does not mark the post Read')
}

async function withoutScript(browser: Browser, url: string, id: string, say: Say) {
  const tab = await browser.newPage({ javaScriptEnabled: false })
  await tab.goto(url, { waitUntil: 'load' })
  const before = (await look(tab)).cards.length
  await tab.click(wordOf(id))
  const { cards } = await look(tab)
  say(before > 0 || cards.join() !== id, `without JavaScript ${before} cards show, and "${id}" opens ${cards.join(' and ') || 'nothing'}`)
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
  await reading(tab, ids, say)
  await tapping(tab, ids, say)
  if (!phone) for (const id of ids) await hovering(tab, id, say)
  await remembering(tab, origin, path, say)
  await context.close()
  if (phone) await withoutScript(browser, `${origin}${path}`, ids[0], say)
  return problems
}

await new Promise<void>((done) => { server.listen(0, '127.0.0.1', done) })
const address = server.address()
const origin = `http://127.0.0.1:${typeof address === 'object' ? address?.port : address}`
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const posts = readdirSync(join(dist, 'posts')).map((slug) => {
  const html = readFileSync(join(dist, 'posts', slug, 'index.html'), 'utf8')
  return { path: `/posts/${slug}/`, ids: [...html.matchAll(/<div class="glossary-card" id="term-([\w-]+)"/g)].map((m) => m[1]) }
}).filter((p) => p.ids.length)
const problems = (await Promise.all(posts.flatMap((p) => WIDTHS.map((w) => checkPost(browser, origin, p.path, p.ids, w))))).flat()
await browser.close()
server.close()

if (problems.length) {
  console.error(`Glossary check failed (${problems.length}):\n${problems.join('\n')}\nFIX: the behaviour is scripts/progress.ts, the markup scripts/glossary-html.ts, the look the glossary rules in scripts/site.css.`)
  process.exit(1)
}
console.log(`Glossary check: ${posts.length} posts with a glossary at ${WIDTHS.join(', ')} px: every word is marked and shows its own meaning, and nothing opens by itself.`)
