import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { memo } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/form'
import { Card } from '@/components/ui/layout'
import type { SavedTerm } from '@/domain/company'
import type { QuotationContent } from '@/domain/types'
import { move } from '@/lib/arrays'

interface TermsSectionProps {
  terms: string[]
  saved: SavedTerm[]
  onChange: (change: Partial<QuotationContent>) => void
}

export const TermsSection = memo(function TermsSection({ terms, saved, onChange }: TermsSectionProps) {
  const set = (next: string[]) => onChange({ terms: next })
  const available = saved.filter((term) => !terms.includes(term.text))
  return (
    <Card title="Terms and conditions">
      {terms.length === 0 && <p className="mb-3 text-muted-foreground">None. Nothing will be printed unless you add terms.</p>}
      <ol className="space-y-2">
        {terms.map((term, index) => (
          <li key={index} className="flex items-start gap-1">
            <span className="w-6 pt-2 text-muted-foreground">{index + 1}.</span>
            <Textarea
              rows={1}
              aria-label={`Term ${index + 1}`}
              className="field-sizing-content min-h-10 flex-1"
              value={term}
              onChange={(event) => set(terms.map((item, at) => (at === index ? event.target.value : item)))}
            />
            <Button variant="ghost" size="icon" aria-label={`Move term ${index + 1} up`} disabled={index === 0} onClick={() => set(move(terms, index, -1))}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Move term ${index + 1} down`} disabled={index === terms.length - 1} onClick={() => set(move(terms, index, 1))}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Remove term ${index + 1}`} onClick={() => set(terms.filter((_, at) => at !== index))}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {available.map((term) => (
          <Button key={term.text} variant="outline" size="sm" title={term.text} className="max-w-64" onClick={() => set([...terms, term.text])}>
            <Plus /> <span className="truncate">{term.text}</span>
          </Button>
        ))}
        <Button variant="outline" size="sm" onClick={() => set([...terms, ''])}>
          <Plus /> Custom term
        </Button>
      </div>
    </Card>
  )
})
