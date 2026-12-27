import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sidewaysProblem } from '../sideways.ts'

test('sidewaysProblem: a page 8px wider than the screen is reported with what caused it', () => {
  assert.deepEqual(sidewaysProblem(275, { width: 283, after: 'loading', element: 'div.order-turn' }), ['a finger can slide the page 8px sideways after loading (widest: div.order-turn)'])
})

test('sidewaysProblem: one pixel already slides', () => {
  assert.equal(sidewaysProblem(412, { width: 413, after: 'scrolling', element: 'p.' }).length, 1)
})

test('sidewaysProblem: a page as wide as the screen, or never wider, passes', () => {
  assert.deepEqual(sidewaysProblem(320, { width: 320, after: 'loading', element: '' }), [])
  assert.deepEqual(sidewaysProblem(320, { width: 0, after: '', element: '' }), [])
})
