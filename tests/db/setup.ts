import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { calculateQuotation } from '@/domain/calculations'
import type { QuotationContent } from '@/domain/types'

/** The parts of Supabase the migrations rely on, including its broad default permissions. */
const SUPABASE_STUB = `
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  -- Each test user has one session, with the same ID as the user.
  create table auth.sessions (id uuid primary key, user_id uuid, not_after timestamptz);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select jsonb_build_object('session_id', current_setting('request.jwt.sub', true)) $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`

export const USERS = {
  admin: '11111111-1111-4111-8111-111111111111',
  employee: '22222222-2222-4222-8222-222222222222',
  inactive: '33333333-3333-4333-8333-333333333333',
}
export type Actor = keyof typeof USERS | 'visitor'

export const migrationSql = () =>
  readdirSync('supabase/migrations')
    .sort()
    .map((file) => readFileSync(`supabase/migrations/${file}`, 'utf8'))

export async function createDatabase() {
  const db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const sql of migrationSql()) await db.exec(sql)
  await db.exec(readFileSync('supabase/seed.sql', 'utf8'))
  await db.exec(`
    insert into auth.users (id, email) values
      ('${USERS.admin}', 'admin@test'), ('${USERS.employee}', 'employee@test'), ('${USERS.inactive}', 'inactive@test');
    insert into auth.sessions (id, user_id) select id, id from auth.users;
    update public.profiles set role = 'admin', is_active = true where id = '${USERS.admin}';
    update public.profiles set is_active = true where id = '${USERS.employee}';
  `)

  /** Runs one statement with the permissions of the given person. */
  async function as<T = Record<string, unknown>>(actor: Actor, sql: string, params: unknown[] = []) {
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.sub', $1, true)`, [actor === 'visitor' ? '' : USERS[actor]])
      await tx.exec(`set local role ${actor === 'visitor' ? 'anon' : 'authenticated'}`)
      return (await tx.query<T>(sql, params)).rows
    })
  }

  interface SaveOptions {
    id?: string
    status?: string
    version?: number
    key?: string
    total?: string
    actor?: Actor
  }
  async function save(content: QuotationContent, options: SaveOptions = {}) {
    const rows = await as<SavedQuotation>(
      options.actor ?? 'employee',
      'select * from public.save_quotation($1, $2, $3, $4, $5, $6)',
      [
        options.id ?? crypto.randomUUID(),
        JSON.stringify(content),
        options.status ?? 'draft',
        options.version ?? 0,
        options.key ?? crypto.randomUUID(),
        options.total ?? calculateQuotation(content).grandTotal.toFixed(2),
      ],
    )
    return rows[0]!
  }
  return { db, as, save }
}

export interface SavedQuotation {
  id: string
  quotation_number: string
  customer_id: string
  status: string
  version: number
  revision_number: number
  grand_total: string
  content: QuotationContent & { totals: Record<string, string>; company: Record<string, string> }
}
