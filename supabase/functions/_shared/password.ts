/** Words that people guess first. */
const COMMON = ['password', 'passw0rd', 'qwerty', 'welcome', 'letmein', 'admin', 'sabari', 'aluminium', 'chennai']

/** Explains why a password is too easy to guess, or returns undefined. Used by the app and the staff function. */
export function passwordProblem(password: string, email = ''): string | undefined {
  if (password.length < 10) return 'Use at least 10 characters'
  if (new TextEncoder().encode(password).length > 72) return 'Use a shorter password'
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return 'Use both letters and numbers'
  // What is left after removing the guessable parts must still be long enough to be hard to guess.
  let rest = password.toLowerCase()
  for (const word of [email.split('@')[0]!.toLowerCase(), ...COMMON]) if (word.length > 2) rest = rest.replaceAll(word, '')
  rest = rest.replace(/0?123(?:4(?:5(?:6(?:7(?:8(?:90?)?)?)?)?)?)?/g, '').replace(/(.)\1{2,}/g, '')
  return rest.length < 6 ? 'This is easy to guess. Try three unrelated words and a number' : undefined
}
