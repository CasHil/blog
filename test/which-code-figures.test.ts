import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHANGES, ORDER_PAGE, toRead } from '../posts/which-code-to-read/components/changes.ts'
import { FOUND, HOLES } from '../posts/which-code-to-read/components/readers.ts'

test('the developers in the figure add up to the numbers in the study', () => {
  const people = FOUND.reduce((sum, n) => sum + n, 0)
  assert.equal(FOUND.length, HOLES + 1)
  assert.equal(people, 30)
  assert.equal((FOUND.reduce((sum, n, found) => sum + n * found, 0) / people).toFixed(2), '2.33')
})

test('the order page is only read once personal details are on the list', () => {
  assert.equal(CHANGES[ORDER_PAGE].title, 'A page to look up your order')
  assert.deepEqual(toRead(['structure', 'access', 'breaks']), [false, true, false, true, false, true])
  assert.deepEqual(toRead(['personal']), [false, false, true, false, false, false])
})
