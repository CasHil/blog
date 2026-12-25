export function shareOf<Item>(items: Item[], part: string): Item[] {
  const [, mine, total] = part.match(/^(\d+)\/(\d+)$/)?.map(Number) ?? []
  if (!mine || !total || mine > total) throw new Error(`"${part}" is not a part such as 1/3`)
  return items.filter((_, i) => i % total === mine - 1)
}
