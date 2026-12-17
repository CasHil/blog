#!/usr/bin/env node
// Build blog.cashil.dev into dist/site/ (deploy with scripts/publish.mjs).
//   node scripts/site.mjs             published posts only (drafts left out)
//   node scripts/site.mjs --drafts    drafts too, each with a banner (for a preview)
//   node scripts/site.mjs --no-decks  skip the Slidev builds (quick look at the pages)
//   node scripts/site.mjs --fresh     ignore the deck cache
// Pages: / (posts and the latest reading), /posts/<slug>/ (the article, its deck and its
// numbered sources), /slides/<slug>/ (the deck), /series/<key>/ (the posts of one series in
// site.json), /reading/ (the reading list), /ai/ (the AI labels, after 0rwx.com), /feed.xml.
// The source rules (posts.mjs) run first; the build stops when one fails.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { CITE, VIS, checkAll, parseVis, root } from './posts.mjs'
import { buildArticleVis } from './article-build.mjs'

const require = createRequire(join(root, 'package.json'))
const MarkdownIt = require('markdown-it')
const config = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))
const out = join(root, 'dist', 'site')
const cacheFile = join(root, 'dist', 'deck-cache.json')
const theme = resolve(root, '..', 'slidev-brand', 'theme')
// Bump when the deck build or its post-processing changes, so cached decks are rebuilt.
const DECK_VERSION = 2

const args = process.argv.slice(2)
const withDrafts = args.includes('--drafts')
const noDecks = args.includes('--no-decks')
const fresh = args.includes('--fresh')

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const posix = (p) => p.split(sep).join('/')
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
function longDate(d) {
  const [y, m, day] = String(d).split('-')
  if (!m) return y
  return day ? `${Number(day)} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`
}

const { posts: allPosts, list, errors } = checkAll()
if (errors.length) {
  console.error(`source check failed:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
const posts = allPosts.filter((p) => withDrafts || !p.draft)

// ---------- page shell ----------

const CSS_VERSION = createHash('sha256').update(readFileSync(join(root, 'scripts', 'site.css'))).digest('hex').slice(0, 8)

// Every page shows which section it belongs to (NN/g: "where am I?"): posts and series pages
// under Posts, the reading list under Reading list.
const section = (path) => (path.startsWith('/reading/') ? '/reading/' : path === '/' || path.startsWith('/posts/') || path.startsWith('/series/') ? '/' : '')
const navLink = (href, label, path) => `<a href="${href}"${section(path) === href ? ' aria-current="page"' : ''}>${label}</a>`

function page({ title, content, description = '', path = '/', head = '', band = '' }) {
  const header = `<header class="top"><a class="brand" href="/">${esc(config.title)}<span class="brand-sub">Blog</span></a><nav class="top-nav" aria-label="Site">${navLink('/', 'Posts', path)}${navLink('/reading/', 'Reading list', path)}<a href="${config.portfolio}">Portfolio<span class="ext" aria-hidden="true">↗</span></a></nav></header>`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<link rel="canonical" href="${config.domain}${path}">
<link rel="alternate" type="application/atom+xml" title="${esc(config.title)}" href="/feed.xml">
<link rel="preload" href="/fonts/bricolage-grotesque-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v=${CSS_VERSION}">
${head}</head>
<body>
${band ? `<div class="band">\n${header}\n${band}\n</div>` : header}
<main>
${content}
</main>
<footer class="foot">
<p>Written by <a href="${config.portfolio}">${esc(config.author)}</a>. Every claim links to its source, and every post says <a href="/ai/">how much AI</a> went into it. Text and slides are licensed <a href="${config.licence.url}" rel="license">${esc(config.licence.name)}</a>; quotes belong to the people quoted. <a href="/feed.xml">Feed</a>.</p>
</footer>
</body>
</html>
`
}

function write(sitePath, html) {
  const file = join(out, ...sitePath.split('/').filter(Boolean), sitePath.endsWith('/') ? 'index.html' : '')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

// ---------- posts ----------

const md = new MarkdownIt({ html: true, linkify: false, typographer: false })
const linkOpen = md.renderer.rules.link_open ?? ((t, i, o, e, s) => s.renderToken(t, i, o))
md.renderer.rules.link_open = (tokens, i, o, env, self) => {
  if (/^https?:/.test(tokens[i].attrGet('href'))) tokens[i].attrSet('rel', 'noopener')
  return linkOpen(tokens, i, o, env, self)
}
md.renderer.rules.html_block = (t, i) => t[i].content.replace(/<!--[\s\S]*?-->\n?/g, '')
// Headings get an id from their text, so the contents can link to them.
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
md.renderer.rules.heading_open = (tokens, i, o, env, self) => {
  const text = tokens[i + 1].children.filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('')
  const id = slugify(text)
  tokens[i].attrSet('id', id)
  if (tokens[i].tag === 'h2') env.toc?.push({ id, text })
  return self.renderToken(tokens, i, o)
}

// A ::: vis block becomes a figure that scripts/article/main.ts brings to life. The caption keeps
// its citations (cite() turns them into links next); step lines are plain text.
function visFigures(post, body) {
  let count = 0
  const out = body.replace(VIS, (_, name, steps, inner) => {
    count += 1
    const v = parseVis(name, steps, inner)
    const labels = v.labels.map((l) => l.replace(CITE, '').trim())
    const attr = (o) => esc(JSON.stringify(o))
    return `<figure class="vis" data-vis="${post.slug}/${v.name}" data-steps="${v.steps}" data-props="${attr(v.props)}" data-labels="${attr(['', ...labels])}">
<div class="vis-mount"><noscript>This figure needs JavaScript.</noscript></div>
<figcaption>${esc(v.caption)}</figcaption>
</figure>`
  })
  return { body: out, figures: count }
}

// Replace [@a; @b] with numbered links to the sources list, numbered by first use.
function cite(post, text) {
  const order = []
  const uses = new Map()
  const body = text.replace(CITE, (_, group) => {
    const keys = group.split(';').map((k) => k.trim().replace(/^@/, ''))
    const links = keys.map((k) => {
      if (!order.includes(k)) order.push(k)
      const n = order.indexOf(k) + 1
      const use = (uses.get(k) ?? 0) + 1
      uses.set(k, use)
      const s = post.sources[k]
      return `<a href="#src-${k}" id="cite-${k}-${use}" title="${esc(`${s.author}, ${s.title}`)}">${n}</a>`
    })
    return `<sup class="cite">[${links.join(', ')}]</sup>`
  })
  return { body, order, uses }
}

function sourceItem(post, k, uses, n) {
  const s = post.sources[k]
  const title = s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>` : `<cite>${esc(s.title)}</cite>`
  const bits = [`${esc(s.author)}, ${title}`]
  if (s.where && s.url) bits.push(esc(s.where))
  else if (s.where) bits.push(esc(s.where))
  else if (s.published) bits.push(longDate(s.published))
  const extra = []
  if (s.via) {
    const v = post.sources[s.via]
    const vt = v.url ? `<a href="${esc(v.url)}" rel="noopener">${esc(v.title)}</a>` : esc(v.title)
    extra.push(`Quoted via ${esc(v.author)}, ${vt}.`)
  }
  if (s.note) extra.push(esc(s.note))
  if (s.accessed) extra.push(`Checked ${longDate(s.accessed)}.`)
  const back = Array.from({ length: uses.get(k) ?? 0 }, (_, i) => `<a class="back" href="#cite-${k}-${i + 1}" aria-label="Back to citation ${i + 1}">↩</a>`).join(' ')
  // The number is the one the citations in the text show. Sources only reached through another
  // source's "via" have no number.
  const num = n ? `<span class="src-n">${n}</span>` : '<span class="src-n" aria-label="Not cited directly">·</span>'
  return `<li id="src-${k}">${num}<div><p>${bits.join('. ')}. ${back}</p>${extra.length ? `<p class="src-extra">${extra.join(' ')}</p>` : ''}</div></li>`
}

// The sources of a post, grouped by category (categories.sources in site.json, in that order).
// Within a group they keep their citation numbers, in number order.
function sourcesSection(post, order, uses, viaOnly) {
  const cats = config.categories.sources
  const groups = Object.keys(cats).map((c) => ({
    c,
    keys: [...order, ...viaOnly].filter((k) => post.sources[k].category === c),
  })).filter((g) => g.keys.length)
  const total = order.length + viaOnly.length
  const index = groups.map((g) => `<a href="#sources-${g.c}">${esc(cats[g.c])}</a><span class="count">${g.keys.length}</span>`).join('')
  return `<section class="sources" id="sources">
<h2>Sources</h2>
<p class="src-lead">${total} sources, grouped by kind. The numbers match the citations in the text.</p>
<nav class="src-index" aria-label="Kinds of source">${index}</nav>
${groups.map((g) => `<section class="src-group" id="sources-${g.c}" aria-labelledby="sources-${g.c}-h">
<h3 id="sources-${g.c}-h">${esc(cats[g.c])}</h3>
<ol class="src-list">
${g.keys.map((k) => sourceItem(post, k, uses, order.includes(k) ? order.indexOf(k) + 1 : 0)).join('\n')}
</ol>
</section>`).join('\n')}
</section>`
}

function postPage(post, vis) {
  const figs = visFigures(post, post.body)
  const { body, order, uses } = cite(post, figs.body)
  // Sources only reached through another source's "via" still get listed, after the cited ones.
  const viaOnly = Object.keys(post.sources).filter((k) => !order.includes(k))
  const env = { toc: [] }
  const html = md.render(body, env)
  const toc = env.toc.length > 2 ? `<nav class="toc" aria-label="Contents">
<p class="toc-title">Contents</p>
<ol>
${env.toc.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join('\n')}
${post.deck ? '<li><a href="#slides">The slides</a></li>' : ''}
<li><a href="#sources">Sources</a></li>
</ol>
</nav>` : ''
  const deck = post.deck ? `<section class="slides" id="slides">
<h2>The slides</h2>
<p>The talk this post comes from. Step through it here, or open it full screen. Presenter view shows the next slide and a timer, for when you give the talk yourself.</p>
<div class="deck-frame"><iframe src="/slides/${post.slug}/" title="Slides: ${esc(post.title)}" loading="lazy" allowfullscreen></iframe></div>
<div class="deck-bar"><div class="deck-step"><button type="button" data-key="ArrowLeft" aria-label="Previous step">←</button><span class="deck-at" aria-live="polite">1</span><button type="button" data-key="ArrowRight" aria-label="Next step">→</button></div><div class="deck-links"><a class="button fill" href="/slides/${post.slug}/">Full screen</a><a class="button line" href="/slides/${post.slug}/#/presenter/1">Presenter view</a></div></div>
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
    content: `${post.draft ? '<p class="draft">Draft: not published yet.</p>\n' : ''}<section class="intro-panel">
<p class="meta"><time datetime="${post.date}">${longDate(post.date)}</time>${post.series ? ` · <a href="/series/${post.series}/">${esc(config.series[post.series].title)}</a>` : ''}</p>
<h1>${esc(post.title)}</h1>
<p class="lead">${esc(post.summary)}</p>
<div class="actions">${post.deck ? `<a class="button fill" href="/slides/${post.slug}/">Slides</a>` : ''}<a class="button line" href="#sources">${order.length + viaOnly.length} sources</a>${aiBadge(post.ai)}</div>
</section>
<div class="post-grid">
${toc}
<div class="post-main">
<article class="post">
${html}
</article>
${deck}
${sourcesSection(post, order, uses, viaOnly)}
</div>
</div>
${spy}`,
  }))
}

// ---------- AI labels (0rwx.com, badges public domain) ----------

const aiLevels = config.ai.levels
// The badge SVG uses currentColor, so it's inlined to follow the text colour (light and dark).
const aiSvg = (level) => readFileSync(join(root, 'ai-badges', `AI-${level}.svg`), 'utf8')
  .replace(/<svg /, '<svg aria-hidden="true" focusable="false" ').replace(/ width="\d+" height="\d+"/, '')
const aiBadge = (level) => `<a class="ai-badge" href="/ai/" title="${esc(aiLevels[level].means)}">${aiSvg(level)}<span>${esc(aiLevels[level].label)}</span></a>`

function aiPage() {
  write('/ai/', page({
    title: `How much AI · ${config.title}`,
    description: 'What the AI label on each post means.',
    path: '/ai/',
    content: `<section class="intro-panel">
<h1>How much AI</h1>
<p class="lead">Every post carries a label that says how much AI was involved in writing it. The ideas and the opinions are always mine. The labels come from <a href="${config.ai.about}">0rwx.com</a>, which names them after unix file permissions: can the AI read the work, write it, or does it run the whole thing.</p>
</section>
<ul class="ai-levels">
${Object.keys(aiLevels).map((k) => `<li id="${k}">${aiSvg(k)}<div><p class="name">${esc(aiLevels[k].label)}</p><p>${esc(aiLevels[k].means)}</p></div></li>`).join('\n')}
</ul>`,
  }))
}

// ---------- home, reading list, feed ----------

const postRow = (p) => `<li><a href="/posts/${p.slug}/"><span class="name">${esc(p.title)}</span><span class="sub">${esc(p.summary)}</span><span class="when"><time datetime="${p.date}">${longDate(p.date)}</time>${p.series ? ` · ${esc(config.series[p.series].title)}` : ''}${p.deck ? ' · slides' : ''} · ${esc(aiLevels[p.ai].label)}${p.draft ? ' · draft' : ''}</span></a></li>`

function readingRow(r) {
  const meta = [esc(r.author), r.published ? longDate(r.published) : ''].filter(Boolean).join(', ')
  // The category heading does the grouping, so the tags stay in the YAML and off the page.
  return `<li><a href="${esc(r.url)}" rel="noopener"><span class="name">${esc(r.title)}</span><span class="when">${meta}</span>${r.note ? `<span class="sub">${esc(r.note)}</span>` : ''}</a></li>`
}

function home() {
  const [latest, ...older] = posts
  const featured = latest ? `<section class="featured" aria-labelledby="latest">
<p class="kicker">Latest post · <time datetime="${latest.date}">${longDate(latest.date)}</time></p>
<h2 id="latest"><a href="/posts/${latest.slug}/">${esc(latest.title)}</a></h2>
<p class="sub">${esc(latest.summary)}</p>
<div class="actions"><a class="button fill" href="/posts/${latest.slug}/">Read the post</a>${latest.deck ? `<a class="button line" href="/slides/${latest.slug}/">Slides</a>` : ''}</div>
<p class="when">${latest.series ? `Series: <a href="/series/${latest.series}/">${esc(config.series[latest.series].title)}</a> · ` : ''}<a href="/ai/">${esc(aiLevels[latest.ai].label)}</a></p>
</section>` : '<p class="under">The first post is on its way.</p>'
  write('/', page({
    title: config.title,
    description: 'Posts by Casper Hildebrand, with a source for every claim and slides where a post comes from a talk.',
    band: `<section class="hero">
<div class="hero-text">
<p class="hero-kicker"><img src="/me.jpg" alt="" width="40" height="40">Casper Hildebrand, software engineer</p>
<h1>${esc(config.hero.title)}</h1>
<p class="lead">${esc(config.hero.lead)}</p>
${latest ? `<div class="actions"><a class="button fill" href="/posts/${latest.slug}/">Read the latest post</a><a class="button line" href="/reading/">Reading list</a></div>` : ''}
</div>
<figure class="gate-fig" aria-labelledby="gate-cap">
<div class="gate-modes" role="group" aria-label="Who decides what merges"><button type="button" data-mode="hand" aria-pressed="true">You review every PR</button><button type="button" data-mode="checks" aria-pressed="false">Checks go first</button></div>
<canvas aria-hidden="true"></canvas>
<p class="gate-counts"><span><b data-count="merged">0</b> merged</span><span><b data-count="back">0</b> sent back</span><span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>
<figcaption id="gate-cap">AI agents open pull requests faster than anyone can read them. If every one waits for a human, they pile up and bugs still slip through. Put automated checks first, and the bad ones bounce while the rest merge. That's the idea behind <a href="${latest ? `/posts/${latest.slug}/` : '/'}">my latest post</a>.</figcaption>
</figure>
</section>
<script>${readFileSync(join(root, 'scripts', 'hero.js'), 'utf8')}</script>`,
    content: `${featured}
${older.length ? `<section class="block">\n<h2>Earlier posts</h2>\n<ul class="list">\n${older.map(postRow).join('\n')}\n</ul>\n</section>` : ''}
${seriesKeys().length > 1 ? `<section class="block">\n<h2>Series</h2>\n<ul class="list">\n${seriesKeys().map(seriesRow).join('\n')}\n</ul>\n</section>` : ''}
<section class="block">
<h2>From my reading list</h2>
<ul class="list">
${list.slice(0, 5).map(readingRow).join('\n')}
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
  return `<nav class="src-index rl-index" aria-label="Topics">${groups.map((g) => `<a href="#${g.c}">${esc(cats[g.c])}</a><span class="count">${g.items.length}</span>`).join('')}</nav>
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
<p class="lead">Articles and talks I found worth reading, mostly about building software with AI agents, grouped by topic and newest first.</p>
</section>
${readingGroups()}`,
  }))
}

// A series is listed once it has a post on the site.
const seriesKeys = () => Object.keys(config.series ?? {}).filter((k) => posts.some((p) => p.series === k))
function seriesRow(k) {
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
<p class="meta">Series</p>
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

const FONTS = [
  ['Bricolage Grotesque', 800, '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2'],
  ['Figtree', 400, '@fontsource/figtree/files/figtree-latin-400-normal.woff2'],
  ['Figtree', 600, '@fontsource/figtree/files/figtree-latin-600-normal.woff2'],
  ['Figtree', 700, '@fontsource/figtree/files/figtree-latin-700-normal.woff2'],
  ['Source Serif 4', 400, '@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2'],
  ['Source Serif 4', 600, '@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2'],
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
  copyFileSync(join(root, 'assets', 'me.jpg'), join(out, 'me.jpg'))
  writeFileSync(join(out, 'site.css'), `${faces.join('\n')}\n${readFileSync(join(root, 'scripts', 'site.css'), 'utf8')}`)
  writeFileSync(join(out, '_headers'), '/slides/*/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.domain}/sitemap.xml\n`)
  const urls = ['/', '/reading/', '/ai/', ...seriesKeys().map((k) => `/series/${k}/`), ...posts.map((p) => `/posts/${p.slug}/`)]
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${config.domain}${u}</loc></url>`).join('\n')}\n</urlset>\n`)
}

// ---------- decks ----------

function hashDir(dir, h) {
  for (const name of readdirSync(dir).sort()) {
    if (['node_modules', '.slidev', '.site-slides.md', 'dist'].includes(name)) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) hashDir(p, h)
    else h.update(posix(relative(root, p))).update(readFileSync(p))
  }
  return h
}
const shared = hashDir(theme, createHash('sha256')).update(readFileSync(join(root, 'pnpm-lock.yaml'))).update(String(DECK_VERSION)).digest('hex')

// The public deck: speaker notes left out (they were written for the room, the post is the
// written version), and a last slide that points to the post's sources.
function publicSlides(post) {
  const text = readFileSync(join(post.map, 'slides.md'), 'utf8').replace(/\n<!--[\s\S]*?-->\n/g, '\n')
  return `${text.trimEnd()}\n\n---\nlayout: statement\n---\n\n# Every claim on these slides has a source\n\nThe post lists them all, at ${config.domain.replace(/^https:\/\//, '')}\n`
}

const DECK_CONTROLS = '.slidev-slide-container>.absolute.bottom-0.left-0{opacity:.85!important}.slidev-slide-container>.absolute.bottom-0.left-0:hover,.slidev-slide-container>.absolute.bottom-0.left-0:focus-within{opacity:1!important}'

// The controls under an embedded deck. The deck is on the same site, so the buttons send it the
// arrow keys (that keeps Slidev's clicks), Slidev's own bar is hidden inside the frame, and the
// counter follows the deck's address. Full screen and presenter view open the deck itself.
const DECK_BAR = `(()=>{const f=document.querySelector('.deck-frame iframe'),at=document.querySelector('.deck-at');if(!f)return;let total='';const show=()=>{try{const w=f.contentWindow,m=w.location.hash.match(/^#\\/(\\d+)/);if(!total){const t=w.document.querySelector('nav')?.textContent.match(/\\/\\s*(\\d+)/);if(t)total=t[1]}at.textContent=(m?m[1]:'1')+(total?' / '+total:'')}catch(e){}};f.addEventListener('load',()=>{const d=f.contentDocument,st=d.createElement('style');st.textContent='.slidev-slide-container>.absolute.bottom-0.left-0{display:none!important}';d.head.append(st);f.contentWindow.addEventListener('hashchange',show);setTimeout(show,400)});document.querySelectorAll('.deck-step button').forEach((b)=>b.addEventListener('click',()=>{const w=f.contentWindow;for(const t of['keydown','keyup'])w.dispatchEvent(new w.KeyboardEvent(t,{key:b.dataset.key,code:b.dataset.key,bubbles:true}));setTimeout(show,150)}))})()`

function buildDeck(post) {
  const tmp = join(post.map, '.site-slides.md')
  writeFileSync(tmp, publicSlides(post))
  const target = join(out, 'slides', post.slug)
  rmSync(target, { recursive: true, force: true })
  return new Promise((done) => {
    const p = spawn(process.execPath, [join(root, 'scripts', 'site-deck.mjs'), tmp, target, `/slides/${post.slug}/`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
    let log = ''
    p.stdout.on('data', (d) => { log += d })
    p.stderr.on('data', (d) => { log += d })
    p.on('close', (status) => {
      rmSync(tmp, { force: true })
      if (status === 0) {
        rmSync(join(target, '_redirects'), { force: true })
        // Slidev hides its controls until the pointer is over them, so on a phone or in the
        // embed nobody finds them. Keep them on screen, a little quieter until used.
        const index = join(target, 'index.html')
        writeFileSync(index, readFileSync(index, 'utf8').replace('</head>', `<style>${DECK_CONTROLS}</style>\n</head>`))
      }
      done({ ok: status === 0, log })
    })
  })
}

async function decks() {
  const cache = !fresh && existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {}
  const failed = []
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
  const bad = []
  const walk = (dir) => {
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
