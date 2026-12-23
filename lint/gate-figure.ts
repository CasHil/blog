// What a drawn merge gate figure (scripts/hero.ts) must show, read from the data attributes it
// publishes on `.gate-fig`. Used by figure-check.ts in a browser, tested in test/.
// Casper, 20 December 2026: with the checks first, a person still decides whether a green PR is
// what we want, so that mode has two gates with the human one after the checks. The labels sat
// on top of each other and the pills were cut off at the left edge on a phone.

export type Mode = 'hand' | 'checks'
interface Label { text: string, x0: number, x1: number, y0: number, y1: number }

const EXPECTED: Record<Mode, string[]> = { hand: ['human'], checks: ['checks', 'human'] }

const overlap = (a: Label, b: Label) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

/** Problems with one mode of the figure. `state` holds the figure's data attributes as strings. */
export function gateProblems(mode: Mode, state: Record<string, string | undefined>) {
  const where = `${mode} mode`
  const gates = state.gates ? state.gates.split(',') : []
  const problems: string[] = []
  if (gates.join() !== EXPECTED[mode].join()) problems.push(`${where}: gates are [${gates}], expected [${EXPECTED[mode]}] (the human gate comes after the checks)`)
  const x = (state.gateX ?? '').split(',').map(Number)
  if (gates.length === 2 && !(x[0] < x[1])) problems.push(`${where}: the human gate (x ${x[1]}) is not after the checks (x ${x[0]})`)
  const [w, h] = (state.size ?? '0x0').split('x').map(Number)
  const labels: Label[] = JSON.parse(state.labels ?? '[]')
  if (!labels.length) problems.push(`${where}: no labels published`)
  for (const l of labels) if (l.x0 < 0 || l.y0 < 0 || l.x1 > w || l.y1 > h) problems.push(`${where}: "${l.text}" (${l.x0}..${l.x1}, ${l.y0}..${l.y1}) sticks out of the ${w}x${h} canvas`)
  labels.forEach((a, i) => labels.slice(i + 1).filter((b) => overlap(a, b)).forEach((b) => problems.push(`${where}: "${a.text}" overlaps "${b.text}"`)))
  if (state.clipped !== '0') problems.push(`${where}: ${state.clipped ?? 'unknown'} pills cut off at the canvas edge`)
  return problems
}
