import assert from 'node:assert/strict'
import { test } from 'node:test'
import { raceProblems } from '../race-figure.ts'

const good = { times: '0.16× C’s time.', result: '0.16× C’s time. Four at a time.', lanes: [{ time: '60 ms', expected: '60 ms', done: true }], cores: 4, expectedCores: 4, outside: [] }

test('a finished step with the right times, cores and result passes', () => {
  assert.deepEqual(raceProblems('cores', good), [])
})

test('a wrong result, an unfinished lane, missing cores and text outside are each named', () => {
  const bad = { ...good, result: '', lanes: [{ time: '30 ms', expected: '60 ms', done: false }], cores: 1, outside: ['379 ms'] }
  assert.deepEqual(raceProblems('cores', bad), [
    'cores: the result says "", expected it to open with "0.16× C’s time."',
    'cores: a lane ends at 30 ms, expected 60 ms',
    'cores: 1 cores drawn, expected 4',
    'cores: "379 ms" sticks out of the figure',
  ])
})
