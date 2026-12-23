#!/usr/bin/env node
// Build blog.cashil.dev into dist/site/ (deploy with scripts/publish.ts).
//   node scripts/site.ts             published posts only (drafts left out)
//   node scripts/site.ts --drafts    drafts too, each with a banner (for a preview)
//   node scripts/site.ts --no-decks  skip the Slidev builds (quick look at the pages)
//   node scripts/site.ts --fresh     ignore the deck cache
// Pages: / (posts and the latest reading), /posts/<slug>/ (the article, its deck and its
// numbered sources), /slides/<slug>/ (the deck), /series/<key>/ (the posts of one series in
// site.json), /reading/ (the reading list), /ai/ (the AI labels, after 0rwx.com), /feed.xml.
// The source rules (posts.ts) run first; the build stops when one fails.
import { spawn } from 'node:child_process'
import { createHash, type Hash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, sep } from 'node:path'
import MarkdownIt from 'markdown-it'
import { CITE, THEME, VIS, checkAll, parseVis, root, type Post, type SiteConfig } from './posts.ts'
import { buildArticleVis } from './article-build.ts'
import { rewriteDeckIndex } from './deck-page.ts'
import { attr, cite, esc, longDate, postLinks, readingRow, sourcesSection, topicIndex } from './sources-list.ts'
import { DECK_INPUTS, publicSlides } from './deck-public.ts'
import { homeParts, postRow } from './home.ts'
import { NOT_FOUND, SKIP_LINK, fontPreloads, linkPreview, notFound } from './shell.ts'
import { smartQuotes } from './prose.ts'
import { terms } from './glossary.ts'
import { cardScript, glossaryCards } from './glossary-html.ts'
import { siteHeader } from './menu.ts'

const require = createRequire(join(root, 'package.json'))
const config: SiteConfig = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))
const out = join(root, 'dist', 'site')
const cacheFile = join(root, 'dist', 'deck-cache.json')
const theme = THEME
// What the decks depend on besides their post and the theme: the deck build and its public
// settings (scripts/deck-public.ts). A change to them rebuilds every deck.
const DECK_VERSION = DECK_INPUTS

const args = process.argv.slice(2)
const withDrafts = args.includes('--drafts')
const noDecks = args.includes('--no-decks')
const fresh = args.includes('--fresh')

const posix = (p: string) => p.split(sep).join('/')

const { posts: allPosts, list, errors } = checkAll()
if (errors.length) {
  console.error(`source check failed:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
const posts = allPosts.filter((p) => withDrafts || !p.draft)

// ---------- page shell ----------

const CSS_VERSION = createHash('sha256').update(readFileSync(join(root, 'scripts', 'site.css'))).digest('hex').slice(0, 8)

interface Page { title: string, content: string, description?: string, path?: string, head?: string, band?: string, image?: string }
function page({ title, content, description = '', path = '/', head = '', band = '', image = '' }: Page) {
  // Stryker disable next-line all: site.ts builds the whole site when imported, so no unit test reaches this line. Without it the quotes stay straight and lint/prose-check.ts fails in CI.
  return smartQuotes(shell({ title, content, description, path, head, band, image }))
}

function shell({ title, content, description, path, head, band, image }: Required<Page>) {
  // Stryker disable next-line all: site.ts builds the whole site when imported; the header itself is tested in test/menu.test.ts, and lint/menu-check.ts fails on every page without it.
  const header = siteHeader({ title: config.title, portfolio: config.portfolio, path })
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<link rel="canonical" href="${config.domain}${path}">
${linkPreview({ title: title.replace(` · ${config.title}`, ''), description, url: `${config.domain}${path}`, image: image && `${config.domain}${image}` })}
<link rel="alternate" type="application/atom+xml" title="${esc(config.title)}" href="/feed.xml">
${fontPreloads(path)}
<link rel="stylesheet" href="/site.css?v=${CSS_VERSION}">
${head}</head>
<body>
${SKIP_LINK}
${band ? `<div class="band">\n${header}\n${band}\n</div>` : header}
<main id="main">
${content}
</main>
<footer class="foot">
<p>Written by <a href="${config.portfolio}">${esc(config.author)}</a>. Text and slides are licensed <a class="nowrap" href="${config.licence.url}" rel="license">${esc(config.licence.name)}</a>, and quotes belong to the people quoted. <a href="/feed.xml">Feed</a>.</p>
</footer>
</body>
</html>
`
}

function write(sitePath: string, html: string) {
  const file = join(out, ...sitePath.split('/').filter(Boolean), sitePath.endsWith('/') ? 'index.html' : '')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

// ---------- posts ----------

const md = new MarkdownIt({ html: true, linkify: false, typographer: false })
const linkOpen = md.renderer.rules.link_open ?? ((t, i, o, e, s) => s.renderToken(t, i, o))
md.renderer.rules.link_open = (tokens, i, o, env, self) => {
  if (/^https?:/.test(tokens[i].attrGet('href') ?? '')) tokens[i].attrSet('rel', 'noopener')
  return linkOpen(tokens, i, o, env, self)
}
md.renderer.rules.html_block = (t, i) => t[i].content.replace(/<!--[\s\S]*?-->\n?/g, '')
// Headings get an id from their text, so the contents can link to them.
const slugify = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
md.renderer.rules.heading_open = (tokens, i, o, env, self) => {
  const text = (tokens[i + 1].children ?? []).filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('')
  const id = slugify(text)
  tokens[i].attrSet('id', id)
  if (tokens[i].tag === 'h2') env.toc?.push({ id, text })
  return self.renderToken(tokens, i, o)
}

// A ::: vis block becomes a figure that scripts/article/main.ts brings to life. The caption keeps
// its citations (cite() turns them into links next); step lines are plain text.
function visFigures(post: Post, body: string) {
  let count = 0
  const out = body.replace(VIS, (_, name: string, steps: string | undefined, inner: string) => {
    count += 1
    const v = parseVis(name, steps, inner)
    const labels = v.labels.map((l) => l.replace(CITE, '').trim())
    return `<figure class="vis" data-vis="${post.slug}/${v.name}" data-steps="${v.steps}"${v.buttons ? ' data-buttons' : ''} data-props="${attr(v.props)}" data-labels="${attr(['', ...labels])}">
<div class="vis-mount"><noscript>This figure needs JavaScript.</noscript></div>
<figcaption>${esc(v.caption)}</figcaption>
</figure>`
  })
  return { body: out, figures: count }
}

// The post's picture for link previews, copied next to its page. Empty when it has none.
function shareImage({ map, slug }: Post) {
  const file = join(map, 'share.png')
  if (!existsSync(file)) return ''
  mkdirSync(join(out, 'posts', slug), { recursive: true })
  copyFileSync(file, join(out, 'posts', slug, 'share.png'))
  return `/posts/${slug}/share.png`
}

function postPage(post: Post, vis: Awaited<ReturnType<typeof buildArticleVis>>) {
  const figs = visFigures(post, post.body)
  const { body, order } = cite(post, figs.body)
  const env: { toc: { id: string, text: string }[] } = { toc: [] }
  const words = terms(post)
  const html = md.render(body, env)
  const toc = env.toc.length > 2 ? `<nav class="toc" aria-label="Contents">
<ol>
${env.toc.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join('\n')}
${post.deck ? '<li><a href="#slides">The slides</a></li>' : ''}
<li><a href="#sources">Sources</a></li>
</ol>
</nav>` : ''
  const deck = post.deck ? `<section class="slides" id="slides">
<h2>The slides</h2>
<div class="deck-frame"><iframe src="/slides/${post.slug}/" title="Slides: ${esc(post.title)}" loading="lazy" allowfullscreen></iframe></div>
<div class="deck-bar"><div class="deck-step"><button type="button" data-key="ArrowLeft" aria-label="Previous step">←</button><span class="deck-at" aria-live="polite">1</span><button type="button" data-key="ArrowRight" aria-label="Next step">→</button></div><div class="deck-links"><a class="button fill" href="/slides/${post.slug}/">Full screen</a></div></div>
<script>${DECK_BAR}</script>
</section>` : ''
  // Marks the section in view in the contents.
  const spy = toc ? `<script>(()=>{const l=new Map([...document.querySelectorAll('.toc a')].map((a)=>[a.hash.slice(1),a]));const s=[...l.keys()].map((id)=>document.getElementById(id)).filter(Boolean);let c;const f=()=>{let x=s[0];for(const e of s){if(e.getBoundingClientRect().top<innerHeight*0.3)x=e}if(x&&x!==c){c=x;l.forEach((a,id)=>id===x.id?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))}};addEventListener('scroll',f,{passive:true});f()})()</script>` : ''
  const head = figs.figures && vis ? `${vis.css.map((c) => `<link rel="stylesheet" href="${c}">`).join('\n')}\n<script type="module" src="${vis.js}"></script>\n` : ''
  write(`/posts/${post.slug}/`, page({
    title: `${post.title} · ${config.title}`,
    description: post.summary,
    path: `/posts/${post.slug}/`,
    head,
    image: shareImage(post),
    content: `${post.draft ? '<p class="draft">Draft: not published yet.</p>\n' : ''}<section class="intro-panel">
<p class="meta"><time datetime="${post.date}">${longDate(post.date)}</time>${post.series ? ` · <a href="/series/${post.series}/">${esc(config.series[post.series].title)}</a>` : ''}</p>
<h1>${esc(post.title)}</h1>
<p class="lead">${esc(post.summary)}</p>
${postLinks(post, order.length, aiBadge(post.ai))}
</section>
<div class="post-grid">
${toc}
<div class="post-main">
<article class="post">
${html}
</article>
${deck}
${sourcesSection(post, order)}
</div>
</div>
${words.length ? `${glossaryCards(words)}\n${cardScript()}` : ''}
${spy}`,
  }))
}

// ---------- AI labels (0rwx.com, badges public domain) ----------

const aiLevels = config.ai.levels
// The badge SVG uses currentColor, so it's inlined to follow the text colour (light and dark).
const aiSvg = (level: string) => readFileSync(join(root, 'ai-badges', `AI-${level}.svg`), 'utf8')
  .replace(/<svg /, '<svg aria-hidden="true" focusable="false" ').replace(/ width="\d+" height="\d+"/, '')
const aiBadge = (ai: string | null, level = ai ?? '') => `<a class="ai-badge" href="/ai/" title="${esc(aiLevels[level].means)}">${aiSvg(level)}<span>${esc(aiLevels[level].label)}</span></a>`

function aiPage() {
  write('/ai/', page({
    title: `How much AI · ${config.title}`,
    description: 'What the AI label on each post means.',
    path: '/ai/',
    content: `<section class="intro-panel">
<h1>How much AI</h1>
<p class="lead">Every post says how much AI was involved in writing it. The ideas and the opinions are always mine. The labels come from <a href="${config.ai.about}">0rwx.com</a>.</p>
</section>
<ul class="ai-levels">
${Object.keys(aiLevels).map((k) => `<li id="${k}">${aiSvg(k)}<div><p class="name">${esc(aiLevels[k].label)}</p><p>${esc(aiLevels[k].means)}</p></div></li>`).join('\n')}
</ul>`,
  }))
}

// ---------- home, reading list, feed ----------

function home() {
  const { older, featured, band } = homeParts(posts, config)
  write('/', page({
    title: config.title,
    description: 'Posts by Casper Hildebrand about building software with AI agents.',
    band,
    content: `${featured}
${older.length ? `<section class="block">\n<h2>Earlier posts</h2>\n<ul class="list">\n${older.map(postRow).join('\n')}\n</ul>\n</section>` : ''}
${seriesKeys().length > 1 ? `<section class="block">\n<h2>Series</h2>\n<ul class="list">\n${seriesKeys().map(seriesRow).join('\n')}\n</ul>\n</section>` : ''}
<section class="block">
<h2>From my reading list</h2>
<ul class="list">
${list.slice(0, 5).map((r) => readingRow({ ...r, note: '' })).join('\n')}
</ul>
<p><a href="/reading/">The whole reading list</a></p>
</section>`,
  }))
}

// The reading list grouped by category (categories.reading in site.json, in that order),
// newest first within each group.
function readingGroups() {
  const cats = config.categories.reading
  const groups = Object.keys(cats).map((c) => ({ c, items: list.filter((r) => r.category === c) })).filter((g) => g.items.length)
  return `${topicIndex(groups, cats)}
${groups.map((g) => `<section class="block rl-group" id="${g.c}">
<h2>${esc(cats[g.c])}</h2>
<ul class="list reading">
${g.items.map(readingRow).join('\n')}
</ul>
</section>`).join('\n')}`
}

function reading() {
  write('/reading/', page({
    title: `Reading list · ${config.title}`,
    description: 'Articles and talks worth reading, mostly about building software with AI agents.',
    path: '/reading/',
    content: `<section class="intro-panel">
<h1>Reading list</h1>
<p class="lead">Articles and talks I found worth reading, mostly about building software with AI agents.</p>
</section>
${readingGroups()}`,
  }))
}

// A series is listed once it has a post on the site.
const seriesKeys = () => Object.keys(config.series ?? {}).filter((k) => posts.some((p) => p.series === k))
function seriesRow(k: string) {
  const n = posts.filter((p) => p.series === k).length
  return `<li><a href="/series/${k}/"><span class="name">${esc(config.series[k].title)}</span><span class="sub">${esc(config.series[k].description)}</span><span class="when">${n} ${n === 1 ? 'post' : 'posts'}</span></a></li>`
}
function seriesPages() {
  for (const k of seriesKeys()) {
    const s = config.series[k]
    write(`/series/${k}/`, page({
      title: `${s.title} · ${config.title}`,
      description: s.description,
      path: `/series/${k}/`,
      content: `<section class="intro-panel">
<h1>${esc(s.title)}</h1>
<p class="lead">${esc(s.description)}</p>
</section>
<ul class="list">
${posts.filter((p) => p.series === k).map(postRow).join('\n')}
</ul>`,
    }))
  }
}

function feed() {
  const updated = posts[0]?.date ?? new Date().toISOString().slice(0, 10)
  const entries = posts.map((p) => `<entry><title>${esc(p.title)}</title><link href="${config.domain}/posts/${p.slug}/"/><id>${config.domain}/posts/${p.slug}/</id><updated>${p.date}T00:00:00Z</updated><summary>${esc(p.summary)}</summary></entry>`)
  writeFileSync(join(out, 'feed.xml'), `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>${esc(config.title)}</title><link href="${config.domain}/"/><link rel="self" href="${config.domain}/feed.xml"/><id>${config.domain}/</id><updated>${updated}T00:00:00Z</updated><author><name>${esc(config.author)}</name></author>
${entries.join('\n')}
</feed>
`)
}

// ---------- fonts, CSS and headers ----------

const FONTS: [family: string, weight: string, file: string][] = [
  ['Bricolage Grotesque', '800', '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2'],
  ['Figtree', '400', '@fontsource/figtree/files/figtree-latin-400-normal.woff2'],
  ['Figtree', '600', '@fontsource/figtree/files/figtree-latin-600-normal.woff2'],
  ['Figtree', '700', '@fontsource/figtree/files/figtree-latin-700-normal.woff2'],
  ['Source Serif 4', '400', '@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2'],
  ['Source Serif 4', '600', '@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2'],
  ['Source Serif 4', '400-italic', '@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff2'],
]
function assets() {
  mkdirSync(join(out, 'fonts'), { recursive: true })
  const faces = FONTS.map(([family, w, mod]) => {
    const name = `${family.toLowerCase().replace(/\s+/g, '-')}-${w}.woff2`
    copyFileSync(require.resolve(mod), join(out, 'fonts', name))
    const [weight, style = 'normal'] = String(w).split('-')
    return `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};font-display:swap;src:url(/fonts/${name}) format("woff2")}`
  })
  writeFileSync(join(out, 'site.css'), `${faces.join('\n')}\n${readFileSync(join(root, 'scripts', 'site.css'), 'utf8')}`)
  writeFileSync(join(out, '_headers'), '/slides/*/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.domain}/sitemap.xml\n`)
  const urls = ['/', '/reading/', '/ai/', ...seriesKeys().map((k) => `/series/${k}/`), ...posts.map((p) => `/posts/${p.slug}/`)]
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${config.domain}${u}</loc></url>`).join('\n')}\n</urlset>\n`)
}

// ---------- decks ----------

function hashDir(dir: string, h: Hash) {
  for (const name of readdirSync(dir).sort()) {
    if (['node_modules', '.slidev', '.site-slides.md', 'dist'].includes(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) hashDir(p, h)
    else h.update(posix(relative(root, p))).update(readFileSync(p))
  }
  return h
}
const shared = hashDir(theme, createHash('sha256')).update(readFileSync(join(root, 'pnpm-lock.yaml'))).update(String(DECK_VERSION)).digest('hex')

// The controls under an embedded deck. The deck is on the same site, so the buttons send it the
// arrow keys (that keeps Slidev's clicks), Slidev's own bar is hidden inside the frame, and the
// counter follows the deck's address. Full screen opens the deck itself.
const DECK_BAR = `(()=>{const f=document.querySelector('.deck-frame iframe'),at=document.querySelector('.deck-at');if(!f)return;let total='';const ring=()=>f.parentElement.classList.toggle('in-use',document.activeElement===f);addEventListener('blur',ring);addEventListener('focus',ring);document.addEventListener('focusin',ring);const show=()=>{try{const w=f.contentWindow,m=w.location.hash.match(/^#\\/(\\d+)/);if(!total){const t=w.document.querySelector('nav')?.textContent.match(/\\/\\s*(\\d+)/);if(t)total=t[1]}at.textContent=(m?m[1]:'1')+(total?' / '+total:'')}catch(e){}};f.addEventListener('load',()=>{const d=f.contentDocument,st=d.createElement('style');st.textContent='.slidev-slide-container>.absolute.bottom-0.left-0{display:none!important}';d.head.append(st);f.contentWindow.addEventListener('hashchange',show);setTimeout(show,400)});document.querySelectorAll('.deck-step button').forEach((b)=>b.addEventListener('click',()=>{const w=f.contentWindow;for(const t of['keydown','keyup'])w.dispatchEvent(new w.KeyboardEvent(t,{key:b.dataset.key,code:b.dataset.key,bubbles:true}));setTimeout(show,150)}))})()`

function buildDeck(post: Post): Promise<{ ok: boolean, log: string }> {
  const tmp = join(post.map, '.site-slides.md')
  writeFileSync(tmp, publicSlides(post))
  const target = join(out, 'slides', post.slug)
  rmSync(target, { recursive: true, force: true })
  return new Promise((done) => {
    const p = spawn(process.execPath, [join(root, 'scripts', 'site-deck.ts'), tmp, target, `/slides/${post.slug}/`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
    let log = ''
    p.stdout.on('data', (d) => { log += d })
    p.stderr.on('data', (d) => { log += d })
    p.on('close', (status) => {
      rmSync(tmp, { force: true })
      if (status === 0) {
        rmSync(join(target, '_redirects'), { force: true })
        // Stryker disable next-line all: buildDeck runs Slidev, too slow for a unit test; without this call the deck has no <main> and lint/a11y-check.ts fails in CI.
        rewriteDeckIndex(target)
      }
      done({ ok: status === 0, log })
    })
  })
}

async function decks() {
  const cache: Record<string, string> = !fresh && existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}
  const failed: string[] = []
  for (const post of posts.filter((p) => p.deck)) {
    const h = hashDir(post.map, createHash('sha256').update(shared)).digest('hex')
    if (cache[post.slug] === h && existsSync(join(out, 'slides', post.slug, 'index.html'))) continue
    console.log(`deck: building ${post.slug}`)
    const r = await buildDeck(post)
    if (r.ok) cache[post.slug] = h
    else {
      delete cache[post.slug]
      failed.push(post.slug)
      console.error(`${post.slug} failed:\n${r.log.split('\n').slice(-25).join('\n')}`)
    }
    writeFileSync(cacheFile, JSON.stringify(cache, null, 1))
  }
  return failed
}

// ---------- checks ----------

function brokenLinks() {
  const bad: string[] = []
  const walk = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      if (statSync(p).isDirectory()) { if (dir !== join(out, 'slides')) walk(p) } else if (n.endsWith('.html')) {
        for (const [, url] of readFileSync(p, 'utf8').matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
          const target = join(out, ...url.split('/').filter(Boolean).map(decodeURI))
          const ok = url.endsWith('/') ? existsSync(join(target, 'index.html')) || (noDecks && url.startsWith('/slides/')) : existsSync(target)
          if (!ok) bad.push(`${posix(relative(out, p))} -> ${url}`)
        }
      }
    }
  }
  walk(out)
  return bad
}

// ---------- main ----------

mkdirSync(out, { recursive: true })
for (const n of readdirSync(out)) if (n !== 'slides') rmSync(join(out, n), { recursive: true, force: true })
if (existsSync(join(out, 'slides'))) {
  for (const n of readdirSync(join(out, 'slides'))) if (!posts.some((p) => p.slug === n && p.deck)) rmSync(join(out, 'slides', n), { recursive: true, force: true })
}
assets()
home()
reading()
aiPage()
// Stryker disable next-line all: site.ts builds the whole site when imported; without this line lint/a11y-check.ts fails in CI (no 404.html).
write(NOT_FOUND, page(notFound(config)))
const vis = await buildArticleVis(posts, join(out, 'vis'))
for (const p of posts) postPage(p, vis)
seriesPages()
feed()
const failed = noDecks ? [] : await decks()
const bad = brokenLinks()
const drafts = allPosts.filter((p) => p.draft).length
console.log(`site: ${posts.length} posts${withDrafts ? '' : ` (${drafts} drafts left out)`}, ${list.length} reading-list items in ${posix(relative(root, out))}`)
if (bad.length) console.error(`broken links:\n  ${bad.join('\n  ')}`)
if (failed.length) console.error(`decks failed: ${failed.join(', ')}`)
process.exit(bad.length || failed.length ? 1 : 0)
