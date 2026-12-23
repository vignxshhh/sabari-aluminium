/** Recovery copies of unsaved quotations, kept in this browser until saved or logged out. */
import type { QuotationContent } from '@/domain/types'

const PREFIX = 'sabari-draft:'

export interface Draft {
  id: string
  version: number
  status: string
  savedAt: string
  content: QuotationContent
}

export function writeDraft(slot: string, draft: Draft) {
  try {
    localStorage.setItem(PREFIX + slot, JSON.stringify(draft))
  } catch {
    // Storage can be full or blocked. The form itself still holds the work.
  }
}

export function readDraft(slot: string): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(PREFIX + slot) ?? 'null') as Draft | null
    return draft?.content?.schemaVersion === 1 ? draft : null
  } catch {
    return null
  }
}

export const removeDraft = (slot: string) => localStorage.removeItem(PREFIX + slot)

const slots = () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX))
export const hasDrafts = () => slots().length > 0
export const clearDrafts = () => slots().forEach((key) => localStorage.removeItem(key))
