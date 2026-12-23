import { NumberInput } from '@/components/NumberInput'
import { Field, Input, Select, Switch } from '@/components/ui/form'
import type { Company } from '@/domain/company'
import { GST_LABELS, PRICING } from '@/domain/options'
import type { GstMode, PricingMethod } from '@/domain/types'
import { RoundingField } from '@/features/quotations/builder/ExtrasSection'
import { todayInIndia } from '@/lib/dates'
import { SettingsCard, useSettingsForm } from './SettingsForm'

/** What the first number would look like. The database makes the real ones. */
function exampleNumber(prefix: string, reset: Company['number_reset'], padding: number) {
  const [year, month] = todayInIndia().split('-').map(Number) as [number, number]
  const start = month >= 4 ? year : year - 1
  const period = { calendar: `${year}-`, financial: `${start}-${String((start + 1) % 100).padStart(2, '0')}-`, continuous: '' }[reset]
  return `${prefix}-${period}${'1'.padStart(padding, '0')}`
}

export function DefaultsTab({ company }: { company: Company }) {
  const form = useSettingsForm(() => ({
    prefix: company.number_prefix,
    reset: company.number_reset,
    padding: String(company.number_padding),
    validity: company.default_validity_days?.toString() ?? '',
    status: company.default_status,
    method: company.default_pricing_method,
    gstMode: company.default_gst_mode,
    gstRate: company.default_gst_rate?.toString() ?? '',
    roundOff: company.default_round_off,
    rounding: String(company.default_rounding_inches),
  }))
  const { values, change } = form
  const inRange = (text: string, min: number, max: number) => text.trim() !== '' && Number(text) >= min && Number(text) <= max
  const errors = {
    prefix: /^[A-Za-z0-9/-]{1,12}$/.test(values.prefix) ? undefined : 'Use 1 to 12 letters, numbers, - or /',
    padding: inRange(values.padding, 1, 8) ? undefined : 'Enter 1 to 8',
    validity: !values.validity || inRange(values.validity, 1, 3650) ? undefined : 'Enter 1 to 3650 days, or leave blank',
    gstRate:
      (values.gstMode === 'none' && !values.gstRate) || (inRange(values.gstRate, 0.01, 100) && /^\d+(\.\d{1,2})?$/.test(values.gstRate))
        ? undefined
        : 'Enter a rate up to 100, with up to 2 decimals',
    rounding: inRange(values.rounding, 0, 120) && /^\d+(\.\d{1,3})?$/.test(values.rounding) ? undefined : 'Enter 0 to 120 inches',
  }
  const save = () =>
    form.save({
      number_prefix: values.prefix,
      number_reset: values.reset,
      number_padding: Number(values.padding),
      default_validity_days: values.validity ? Number(values.validity) : null,
      default_status: values.status,
      default_pricing_method: values.method,
      default_gst_mode: values.gstMode,
      default_gst_rate: values.gstRate ? Number(values.gstRate) : null,
      default_round_off: values.roundOff,
      default_rounding_inches: Number(values.rounding),
    })
  return (
    <SettingsCard
      title="Quotation defaults"
      intro="Used when a new quotation is started. Each quotation can still be changed."
      form={form}
      onSave={Object.values(errors).some(Boolean) ? null : save}
    >
      <fieldset>
        <legend className="mb-2 font-medium">Quotation number</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Prefix" error={errors.prefix}>
            {(control) => <Input {...control} maxLength={12} value={values.prefix} onChange={(event) => change({ prefix: event.target.value })} />}
          </Field>
          <Field label="Start again from 1">
            {(control) => (
              <Select {...control} value={values.reset} onChange={(event) => change({ reset: event.target.value as Company['number_reset'] })}>
                <option value="calendar">Every January</option>
                <option value="financial">Every April (financial year)</option>
                <option value="continuous">Never</option>
              </Select>
            )}
          </Field>
          <Field label="Digits" error={errors.padding}>
            {(control) => <NumberInput {...control} whole maxLength={1} value={values.padding} onValue={(padding) => change({ padding })} />}
          </Field>
        </div>
        <p className="mt-2 text-muted-foreground">
          Example: <strong className="text-foreground">{exampleNumber(values.prefix, values.reset, Number(values.padding) || 1)}</strong>. Numbers already given never change.
        </p>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valid for (days)" hint="Leave blank for no validity date" error={errors.validity}>
          {(control) => <NumberInput {...control} whole value={values.validity} onValue={(validity) => change({ validity })} />}
        </Field>
        <Field label="Status when saved">
          {(control) => (
            <Select {...control} value={values.status} onChange={(event) => change({ status: event.target.value as Company['default_status'] })}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
            </Select>
          )}
        </Field>
        <Field label="Pricing">
          {(control) => (
            <Select {...control} value={values.method} onChange={(event) => change({ method: event.target.value as PricingMethod })}>
              {Object.entries(PRICING).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <RoundingField value={values.rounding} error={errors.rounding} onChange={(rounding) => change({ rounding })} />
        <Field label="GST">
          {(control) => (
            <Select {...control} value={values.gstMode} onChange={(event) => change({ gstMode: event.target.value as GstMode })}>
              {Object.entries(GST_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="GST rate (%)" hint="Confirm the rate with your accountant" error={errors.gstRate}>
          {(control) => <NumberInput {...control} value={values.gstRate} onValue={(gstRate) => change({ gstRate })} />}
        </Field>
      </div>
      <Switch label="Round the grand total to the nearest rupee" checked={values.roundOff} onChange={(event) => change({ roundOff: event.target.checked })} />
    </SettingsCard>
  )
}
