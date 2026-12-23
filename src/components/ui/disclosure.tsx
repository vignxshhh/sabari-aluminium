import { ChevronRight } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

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
    <details className={cn('group/more', className)} open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="-ml-1.5 flex w-fit max-w-full list-none items-center gap-1.5 rounded-md px-1.5 py-1 font-medium text-brand hover:bg-brand-soft">
        <ChevronRight className="size-4 shrink-0 transition-transform duration-200 ease-out group-open/more:rotate-90" aria-hidden />
        <span className="min-w-0 truncate">{summary}</span>
      </summary>
      <div className="mt-3 animate-fade">{children}</div>
    </details>
  )
}
