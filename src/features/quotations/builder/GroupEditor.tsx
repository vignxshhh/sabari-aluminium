import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { memo, useCallback, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
import { useConfirm } from '@/components/ui/dialog'
import { Field, Select, Textarea } from '@/components/ui/form'
import { ActionMenu } from '@/components/ui/menu'
import { calculateRow } from '@/domain/calculations'
import { formatINR } from '@/domain/currency'
import { Decimal } from '@/domain/decimal'
import { buildDescription } from '@/domain/description'
import { newRow } from '@/domain/factory'
import { PRICING } from '@/domain/options'
import type { PricingMethod, QuotationGroup, QuotationRow, Specifications } from '@/domain/types'
import { fullSpecifications, type Product, type Template, useProducts, useTemplates } from '@/features/products/api'
import { SpecificationFields } from '@/features/products/SpecificationFields'
import { insertAfter, move, patchById } from '@/lib/arrays'
import { cn } from '@/lib/cn'
import { useErrors } from './errors'
import { ROW_GRID, type RowAction, RowEditor } from './RowEditor'

export type GroupAction = 'duplicate' | 'up' | 'down' | 'delete'
export type GroupUpdate = (group: QuotationGroup) => QuotationGroup

interface GroupEditorProps {
  group: QuotationGroup
  index: number
  count: number
  roundingInches: string
  onUpdate: (id: string, update: GroupUpdate) => void
  onAction: (id: string, action: GroupAction) => void
}

const HEADINGS: Record<PricingMethod, string[]> = {
  sqft: ['Width', 'Height', 'Nos.', 'Rate / sq.ft'],
  rft: ['Length', 'Nos.', 'Rate / r.ft'],
  piece: ['Nos.', 'Rate / piece'],
  fixed: ['Amount (₹)'],
}

const rateText = (rate: number | null) => (rate === null ? '' : String(rate))

/** Specifications with their description, marked as edited when the text is not the generated one. */
function described(specifications: Specifications, saved: string) {
  const generated = buildDescription(specifications)
  const description = saved || generated
  return { specifications, description, descriptionEdited: description !== generated }
}

export const GroupEditor = memo(function GroupEditor({ group, index, count, roundingInches, onUpdate, onAction }: GroupEditorProps) {
  const errors = useErrors()
  const confirm = useConfirm()
  const products = useProducts()
  const templates = useTemplates()
  const [collapsed, setCollapsed] = useState(false)
  const [focusRow, setFocusRow] = useState<string>()
  const { id } = group
  const path = `groups.${index}`
  const hasErrors = Object.keys(errors).some((key) => key.startsWith(`${path}.`))

  const update = useCallback((change: GroupUpdate) => onUpdate(id, change), [id, onUpdate])
  const patch = (values: Partial<QuotationGroup>) => update((current) => ({ ...current, ...values }))

  const changeRow = useCallback(
    (rowId: string, values: Partial<QuotationRow>) =>
      update((current) => ({ ...current, rows: patchById(current.rows, rowId, values) })),
    [update],
  )
  const addRow = useCallback(() => {
    const row = newRow()
    setFocusRow(row.id)
    // The new row starts with the rate above it, which is nearly always the same.
    update((current) => ({ ...current, rows: [...current.rows, { ...row, rate: current.rows.at(-1)?.rate ?? '' }] }))
  }, [update])
  const rowAction = useCallback(
    (rowId: string, action: RowAction) =>
      update((current) => {
        const at = current.rows.findIndex((row) => row.id === rowId)
        const rows = {
          duplicate: () => insertAfter(current.rows, at, newRow(current.rows[at])),
          up: () => move(current.rows, at, -1),
          down: () => move(current.rows, at, 1),
          delete: () => current.rows.filter((row) => row.id !== rowId),
        }[action]()
        return { ...current, rows }
      }),
    [update],
  )

  const mayReplaceDescription = async () =>
    !group.descriptionEdited ||
    !group.description.trim() ||
    confirm({
      title: 'Replace the description?',
      description: 'You have edited this material description. Continuing will replace your text.',
      confirmLabel: 'Replace',
      cancelLabel: 'Keep my text',
    })

  const chooseProduct = async (product: Product) => {
    if (!(await mayReplaceDescription())) return
    // A different product has a different price, so old rates are never carried over.
    update((current) => ({
      ...current,
      productId: product.id,
      productName: product.product_name,
      pricingMethod: product.pricing_method,
      ...described(fullSpecifications(product.default_specifications), product.description),
      rows: current.rows.map((row) => ({ ...row, rate: rateText(product.default_rate) })),
    }))
  }
  const chooseTemplate = async (template: Template) => {
    if (!(await mayReplaceDescription())) return
    const product = products.data?.find((item) => item.id === template.product_id)
    update((current) => ({
      ...current,
      ...(!current.productName && product && { productId: product.id, productName: product.product_name }),
      ...described(fullSpecifications(template.specifications), template.description),
      pricingMethod: template.pricing_method ?? current.pricingMethod,
      rows:
        template.rate === null ? current.rows : current.rows.map((row) => ({ ...row, rate: rateText(template.rate) })),
    }))
  }
  const changeMethod = (pricingMethod: PricingMethod) => {
    // A rate per sq.ft is meaningless per piece, so only the product's own rate is reused.
    const product = products.data?.find((item) => item.id === group.productId)
    const rate = product?.pricing_method === pricingMethod ? rateText(product.default_rate) : ''
    update((current) => ({ ...current, pricingMethod, rows: current.rows.map((row) => ({ ...row, rate })) }))
  }
  const regenerate = async () => {
    if (await mayReplaceDescription()) {
      patch({ description: buildDescription(group.specifications), descriptionEdited: false })
    }
  }

  const typed = group.productName.trim().toLowerCase()
  const selected = products.data?.some((product) => product.product_name.toLowerCase() === typed)
  const productOptions = (products.data ?? []).filter(
    (product) =>
      product.is_active &&
      (selected || `${product.product_name} ${product.category}`.toLowerCase().includes(typed)),
  )
  const category = products.data?.find((product) => product.id === group.productId)?.category
  const activeTemplates = (templates.data ?? []).filter((template) => template.is_active)
  const matching = activeTemplates.filter((template) => !category || !template.category || template.category === category)
  const others = activeTemplates.filter((template) => !matching.includes(template))
  const subtotal = group.rows.reduce(
    (total, row) => total.plus(calculateRow(row, group.pricingMethod, roundingInches).amount),
    new Decimal(0),
  )
  const name = group.productName || `Product ${index + 1}`

  return (
    <section aria-label={name} className={cn('rounded-xl border bg-white shadow-xs', hasErrors && 'border-danger')}>
      <div className="flex items-center gap-2 border-b px-3 py-2 sm:px-4">
        <Button variant="ghost" size="icon" aria-label={collapsed ? `Expand ${name}` : `Collapse ${name}`} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight /> : <ChevronDown />}
        </Button>
        <h2 className="min-w-0 flex-1 truncate font-semibold">
          {index + 1}. {name}
        </h2>
        <span className="font-semibold tabular-nums">{formatINR(subtotal)}</span>
        <ActionMenu
          label={`Actions for ${name}`}
          items={[
            { label: 'Duplicate product', icon: <Copy />, onSelect: () => onAction(id, 'duplicate') },
            { label: 'Move up', icon: <ArrowUp />, disabled: index === 0, onSelect: () => onAction(id, 'up') },
            { label: 'Move down', icon: <ArrowDown />, disabled: index === count - 1, onSelect: () => onAction(id, 'down') },
            {
              label: 'Delete product',
              icon: <Trash2 />,
              danger: true,
              onSelect: async () => {
                const isBlank = !group.productName && subtotal.isZero()
                if (
                  isBlank ||
                  (await confirm({
                    title: `Delete ${name}?`,
                    description: 'Its description and all of its measurements will be removed from this quotation.',
                    confirmLabel: 'Delete product',
                    danger: true,
                  }))
                )
                  onAction(id, 'delete')
              },
            },
          ]}
        />
      </div>
      {!collapsed && (
        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-[1.4fr_1.2fr_1fr]">
            <Field label="Product" required error={errors[`${path}.productName`]}>
              {(props) => (
                <Combobox<Product>
                  {...props}
                  placeholder="Choose or type a product"
                  value={group.productName}
                  onType={(productName) => patch({ productName, productId: null })}
                  options={productOptions}
                  optionKey={(product) => product.id}
                  renderOption={(product) => (
                    <span className="flex justify-between gap-3">
                      <span>{product.product_name}</span>
                      <span className="shrink-0 text-muted">
                        {product.default_rate === null ? 'No rate set' : `₹${product.default_rate} ${PRICING[product.pricing_method].unit}`}
                      </span>
                    </span>
                  )}
                  onSelect={chooseProduct}
                />
              )}
            </Field>
            <Field label="Use a template">
              {(props) => (
                <Select
                  {...props}
                  value=""
                  disabled={!activeTemplates.length}
                  onChange={(event) => {
                    const template = activeTemplates.find((item) => item.id === event.target.value)
                    if (template) void chooseTemplate(template)
                  }}
                >
                  <option value="">{activeTemplates.length ? 'Choose a template…' : 'No templates saved'}</option>
                  {matching.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.template_name}
                    </option>
                  ))}
                  {others.length > 0 && (
                    <optgroup label="Other categories">
                      {others.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.template_name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </Select>
              )}
            </Field>
            <Field label="Pricing">
              {(props) => (
                <Select {...props} value={group.pricingMethod} onChange={(event) => changeMethod(event.target.value as PricingMethod)}>
                  {Object.entries(PRICING).map(([value, { label }]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>

          <details>
            <summary className="cursor-pointer font-medium text-secondary">Material specifications</summary>
            <div className="mt-3">
              <SpecificationFields
                value={group.specifications}
                onChange={(specifications) =>
                  update((current) => ({
                    ...current,
                    specifications,
                    description: current.descriptionEdited ? current.description : buildDescription(specifications),
                  }))
                }
              />
            </div>
          </details>

          <div>
            <Field
              label="Material description (printed)"
              hint={group.descriptionEdited ? 'You edited this text, so changing specifications will not alter it.' : undefined}
              error={errors[`${path}.description`]}
            >
              {(props) => (
                <Textarea
                  {...props}
                  rows={3}
                  value={group.description}
                  onChange={(event) => patch({ description: event.target.value, descriptionEdited: event.target.value.trim() !== '' })}
                />
              )}
            </Field>
            {group.descriptionEdited && (
              <Button variant="ghost" size="sm" className="mt-1 text-secondary" onClick={regenerate}>
                <RefreshCw /> Regenerate from specifications
              </Button>
            )}
          </div>

          <div>
            <div className={cn('hidden gap-x-3 border-b pb-2 text-xs font-semibold text-muted md:grid', ROW_GRID[group.pricingMethod])} aria-hidden>
              <span>#</span>
              {HEADINGS[group.pricingMethod].map((heading) => (
                <span key={heading}>{heading}</span>
              ))}
              <span className="text-right">Amount</span>
              <span />
            </div>
            <ul>
              {group.rows.map((row, rowIndex) => (
                <RowEditor
                  key={row.id}
                  row={row}
                  index={rowIndex}
                  path={`${path}.rows.${rowIndex}`}
                  method={group.pricingMethod}
                  roundingInches={roundingInches}
                  isLast={rowIndex === group.rows.length - 1}
                  autoFocus={row.id === focusRow}
                  onChange={changeRow}
                  onAction={rowAction}
                  onAddRow={addRow}
                />
              ))}
            </ul>
            {errors[`${path}.rows`] && (
              <p role="alert" className="py-2 text-danger">
                {errors[`${path}.rows`]}
              </p>
            )}
            <Button variant="outline" className="mt-2 w-full border-dashed border-secondary text-secondary" onClick={addRow}>
              <Plus /> Add measurement
            </Button>
          </div>
        </div>
      )}
    </section>
  )
})
