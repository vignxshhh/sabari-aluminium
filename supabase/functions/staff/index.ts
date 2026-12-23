// Creates staff logins, or changes the email or password of one. Admins only.
// It runs on Supabase because it needs the service role key, which must never reach the browser.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { passwordProblem } from '../_shared/password.ts'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (status: number, body: object) => Response.json(body, { status, headers })
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers })
  if (request.method !== 'POST') return reply(405, { error: 'Not allowed' })

  const url = Deno.env.get('SUPABASE_URL')!
  const options = { auth: { persistSession: false, autoRefreshToken: false } }
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '')

  // Acts as the person calling, so the database decides whether they are an active admin.
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    ...options,
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: person } = await caller.auth.getUser(token)
  if (!person?.user) return reply(401, { error: 'Please log in again.' })
  const { data: isAdmin } = await caller.rpc('is_admin')
  if (isAdmin !== true) return reply(403, { error: 'You do not have permission to do this.' })

  const body = await request.json().catch(() => null)
  const id = text(body?.id)
  const email = text(body?.email).toLowerCase()
  const password = typeof body?.password === 'string' ? body.password : ''
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: 'Enter a valid email address.' })
  const problem = password || !id ? passwordProblem(password, email) : undefined
  if (problem) return reply(400, { error: `${problem}.` })
  if (id && password && id === person.user.id) return reply(400, { error: 'Use Change password for your own login.' })

  const { auth } = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options)
  const login = { email, email_confirm: true, ...(password && { password }) }
  const { data, error } = id ? await auth.admin.updateUserById(id, login) : await auth.admin.createUser(login)
  if (error) {
    const known: Record<string, string> = {
      email_exists: 'Someone already has a login with this email address.',
      weak_password: 'Choose a stronger password.',
      user_not_found: 'This person no longer exists.',
    }
    return reply(400, { error: known[error.code ?? ''] ?? 'The login could not be saved.' })
  }
  // A new login has no access until the app calls set_staff_access.
  return reply(200, { id: data.user.id })
})
