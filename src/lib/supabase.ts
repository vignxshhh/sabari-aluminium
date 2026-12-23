import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** False until .env has been filled in; the app then shows setup help instead of failing. */
export const isConfigured = Boolean(url && key)

export const supabase = createClient(url || 'http://localhost:54321', key || 'not-configured')

/** An error whose message is safe and useful to show to the user. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly kind: 'network' | 'conflict' | 'other' = 'other',
  ) {
    super(message)
  }
}

interface ServiceError {
  message: string
  code?: string
}

export function toAppError(error: ServiceError): AppError {
  if (/fetch|network|timeout|load failed/i.test(error.message)) {
    return new AppError('Could not reach the server. Check the internet connection and try again.', 'network')
  }
  switch (error.code) {
    case 'P0409':
      return new AppError('Someone else changed this quotation after you opened it.', 'conflict')
    case '42501':
      return new AppError('You do not have permission to do this.')
    case '23505':
      return new AppError('This already exists.')
    // Raised by our own database functions with a message written for users.
    case '22023':
    case 'P0002':
      return new AppError(error.message)
    default:
      return new AppError('Something went wrong. Please try again.')
  }
}

/** Returns the data from a Supabase reply, or throws an AppError. */
export async function unwrap<T>(reply: PromiseLike<{ data: T | null; error: ServiceError | null }>): Promise<T> {
  const { data, error } = await reply
  if (error) throw toAppError(error)
  return data as T
}

/** Matches rows where any column contains the text. Quotes the text so symbols cannot alter the filter. */
export function containsFilter(columns: string[], text: string): string {
  const pattern = `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`
  const quoted = `"${pattern.replace(/[\\"]/g, '\\$&')}"`
  return columns.map((column) => `${column}.ilike.${quoted}`).join(',')
}

export interface Page<T> {
  rows: T[]
  total: number
  page: number
}

interface RangeQuery {
  range(from: number, to: number): PromiseLike<{ data: unknown; error: ServiceError | null; count: number | null }>
}

/** Loads one page of a list. A page past the end, such as after deleting its last row, shows the first page. */
export async function fetchPage<T>(build: () => RangeQuery, page: number, size: number): Promise<Page<T>> {
  const reply = await build().range((page - 1) * size, page * size - 1)
  if (page > 1 && (reply.error?.code === 'PGRST103' || (!reply.error && !(reply.data as T[]).length))) return fetchPage(build, 1, size)
  if (reply.error) throw toAppError(reply.error)
  return { rows: reply.data as T[], total: reply.count ?? 0, page }
}
