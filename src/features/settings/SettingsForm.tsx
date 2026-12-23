import { type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/layout'
import type { Company } from '@/domain/company'
import { useUnsavedWarning } from '@/lib/useUnsavedWarning'
import { useUpdateCompany } from './api'

/** The values of one settings tab, saved together. */
export function useSettingsForm<T extends object>(initial: () => T) {
  const [values, setValues] = useState(initial)
  const [saved, setSaved] = useState(values)
  const update = useUpdateCompany()
  const dirty = JSON.stringify(values) !== JSON.stringify(saved)
  useUnsavedWarning(dirty)
  return {
    values,
    change: (changes: Partial<T>) => setValues((current) => ({ ...current, ...changes })),
    dirty,
    saving: update.isPending,
    save: (changes: Partial<Company>) =>
      update.mutate(changes, {
        onSuccess: () => {
          setSaved(values)
          toast.success('Settings saved')
        },
      }),
  }
}

interface SettingsCardProps {
  title: string
  intro?: string
  form: { dirty: boolean; saving: boolean }
  /** The changes to store, or null while something is not valid. */
  onSave: (() => void) | null
  children: ReactNode
}

export function SettingsCard({ title, intro, form, onSave, children }: SettingsCardProps) {
  return (
    <Card title={title} description={intro}>
      <div className="space-y-5">{children}</div>
      <div className="-mx-4 mt-6 -mb-4 flex items-center gap-3 rounded-b-xl border-t bg-muted px-4 py-3.5 sm:-mx-6 sm:-mb-6 sm:px-6">
        <Button disabled={!form.dirty || !onSave} loading={form.saving} onClick={() => onSave?.()}>
          Save changes
        </Button>
        <span role="status" className="text-[13px] text-muted-foreground">
          {!onSave ? 'Correct the highlighted fields first' : form.dirty ? 'Not saved yet' : ''}
        </span>
      </div>
    </Card>
  )
}
