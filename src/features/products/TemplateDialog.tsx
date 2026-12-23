import { useState } from 'react'
import { toast } from 'sonner'
import { NumberInput } from '@/components/NumberInput'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/form'
import { PRICING, PRODUCT_CATEGORIES } from '@/domain/options'
import type { PricingMethod } from '@/domain/types'
import { fullSpecifications, type Template, useProducts, useSaveTemplate } from './api'
import { DescriptionFields, parseRate, rateProblem } from './DescriptionFields'

/** `template` may be partial, so a duplicate can start from another template without its ID. */
export function TemplateDialog({ template = {}, onClose }: { template?: Partial<Template>; onClose: () => void }) {
  const save = useSaveTemplate()
  const products = useProducts()
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState(() => ({
    name: template.template_name ?? '',
    category: template.category ?? '',
    productId: template.product_id ?? '',
    method: template.pricing_method ?? '',
    rate: template.rate?.toString() ?? '',
    specifications: fullSpecifications(template.specifications ?? {}),
    description: template.description ?? '',
  }))
  const change = (values: Partial<typeof form>) => setForm((current) => ({ ...current, ...values }))
  const nameProblem = !form.name.trim() ? 'Enter the template name' : form.name.length > 200 ? 'Keep this under 200 characters' : undefined
  // A rate means nothing without knowing what it is per.
  const methodProblem = form.rate.trim() && !form.method ? 'Choose what the rate is for' : undefined

  const submit = () => {
    setSubmitted(true)
    if (nameProblem || methodProblem || rateProblem(form.rate) || form.description.length > 5000) return
    save.mutate(
      {
        ...(template.id && { id: template.id }),
        template_name: form.name.trim(),
        category: form.category,
        product_id: form.productId || null,
        pricing_method: (form.method || null) as PricingMethod | null,
        rate: parseRate(form.rate),
        specifications: form.specifications,
        description: form.description.trim(),
      },
      {
        onSuccess: () => {
          toast.success(`${form.name.trim()} saved`)
          onClose()
        },
      },
    )
  }
  return (
    <Dialog
      open
      isForm
      size="lg"
      onClose={onClose}
      title={template.id ? 'Edit template' : 'Add template'}
      description="Changes apply only when the template is next used."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save template
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Template name" required error={submitted ? nameProblem : undefined}>
            {(props) => <Input {...props} autoFocus value={form.name} onChange={(event) => change({ name: event.target.value })} />}
          </Field>
          <Field label="Product category">
            {(props) => (
              <Select {...props} value={form.category} onChange={(event) => change({ category: event.target.value })}>
                <option value="">Any category</option>
                {[...new Set([...PRODUCT_CATEGORIES, form.category])].filter(Boolean).map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Product" hint="Filled in when the quotation has no product yet">
            {(props) => (
              <Select
                {...props}
                value={form.productId}
                onChange={(event) => {
                  const product = products.data?.find((item) => item.id === event.target.value)
                  change({ productId: event.target.value, ...(product && !form.category && { category: product.category }) })
                }}
              >
                <option value="">No product</option>
                {products.data
                  ?.filter((product) => product.is_active || product.id === form.productId)
                  .map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.product_name}
                    </option>
                  ))}
              </Select>
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pricing" error={submitted ? methodProblem : undefined}>
              {(props) => (
                <Select {...props} value={form.method} onChange={(event) => change({ method: event.target.value as PricingMethod })}>
                  <option value="">Keep as it is</option>
                  {Object.entries(PRICING).map(([value, { label }]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Rate (₹)" error={rateProblem(form.rate)}>
              {(props) => <NumberInput {...props} value={form.rate} onValue={(rate) => change({ rate })} />}
            </Field>
          </div>
        </div>
        <DescriptionFields specifications={form.specifications} description={form.description} onChange={change} />
      </div>
    </Dialog>
  )
}
