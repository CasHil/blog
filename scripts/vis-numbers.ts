// Numbers in figures and speeds in prose.
//
// A figure's steps and caption may only state a multiple (0.64×) or a percentage (56%) that the
// figure itself shows: a number in its props, in the component's own text, or in its
// `numbers:` line. A percentage may also be the difference from 1 (1.56 shows 56% longer) or a
// share (0.4 is 40%). Rounded to the decimals the text uses.
//
// A post that gives a speed as time relative to something ("0.64× C's time") gives every speed
// that way: "N× faster" or "N% slower" next to it reads as a different number for the same result.
import { existsSync, readFileSync } from 'node:fs'
import { componentText } from './slide-claims.ts'
import type { Vis } from './posts.ts'

const RATIO = /(\d+(?:\.\d+)?)\s?([×%])/g
const NUMBER = /\d+(?:\.\d+)?/g
const TIME_STYLE = /\d\s?×[^.\n]{0,40}'s time/
const COMPARATIVE = /\d+(?:\.\d+)?\s?(?:×|x|%|times) (?:faster|slower)/g

const numbersIn = (value: unknown): number[] => {
  if (typeof value === 'number') return [value]
  return value && typeof value === 'object' ? Object.values(value).flatMap(numbersIn) : []
}

// Every number a figure shows: its props, the numbers: line and its component's text.
export function figureValues(vis: Pick<Vis, 'props' | 'numbers'>, componentFile: string) {
  const files = existsSync(componentFile) ? [componentFile] : []
  const shown = files.map((f) => componentText(readFileSync(f, 'utf8'))).join()
  return [...numbersIn(vis.props), ...vis.numbers, ...[...shown.matchAll(NUMBER)].map((m) => Number(m[0]))]
}

function derivable(token: string, unit: string, values: number[]) {
  const digits = token.split('.')[1]?.length ?? 0
  const same = (v: number) => v.toFixed(digits) === Number(token).toFixed(digits)
  return values.some((v) => same(v) || (unit === '%' && (same(Math.abs(v - 1) * 100) || same(v * 100))))
}

// The multiples and percentages in a figure's steps and caption that the figure doesn't show.
export function underivable(vis: Pick<Vis, 'labels' | 'caption'>, values: number[]) {
  const text = [...vis.labels, vis.caption].join('\n')
  return [...text.matchAll(RATIO)].filter((m) => !derivable(m[1], m[2], values)).map((m) => m[0])
}

// The "N× faster" kind of speed in a text, when the post also gives speeds as time relative to something.
export const mixedSpeeds = (text: string, body: string) => (TIME_STYLE.test(body) ? [...text.matchAll(COMPARATIVE)].map((m) => m[0]) : [])
