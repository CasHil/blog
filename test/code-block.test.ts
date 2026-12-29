import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakAfterCalls, codeBlock } from '../scripts/code-block.ts'

test('a long line in a code block may break after the bracket of a call', () => {
  assert.equal(breakAfterCalls('<pre><code>user.click(screen.getByRole(&#39;button&#39;))</code></pre>'), '<pre><code>user.click(<wbr>screen.getByRole(<wbr>&#39;button&#39;))</code></pre>')
})

test('a bracket that is no call, or outside a code block, stays as it is', () => {
  const html = '<pre>Given / (phone)</pre><p>now()</p><pre>a</pre>'
  assert.equal(breakAfterCalls(html), html)
})

const hangs = (code: string) => [...codeBlock(code, '').matchAll(/--hang: (\d+)ch/g)].map((match) => Number(match[1]))

test('a line that wraps goes on under its own words, after the indent and the list mark', () => {
  assert.deepEqual(hangs('1. Title\n   Given /\n   - type "4"\nplain\n'), [3, 3, 5, 0])
})

test('the text of the code stays the same, escaped, with its line breaks', () => {
  const html = codeBlock('a < b\n\n  c\n', 'ts')
  assert.match(html, /^<pre><code class="language-ts">/)
  assert.equal(html.replace(/<[^>]+>/g, ''), 'a &lt; b\n\n  c\n\n')
})
