import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readingMinutes } from '../scripts/reading-time.ts'

const words = (count: number, word: string) => `<p>${Array.from({ length: count }, () => word).join(' ')}</p>`

test('text with average words is read at 238 words a minute', () => {
  const averageFiveWords = 'four four fives fives fives'
  assert.equal(readingMinutes(words(238 * 10 / 5, averageFiveWords)), 10)
})

test('the same number of words takes longer when the words are longer', () => {
  assert.equal(readingMinutes(words(2380, 'four')), 9)
  assert.equal(readingMinutes(words(2380, 'eighteen')), 17)
})

test('it rounds to the nearest minute, and never to zero', () => {
  assert.equal(readingMinutes(words(1, 'a'.repeat(1642))), 1)
  assert.equal(readingMinutes(words(1, 'a'.repeat(1643))), 2)
  assert.equal(readingMinutes(''), 1)
})

test('accented letters and digits count', () => {
  assert.equal(readingMinutes(words(1, 'é'.repeat(2190))), 2)
  assert.equal(readingMinutes(words(1, '7'.repeat(2190))), 2)
})

test('markup, entities, punctuation, citation numbers and the no-JavaScript line are not read', () => {
  const unread = '<a href="https://example.org/a-long-address">, &quot;&#39;</a><sup class="cite">[<a href="#src-a">12</a>, <a href="#src-b">13</a>]</sup><noscript>This figure needs JavaScript.</noscript>'
  assert.equal(readingMinutes(words(1, 'a'.repeat(1642)) + unread.repeat(200)), 1)
})

test('text between two citations is read', () => {
  const cited = `<sup class="cite">[1]</sup>${'a'.repeat(1095)}<sup class="cite">[2]</sup>`
  assert.equal(readingMinutes(cited.repeat(3)), 3)
})
