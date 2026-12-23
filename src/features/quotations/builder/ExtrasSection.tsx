import { Plus, Trash2 } from 'lucide-react'
import { memo, useState } from 'react'
import { NumberInput } from '@/components/NumberInput'
import { Button } from '@/components/ui/button'
import { Checkbox, Field, Input, Select, Switch } from '@/components/ui/form'
import { Card } from '@/components/ui/layout'
import { newCharge } from '@/domain/factory'
import { CHARGE_SUGGESTIONS, DISCOUNT_LABELS, GST_LABELS, ROUNDING_CHOICES } from '@/domain/options'
import type { DiscountType, GstMode, QuotationContent } from '@/domain/types'
import { patchById } from '@/lib/arrays'
import { useErrors } from './errors'

type Extras = Pick<QuotationContent, 'charges' | 'discount' | 'gst' | 'roundOff' | 'roundingInches'>

interface ExtrasSectionProps extends Extras {
  defaultGstRate: string
  onChange: (change: Partial<QuotationContent>) => void
}

export const ExtrasSection = memo(function ExtrasSection(props: ExtrasSectionProps) {
  const { charges, discount, gst, roundOff, roundingInches, defaultGstRate, onChange } = props
  const errors = useErrors()
  const unused = CHARGE_SUGGESTIONS.filter((name) => !charges.some((charge) => charge.name === name))
  const add = (name: string) => onChange({ charges: [...charges, newCharge({ name })] })

  return (
    <Card title="Charges, discount and GST">
      {charges.length > 0 && (
        <ul className="mb-3 space-y-2">
          {charges.map((charge, index) => {
            const change = (values: Partial<typeof charge>) => onChange({ charges: patchById(charges, charge.id, values) })
            const nameError = errors[`charges.${index}.name`]
            const amountError = errors[`charges.${index}.amount`]
            return (
              <li key={charge.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={`Charge ${index + 1} name`}
                    aria-invalid={Boolean(nameError)}
                    className="min-w-40 flex-1"
                    placeholder="Charge name"
                    value={charge.name}
                    onChange={(event) => change({ name: event.target.value })}
                  />
                  <NumberInput
                    aria-label={`Charge ${index + 1} amount in rupees`}
                    aria-invalid={Boolean(amountError)}
                    className="w-28 text-right"
                    placeholder="₹ Amount"
                    value={charge.amount}
                    onValue={(amount) => change({ amount })}
                  />
                  {gst.mode !== 'none' && (
                    <Checkbox label="GST applies" checked={charge.taxable} onChange={(event) => change({ taxable: event.target.checked })} />
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${charge.name || 'charge'}`}
                    onClick={() => onChange({ charges: charges.filter((item) => item.id !== charge.id) })}
                  >
                    <Trash2 />
                  </Button>
                </div>
                {(nameError || amountError) && (
                  <p role="alert" className="mt-1 text-[13px] text-destructive">
                    {[nameError, amountError].filter(Boolean).join('. ')}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {unused.map((name) => (
          <Button key={name} variant="outline" size="sm" onClick={() => add(name)}>
            <Plus /> {name.replace(' charges', '')}
          </Button>
        ))}
        <Button variant="outline" size="sm" onClick={() => add('')}>
          <Plus /> Other charge
        </Button>
      </div>

      <div className="mt-6 grid gap-x-4 gap-y-5 border-t pt-6 sm:grid-cols-2">
        <div className="flex gap-2">
          <Field label="Discount" className="flex-1">
            {(control) => (
              <Select {...control} value={discount.type} onChange={(event) => onChange({ discount: { type: event.target.value as DiscountType, value: '' } })}>
                {Object.entries(DISCOUNT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {discount.type !== 'none' && (
            <Field label={discount.type === 'percent' ? 'Percent' : 'Amount'} className="w-28" error={errors['discount.value']}>
              {(control) => (
                <NumberInput {...control} className="text-right" value={discount.value} onValue={(value) => onChange({ discount: { ...discount, value } })} />
              )}
            </Field>
          )}
        </div>
        <div className="flex gap-2">
          <Field label="GST" className="flex-1">
            {(control) => (
              <Select
                {...control}
                value={gst.mode}
                onChange={(event) => {
                  const mode = event.target.value as GstMode
                  onChange({ gst: { mode, rate: mode === 'none' ? '' : gst.rate || defaultGstRate } })
                }}
              >
                {Object.entries(GST_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {gst.mode !== 'none' && (
            <Field label="Total rate %" className="w-28" error={errors['gst.rate']}>
              {(control) => (
                <NumberInput {...control} className="text-right" value={gst.rate} onValue={(rate) => onChange({ gst: { ...gst, rate } })} />
              )}
            </Field>
          )}
        </div>
        <RoundingField value={roundingInches} error={errors.roundingInches} onChange={(value) => onChange({ roundingInches: value })} />
        <Switch
          className="sm:pt-7"
          label="Round the grand total to the nearest rupee"
          checked={roundOff}
          onChange={(event) => onChange({ roundOff: event.target.checked })}
        />
      </div>
    </Card>
  )
})

export function RoundingField({ value, error, onChange }: { value: string; error?: string; onChange: (value: string) => void }) {
  const isPreset = ROUNDING_CHOICES.some((choice) => choice.value === value)
  const [custom, setCustom] = useState(!isPreset)
  return (
    <div className="flex gap-2">
      <Field label="Measurement rounding" className="flex-1">
        {(control) => (
          <Select
            {...control}
            value={custom ? 'custom' : value}
            onChange={(event) => {
              const isCustom = event.target.value === 'custom'
              setCustom(isCustom)
              onChange(isCustom ? '' : event.target.value)
            }}
          >
            {ROUNDING_CHOICES.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
            <option value="custom">Custom step…</option>
          </Select>
        )}
      </Field>
      {custom && (
        <Field label="Inches" className="w-24" error={error}>
          {(control) => <NumberInput {...control} className="text-right" value={value} onValue={onChange} />}
        </Field>
      )}
    </div>
  )
}
