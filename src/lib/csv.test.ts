import { expect, it } from 'vitest'
import { toCsv } from './csv'

it('quotes text and stops formulas', () => {
  expect(toCsv([['Name', 'Amount'], ['A, "B"\nC', 1200.5], ['=1+1', -5], ['+91 98400', null], [' @x', '-2']])).toBe(
    'Name,Amount\r\n"A, ""B""\nC",1200.5\r\n\'=1+1,-5\r\n\'+91 98400,\r\n\' @x,\'-2',
  )
})
