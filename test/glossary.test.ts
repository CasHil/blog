import assert from 'node:assert/strict'
import { test } from 'node:test'
import { glossaryErrors, terms } from '../scripts/glossary.ts'
import { glossaryCards, cardScript } from '../scripts/glossary-html.ts'

const peak = { term: 'Peak', means: 'A loud point.' }
const recall = { term: 'Recall', means: 'Clips named <right>.' }
const post = (over = {}) => ({ slug: 'olaf', body: 'The [recall](#term-recall) of [peaks](#term-peak).', glossary: { peak, recall }, ...over })

const errors = (entry: unknown) => glossaryErrors(post({ glossary: { recall, peak: entry } }))

test('terms come in the order the post introduces them', () => {
  assert.deepEqual(terms(post()), [{ id: 'recall', ...recall }, { id: 'peak', ...peak }])
  assert.deepEqual(terms(post({ body: 'No words.', glossary: undefined })), [])
})

test('a word the glossary lacks still comes back, with empty term and meaning', () => {
  assert.deepEqual(terms(post({ glossary: { peak } })), [{ id: 'recall', term: '', means: '' }, { id: 'peak', ...peak }])
  assert.deepEqual(terms(post({ glossary: { recall, peak: { term: 'Peak' } } }))[1], { id: 'peak', term: 'Peak', means: '' })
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

test('each word gets a hidden card with its own meaning, escaped', () => {
  const [recallCard, peakCard, ...rest] = glossaryCards(terms(post())).split('\n')
  assert.equal(recallCard, '<div class="glossary-card" id="term-recall" popover role="dialog" aria-label="Recall" tabindex="-1"><dl><dt>Recall</dt><dd>Clips named &lt;right&gt;.</dd></dl></div>')
  assert.match(peakCard, /id="term-peak" popover .*<dd>A loud point\.<\/dd>/)
  assert.deepEqual(rest, [])
})

test('a post without a glossary gets no cards', () => {
  assert.equal(glossaryCards([]), '')
})

test('the script is plain JavaScript in a script tag', () => {
  const script = cardScript()
  assert.match(script, /^<script type="module">[\s\S]*<\/script>$/)
  assert.doesNotThrow(() => new Function(script.slice('<script type="module">'.length, -'</script>'.length)))
})
