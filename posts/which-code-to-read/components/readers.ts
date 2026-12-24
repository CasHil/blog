export const HOLES = [
  { name: 'Cross-site scripting 1', found: 22 },
  { name: 'Cross-site scripting 2', found: 11 },
  { name: 'SQL injection 1', found: 11 },
  { name: 'Cross-site scripting 3', found: 9 },
  { name: 'Cross-site scripting 4', found: 6 },
  { name: 'SQL injection 2', found: 6 },
  { name: 'Request forgery', found: 5 },
]

const SCORES = [2, 0, 3, 4, 1, 3, 0, 2, 5, 3, 1, 4, 0, 3, 2, 3, 4, 0, 2, 3, 5, 1, 3, 0, 4, 2, 3, 0, 4, 3]

export function spreadFinds(holes = HOLES, scores = SCORES) {
  const left = holes.map((h) => h.found)
  const readers = scores.map((): number[] => [])
  const order = scores.map((_, i) => i).toSorted((a, b) => scores[b] - scores[a] || a - b)
  for (const reader of order) {
    const richest = left.map((_, i) => i).toSorted((a, b) => left[b] - left[a] || (a * 7 + reader * 3) % 5 - (b * 7 + reader * 3) % 5)
    for (const hole of richest.slice(0, scores[reader])) {
      readers[reader].push(hole)
      left[hole] -= 1
    }
  }
  return readers
}
