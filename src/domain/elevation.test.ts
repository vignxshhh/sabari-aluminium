import { expect, it } from 'vitest'
import { elevationKind, paneCount } from './elevation'

it('chooses a drawing from the product name', () => {
  expect(elevationKind('Aluminium Sliding Door')).toBe('sliding')
  expect(elevationKind('Aluminium Openable Window')).toBe('hinged')
  expect(elevationKind('Glass Partition')).toBe('partition')
  expect(elevationKind('Mosquito Mesh Window')).toBe('mesh')
  expect(elevationKind('Something else')).toBe('fixed')
})

it('draws one panel per track', () => {
  expect(paneCount('sliding', 'Three track', 108, 72)).toBe(3)
  expect(paneCount('sliding', '', 108, 72)).toBe(2)
  expect(paneCount('hinged', '', 36, 84)).toBe(1)
  expect(paneCount('hinged', '', 72, 84)).toBe(2)
})
