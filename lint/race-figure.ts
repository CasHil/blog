// What the race figure (scripts/race.ts) must show once a step is played, read from the page by
// figure-check.mjs. Tested in test/race-figure.test.ts.
type Race = { times: string; result: string; lanes: { time: string; expected: string; done: boolean }[]; cores: number; expectedCores: number; outside: string[] }

/** Problems with one finished step of the race: `where` names the step in the message. */
export function raceProblems(where: string, race: Race): string[] {
  const problems: string[] = []
  if (!race.result.startsWith(race.times)) problems.push(`${where}: the result says "${race.result}", expected it to open with "${race.times}"`)
  for (const lane of race.lanes) if (!lane.done || lane.time !== lane.expected) problems.push(`${where}: a lane ends at ${lane.time}, expected ${lane.expected}`)
  if (race.cores !== race.expectedCores) problems.push(`${where}: ${race.cores} cores drawn, expected ${race.expectedCores}`)
  return [...problems, ...race.outside.map((text) => `${where}: "${text}" sticks out of the figure`)]
}
