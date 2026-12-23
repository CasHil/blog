#!/usr/bin/env node
// Draws a post's picture for links on LinkedIn and in chat apps (1200×630): its title next to its
// key idea, taken from the built home page in its finished state. Run it again when either changes.
//   node lint/share-image.ts <dist-dir> <slug>    writes posts/<slug>/share.png
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const [dist, slug] = process.argv.slice(2)
if (!slug) { console.error('usage: node share-image.ts <dist-dir> <slug> (a built site)'); process.exit(2) }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
// The built files answer for a made-up address, so no server is needed.
await page.route('**/*', (route) => {
  const { pathname } = new URL(route.request().url())
  return route.fulfill({ path: join(dist, pathname.endsWith('/') ? `${pathname}index.html` : pathname) })
})
await page.goto('http://blog.test/')
await page.addStyleTag({ content: `
  html { scrollbar-gutter: auto; }
  body { display: grid; grid-template-columns: 500px 1fr; gap: 56px; align-items: center; height: 630px; padding: 0 60px; overflow: hidden; }
  .share-title { font: 800 60px/1.06 var(--display); color: var(--indigo); margin: 0; }
  .share-by { margin: 28px 0 0; font: 600 24px/1.3 var(--sans); color: var(--muted); }
  .fig-modes { display: none; }
  figure { zoom: 1.25; }` })
await page.evaluate((slug) => {
  const post = document.querySelector(`.idea a[href="/posts/${slug}/"]`)?.closest('.idea')
  const figure = post?.querySelector('figure')
  if (!figure) throw new Error(`${slug} has no figure on the home page`)
  const text = document.createElement('div')
  const line = (className: string, textContent: string) => text.append(Object.assign(document.createElement('p'), { className, textContent }))
  line('share-title', post?.querySelector('h2, h3')?.textContent ?? '')
  line('share-by', 'blog.cashil.dev')
  document.body.replaceChildren(text, figure)
}, slug)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: join(import.meta.dirname, '..', 'posts', slug, 'share.png') })
await browser.close()
