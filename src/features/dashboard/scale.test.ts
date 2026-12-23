import { expect, it } from 'vitest'
import { scaleFor, shortNumber } from './scale'

it('covers the highest value in even, round steps', () => {
  expect(scaleFor(0)).toEqual([0, 1])
  expect(scaleFor(3)).toEqual([0, 1, 2, 3])
  expect(scaleFor(253)).toEqual([0, 100, 200, 300])
  expect(scaleFor(3231367)).toEqual([0, 1000000, 2000000, 3000000, 4000000])
  for (const highest of [1, 7, 12, 38, 99, 101, 2499, 51000, 99999999]) {
    const ticks = scaleFor(highest)
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(highest)
    expect(ticks.every(Number.isInteger)).toBe(true)
    expect(ticks.length).toBeLessThanOrEqual(6)
  }
})

it('shortens amounts to thousands, lakhs and crores', () => {
  expect([0, 950, 2500, 39960, 3279367, 1000000, 25000000].map(shortNumber)).toEqual(['0', '950', '2,500', '40K', '32.8L', '10L', '2.5Cr'])
})
