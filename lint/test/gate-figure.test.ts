import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gateProblems } from '../gate-figure.ts'

const label = (text: string, x0: number, x1: number, y0 = 4, y1 = 16) => ({ text, x0, x1, y0, y1 })
const good = {
  gates: 'checks,human', gateX: '126,245', size: '350x240', clipped: '0',
  labels: JSON.stringify([label('tests', 80, 170), label('you', 234, 256), label('main', 322, 350)]),
}

test('a figure with the checks, then you, and labels apart passes', () => {
  assert.deepEqual(gateProblems('checks', good), [])
  assert.deepEqual(gateProblems('hand', { ...good, gates: 'human', gateX: '245' }), [])
})

test('the old figure: checks mode with only the checks gate and nothing published', () => {
  assert.deepEqual(gateProblems('checks', {}), [
    'checks mode: gates are [], expected [checks,human] (the human gate comes after the checks)',
    'checks mode: no labels published',
    'checks mode: unknown pills cut off at the canvas edge',
  ])
  assert.match(gateProblems('checks', { ...good, gates: 'checks' })[0], /gates are \[checks\], expected \[checks,human\]/)
})

test('the human gate before the checks fails', () => {
  assert.deepEqual(gateProblems('checks', { ...good, gateX: '245,126' }), ['checks mode: the human gate (x 126) is not after the checks (x 245)'])
  assert.deepEqual(gateProblems('checks', { ...good, gateX: '200,200' }), ['checks mode: the human gate (x 200) is not after the checks (x 200)'])
})

test('labels that overlap or leave the canvas fail, labels that touch do not', () => {
  const labels = (...l: ReturnType<typeof label>[]) => ({ ...good, labels: JSON.stringify(l) })
  assert.deepEqual(gateProblems('checks', labels(label('a', 0, 100), label('b', 99, 150))), ['checks mode: "a" overlaps "b"'])
  assert.deepEqual(gateProblems('checks', labels(label('a', 0, 100), label('b', 100, 150))), [])
  assert.deepEqual(gateProblems('checks', labels(label('a', 0, 100), label('b', 50, 150, 16, 30))), [])
  assert.deepEqual(gateProblems('checks', labels(label('a', 0, 100), label('b', 50, 150, 15, 30))), ['checks mode: "a" overlaps "b"'])
  assert.deepEqual(gateProblems('checks', labels(label('left', -1, 20))), ['checks mode: "left" (-1..20, 4..16) sticks out of the 350x240 canvas'])
  assert.deepEqual(gateProblems('checks', labels(label('right', 300, 351))), ['checks mode: "right" (300..351, 4..16) sticks out of the 350x240 canvas'])
  assert.deepEqual(gateProblems('checks', labels(label('top', 0, 20, -1, 10))), ['checks mode: "top" (0..20, -1..10) sticks out of the 350x240 canvas'])
  assert.deepEqual(gateProblems('checks', labels(label('low', 0, 20, 230, 241))), ['checks mode: "low" (0..20, 230..241) sticks out of the 350x240 canvas'])
})

test('a pill cut off at the edge fails', () => {
  assert.deepEqual(gateProblems('hand', { ...good, gates: 'human', gateX: '245', clipped: '2' }), ['hand mode: 2 pills cut off at the canvas edge'])
})
