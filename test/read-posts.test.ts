import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HOME_FIGURES, readIfThere, readPosts, readReadingList } from '../scripts/posts.mjs'

test('readIfThere gives the file, or an empty string when it is missing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'blog-'))
  writeFileSync(join(dir, 'a.md'), 'hello')
  assert.equal(readIfThere(join(dir, 'a.md')), 'hello')
  assert.equal(readIfThere(join(dir, 'missing.md')), '')
})

test('readPosts lists the posts newest first with plain-string dates', () => {
  const posts = readPosts()
  assert.ok(posts.length >= 2)
  for (const p of posts) {
    assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(typeof p.draft, 'boolean')
    assert.ok(Array.isArray(p.tags))
    assert.ok(p.body.length > 0)
    assert.ok(p.offset > 2)
    assert.match(p.file, /posts\/[^/]+\/post\.md$/)
  }
  const dates = posts.map((p) => p.date)
  assert.deepEqual(dates, dates.toSorted().toReversed())
})

test('readPosts turns source dates into strings and the ai level into capitals', () => {
  for (const p of readPosts()) {
    assert.match(p.ai, /^[0RWX]$/)
    for (const s of Object.values(p.sources) as { accessed: unknown; published?: unknown }[]) {
      assert.equal(typeof s.accessed, 'string')
      if (s.published != null) assert.equal(typeof s.published, 'string')
    }
  }
})

test('readPosts knows which post has a deck and which figure a post shows at home', () => {
  const bySlug = Object.fromEntries(readPosts().map((p) => [p.slug, p]))
  assert.equal(bySlug['brakes-were-the-accelerator'].deck, true)
  assert.equal(bySlug['olaf-in-rust'].deck, false)
  assert.equal(bySlug['brakes-were-the-accelerator'].series, 'agentic')
  assert.equal(bySlug['olaf-in-rust'].figure, undefined)
  for (const p of Object.values(bySlug)) if (p.figure) assert.ok(HOME_FIGURES.includes(p.figure))
})

test('readReadingList gives dates as strings', () => {
  const list = readReadingList()
  assert.ok(list.length > 0)
  for (const r of list) {
    assert.equal(typeof r.added, 'string')
    if (r.published != null) assert.equal(typeof r.published, 'string')
  }
})
