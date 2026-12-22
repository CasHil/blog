import assert from 'node:assert/strict'
import { test } from 'node:test'
import { glossaryErrors, terms } from '../scripts/glossary.ts'
import { glossaryBar, glossarySection, progressScript, sideColumn } from '../scripts/glossary-html.ts'

const peak = { term: 'Peak', means: 'A loud point.' }
const recall = { term: 'Recall', means: 'Clips named <right>.' }
const post = (over = {}) => ({ slug: 'olaf', body: 'The [recall](#term-recall) of [peaks](#term-peak).', glossary: { peak, recall }, ...over })

const errors = (entry: unknown) => glossaryErrors(post({ glossary: { recall, peak: entry } }))

test('terms come in the order the post introduces them', () => {
  assert.deepEqual(terms(post()), [{ id: 'recall', ...recall }, { id: 'peak', ...peak }])
  assert.deepEqual(terms(post({ body: 'No words.', glossary: undefined })), [])
})

test('a glossary with each word linked once has no errors', () => {
  assert.deepEqual(glossaryErrors(post()), [])
  assert.deepEqual(glossaryErrors(post({ body: '', glossary: undefined })), [])
})

test('a word must be linked exactly once', () => {
  assert.deepEqual(glossaryErrors(post({ body: '[recall](#term-recall) and [peak](#term-peak), [peaks](#term-peak)' })), [
    'posts/olaf/glossary.yaml: peak: post.md must link to it once, where the word is introduced: [word](#term-peak). It has 2 links',
  ])
  assert.match(glossaryErrors(post({ body: '[recall](#term-recall)' }))[0], /peak: .* It has 0 links$/)
})

test('a link needs an entry', () => {
  assert.deepEqual(glossaryErrors(post({ glossary: { peak } })), ['posts/olaf/post.md: #term-recall is not in glossary.yaml'])
})

test('an entry needs a term and a meaning, without numbers or quotes', () => {
  for (const entry of [null, { term: 'Peak' }, { means: 'A loud point.' }]) assert.deepEqual(errors(entry), ['posts/olaf/glossary.yaml: peak: needs term and means'])
  for (const means of ['One of 12 points.', 'A “loud” point.', 'A "loud" point.']) assert.match(errors({ term: 'Peak', means })[0], /^posts\/olaf\/glossary.yaml: peak: means states a number or a quote/)
})

test('the bar starts hidden, counts the words and links each one', () => {
  const html = glossaryBar(terms(post()))
  assert.match(html, /^<div class="glossary-bar" hidden>/)
  assert.match(html, /aria-controls="glossary">Glossary <span class="count"><span data-unlocked>0<\/span> of 2</)
  assert.match(html, /<li data-term="recall"><a href="#term-recall">Recall<\/a><\/li>\n<li data-term="peak">/)
})

test('the contents come first beside the article, then the bar', () => {
  assert.match(sideColumn('<nav></nav>', terms(post())), /^<div class="side">\n<nav><\/nav>\n<div class="glossary-bar" hidden>[\s\S]*<\/div>\n<\/div>$/)
})

test('the section holds every meaning, escaped, so it works without JavaScript', () => {
  const html = glossarySection(terms(post()))
  assert.match(html, /<section class="glossary" id="glossary"/)
  assert.match(html, /<div id="term-recall" data-term="recall"><dt>Recall<\/dt><dd>Clips named &lt;right&gt;\.<\/dd><\/div>\n<div id="term-peak"/)
})

test('a post without a glossary gets no bar and no section', () => {
  assert.equal(glossaryBar([]), '')
  assert.equal(sideColumn('', []), '')
  assert.equal(sideColumn('<nav></nav>', []), '<div class="side">\n<nav></nav>\n</div>')
  assert.equal(glossarySection([]), '')
})

test('the script is plain JavaScript in a script tag', () => {
  const script = progressScript()
  assert.match(script, /^<script type="module">[\s\S]*<\/script>$/)
  assert.doesNotThrow(() => new Function(script.slice('<script type="module">'.length, -'</script>'.length)))
})
