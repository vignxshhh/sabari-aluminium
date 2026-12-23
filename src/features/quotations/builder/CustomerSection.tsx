import { UserCheck } from 'lucide-react'
import { memo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
import { Disclosure } from '@/components/ui/disclosure'
import { Field, Input } from '@/components/ui/form'
import { Card } from '@/components/ui/layout'
import { emptyCustomer } from '@/domain/factory'
import type { CustomerDetails, QuotationContent } from '@/domain/types'
import { type Customer, customerToDetails, useCustomerSearch, useDuplicateCustomers } from '@/features/customers/api'
import { CustomerFields } from '@/features/customers/CustomerFields'
import { useDebounced } from '@/lib/useDebounced'
import { useErrors } from './errors'

interface CustomerSectionProps {
  customerId: string | null
  customer: CustomerDetails
  onChange: (change: Partial<QuotationContent>) => void
  isNew: boolean
}

export const CustomerSection = memo(function CustomerSection({ customerId, customer, onChange, isNew }: CustomerSectionProps) {
  const errors = useErrors()
  const [searching, setSearching] = useState(false)
  const settled = useDebounced(customer)
  const results = useCustomerSearch(settled.name, searching && !customerId)
  const duplicates = useDuplicateCustomers(settled, null, !customerId)
  const fieldErrors = Object.fromEntries(
    Object.entries(errors)
      .filter(([path]) => path.startsWith('customer.'))
      .map(([path, message]) => [path.slice(9), message]),
  )
  const hiddenError = Object.keys(fieldErrors).some((name) => name !== 'name' && name !== 'phone')

  const change = (details: Partial<CustomerDetails>) => onChange({ customer: { ...customer, ...details } })
  const select = (chosen: Customer) => onChange({ customerId: chosen.id, customer: customerToDetails(chosen) })

  return (
    <Card
      title="Customer"
      action={
        customerId && (
          <Button variant="outline" size="sm" onClick={() => onChange({ customerId: null, customer: emptyCustomer() })}>
            Change customer
          </Button>
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Customer name" required error={fieldErrors.name}>
          {(props) =>
            customerId ? (
              <Input {...props} value={customer.name} readOnly />
            ) : (
              <Combobox<Customer>
                {...props}
                autoFocus={isNew}
                placeholder="Search by name or phone, or type a new name"
                value={customer.name}
                onType={(name) => change({ name })}
                onOpenChange={setSearching}
                options={searching ? (results.data ?? []) : []}
                optionKey={(option) => option.id}
                renderOption={(option) => (
                  <>
                    <span className="font-medium">{option.customer_name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {[option.phone, option.billing_address].filter(Boolean).join(' · ') || 'No contact details'}
                    </span>
                  </>
                )}
                onSelect={select}
              />
            )
          }
        </Field>
        <Field label="Mobile number" error={fieldErrors.phone}>
          {(props) => <Input {...props} type="tel" value={customer.phone} onChange={(event) => change({ phone: event.target.value })} />}
        </Field>
      </div>
      {customerId && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground">
          <UserCheck className="size-4 text-success" aria-hidden /> Saved customer. Changes here affect only this quotation.
        </p>
      )}
      {!customerId &&
        duplicates.data?.map((match) => (
          <div
            key={match.id}
            role="status"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warning-soft px-3 py-2 text-warning-strong"
          >
            <span>
              This looks like <strong>{match.customer_name}</strong>, who is already saved{match.is_archived ? ' (archived)' : ''}.
            </span>
            <Button variant="outline" size="sm" onClick={() => select(match)}>
              Use saved customer
            </Button>
          </div>
        ))}
      <Disclosure
        className="mt-4"
        openWhen={hiddenError}
        summary={
          <>
            Address and more details
            {customer.billingAddress && <span className="ml-2 font-normal text-muted-foreground">{customer.billingAddress.split('\n')[0]}</span>}
          </>
        }
      >
        <CustomerFields value={customer} onChange={change} errors={fieldErrors} />
      </Disclosure>
    </Card>
  )
})
