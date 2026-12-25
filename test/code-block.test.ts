import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakAfterCalls } from '../scripts/code-block.ts'

test('a long line in a code block may break after the bracket of a call', () => {
  assert.equal(breakAfterCalls('<pre><code>user.click(screen.getByRole(&#39;button&#39;))</code></pre>'), '<pre><code>user.click(<wbr>screen.getByRole(<wbr>&#39;button&#39;))</code></pre>')
})

test('a bracket that is no call, or outside a code block, stays as it is', () => {
  const html = '<pre>Given / (phone)</pre><p>now()</p><pre>a</pre>'
  assert.equal(breakAfterCalls(html), html)
})
