import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mazeProblems } from '../maze-figure.ts'

const asked = { mode: 'ask', done: true, lit: 2, nodes: 16, goalLit: true, outside: [] }

test('asking lights the question and the answer, working it out lights every place', () => {
  assert.deepEqual(mazeProblems('ask', asked), [])
  assert.deepEqual(mazeProblems('work', { ...asked, mode: 'work', lit: 16 }), [])
})

test('an unfinished maze, a missing answer, a wrong count and text outside are each named', () => {
  assert.deepEqual(mazeProblems('work', { mode: 'work', done: false, lit: 15, nodes: 16, goalLit: false, outside: ['Work it out'] }), [
    'work: never finished',
    "work: the answer isn't reached",
    'work: 15 places lit, expected 16',
    'work: "Work it out" sticks out of the figure',
  ])
})
