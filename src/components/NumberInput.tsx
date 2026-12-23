import type { ComponentProps } from 'react'
import { Input } from './ui/form'

interface NumberInputProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string
  onValue: (value: string) => void
  /** Whole numbers only. */
  whole?: boolean
}

/** Keeps exactly what was typed, minus anything that is not part of a positive number. */
export function NumberInput({ value, onValue, whole, ...props }: NumberInputProps) {
  const clean = (text: string) => {
    if (whole) return text.replace(/\D/g, '')
    const [first = '', ...rest] = text.replace(/[^\d.]/g, '').split('.')
    return rest.length ? `${first}.${rest.join('')}` : first
  }
  return (
    <Input
      inputMode={whole ? 'numeric' : 'decimal'}
      value={value}
      onChange={(event) => onValue(clean(event.target.value))}
      onFocus={(event) => event.target.select()}
      {...props}
    />
  )
}
