import { availableParallelism } from 'node:os'

export async function sideBySide<In, Out>(items: In[], work: (item: In) => Promise<Out>): Promise<Out[]> {
  const results: Out[] = []
  const waiting = items.entries()
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (const [i, item] of waiting) results[i] = await work(item)
  }))
  return results
}
