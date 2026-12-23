import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, useConfirm } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/form'
import { Card, QueryView } from '@/components/ui/layout'
import { SPEC_LISTS, type SpecList } from '@/domain/options'
import { type SpecOption, useDeleteSpecOption, useSaveSpecOption, useSpecOptions } from '@/features/products/api'

type Editing = Pick<SpecOption, 'list_name'> & Partial<SpecOption>

/** The choices offered under Material specifications. Built-in ones are fixed; custom ones can be changed. */
export function OptionsTab() {
  const options = useSpecOptions()
  const [editing, setEditing] = useState<Editing | null>(null)
  const confirm = useConfirm()
  const remove = useDeleteSpecOption()
  const onRemove = async (option: SpecOption) => {
    const sure = await confirm({
      title: `Remove ${option.value}?`,
      description: 'It will no longer be offered. Saved quotations, products and templates keep it.',
      confirmLabel: 'Remove',
      danger: true,
    })
    if (sure) remove.mutate(option.id, { onSuccess: () => toast.success(`${option.value} removed`) })
  }
  return (
    <>
      <p className="mb-4 text-muted-foreground">Choices offered when describing materials. The standard ones are fixed; you can add, rename and remove your own.</p>
      <QueryView query={options}>
        {(saved) => (
          <div className="grid items-start gap-5 md:grid-cols-2">
            {(Object.keys(SPEC_LISTS) as SpecList[]).map((list) => (
              <Card
                key={list}
                title={SPEC_LISTS[list].label}
                action={
                  <Button variant="outline" size="sm" aria-label={`Add to ${SPEC_LISTS[list].label}`} onClick={() => setEditing({ list_name: list })}>
                    <Plus /> Add
                  </Button>
                }
              >
                <p className="text-[13px] text-muted-foreground">Standard: {SPEC_LISTS[list].options.join(', ')}</p>
                <ul className="mt-2">
                  {saved
                    .filter((option) => option.list_name === list)
                    .map((option) => (
                      <li key={option.id} className="flex items-center gap-1 border-t py-1">
                        <span className="min-w-0 flex-1 wrap-anywhere">{option.value}</span>
                        <Button variant="ghost" size="icon" aria-label={`Rename ${option.value}`} onClick={() => setEditing(option)}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Remove ${option.value}`} onClick={() => onRemove(option)}>
                          <Trash2 />
                        </Button>
                      </li>
                    ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </QueryView>
      {editing && <OptionDialog option={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function OptionDialog({ option, onClose }: { option: Editing; onClose: () => void }) {
  const { label, options } = SPEC_LISTS[option.list_name]
  const [value, setValue] = useState(option.value ?? '')
  const save = useSaveSpecOption()
  const typed = value.trim()
  const isStandard = options.some((standard) => standard.toLowerCase() === typed.toLowerCase())
  return (
    <Dialog
      open
      isForm
      onClose={onClose}
      title={option.id ? 'Rename option' : 'Add option'}
      description={label}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!typed || isStandard}
            loading={save.isPending}
            onClick={() =>
              save.mutate(
                { id: option.id, list_name: option.list_name, value: typed },
                {
                  onSuccess: () => {
                    toast.success(`${typed} saved`)
                    onClose()
                  },
                },
              )
            }
          >
            Save
          </Button>
        </>
      }
    >
      <Field label="Name" error={isStandard ? 'This is already a standard option' : undefined}>
        {(props) => <Input {...props} autoFocus maxLength={100} value={value} onChange={(event) => setValue(event.target.value)} />}
      </Field>
    </Dialog>
  )
}
