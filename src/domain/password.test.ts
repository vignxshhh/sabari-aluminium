import { expect, it } from 'vitest'
import { passwordProblem } from './password'

it.each(['short1', 'onlyletterslong', '12345678901', 'password123', 'Password1234', 'sabari2026', 'aluminium12345', 'aaaaaaaaaaa1', 'kumar.raja99', 'x1'.repeat(40)])(
  'refuses %s',
  (password) => expect(passwordProblem(password, 'kumar.raja@example.com')).toBeTruthy(),
)
it.each(['mango-train-river7', 'Tk9fQz28Lm', 'blue kettle 42 rain'])('accepts %s', (password) =>
  expect(passwordProblem(password, 'kumar.raja@example.com')).toBeUndefined(),
)
