import { useRef } from 'react'
import { calculateQuotation } from '@/domain/calculations'
import { newId } from '@/domain/factory'
import type { QuotationContent, StoredStatus } from '@/domain/types'
import { AppError } from '@/lib/supabase'
import { fetchLastSave, type Quotation, saveQuotation } from '../api'

/**
 * Saves a quotation safely. If a reply is lost, the save may or may not have happened, so:
 * - retrying unchanged work reuses its key, and the database returns the first result
 * - a conflict caused by our own earlier save is recognised, and the new work goes on top of it
 */
export function useQuotationSave(id: string, initialVersion: number) {
  const version = useRef(initialVersion)
  const last = useRef<{ body: string; key: string }>(undefined)
  const sentKeys = useRef(new Set<string>())

  return async (content: QuotationContent, status: StoredStatus): Promise<Quotation> => {
    const body = JSON.stringify([content, status])
    const saveKey = last.current?.body === body ? last.current.key : newId()
    last.current = { body, key: saveKey }
    const request = () =>
      saveQuotation({
        id,
        content,
        status,
        version: version.current,
        saveKey,
        expectedTotal: calculateQuotation(content).grandTotal.toFixed(2),
      })

    let saved: Quotation
    try {
      saved = await request()
    } catch (error) {
      if (!(error instanceof AppError) || error.kind !== 'conflict') {
        sentKeys.current.add(saveKey)
        throw error
      }
      const current = await fetchLastSave(id)
      if (!sentKeys.current.has(current.last_save_key)) throw error
      version.current = current.version
      saved = await request()
    }
    version.current = saved.version
    last.current = undefined
    return saved
  }
}
