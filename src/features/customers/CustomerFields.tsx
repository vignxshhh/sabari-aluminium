import { Checkbox, Field, Input, Textarea } from '@/components/ui/form'
import type { CustomerDetails } from '@/domain/types'

interface CustomerFieldsProps {
  value: CustomerDetails
  onChange: (change: Partial<CustomerDetails>) => void
  /** Error messages by field name. */
  errors: Partial<Record<string, string>>
}

/** Everything except the customer's name and mobile, which each screen places itself. */
export function CustomerFields({ value, onChange, errors }: CustomerFieldsProps) {
  const text = (name: keyof CustomerDetails, label: string, props: React.ComponentProps<'input'> = {}) => (
    <Field label={label} error={errors[name]}>
      {(control) => (
        <Input {...control} {...props} value={value[name] as string} onChange={(event) => onChange({ [name]: event.target.value })} />
      )}
    </Field>
  )
  const area = (name: keyof CustomerDetails, label: string) => (
    <Field label={label} error={errors[name]} className="sm:col-span-2">
      {(control) => (
        <Textarea {...control} rows={2} value={value[name] as string} onChange={(event) => onChange({ [name]: event.target.value })} />
      )}
    </Field>
  )
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {area('billingAddress', 'Billing address')}
      <Checkbox
        className="sm:col-span-2"
        label="Site address is the same as the billing address"
        checked={value.siteSameAsBilling}
        onChange={(event) => onChange({ siteSameAsBilling: event.target.checked })}
      />
      {!value.siteSameAsBilling && area('siteAddress', 'Site address')}
      {text('city', 'City')}
      {text('pincode', 'PIN code', { inputMode: 'numeric', maxLength: 6 })}
      {text('companyName', 'Company name')}
      {text('alternatePhone', 'Alternate mobile', { type: 'tel' })}
      {text('email', 'Email', { type: 'email' })}
      {text('gstin', 'GSTIN', { className: 'uppercase', maxLength: 15 })}
      {area('notes', 'Notes (not printed)')}
    </div>
  )
}
