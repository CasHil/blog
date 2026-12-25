import test from 'node:test'
import assert from 'node:assert/strict'
import { sideBySide } from '../side-by-side.ts'

const later = (ms: number) => new Promise((done) => setTimeout(done, ms))

test('every item is worked on once, and the results keep the order of the items', async () => {
  const items = Array.from({ length: 30 }, (_, n) => n)
  const seen: number[] = []
  const results = await sideBySide(items, async (n) => { seen.push(n); await later(30 - n); return n * 2 })
  assert.deepEqual(results, items.map((n) => n * 2))
  assert.equal(new Set(seen).size, items.length)
})

test('one that fails fails the whole check', async () => {
  await assert.rejects(sideBySide([1, 2, 3], async (n) => { if (n === 2) throw new Error('broken page') }), /broken page/)
})
