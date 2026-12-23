/** Even, round steps from 0 to at least the highest value. Counts never get part steps. */
export function scaleFor(highest: number): number[] {
  const rough = Math.max(highest, 1) / 4
  const size = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((part) => part * size).find((part) => part >= rough && (size >= 10 || Number.isInteger(part))) ?? 1)
  const count = Math.max(1, Math.ceil(highest / step))
  return Array.from({ length: count + 1 }, (_, index) => index * step)
}

/** 3279367 becomes 32.8L, the way large amounts are said in India. */
export function shortNumber(value: number): string {
  const [size, unit] = value >= 1e7 ? [1e7, 'Cr'] : value >= 1e5 ? [1e5, 'L'] : value >= 1e4 ? [1e3, 'K'] : [1, '']
  return `${Number((value / size).toFixed(size === 1 ? 0 : 1)).toLocaleString('en-IN')}${unit}`
}
