import { Field, Input, Textarea } from '@/components/ui/form'
import type { Company } from '@/domain/company'
import { contactFields } from '@/domain/validation'
import { SettingsCard, useSettingsForm } from './SettingsForm'

export function CompanyTab({ company }: { company: Company }) {
  const form = useSettingsForm(() => ({
    company_name: company.company_name,
    address: company.address,
    phone_primary: company.phone_primary,
    phone_secondary: company.phone_secondary,
    email: company.email,
    gstin: company.gstin,
    signatory_name: company.signatory_name,
  }))
  const { values, change } = form
  const check = (schema: { safeParse: (value: unknown) => { error?: { issues: { message: string }[] } } }, value: string) =>
    schema.safeParse(value).error?.issues[0]?.message
  const errors = {
    company_name: values.company_name.trim() ? undefined : 'Enter the company name',
    phone_primary: check(contactFields.phone, values.phone_primary),
    phone_secondary: check(contactFields.phone, values.phone_secondary),
    email: check(contactFields.email, values.email.trim()),
    gstin: check(contactFields.gstin, values.gstin.trim()),
  }
  const save = () =>
    form.save({
      ...(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()])) as typeof values),
      gstin: values.gstin.trim().toUpperCase(),
    })
  const text = (name: Exclude<keyof typeof values, 'address'>, label: string, props: React.ComponentProps<'input'> = {}) => (
    <Field label={label} error={name in errors ? errors[name as keyof typeof errors] : undefined}>
      {(control) => <Input {...control} maxLength={200} {...props} value={values[name]} onChange={(event) => change({ [name]: event.target.value })} />}
    </Field>
  )
  return (
    <SettingsCard
      title="Company profile"
      intro="Printed on new quotations. Quotations already issued keep the details they were issued with."
      form={form}
      onSave={Object.values(errors).some(Boolean) ? null : save}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {text('company_name', 'Company name', { required: true })}
        {text('signatory_name', 'Authorised signatory name')}
        <Field label="Address" className="sm:col-span-2">
          {(control) => <Textarea {...control} maxLength={1000} value={values.address} onChange={(event) => change({ address: event.target.value })} />}
        </Field>
        {text('phone_primary', 'Phone', { type: 'tel' })}
        {text('phone_secondary', 'Second phone', { type: 'tel' })}
        {text('email', 'Email (optional)', { type: 'email' })}
        {text('gstin', 'GSTIN (optional)', { className: 'uppercase', maxLength: 15 })}
      </div>
    </SettingsCard>
  )
}
