import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakAfterCalls } from '../scripts/code-block.ts'

test('a long line of code may break after the bracket of a call', () => {
  assert.equal(breakAfterCalls('await user.click(screen.getByRole(&#39;button&#39;))'), 'await user.click(<wbr>screen.getByRole(<wbr>&#39;button&#39;))')
})

test('a bracket that is no call stays as it is', () => {
  assert.equal(breakAfterCalls('Given / (phone)'), 'Given / (phone)')
})
