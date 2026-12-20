import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attr, esc, longDate, postLinks, sourceItem, sourcesSection, topicIndex } from '../scripts/sources-list.mjs'

test('esc escapes the four HTML characters and treats null as empty', () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  assert.equal(esc(null), '')
  assert.equal(esc(undefined), '')
  assert.equal(esc(0), '0')
})

test('attr writes a value as escaped JSON for an HTML attribute', () => {
  assert.equal(attr({ a: '"x"' }), '{&quot;a&quot;:&quot;\\&quot;x\\&quot;&quot;}')
  assert.equal(attr(['', 'b']), '[&quot;&quot;,&quot;b&quot;]')
})

test('longDate names every month', () => {
  const names = Array.from({ length: 12 }, (_, i) => longDate(`2026-${String(i + 1).padStart(2, '0')}`))
  assert.deepEqual(names, ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m) => `${m} 2026`))
})

test('longDate writes a day, a month or a year', () => {
  assert.equal(longDate('2026-12-08'), '8 December 2026')
  assert.equal(longDate('2026-01'), 'January 2026')
  assert.equal(longDate('2026'), '2026')
  assert.equal(longDate(2025), '2025')
})

const sources = {
  paper: { author: 'A. Author', title: 'A <paper>', url: 'https://example.org/p?a=1&b=2', published: '2026-11-19', accessed: '2026-12-16', note: 'Not peer reviewed.' },
  book: { author: 'B. Writer', title: 'A book', where: 'Chapter 3', accessed: '2026-12-15' },
  bare: { author: 'C. Speaker', title: 'A talk' },
  quoted: { author: 'D. Poster', title: 'A post', where: 'Post on X', via: 'paper' },
  quoted2: { author: 'E. Poster', title: 'Another post', via: 'book' },
}
const post = { slug: 'demo', deck: true, sources }

test('a source line has author, linked title, date, note, checked date and one arrow per citation', () => {
  const html = sourceItem(post, 'paper', new Map([['paper', 3]]), 7)
  assert.equal(html, '<li id="src-paper"><span class="src-n">7</span><div><p>A. Author, <a href="https://example.org/p?a=1&amp;b=2" rel="noopener">A &lt;paper&gt;</a>. 19 November 2026. '
    + '<span class="backs"><a class="back" href="#cite-paper-1" aria-label="Back to citation 1">↩</a><a class="back" href="#cite-paper-2" aria-label="Back to citation 2">↩</a><a class="back" href="#cite-paper-3" aria-label="Back to citation 3">↩</a></span></p>'
    + '<p class="src-extra">Not peer reviewed. Checked 16 December 2026.</p></div></li>')
})

test('a source without url, date or citations gets a plain title and no extra line', () => {
  assert.equal(sourceItem(post, 'bare', new Map(), 2), '<li id="src-bare"><span class="src-n">2</span><div><p>C. Speaker, <cite>A talk</cite>.</p></div></li>')
})

test('where wins over the published date, and via names the source it came through', () => {
  const html = sourceItem(post, 'quoted', new Map([['quoted', 1]]), 1)
  assert.match(html, /<cite>A post<\/cite>\. Post on X\. <span class="backs">/)
  assert.match(html, /<p class="src-extra">Quoted via A\. Author, <a href="https:\/\/example\.org\/p\?a=1&amp;b=2" rel="noopener">A &lt;paper&gt;<\/a>\.<\/p>/)
  assert.match(sourceItem(post, 'quoted2', new Map(), 1), /Quoted via B\. Writer, <cite>A book<\/cite>\./)
  assert.match(sourceItem(post, 'book', new Map(), 1), /<cite>A book<\/cite>\. Chapter 3\.<\/p><p class="src-extra">Checked 15 December 2026\.<\/p>/)
})

test('the sources section lists cited sources in citation order, numbered from 1', () => {
  const html = sourcesSection(post, ['book', 'paper'], new Map([['book', 1], ['paper', 1]]))
  assert.match(html, /^<section class="sources" id="sources">\n<h2>Sources<\/h2>\n<ol class="src-list">\n<li id="src-book"><span class="src-n">1<\/span>[^\n]*\n<li id="src-paper"><span class="src-n">2<\/span>[^\n]*\n<\/ol>\n<\/section>$/)
  assert.doesNotMatch(html, /src-quoted/)
})

test('the links under a title: badge, slides when there is a deck, and the source count', () => {
  assert.equal(postLinks(post, 21, '<b>W</b>'), '<p class="post-links"><b>W</b><a href="/slides/demo/">Slides</a><a href="#sources">21 sources</a></p>')
  assert.equal(postLinks({ slug: 'x', deck: false }, 3, ''), '<p class="post-links"><a href="#sources">3 sources</a></p>')
})

test('topicIndex puts each count inside its link, so it never wraps away from its topic', () => {
  const groups = [{ c: 'tools', items: [1, 2, 3, 4, 5] }, { c: 'teams', items: [1] }]
  assert.equal(topicIndex(groups, { tools: 'Harnesses & tools', teams: 'Teams' }),
    '<nav class="src-index rl-index" aria-label="Topics"><a href="#tools">Harnesses &amp; tools<span class="count">5</span></a><a href="#teams">Teams<span class="count">1</span></a></nav>')
})
