import { type KeyboardEvent, type ReactNode, useId, useState } from 'react'
import { cn } from '@/lib/cn'
import { Input } from './form'

interface ComboboxProps<T> {
  id?: string
  value: string
  onType: (text: string) => void
  options: T[]
  optionKey: (option: T) => string
  renderOption: (option: T) => ReactNode
  onSelect: (option: T) => void
  onOpenChange?: (open: boolean) => void
  placeholder?: string
  autoFocus?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** A text box with suggestions. Typing something new is allowed. */
export function Combobox<T>({
  value,
  onType,
  options,
  optionKey,
  renderOption,
  onSelect,
  onOpenChange,
  ...inputProps
}: ComboboxProps<T>) {
  const listId = useId()
  const [open, setOpenState] = useState(false)
  const [active, setActive] = useState(-1)
  const visible = open && options.length > 0

  const setOpen = (next: boolean) => {
    setOpenState(next)
    setActive(-1)
    onOpenChange?.(next)
  }
  const choose = (option: T) => {
    onSelect(option)
    setOpen(false)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((current) => Math.max(-1, Math.min(options.length - 1, current + step)))
    } else if (event.key === 'Enter' && visible && options[active]) {
      event.preventDefault()
      choose(options[active])
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <Input
        {...inputProps}
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={visible && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onChange={(event) => {
          onType(event.target.value)
          if (!open) setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {visible && (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 max-h-72 w-full origin-top animate-pop overflow-y-auto rounded-xl border bg-popover p-1.5 shadow-popover">
          {options.map((option, index) => (
            <li
              key={optionKey(option)}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={cn('cursor-pointer rounded-lg px-2.5 py-2', index === active && 'bg-accent')}
              onMouseEnter={() => setActive(index)}
              // Runs before the input loses focus.
              onMouseDown={(event) => {
                event.preventDefault()
                choose(option)
              }}
            >
              {renderOption(option)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
