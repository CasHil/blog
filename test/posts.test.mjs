import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseVis } from '../scripts/posts.mjs'

test('a ::: vis block gives its props, step labels and caption', () => {
  const vis = parseVis('Ladder', '3', 'props: {"rungs": 4}\nstep: first\nstep: second\ncaption: The ladder\nignored line')
  assert.deepEqual(vis, { name: 'Ladder', steps: 3, props: { rungs: 4 }, labels: ['first', 'second'], caption: 'The ladder' })
})

test('a ::: vis block without steps or fields gets empty defaults', () => {
  assert.deepEqual(parseVis('Still', undefined, ''), { name: 'Still', steps: 0, props: {}, labels: [], caption: '' })
})
