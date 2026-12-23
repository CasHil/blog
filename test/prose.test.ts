import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FILLER, NAMES, markupProblems, pageProblems, slideText, smartQuotes, smartText, textProblems, visibleText, wordProblems } from '../scripts/prose.ts'
import { checkPost, readIfThere } from '../scripts/posts.mjs'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('smartText curls double quotes, apostrophes and single quotes', () => {
  assert.equal(smartText('She said "it\'s done" and left.'), 'She said “it’s done” and left.')
  assert.equal(smartText("'quoted' (\"x\") [\"y\"] /\"z\""), '‘quoted’ (“x”) [“y”] /“z”')
  assert.equal(smartText('the 90\'s'), 'the 90’s')
  assert.equal(smartText('&quot;a&quot; and &#39;b&#39;'), '“a” and ‘b’')
  assert.equal(smartText('"“x"'), '““x”')
  assert.equal(smartText('‘"y"'), '‘“y”')
  assert.equal(smartText('end"'), 'end”')
  assert.equal(smartText("dogs' toys"), 'dogs’ toys')
})

test('smartText looks at the character before the run', () => {
  assert.equal(smartText('"x', 'a'), '”x')
  assert.equal(smartText('"x', ' '), '“x')
  assert.equal(smartText('"x'), '“x')
  assert.equal(smartText('"x', 'a b'), '”x')
  assert.equal(smartText("s'", 'a'), 's’')
})

test('smartQuotes curls text only, never tags, attributes, code or scripts', () => {
  const html = '<p title="a &quot;b&quot;">He said "<em>no</em>" and it\'s <code>x = "y"</code>.</p><pre><code>a\'b</code> "c"</pre><script>s = "d"</script><style>q::before{content:"e"}</style><TEXTAREA>"f"</TEXTAREA>"g"'
  assert.equal(smartQuotes(html), '<p title="a &quot;b&quot;">He said “<em>no</em>” and it’s <code>x = "y"</code>.</p><pre><code>a\'b</code> "c"</pre><script>s = "d"</script><style>q::before{content:"e"}</style><TEXTAREA>"f"</TEXTAREA>”g”')
})

test('smartQuotes keeps empty runs and pairs a quote across a tag', () => {
  assert.equal(smartQuotes('<b>a</b><i></i>"'), '<b>a</b><i></i>”')
  assert.equal(smartQuotes('x <a>"y</a>"'), 'x <a>“y</a>”')
  assert.equal(smartQuotes('<br/>"z"'), '<br/>“z”')
  assert.equal(smartQuotes('a</p><p>"b"'), 'a</p><p>“b”')
  assert.equal(smartQuotes('a<hr>"b"'), 'a<hr>“b”')
  assert.equal(smartQuotes('a<H2>"b"'), 'a<H2>“b”')
  assert.equal(smartQuotes('a<hx>"b" x<sup>1</sup>" a<nav-x>"'), 'a<hx>”b” x<sup>1</sup>” a<nav-x>”')
  assert.equal(smartQuotes('"a" if a<b "c"'), '“a” if a<b “c”')
  assert.equal(smartQuotes('"<code>x</code>"'), '“<code>x</code>”')
})

test('visibleText keeps what a reader sees in the body', () => {
  const html = '<head><title>T;</title></head><body class="b"><p>A &amp; B &lt;c&gt; &quot;d&quot; &#39;e&#39;&nbsp;f</p><script>x;</script><style>y;</style><pre>z;</pre><code>w;</code><svg>v;</svg><noscript>u;</noscript><cite>Just; t</cite><CITE>s;</CITE></body>'
  assert.equal(visibleText(html).replace(/\s+/g, ' ').trim(), 'A & B <c> "d" \'e\' f')
  assert.equal(visibleText('<p>no body</p>'), 'no body')
  assert.equal(visibleText('a<code>x</code>b'), 'a b')
  assert.equal(visibleText('<body><figure data-labels="[&quot;&quot;,&quot;It&#39;s &amp; x&quot;]">F</figure></body>'), '\nIt\'s & x\nF')
})

test('wordProblems: semicolons, filler and misspelt names, but not inside a quote', () => {
  assert.deepEqual(wordProblems('One; two.'), ['semicolon: use a full stop, a comma or a colon: "…One; two.…"'])
  assert.deepEqual(wordProblems('It is very fast.'), ['"very" says nothing: cut it: "…It is very fast.…"'])
  assert.deepEqual(wordProblems('It would Just work.'), ['"Just" says nothing: cut it: "…It would Just work.…"'])
  assert.deepEqual(wordProblems('a unix tool'), ['write Unix, not unix: "…a unix tool…"'])
  assert.deepEqual(wordProblems('“it just works; really”, "very; maybe"'), [])
  assert.deepEqual(wordProblems('Unix, github.com, my-unix, unix-like, justice, I thinker'), [])
  assert.equal(wordProblems('I think so, probably, maybe, basically, actually, really, just, very').length, 8)
})

test('the retired "looks right" line fails in every form, but not inside a quote', () => {
  for (const line of ['their code looks right far more often than it is right', 'Agent code looks right more often than it is right', 'They Look right more than they are']) {
    const found = wordProblems(line)
    assert.equal(found.length, 1)
    assert.match(found[0], /^a retired line: say what goes wrong, such as "it can pass every test and still be wrong": "…/)
  }
  assert.deepEqual(wordProblems('The figure looks right. It is faster than C. “looks right more than it is”'), [])
})

test('every misspelt name has its right spelling', () => {
  assert.deepEqual(NAMES, { unix: 'Unix', unicode: 'Unicode', github: 'GitHub', javascript: 'JavaScript', typescript: 'TypeScript', 'rust-anything': 'Rust Anything' })
  for (const [wrong, right] of Object.entries(NAMES)) assert.deepEqual(wordProblems(`use ${wrong} here`), [`write ${right}, not ${wrong}: "…use ${wrong} here…"`])
  assert.ok(FILLER.test('very'))
})

test('a quote is skipped by the word rules but still shown in the context', () => {
  const long = `${'a'.repeat(30)} “${'q'.repeat(20)}” b; c`
  assert.deepEqual(wordProblems(long), [`semicolon: use a full stop, a comma or a colon: "…${'a'.repeat(5)} “${'q'.repeat(20)}” b; c…"`])
  assert.deepEqual(wordProblems('“ab” x; y'), ['semicolon: use a full stop, a comma or a colon: "…“ab” x; y…"'])
  assert.deepEqual(wordProblems('"abcdefghij" x; y'), ['semicolon: use a full stop, a comma or a colon: "…"abcdefghij" x; y…"'])
})

test('a problem shows 30 characters either side, on one line', () => {
  const [p] = wordProblems(`${'a'.repeat(40)}\n\n${'b'.repeat(5)}; ${'c'.repeat(40)}`)
  assert.equal(p, `semicolon: use a full stop, a comma or a colon: "…${'a'.repeat(23)} ${'b'.repeat(5)}; ${'c'.repeat(28)}…"`)
})

test('textProblems adds straight quotes to the word rules', () => {
  assert.deepEqual(textProblems('It\'s "x".'), [
    'straight quote \', write “ ” or ’: "…It\'s "x".…"',
    'straight quote ", write “ ” or ’: "…It\'s "x".…"',
    'straight quote ", write “ ” or ’: "…It\'s "x".…"',
  ])
  assert.deepEqual(textProblems('It’s “x”; y'), ['semicolon: use a full stop, a comma or a colon: "…It’s “x”; y…"'])
})

test('slideText puts a space where it took something out', () => {
  assert.equal(slideText('a<!-- x > y;\n -->b'), 'a b')
  assert.equal(slideText('a<!--\nnote;\n-->b`c`d```\ne\n```f<style>g</style>h<i>j'), 'a b d f h j')
})

test('slideText leaves out notes, code, styles, scripts and tags', () => {
  const md = '# A; b\n<!-- note; -->\n```js\nx;\n```\n`y;` <style>.a{b:c;}</style><script setup>let d;</script><li class="e;">F</li>'
  assert.equal(slideText(md).replace(/\s+/g, ' ').trim(), '# A; b F')
})

test('markupProblems: a space before a citation, and a pull quote without its speaker', () => {
  assert.deepEqual(markupProblems('word <sup class="cite">[<a href="#a">5</a>, <a>6</a>]</sup>.\n<sup class="cite">[7]</sup>'), [
    'a space before citation [5, 6] lets it wrap onto its own line: attach it to the word before',
    'a space before citation [7] lets it wrap onto its own line: attach it to the word before',
  ])
  assert.deepEqual(markupProblems('word<sup class="cite">[5]</sup>.'), [])
  assert.deepEqual(markupProblems('<p class="pull">“Teams accumulate <b>code</b> faster than they accumulate trust.” Kent Beck</p>'), ['pull quote "“Teams accumulate code faster than they …" needs its speaker in a <cite>'])
  assert.deepEqual(markupProblems('<p class="pull">"Q" A</p>').length, 1)
  assert.deepEqual(markupProblems('<p class="pull">“Q” <cite>A</cite></p><p class="pull">A claim, not a quote.</p><p class="pull">A claim with a “word” in it.</p>'), [])
})

test('pageProblems runs both on a built page', () => {
  assert.deepEqual(pageProblems('<body><p>A; b <sup class="cite">[1]</sup></p></body>'), [
    'a space before citation [1] lets it wrap onto its own line: attach it to the word before',
    'semicolon: use a full stop, a comma or a colon: "…A; b [1]…"',
  ])
})

const post = (extra: object) => ({ slug: 'demo', map: '/nowhere', offset: 0, body: 'Text.\n', sources: {}, title: 'Demo', summary: 'A demo', date: '2026-12-18', ai: 'W', figure: 'gate', series: null, ...extra })

test('checkPost runs the word rules on source notes and the slides', () => {
  const sources = { a: { author: 'A', title: 'T; t', category: 'post', where: 'Here', note: 'Mine; rerun `x;`.' } }
  assert.deepEqual(checkPost(post({ body: 'See [@a].\n', sources })), ['posts/demo/sources.yaml: a: note: semicolon: use a full stop, a comma or a colon: "…Mine; rerun .…"'])
  const map = mkdtempSync(join(tmpdir(), 'slides-'))
  try {
    writeFileSync(join(map, 'slides.md'), '# Break code; do tests notice?\n<!-- notes; -->\n')
    assert.deepEqual(checkPost(post({ map })), ['posts/demo/slides.md: semicolon: use a full stop, a comma or a colon: "…# Break code; do tests notice?…"'])
    writeFileSync(join(map, 'slides.md'), '# Fine: no semicolon')
    assert.deepEqual(checkPost(post({ map })), [])
  } finally {
    rmSync(map, { recursive: true })
  }
})

test('checkPost leaves a source without a note alone, and survives an empty source', () => {
  const sources = { a: { author: 'A', title: 'T', category: 'post', where: 'Here' } }
  assert.deepEqual(checkPost(post({ body: 'See [@a].\n', sources })), [])
  assert.ok(checkPost(post({ body: 'See [@a].\n', sources: { a: null } })).length > 0)
})

test('readIfThere reads a file, and gives nothing for a missing one', () => {
  assert.match(readIfThere(new URL('../package.json', import.meta.url).pathname), /^\{\n/)
  assert.equal(readIfThere('/nowhere/slides.md'), '')
})
