import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input, Select } from '@/components/ui/form'
import { SPEC_LISTS, type SpecList } from '@/domain/options'
import type { Specifications } from '@/domain/types'
import { cn } from '@/lib/cn'
import { useAddSpecOption, useSpecOptions } from './api'

const CUSTOM = '__custom__'
const LISTS = Object.keys(SPEC_LISTS) as SpecList[]

interface SpecificationFieldsProps {
  value: Specifications
  onChange: (value: Specifications) => void
}

export function SpecificationFields({ value, onChange }: SpecificationFieldsProps) {
  const custom = useSpecOptions()
  const optionsFor = (list: SpecList) => {
    const saved = (custom.data ?? []).filter((option) => option.list_name === list).map((option) => option.value)
    // Include the current value even if it was never added to the list.
    return [...new Set([...SPEC_LISTS[list].options, ...saved, ...[value[list]].flat()])].filter(Boolean)
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LISTS.filter((list) => !SPEC_LISTS[list].multiple).map((list) => (
          <SingleSpec
            key={list}
            list={list}
            options={optionsFor(list)}
            value={value[list] as string}
            onChange={(next) => onChange({ ...value, [list]: next })}
          />
        ))}
      </div>
      {LISTS.filter((list) => SPEC_LISTS[list].multiple).map((list) => (
        <MultipleSpec
          key={list}
          list={list}
          options={optionsFor(list)}
          value={value[list] as string[]}
          onChange={(next) => onChange({ ...value, [list]: next })}
        />
      ))}
    </div>
  )
}

interface SpecProps<T> {
  list: SpecList
  options: string[]
  value: T
  onChange: (value: T) => void
}

function SingleSpec({ list, options, value, onChange }: SpecProps<string>) {
  const [adding, setAdding] = useState(false)
  const { label } = SPEC_LISTS[list]
  if (adding) {
    return (
      <div>
        <p className="mb-1 text-[13px] font-medium">{label}</p>
        <CustomValue
          list={list}
          onDone={(next) => {
            if (next) onChange(next)
            setAdding(false)
          }}
        />
      </div>
    )
  }
  return (
    <Field label={label}>
      {(props) => (
        <Select {...props} value={value} onChange={(event) => (event.target.value === CUSTOM ? setAdding(true) : onChange(event.target.value))}>
          <option value="">Not specified</option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
          <option value={CUSTOM}>Add custom…</option>
        </Select>
      )}
    </Field>
  )
}

function MultipleSpec({ list, options, value, onChange }: SpecProps<string[]>) {
  const [adding, setAdding] = useState(false)
  const toggle = (option: string) =>
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium">{SPEC_LISTS[list].label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value.includes(option)
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => toggle(option)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px]',
                selected ? 'border-secondary bg-teal-50 font-medium text-primary' : 'bg-white hover:bg-slate-50',
              )}
            >
              {selected && <Check className="size-3.5" aria-hidden />}
              {option}
            </button>
          )
        })}
        {adding ? (
          <CustomValue
            list={list}
            onDone={(next) => {
              if (next && !value.includes(next)) onChange([...value, next])
              setAdding(false)
            }}
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed px-3 text-[13px] text-secondary hover:bg-slate-50">
            <Plus className="size-3.5" aria-hidden /> Add custom
          </button>
        )}
      </div>
    </fieldset>
  )
}

function CustomValue({ list, onDone }: { list: SpecList; onDone: (value: string) => void }) {
  const [text, setText] = useState('')
  const add = useAddSpecOption()
  const finish = () => {
    const typed = text.trim()
    const existing = SPEC_LISTS[list].options.find((option) => option.toLowerCase() === typed.toLowerCase())
    if (typed && !existing) add.mutate({ list_name: list, value: typed })
    onDone(existing ?? typed)
  }
  return (
    <div className="flex gap-2">
      <Input
        autoFocus
        aria-label={`Custom ${SPEC_LISTS[list].label.toLowerCase()}`}
        placeholder="Type a value"
        maxLength={100}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            finish()
          }
          if (event.key === 'Escape') {
            event.stopPropagation()
            onDone('')
          }
        }}
      />
      <Button variant="outline" onClick={finish}>
        Add
      </Button>
    </div>
  )
}
