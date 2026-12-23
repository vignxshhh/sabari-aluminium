// Sets up the live Supabase project: database, starting data, staff function and login settings.
// Usage: npm run go-live -- PROJECT-REF https://YOUR-APP-ADDRESS
// Safe to run again, for example after an update. Supabase asks before it changes settings.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [ref = '', address = '', ...flags] = process.argv.slice(2)
const dryRun = flags.includes('--dry-run')
let origin
try {
  origin = new URL(address).origin
} catch {
  // Reported below.
}
if (!/^[a-z]{20}$/.test(ref) || !origin?.startsWith('https://')) {
  console.error('Usage: npm run go-live -- PROJECT-REF https://YOUR-APP-ADDRESS')
  console.error('PROJECT-REF is the 20 letters in the Supabase project address.')
  process.exit(1)
}

// The version these steps were written for.
const CLI = 'supabase@3.8.0'
function supabase(args, { quiet = false } = {}) {
  if (dryRun) {
    console.log(`npx ${CLI} ${args}`)
    return true
  }
  // Every value in the command is fixed here or checked above, so the shell is safe to use.
  return spawnSync(`npx --yes ${CLI} ${args}`, { shell: true, stdio: quiet ? 'ignore' : 'inherit' }).status === 0
}
function step(title, args) {
  console.log(`\n== ${title}`)
  if (supabase(args)) return
  console.error(`\nStopped at "${title}". Fix the problem shown above, then run the same command again.`)
  process.exit(1)
}

// Only these settings are sent. Everything else on the live project stays as it is.
const settings = {
  project_id: 'sabari-aluminium',
  auth: {
    site_url: origin,
    additional_redirect_urls: [`${origin}/reset-password`],
    enable_signup: false,
    enable_anonymous_sign_ins: false,
    minimum_password_length: 10,
    password_requirements: 'letters_digits',
    rate_limit: { sign_in_sign_ups: 15 },
  },
}
const folder = mkdtempSync(join(tmpdir(), 'sabari-'))
process.on('exit', () => rmSync(folder, { recursive: true, force: true }))
mkdirSync(join(folder, 'supabase'))
writeFileSync(join(folder, 'supabase', 'config.jsonc'), JSON.stringify(settings, null, 2))

if (dryRun || !supabase('projects list', { quiet: true })) step('Log in to Supabase', 'login')
step('Connect to the project', `link --project-ref ${ref}`)
step('Database and starting data', `db push --remote=${ref} --include-seed`)
step('Staff function', `functions deploy staff --remote=${ref} --no-verify-jwt --use-api`)
step('Login settings', `config push --remote=${ref} --workdir "${folder}"`)
if (dryRun) console.log(JSON.stringify(settings, null, 2))
console.log('\nDone. Next: create the owner’s login (see the README), then run: npm run check-live')
