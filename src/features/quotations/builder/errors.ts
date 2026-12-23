import { createContext, useContext, useMemo, useRef } from 'react'
import type { QuotationContent } from '@/domain/types'
import { quotationCompleteSchema, quotationDraftSchema } from '@/domain/validation'

export type Strictness = 'draft' | 'complete'
/** Messages by path, such as "groups.0.rows.1.widthFt". */
export type Errors = Record<string, string>

export function findErrors(content: QuotationContent, strictness: Strictness): Errors {
  const schema = strictness === 'complete' ? quotationCompleteSchema : quotationDraftSchema
  const result = schema.safeParse(content)
  const errors: Errors = {}
  for (const issue of result.error?.issues ?? []) errors[issue.path.join('.')] ??= issue.message
  return errors
}

/** Live errors. The object only changes when a message changes, so rows do not re-render needlessly. */
export function useLiveErrors(content: QuotationContent, strictness: Strictness): Errors {
  const errors = useMemo(() => findErrors(content, strictness), [content, strictness])
  const previous = useRef(errors)
  if (JSON.stringify(previous.current) !== JSON.stringify(errors)) previous.current = errors
  return previous.current
}

const ErrorContext = createContext<Errors>({})
export const ErrorProvider = ErrorContext.Provider
export const useErrors = () => useContext(ErrorContext)
