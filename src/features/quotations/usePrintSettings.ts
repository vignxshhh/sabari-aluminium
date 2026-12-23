import { useMemo, useState } from 'react'
import { type PrintPreferences, printPreferences } from '@/domain/company'
import { useCompany } from '@/features/settings/api'

const KEY = 'print-alignment'
/** Printers differ, so each computer may keep its own version of these. */
type Alignment = Pick<PrintPreferences, 'letterheadMode' | 'first' | 'next'>

function readAlignment(): Alignment | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Alignment | null
  } catch {
    return null
  }
}

/** The shared print settings, with this computer's own alignment on top when it has one. */
export function usePrintSettings() {
  const company = useCompany()
  const [own, setOwn] = useState(readAlignment)
  const shared = company.data?.print_preferences
  const print = useMemo(() => printPreferences({ ...shared, ...own }), [shared, own])
  return {
    print,
    hasOwn: own !== null,
    saveOwn: (alignment: Alignment) => {
      localStorage.setItem(KEY, JSON.stringify(alignment))
      setOwn(alignment)
    },
    clearOwn: () => {
      localStorage.removeItem(KEY)
      setOwn(null)
    },
  }
}
