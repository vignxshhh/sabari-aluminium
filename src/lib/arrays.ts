/** Moves one item up (-1) or down (1). Returns the same array if it cannot move. */
export function move<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  return next
}

export const insertAfter = <T,>(items: T[], index: number, item: T): T[] => [
  ...items.slice(0, index + 1),
  item,
  ...items.slice(index + 1),
]

/** Changes the item with this id, leaving every other item untouched. */
export const patchById = <T extends { id: string }>(items: T[], id: string, change: Partial<T>): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...change } : item))
