import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dateErrors } from '../scripts/posts.ts'
import { lastChange, postDates } from '../scripts/sources-list.ts'

const later = { paper: { published: '2026-12-23' } }

test('a post that cites something newer than itself needs updated', () => {
  assert.deepEqual(dateErrors({ date: '2026-12-17', sources: later }), ['[@paper] was published on 2026-12-23, after this post (2026-12-17). Set updated: to the day the post last changed'])
  assert.deepEqual(dateErrors({ date: '2026-12-17', updated: '2026-12-22', sources: later }).length, 1)
  assert.deepEqual(dateErrors({ date: '2026-12-17', updated: '2026-12-23', sources: later }), [])
  assert.deepEqual(dateErrors({ date: '2026-12-23', sources: later }), [])
})

test('a source with only a year, or no date, is never newer', () => {
  assert.deepEqual(dateErrors({ date: '2026-12-17', sources: { year: { published: '2027' }, none: {} } }), [])
})

test('dates are whole days, and updated is later than date', () => {
  const wrong = ['updated must be YYYY-MM-DD, later than date']
  assert.deepEqual(dateErrors({ date: '2026-12', sources: {} }), ['date must be YYYY-MM-DD'])
  assert.deepEqual(dateErrors({ date: '2026-12-17', updated: '2026-12-17', sources: {} }), wrong)
  assert.deepEqual(dateErrors({ date: '2026-12-17', updated: 'yesterday', sources: {} }), wrong)
})

test('the dates under a title name the update only when there is one', () => {
  assert.equal(postDates({ date: '2026-12-17' }), '<time datetime="2026-12-17">17 December 2026</time>')
  assert.equal(postDates({ date: '2026-12-17', updated: '2026-12-23' }), '<time datetime="2026-12-17">17 December 2026</time>, updated <time datetime="2026-12-23">23 December 2026</time>')
  assert.equal(lastChange({ date: '2026-12-17' }), '2026-12-17')
  assert.equal(lastChange({ date: '2026-12-17', updated: '2026-12-23' }), '2026-12-23')
})
