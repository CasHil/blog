import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHANGES, ORDER_PAGE, toRead } from '../posts/which-code-to-read/components/changes.ts'
import { HOLES, spreadFinds } from '../posts/which-code-to-read/components/readers.ts'

test('the developers in the figure add up to every total the study gives', () => {
  const readers = spreadFinds()
  assert.equal(readers.length, 30)
  assert.deepEqual(HOLES.map((_, hole) => readers.filter((finds) => finds.includes(hole)).length), HOLES.map((h) => h.found))
  assert.equal(Math.max(...readers.map((finds) => finds.length)), 5)
  assert.equal(readers.filter((finds) => !finds.length).length, 6)
  assert.equal((readers.flat().length / 30).toFixed(2), '2.33')
})

test('the order page is only read once personal details are on the list', () => {
  assert.equal(CHANGES[ORDER_PAGE].title, 'A page to look up your order')
  assert.deepEqual(toRead(['structure', 'access', 'breaks']), [false, true, false, true, false, true])
  assert.deepEqual(toRead(['personal']), [false, false, true, false, false, false])
})
