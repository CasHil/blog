import test from 'node:test'
import assert from 'node:assert/strict'
import { shareOf } from '../share.ts'

test('the parts together are every item, once', () => {
  const items = Array.from({ length: 34 }, (_, n) => n)
  const parts = ['1/3', '2/3', '3/3'].flatMap((part) => shareOf(items, part))
  assert.deepEqual(parts.sort((a, b) => a - b), items)
})

test('a part that does not exist fails instead of checking nothing', () => {
  for (const part of ['4/3', '0/3', '1', 'x/y']) assert.throws(() => shareOf([1], part), /not a part/)
})
