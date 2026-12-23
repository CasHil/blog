import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { figureValues, mixedSpeeds, underivable } from '../scripts/vis-numbers.ts'
import { checkPost } from '../scripts/posts.ts'

const vis = (labels: string[], caption: string, props = {}, numbers: number[] = []) => ({ name: 'Bars', steps: labels.length, props, labels, caption, numbers })

test('figureValues collects the numbers in props, the numbers line and the component text', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vis-'))
  try {
    const file = join(dir, 'Bars.vue')
    writeFileSync(file, '<template><b>12.5×</b> with agents, 2 rows</template>')
    const props = { max: 2, groups: [{ rows: [{ value: 0.64, label: '3 cores', note: null, at: true }] }] }
    assert.deepEqual(figureValues(vis([], '', props, [7]), file), [2, 0.64, 7, 12.5, 2])
    assert.deepEqual(figureValues(vis([], '', { a: '5' }), join(dir, 'Missing.vue')), [])
  } finally {
    rmSync(dir, { recursive: true })
  }
})

test('a multiple must be a value the figure shows, at the decimals the text uses', () => {
  const values = [0.181, 1.1, 1.207, 2]
  assert.deepEqual(underivable(vis(['Four threads: 0.18× C\'s time.', 'Back to 1.10×, or 1.1 ×.'], 'From 1.21× and 2×.'), values), [])
  assert.deepEqual(underivable(vis(['Now 0.19×.', 'Then 1.3×.'], 'And 3 ×. Up 12 lines.'), values), ['0.19×', '1.3×', '3 ×'])
  assert.deepEqual(underivable(vis(['Step 2', '3× more'], ''), [3]), [])
})

test('a percentage may be a value, its difference from 1 or its share', () => {
  assert.deepEqual(underivable(vis(['56% longer.', '36% less time.', '40% of PRs.', '12.5% more.'], ''), [1.56, 0.64, 0.4, 12.5]), [])
  assert.deepEqual(underivable(vis(['57% longer.', '1.57%.'], 'Up 56×.'), [1.56]), ['57%', '1.57%', '56×'])
})

test('a post that gives time relative to the original may not also say faster or slower', () => {
  const body = 'It took 0.64 × C\'s time. Then 3.4× faster, 17% slower, 2 times faster and 1.25x slower.'
  assert.deepEqual(mixedSpeeds(body, body), ['3.4× faster', '17% slower', '2 times faster', '1.25x slower'])
  assert.deepEqual(mixedSpeeds('Teams ship 40% faster.', 'Teams ship 40% faster.'), [])
  assert.deepEqual(mixedSpeeds('3× faster', 'took 0.6×\nlonger than C\'s time'), [])
})

test('checkPost flags a figure number the figure doesn\'t show and a mixed speed, with their lines', () => {
  const dir = mkdtempSync(join(tmpdir(), 'post-'))
  try {
    mkdirSync(join(dir, 'components'))
    writeFileSync(join(dir, 'components', 'Bars.vue'), '<template><b>1.56×</b></template>')
    const body = 'It took 0.64× C\'s time [@a].\n\n<!-- own -->\nIt was 2× faster.\n\n::: vis Bars 2\nprops: {"value": 0.64}\nbuttons: each step adds a bar\nstep: The start.\nstep: Down to 0.64×, 56% longer, 0.7×.\ncaption: A figure [@a].\n:::\n'
    const post = { slug: 'demo', map: dir, offset: 0, body, sources: { a: { author: 'A', title: 'T', category: 'research', url: 'https://example.org', accessed: '2026-12-20' } }, title: 'Demo', summary: 'A demo', date: '2026-12-20', ai: 'W', figure: 'gate', series: null }
    assert.deepEqual(checkPost(post), [
      'posts/demo/post.md:3: "2× faster": this post gives speeds as time relative to the original (0.64× C\'s time), so give this one that way too',
      'posts/demo/post.md:6: figure Bars says 0.7×, which the figure doesn\'t show: use a value from its props or its component, or list it in a numbers: line',
    ])
  } finally {
    rmSync(dir, { recursive: true })
  }
})
