import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, Textarea } from '@/components/ui/form'
import { buildDescription } from '@/domain/description'
import type { Specifications } from '@/domain/types'
import { SpecificationFields } from './SpecificationFields'

interface Value {
  specifications: Specifications
  description: string
}

/** Specifications with a description that follows them until someone edits it. */
export function DescriptionFields({ specifications, description, onChange }: Value & { onChange: (value: Value) => void }) {
  const generated = buildDescription(specifications)
  const edited = Boolean(description.trim()) && description !== generated
  return (
    <>
      <SpecificationFields
        value={specifications}
        onChange={(next) => onChange({ specifications: next, description: edited ? description : buildDescription(next) })}
      />
      <Field label="Material description (printed)" error={description.length > 5000 ? 'Keep this under 5,000 characters' : undefined}>
        {(props) => <Textarea {...props} value={description} onChange={(event) => onChange({ specifications, description: event.target.value })} />}
      </Field>
      {edited && generated && (
        <Button variant="ghost" size="sm" className="-mt-2 text-secondary" onClick={() => onChange({ specifications, description: generated })}>
          <RefreshCw /> Regenerate from specifications
        </Button>
      )}
    </>
  )
}

/** A message when the text is not a usable rate. Blank is allowed. */
export const rateProblem = (text: string) =>
  !text.trim() || /^(\d{1,9}(\.\d{0,2})?|\.\d{1,2})$/.test(text.trim()) ? undefined : 'Enter an amount with up to 2 decimals'
export const parseRate = (text: string) => (text.trim() ? Number(text) : null)
