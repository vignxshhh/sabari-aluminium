// Checks the security settings of the Supabase project named in .env. It changes nothing.
// Usage: npm run check-live [-- https://YOUR-APP-ADDRESS]
import { existsSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')
const url = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const key = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env first.')
  process.exit(1)
}
const call = (path, body) =>
  fetch(url + path, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
let failed = 0
async function check(name, test, advice) {
  const passed = await test().catch(() => false)
  if (!passed) failed++
  console.log(passed ? `PASS  ${name}` : `FAIL  ${name}\n      ${advice}`)
}

await check('The project answers', async () => (await call('/auth/v1/settings')).ok, 'Check .env, and that the project is not paused.')
await check(
  'Strangers cannot sign up',
  async () => (await (await call('/auth/v1/settings')).json()).disable_signup === true,
  'Authentication > Sign In / Providers: turn off "Allow new users to sign up".',
)
for (const table of ['customers', 'quotations', 'company', 'profiles', 'customer_history']) {
  await check(
    `Visitors cannot read ${table}`,
    async () => [401, 403].includes((await call(`/rest/v1/${table}?select=*&limit=1`)).status),
    'The database setup is missing or incomplete. Run npm run go-live again.',
  )
}
await check(
  'The staff function is installed and refuses visitors',
  async () => {
    const reply = await call('/functions/v1/staff', {})
    return reply.status === 401 && (await reply.json()).error === 'Please log in again.'
  },
  'Run npm run go-live again.',
)
const app = process.argv[2]
if (app) {
  await check(
    'The app sends its security headers',
    async () => (await fetch(app)).headers.get('content-security-policy')?.includes("frame-ancestors 'none'"),
    'Check that the host uses public/_headers or vercel.json.',
  )
  await check('Links to inner pages work', async () => (await (await fetch(new URL('/customers', app))).text()).includes('id="root"'), 'Check the page redirects.')
}
// Last, because it uses up this network's logins for a few minutes. The address does not exist.
await check(
  'Repeated password guesses are blocked',
  async () => {
    for (let round = 0; round < 5; round++) {
      const guess = () => call('/auth/v1/token?grant_type=password', { email: 'nobody@example.com', password: 'not-a-real-password-1' })
      const replies = await Promise.all(Array.from({ length: 10 }, guess))
      if (replies.some((reply) => reply.status === 429)) return true
    }
    return false
  },
  'Authentication > Rate Limits: set sign-ups and sign-ins to 15 per 5 minutes.',
)
console.log(failed ? `\n${failed} to fix.` : '\nAll checks passed.')
console.log('Logging in from this network may be refused for about 5 minutes after this test.')
process.exitCode = failed ? 1 : 0
