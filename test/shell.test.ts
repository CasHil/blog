import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NOT_FOUND, SKIP_LINK, fontPreloads, notFound, linkPreview } from '../scripts/shell.ts'

const heading = '<link rel="preload" href="/fonts/bricolage-grotesque-800.woff2" as="font" type="font/woff2" crossorigin>'
const serif = '<link rel="preload" href="/fonts/source-serif-4-400.woff2" as="font" type="font/woff2" crossorigin>'

test('every page preloads the heading face, a post also its serif', () => {
  assert.equal(fontPreloads('/'), heading)
  assert.equal(fontPreloads('/reading/'), heading)
  assert.equal(fontPreloads('/posts/x/'), `${heading}\n${serif}`)
  assert.equal(fontPreloads('/series/posts/'), heading)
})

test('the skip link goes to the main content', () => {
  assert.equal(SKIP_LINK, '<a class="skip" href="#main">Skip to the text</a>')
})

test('the 404 page: its own address, not indexed, and the way back', () => {
  assert.equal(NOT_FOUND, '/404.html')
  const p = notFound({ title: 'Casper Hildebrand' })
  assert.equal(p.title, 'Page not found · Casper Hildebrand')
  assert.equal(p.description, '')
  assert.equal(p.path, '/404.html')
  assert.equal(p.head, '<meta name="robots" content="noindex">\n')
  assert.equal(p.content, `<section class="intro-panel">
<h1>This page doesn't exist</h1>
<p class="lead">The link may be old, or the address may have a typo.</p>
<div class="actions"><a class="button fill" href="/">Go to the posts</a></div>
</section>`)
})

test('a link preview has the escaped title, summary and address, and a large picture only when there is one', () => {
  const page = { title: 'A "b"', description: 'c & d', url: 'https://x.dev/' }
  const text = '<meta property="og:type" content="website">\n<meta property="og:title" content="A &quot;b&quot;">\n<meta property="og:description" content="c &amp; d">\n<meta property="og:url" content="https://x.dev/">'
  assert.equal(linkPreview(page), text)
  assert.equal(linkPreview({ ...page, url: 'https://x.dev/posts/a/', image: 'https://x.dev/a.png' }), `${text.replace('website', 'article').replace('x.dev/"', 'x.dev/posts/a/"')}\n<meta property="og:image" content="https://x.dev/a.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">`)
})
