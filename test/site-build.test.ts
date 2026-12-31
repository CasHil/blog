import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkAll } from '../scripts/posts.ts'
import { smartQuotes } from '../scripts/prose.ts'
import { esc } from '../scripts/sources-list.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'dist', 'site')
const config = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))
const read = (path: string) => readFileSync(join(out, path), 'utf8')
const published = checkAll().posts.filter((p) => !p.draft)

before(() => {
  const theme = join(root, 'slidev-brand', 'theme')
  if (!existsSync(join(theme, 'node_modules', 'gsap'))) {
    const install = spawnSync('pnpm', ['--dir', theme, 'install', '--no-lockfile'], { encoding: 'utf8' })
    assert.equal(install.status, 0, install.stderr)
  }
  const build = spawnSync(process.execPath, [join(root, 'scripts', 'site.ts'), '--no-decks'], { cwd: root, encoding: 'utf8' })
  assert.equal(build.status, 0, build.stderr)
})

test('the sitemap lists every page once, with the domain', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const series = Object.keys(config.series).filter((k) => published.some((p) => p.series === k)).map((k) => `/series/${k}/`)
  const expected = ['/', '/reading/', '/ai/', ...series, ...published.map((p) => `/posts/${p.slug}/`)].map((u) => `${config.domain}${u}`)
  assert.deepEqual(urls, expected)
})

test('robots.txt allows everything and points to the sitemap', () => {
  assert.equal(read('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.domain}/sitemap.xml\n`)
})

test('_headers makes fonts and deck assets immutable and every page nosniff', () => {
  const headers = read('_headers')
  assert.match(headers, /^\/slides\/\*\/assets\/\*\n {2}Cache-Control: public, max-age=31536000, immutable\n/)
  assert.match(headers, /\n\/fonts\/\*\n {2}Cache-Control: public, max-age=31536000, immutable\n/)
  assert.match(headers, /\n\/\*\n {2}X-Content-Type-Options: nosniff\n/)
})

test('site.css declares every font face and the files exist', () => {
  const css = read('site.css')
  const faces = [...css.matchAll(/@font-face\{font-family:"([^"]+)";font-weight:([\d ]+);font-style:(\w+);font-display:swap;src:url\(\/fonts\/([^)]+)\) format\("woff2"\)\}/g)]
  assert.equal(faces.length, 4)
  assert.ok(faces.some(([, family, weight, style]) => family === 'Source Serif 4' && weight === '400' && style === 'italic'))
  assert.ok(faces.some(([, family, weight, style]) => family === 'Gabarito' && weight === '400 900' && style === 'normal'))
  for (const [, , , , file] of faces) assert.ok(existsSync(join(out, 'fonts', file)), file)
  assert.ok(readdirSync(join(out, 'fonts')).includes('gabarito-400-900.woff2'))
  assert.ok(css.includes(readFileSync(join(root, 'scripts', 'site.css'), 'utf8')))
})

test('the feed has an entry per published post, newest first', () => {
  const feed = read('feed.xml')
  assert.match(feed, new RegExp(`<title>${config.title}</title><link href="${config.domain}/"/><link rel="self" href="${config.domain}/feed.xml"/>`))
  assert.match(feed, new RegExp(`<updated>${published[0].date}T00:00:00Z</updated><author><name>${config.author}</name></author>`))
  const entries = [...feed.matchAll(/<entry><title>[^<]*<\/title><link href="([^"]+)"\/><id>\1<\/id><updated>(\d{4}-\d\d-\d\d)T00:00:00Z<\/updated><summary>/g)]
  assert.deepEqual(entries.map((m) => m[1]), published.map((p) => `${config.domain}/posts/${p.slug}/`))
  assert.deepEqual(entries.map((m) => m[2]), published.map((p) => p.date))
})

test('every page has a canonical address, a stylesheet, a main and the footer', () => {
  const pages = ['index.html', 'reading/index.html', 'ai/index.html', ...published.map((p) => `posts/${p.slug}/index.html`)]
  for (const file of pages) {
    const html = read(file)
    const path = `/${file.replace('index.html', '')}`
    assert.ok(html.includes(`<link rel="canonical" href="${config.domain}${path}">`), file)
    assert.match(html, /<link rel="stylesheet" href="\/site\.css\?v=[0-9a-f]{8}">/)
    assert.match(html, /<main id="main">\n[\s\S]+\n<\/main>\n<footer class="foot">/)
    assert.ok(html.includes(`<a href="${config.portfolio}">${config.author}</a>`), file)
    assert.ok(html.includes(`<a href="${config.portfolio}/privacy">Privacy</a>`), file)
    assert.ok(html.includes(`rel="license">${config.licence.name}</a>`), file)
    assert.ok(html.includes('<link rel="alternate" type="application/atom+xml"'), file)
  }
})

test('a page without a description of its own has no description tag, one with has it', () => {
  assert.ok(!read('404.html').includes('<meta name="description"'))
  assert.ok(read('ai/index.html').includes('<meta name="description" content="What the AI label on each post means.">'))
  assert.ok(read('index.html').includes('<meta name="description" content="Posts by Casper Hildebrand about building software with AI agents.">'))
})

test('the home page has the band, the reading list excerpt and a link to all of it', () => {
  const html = read('index.html')
  assert.match(html, /<div class="band">\n[\s\S]+\n<\/div>\n<main/)
  assert.match(html, /<h2>From my reading list<\/h2>\n<ul class="list">\n(<li>.*<\/li>\n){5}<\/ul>/)
  assert.ok(html.includes('<p><a href="/reading/">The whole reading list</a></p>'))
  assert.ok(!html.split('<h2>From my reading list</h2>')[1].includes('class="sub"'))
})

test('the AI page lists every level', () => {
  const html = read('ai/index.html')
  for (const [key, level] of Object.entries<{ label: string, means: string }>(config.ai.levels)) {
    assert.ok(html.includes(`<li id="${key}">`), key)
    assert.ok(html.includes(`<p class="name">${level.label}</p>`), key)
  }
  assert.ok(html.includes(`<a href="${config.ai.about}">0rwx.com</a>`))
})

test('the series page lists its posts', () => {
  const key = Object.keys(config.series)[0]
  const html = read(`series/${key}/index.html`)
  assert.ok(html.includes(`<title>${config.series[key].title} · ${config.title}</title>`))
  for (const post of published.filter((p) => p.series === key)) assert.ok(html.includes(`/posts/${post.slug}/`), post.slug)
})

test('a post page has its title, date, summary, contents and numbered sources', () => {
  for (const post of published) {
    const html = read(`posts/${post.slug}/index.html`)
    assert.ok(html.includes(smartQuotes(`<title>${esc(post.title)} · ${config.title}</title>`)), post.slug)
    assert.ok(html.includes(smartQuotes(`<p class="lead">${esc(post.summary)}</p>`)), post.slug)
    assert.ok(html.includes(`<time datetime="${post.date}">`), post.slug)
    assert.match(html, /<span class="nowrap">\d+ min read<\/span>/)
    assert.ok(html.includes('<section class="sources" id="sources">'), post.slug)
    assert.ok(!html.includes('Draft: not published yet.'), post.slug)
    assert.match(html, /<a href="#sources">\d+ sources<\/a>/)
    if (post.series) assert.ok(html.includes(`<a class="nowrap" href="/series/${post.series}/">`), post.slug)
    const navs = [...html.matchAll(/<nav class="toc"[\s\S]*?<\/nav>/g)]
    const headings = (readFileSync(join(root, 'posts', post.slug, 'post.md'), 'utf8').match(/^## /gm) ?? []).length
    assert.equal(navs.length, headings > 2 ? 1 : 0, post.slug)
    for (const [toc] of navs) assert.ok(toc.includes('<li><a href="#sources">Sources</a></li>'), post.slug)
  }
})

test('the 404 page is written under its own name', () => {
  assert.match(read('404.html'), /<h1>/)
})
