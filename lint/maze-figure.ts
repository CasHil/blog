// What the maze figure (scripts/maze.ts) must show once it has played, read from the page by
// figure-check.mjs. Tested in test/maze-figure.test.ts.
type Maze = { mode: string; done: boolean; lit: number; nodes: number; goalLit: boolean; outside: string[] }

/** Problems with one finished way through the maze: `where` names it in the message. */
export function mazeProblems(where: string, maze: Maze): string[] {
  const problems: string[] = []
  const expected = maze.mode === 'work' ? maze.nodes : 2
  if (!maze.done) problems.push(`${where}: never finished`)
  if (!maze.goalLit) problems.push(`${where}: the answer isn't reached`)
  if (maze.lit !== expected) problems.push(`${where}: ${maze.lit} places lit, expected ${expected}`)
  for (const text of maze.outside) problems.push(`${where}: "${text}" sticks out of the figure`)
  return problems
}
