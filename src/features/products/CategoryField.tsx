import { useState } from 'react'
import { Field, Input, Select } from '@/components/ui/form'
import { PRODUCT_CATEGORIES } from '@/domain/options'
import { useProducts, useTemplates } from './api'

const NEW = '__new__'

interface CategoryFieldProps {
  label: string
  value: string
  /** Shows an "Any category" choice. */
  optional?: boolean
  error?: string
  onChange: (category: string) => void
}

/** Chooses a category or types a new one. A new category appears in the list once something is saved with it. */
export function CategoryField({ label, value, optional, error, onChange }: CategoryFieldProps) {
  const [isNew, setIsNew] = useState(false)
  const products = useProducts()
  const templates = useTemplates()
  const used = [...(products.data ?? []), ...(templates.data ?? [])].map((row) => row.category).sort()
  const categories = [...new Set([...PRODUCT_CATEGORIES, ...used, isNew ? '' : value])].filter(Boolean)
  return (
    <Field label={label} error={error}>
      {(props) =>
        isNew ? (
          <div className="flex gap-2">
            <Input {...props} autoFocus maxLength={100} placeholder="Name of the new category" value={value} onChange={(event) => onChange(event.target.value)} />
            <button
              type="button"
              className="shrink-0 text-[13px] text-secondary underline"
              onClick={() => {
                setIsNew(false)
                onChange(optional ? '' : PRODUCT_CATEGORIES[0]!)
              }}
            >
              Use the list
            </button>
          </div>
        ) : (
          <Select
            {...props}
            value={value}
            onChange={(event) => {
              setIsNew(event.target.value === NEW)
              onChange(event.target.value === NEW ? '' : event.target.value)
            }}
          >
            {optional && <option value="">Any category</option>}
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
            <option value={NEW}>+ Add a new category…</option>
          </Select>
        )
      }
    </Field>
  )
}
