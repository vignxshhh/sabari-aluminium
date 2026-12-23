import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch, Textarea } from '@/components/ui/form'
import type { Company, SavedTerm } from '@/domain/company'
import { move } from '@/lib/arrays'
import { SettingsCard, useSettingsForm } from './SettingsForm'

export function TermsTab({ company }: { company: Company }) {
  const form = useSettingsForm(() => ({ terms: company.terms }))
  const { terms } = form.values
  const set = (next: SavedTerm[]) => form.change({ terms: next })
  const patch = (index: number, values: Partial<SavedTerm>) => set(terms.map((term, at) => (at === index ? { ...term, ...values } : term)))
  const texts = terms.map((term) => term.text.trim())
  const hasProblem = texts.some((text, index) => !text || texts.indexOf(text) !== index)
  return (
    <SettingsCard
      title="Terms and conditions"
      intro="Save the terms you use. They can be added to a quotation in one click. Only terms switched on are added automatically."
      form={form}
      onSave={hasProblem ? null : () => form.save({ terms: terms.map((term) => ({ ...term, text: term.text.trim() })) })}
    >
      {terms.length === 0 && <p className="text-muted-foreground">No terms saved.</p>}
      <ol className="space-y-3">
        {terms.map((term, index) => (
          <li key={index} className="rounded-lg border p-3">
            <Textarea
              rows={2}
              aria-label={`Term ${index + 1}`}
              aria-invalid={!texts[index] || texts.indexOf(texts[index]!) !== index}
              maxLength={1000}
              placeholder="Type the wording exactly as it should print"
              value={term.text}
              onChange={(event) => patch(index, { text: event.target.value })}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <Switch label="Add to every new quotation" checked={term.isDefault} onChange={(event) => patch(index, { isDefault: event.target.checked })} />
              <div className="flex">
                <Button variant="ghost" size="icon" aria-label={`Move term ${index + 1} up`} disabled={index === 0} onClick={() => set(move(terms, index, -1))}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Move term ${index + 1} down`} disabled={index === terms.length - 1} onClick={() => set(move(terms, index, 1))}>
                  <ArrowDown />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Remove term ${index + 1}`} onClick={() => set(terms.filter((_, at) => at !== index))}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <Button variant="outline" onClick={() => set([...terms, { text: '', isDefault: false }])}>
        <Plus /> Add a term
      </Button>
    </SettingsCard>
  )
}
