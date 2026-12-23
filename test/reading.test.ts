import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BOOK_ICONS, TOPIC_ICONS } from '../scripts/icons.ts'
import { checkBooks, readBooks, type Book } from '../scripts/posts.ts'
import { articleGroups, bookItem, booksSection, readingContent } from '../scripts/reading.ts'

const first: Book = { title: 'A <book>', author: 'A & B', year: 2019, url: 'https://x.org/?a&b', icon: 'deep', large: true, note: 'Why "it" matters.' }
const more: Book = { ...first, title: 'More', icon: 'tree', large: undefined }

test('a book shows its drawing, title in a <cite>, author, year and note', () => {
  assert.equal(bookItem(first), `<li>${BOOK_ICONS.deep}<div class="book-head"><h3><a href="https://x.org/?a&amp;b" rel="noopener"><cite>A &lt;book&gt;</cite></a></h3><p class="when">A &amp; B, 2019</p></div><p class="sub">Why &quot;it&quot; matters.</p></li>`)
})

test('the large books come before the rest, whatever their order', () => {
  const [, large, small] = booksSection([more, first]).split('<ul class="books ')
  assert.ok(large.startsWith('books-large">') && large.includes('A &lt;book&gt;') && !large.includes('More'))
  assert.ok(small.startsWith('books-small">') && small.includes('More') && !small.includes('A &lt;book&gt;'))
})

const list = [{ title: 'T1', category: 'code' }, { title: 'H', category: 'harness' }, { title: 'T2', category: 'code' }]

test('articleGroups keeps the topic order, the item order, and drops an empty topic', () => {
  const groups = articleGroups(list, { harness: 'Tools', teams: 'Teams', code: 'Code' })
  assert.deepEqual(groups.map((g) => [g.c, g.items.map((r) => r.title)]), [['harness', ['H']], ['code', ['T1', 'T2']]])
})

test('the page links the books and every topic, each with its icon', () => {
  const html = readingContent([first], list, { code: 'Code & design' })
  assert.ok(html.startsWith(`<nav class="src-index rl-index" aria-label="Topics"><a href="#books">${TOPIC_ICONS.books}Books</a><a href="#code">${TOPIC_ICONS.code}Code &amp; design</a></nav>`))
  assert.match(html, /<section class="rl-part" id="books">/)
  assert.ok(html.includes(`<section class="rl-group" id="code">\n<h3>${TOPIC_ICONS.code}Code &amp; design</h3>`))
})

test('checkBooks accepts complete books and the real list', () => {
  assert.deepEqual(checkBooks([first, more]), [])
  assert.deepEqual(checkBooks(readBooks()), [])
})

test('checkBooks wants an https url and a known drawing', () => {
  assert.deepEqual(checkBooks([{ ...more, url: 'http://y.org' }]), ['books.yaml item 1 (More): url must start with https://'])
  assert.match(checkBooks([{ ...first, icon: 'nope' }])[0], /icon must be one of tracer, deep/)
})

test('checkBooks survives an empty entry and names each missing field', () => {
  assert.deepEqual(checkBooks([null]).filter((e) => /: needs \w+$/.test(e)).map((e) => e.split(' ').pop()), ['title', 'author', 'year', 'url', 'note'])
})

test('every topic in site.json has an icon', () => {
  const site = JSON.parse(readFileSync(new URL('../site.json', import.meta.url), 'utf8'))
  assert.deepEqual(Object.keys(site.categories.reading).filter((c) => !TOPIC_ICONS[c]), [])
})
