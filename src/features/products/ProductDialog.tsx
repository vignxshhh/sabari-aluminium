import { useState } from 'react'
import { toast } from 'sonner'
import { ImageField } from '@/components/ImageField'
import { NumberInput } from '@/components/NumberInput'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/form'
import { PRICING, PRODUCT_CATEGORIES } from '@/domain/options'
import type { PricingMethod } from '@/domain/types'
import { fullSpecifications, type Product, useSaveProduct } from './api'
import { DescriptionFields, parseRate, rateProblem } from './DescriptionFields'

/** Adds a product, or edits the one given. */
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const save = useSaveProduct()
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState(() => ({
    name: product?.product_name ?? '',
    category: product?.category ?? PRODUCT_CATEGORIES[0]!,
    method: product?.pricing_method ?? ('sqft' as PricingMethod),
    rate: product?.default_rate?.toString() ?? '',
    specifications: fullSpecifications(product?.default_specifications ?? {}),
    description: product?.description ?? '',
    image: product?.image_path ?? null,
  }))
  const change = (values: Partial<typeof form>) => setForm((current) => ({ ...current, ...values }))
  const problems = {
    name: !form.name.trim() ? 'Enter the product name' : form.name.length > 200 ? 'Keep this under 200 characters' : undefined,
    rate: rateProblem(form.rate),
  }
  const submit = () => {
    setSubmitted(true)
    if (problems.name || problems.rate || form.description.length > 5000) return
    save.mutate(
      {
        ...(product && { id: product.id }),
        product_name: form.name.trim(),
        category: form.category,
        pricing_method: form.method,
        default_rate: parseRate(form.rate),
        default_specifications: form.specifications,
        description: form.description.trim(),
        image_path: form.image,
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
      title={product ? 'Edit product' : 'Add product'}
      description="Changes apply to new quotations. Saved quotations keep their rates and descriptions."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save product
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product name" required error={submitted ? problems.name : undefined}>
            {(props) => <Input {...props} autoFocus value={form.name} onChange={(event) => change({ name: event.target.value })} />}
          </Field>
          <Field label="Category">
            {(props) => (
              <Select {...props} value={form.category} onChange={(event) => change({ category: event.target.value })}>
                {[...new Set([...PRODUCT_CATEGORIES, form.category])].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Pricing">
            {(props) => (
              <Select {...props} value={form.method} onChange={(event) => change({ method: event.target.value as PricingMethod })}>
                {Object.entries(PRICING).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={`Default rate (₹${PRICING[form.method].unit && ` ${PRICING[form.method].unit}`})`} hint="Leave blank to enter it on each quotation" error={rateProblem(form.rate)}>
            {(props) => <NumberInput {...props} value={form.rate} onValue={(rate) => change({ rate })} />}
          </Field>
        </div>
        <DescriptionFields specifications={form.specifications} description={form.description} onChange={change} />
        <ImageField label="Product image" hint="Optional. Shown only in the product list." folder="products" path={form.image} onChange={(image) => change({ image })} />
      </div>
    </Dialog>
  )
}
