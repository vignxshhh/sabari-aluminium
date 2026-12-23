import { Archive, ArchiveRestore, Copy, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/app/AppLayout'
import { ProductDrawing } from '@/components/Elevation'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/form'
import { ActiveBadge, EmptyState, QueryView, SearchInput } from '@/components/ui/layout'
import { ActionMenu } from '@/components/ui/menu'
import { formatINR } from '@/domain/currency'
import { PRICING } from '@/domain/options'
import { useIsAdmin } from '@/features/auth/AuthProvider'
import { type Template, useProducts, useSaveTemplate, useTemplates } from './api'
import { TemplateDialog } from './TemplateDialog'

export function TemplatesPage() {
  const isAdmin = useIsAdmin()
  const templates = useTemplates()
  const products = useProducts()
  const save = useSaveTemplate()
  const [search, setSearch] = useState('')
  const [archived, setArchived] = useState(false)
  const [editing, setEditing] = useState<Partial<Template> | null>(null)

  const duplicate = (template: Template) =>
    setEditing({ ...template, id: undefined, template_name: `${template.template_name} (copy)`.slice(0, 200) })
  const setActive = (template: Template, active: boolean) =>
    save.mutate(
      { id: template.id, is_active: active },
      { onSuccess: () => toast.success(`${template.template_name} ${active ? 'restored' : 'archived'}`) },
    )

  return (
    <>
      <PageHeader title="Specification Templates">
        {isAdmin && (
          <Button onClick={() => setEditing({})}>
            <Plus /> <span className="max-sm:sr-only">Add template</span>
          </Button>
        )}
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <SearchInput aria-label="Search templates" placeholder="Search templates" className="min-w-56 flex-1" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Switch label="Show archived" checked={archived} onChange={(event) => setArchived(event.target.checked)} />
      </div>
      <QueryView query={templates}>
        {(all) => {
          const text = search.trim().toLowerCase()
          const rows = all.filter(
            (template) =>
              template.is_active !== archived &&
              `${template.template_name} ${template.category} ${template.description}`.toLowerCase().includes(text),
          )
          if (!rows.length) {
            return (
              <EmptyState title={text || archived ? 'No templates match' : 'No templates yet'}>
                {!text && !archived && 'Save a material description you use often, then apply it in one click when creating a quotation.'}
              </EmptyState>
            )
          }
          return (
            <ul className="grid gap-4 lg:grid-cols-2">
              {rows.map((template) => {
                const product = products.data?.find((item) => item.id === template.product_id)
                return (
                  <li key={template.id} className="surface p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted">
                        <ProductDrawing name={template.category || template.template_name} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-base font-semibold tracking-tight wrap-anywhere">{template.template_name}</h2>
                        <p className="text-[13px] text-muted-foreground">
                          {[template.category || 'Any category', product && product.product_name !== template.category && product.product_name].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {!template.is_active && <ActiveBadge active={false} labels={['Active', 'Archived']} />}
                        {isAdmin && (
                          <ActionMenu
                            label={`Actions for ${template.template_name}`}
                            items={[
                              { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(template) },
                              { label: 'Duplicate', icon: <Copy />, onSelect: () => duplicate(template) },
                              template.is_active
                                ? { label: 'Archive', icon: <Archive />, onSelect: () => setActive(template, false) }
                                : { label: 'Restore', icon: <ArchiveRestore />, onSelect: () => setActive(template, true) },
                            ]}
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-4 whitespace-pre-line">{template.description}</p>
                    {template.rate !== null && (
                      <p className="mt-3 font-medium">
                        {formatINR(template.rate)} {template.pricing_method && PRICING[template.pricing_method].unit}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )
        }}
      </QueryView>
      {editing && <TemplateDialog template={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
