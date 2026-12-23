import { type ReactNode, useEffect, useState } from 'react'

interface DisclosureProps {
  summary: ReactNode
  /** Opens the section when this becomes true. It never closes it, since someone may be typing inside. */
  openWhen?: boolean
  className?: string
  children: ReactNode
}

export function Disclosure({ summary, openWhen = false, className, children }: DisclosureProps) {
  const [open, setOpen] = useState(openWhen)
  useEffect(() => {
    if (openWhen) setOpen(true)
  }, [openWhen])
  return (
    <details className={className} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-medium text-secondary">{summary}</summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}
