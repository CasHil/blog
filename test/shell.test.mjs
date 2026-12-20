import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NOT_FOUND, SKIP_LINK, fontPreloads, notFound } from '../scripts/shell.mjs'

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

test('the 404 page: its own address, not indexed, and two ways back', () => {
  assert.equal(NOT_FOUND, '/404.html')
  const p = notFound({ title: 'Casper Hildebrand' })
  assert.equal(p.title, 'Page not found · Casper Hildebrand')
  assert.equal(p.description, '')
  assert.equal(p.path, '/404.html')
  assert.equal(p.head, '<meta name="robots" content="noindex">\n')
  assert.equal(p.content, `<section class="intro-panel">
<p class="meta">Error 404</p>
<h1>This page doesn't exist</h1>
<p class="lead">The link may be old, or the address may have a typo. Everything I’ve written is under Posts, and the articles I found worth reading are on the reading list.</p>
<div class="actions"><a class="button fill" href="/">Go to the posts</a><a class="button line" href="/reading/">Reading list</a></div>
</section>`)
})
