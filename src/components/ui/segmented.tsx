import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

interface SegmentedProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** A row of choices with one selected. The marker's front edge arrives first and the back catches up. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: SegmentedProps<T>) {
  const list = useRef<HTMLDivElement>(null)
  const [marker, setMarker] = useState({ left: 0, right: 0, forward: true, ready: false })

  useLayoutEffect(() => {
    const row = list.current!
    const place = () => {
      const active = row.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!active) return
      const left = active.offsetLeft
      const right = row.scrollWidth - left - active.offsetWidth
      setMarker((old) => ({ left, right, forward: left >= old.left, ready: true }))
    }
    place()
    // The text width changes once the font has loaded.
    const observer = new ResizeObserver(place)
    observer.observe(row)
    for (const child of row.children) observer.observe(child)
    return () => observer.disconnect()
  }, [value])

  const [front, back] = ['180ms', '320ms']
  return (
    <div className={cn('max-w-full overflow-x-auto rounded-lg bg-secondary p-1', className)}>
      <div ref={list} role="group" aria-label={label} className="relative flex w-max min-w-full">
        {marker.ready && (
          <span
            aria-hidden
            className="absolute inset-y-0 rounded-md bg-card shadow-surface ease-out"
            style={{
              left: marker.left,
              right: marker.right,
              transitionProperty: 'left, right',
              transitionDuration: marker.forward ? `${back}, ${front}` : `${front}, ${back}`,
            }}
          />
        )}
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative h-8 flex-1 rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:-outline-offset-2',
              option.value === value ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
