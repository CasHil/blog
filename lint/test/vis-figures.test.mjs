import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { allFigures, deckFigures, slideProps } from '../vis-figures.mjs'

test('slide props: bound values are parsed, plain ones are strings, bare ones true, names camelCased', () => {
  assert.deepEqual(slideProps(' :filled="40" label="the rule" show-act'), { filled: 40, label: 'the rule', showAct: true })
})

test('slide props: a bound string and a bound array', () => {
  assert.deepEqual(slideProps(' :stop="1" :rows="[1, 2]"'), { stop: 1, rows: [1, 2] })
})

test('a deck visual gets the clicks of its own slide, not the one before', () => {
  const md = '---\ntheme: x\nlayout: cover\n---\n\n# Cover <Marker>x</Marker>\n\n---\nclicks: 3\n---\n\n# Gap\n\n<TrustGap />\n\n---\n\n# Plain\n\n<Waffle :filled="40" />\n'
  assert.deepEqual(deckFigures(md, ['TrustGap', 'Waffle']), [
    { name: 'TrustGap', steps: 3, props: {} },
    { name: 'Waffle', steps: 0, props: { filled: 40 } },
  ])
})

test('every figure: the post ones with their step lines, then the deck-only ones', () => {
  const root = mkdtempSync(join(tmpdir(), 'vis-'))
  const dir = join(root, 'posts', 'demo')
  mkdirSync(join(dir, 'components'), { recursive: true })
  for (const n of ['Bars', 'Gap']) writeFileSync(join(dir, 'components', `${n}.vue`), '')
  writeFileSync(join(dir, 'post.md'), '::: vis Bars 1\nstep: grows\ncaption: Bars\n:::\n')
  writeFileSync(join(dir, 'slides.md'), '---\nclicks: 1\n---\n\n<Bars />\n\n---\nclicks: 2\n---\n\n<Gap />\n\n---\n\n<Gap />\n')
  assert.deepEqual(allFigures(root), [
    { slug: 'demo', name: 'Bars', steps: 1, props: {}, labels: ['grows'], buttons: false, where: 'post' },
    { slug: 'demo', name: 'Gap', steps: 2, props: {}, labels: [], where: 'deck' },
    { slug: 'demo', name: 'Gap', steps: 0, props: {}, labels: [], where: 'deck' },
  ])
})
