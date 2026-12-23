import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filters kept in the page address, so Back, refresh and bookmarks work. The router updates the
 * address with a slight delay, so the values are also held here; otherwise fast typing loses letters.
 */
export function useUrlFilters() {
  const [address, setAddress] = useSearchParams()
  const [params, setParams] = useState(address)
  const latest = useRef(address)
  /** Our own changes that the address has not shown yet. */
  const pending = useRef<string[]>([])

  useEffect(() => {
    const seen = pending.current.indexOf(address.toString())
    if (seen >= 0) {
      pending.current = pending.current.slice(seen + 1)
    } else if (address.toString() !== latest.current.toString()) {
      // Changed from outside, such as by a link in the menu.
      pending.current = []
      latest.current = address
      setParams(address)
    }
  }, [address])

  /** Blank values are removed. Any change starts again from the first page unless it sets the page. */
  const set = (values: Record<string, string>) => {
    const next = new URLSearchParams(latest.current)
    for (const [name, value] of Object.entries({ page: '', ...values })) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    if (next.toString() === latest.current.toString()) return
    latest.current = next
    pending.current.push(next.toString())
    setParams(next)
    setAddress(next, { replace: true })
  }
  return [params, set] as const
}
