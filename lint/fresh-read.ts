#!/usr/bin/env node
// What a fresh reader of a post gets, and the mark that they read it: see scripts/fresh-read.ts.
//   node lint/fresh-read.ts <dist-dir> <slug> <folder>   post.txt and a picture of each figure
//   node lint/fresh-read.ts --done <slug>                writes `read:` in the post's frontmatter
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { postFingerprint } from '../scripts/fresh-read.ts'
import { readPosts } from '../scripts/posts.ts'

const [first, second, folder] = process.argv.slice(2)

function markRead(slug: string) {
  const post = readPosts().find((p) => p.slug === slug)
  if (!post) throw new Error(`no post posts/${slug}`)
  const file = join(post.map, 'post.md')
  const [, meta, rest] = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?\n)(---\n[\s\S]*)$/) ?? []
  writeFileSync(file, `---\n${meta.replace(/^read: .*\n/m, '')}read: "${postFingerprint(post)}"\n${rest}`)
}

async function saveForReader(dist: string, slug: string, out: string) {
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
  // The built files answer for a made-up address, so no server is needed.
  await page.route('**/*', (route) => {
    const { pathname } = new URL(route.request().url())
    const file = join(dist, pathname.endsWith('/') ? `${pathname}index.html` : pathname)
    return existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.goto(`http://blog.test/posts/${slug}/`, { waitUntil: 'networkidle' })
  const figures = await page.locator('main figure').all()
  for (const [i, figure] of figures.entries()) {
    await figure.screenshot({ path: join(out, `figure-${i + 1}.png`) })
    await figure.evaluate((el, n) => el.prepend(`[figure-${n}.png]`), i + 1)
  }
  writeFileSync(join(out, 'post.txt'), await page.locator('main').innerText())
  await browser.close()
  console.log(`post.txt and ${figures.length} figures in ${out}`)
}

if (first === '--done' && second) markRead(second)
else if (first && second && folder) await saveForReader(resolve(first), second, resolve(folder))
else { console.error('usage: node fresh-read.ts <dist-dir> <slug> <folder>, or --done <slug>'); process.exit(2) }
