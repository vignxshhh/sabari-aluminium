import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/form'
import { emptyCustomer } from '@/domain/factory'
import { customerSchema } from '@/domain/validation'
import { useDebounced } from '@/lib/useDebounced'
import { type Customer, customerToDetails, useDuplicateCustomers, useSaveCustomer } from './api'
import { CustomerFields } from './CustomerFields'

/** Adds a customer, or edits the one given. */
export function CustomerDialog({ customer, onClose }: { customer?: Customer; onClose: () => void }) {
  const [details, setDetails] = useState(() => (customer ? customerToDetails(customer) : emptyCustomer()))
  const [submitted, setSubmitted] = useState(false)
  const duplicates = useDuplicateCustomers(useDebounced(details), customer?.id ?? null)
  const save = useSaveCustomer()
  const errors = useMemo(() => {
    const found: Record<string, string> = details.name.trim() ? {} : { name: 'Enter the customer name' }
    for (const issue of customerSchema.safeParse(details).error?.issues ?? []) found[String(issue.path[0])] ??= issue.message
    return found
  }, [details])
  const shown = submitted ? errors : {}

  const submit = () => {
    setSubmitted(true)
    if (Object.keys(errors).length) return
    save.mutate(
      { id: customer?.id ?? null, details },
      {
        onSuccess: () => {
          toast.success(`${details.name.trim()} saved`)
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
      title={customer ? 'Edit customer' : 'Add customer'}
      description={customer ? 'Quotations already made keep the details they were made with.' : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save customer
          </Button>
        </>
      }
    >
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <Field label="Customer name" required error={shown.name}>
          {(props) => <Input {...props} autoFocus value={details.name} onChange={(event) => setDetails({ ...details, name: event.target.value })} />}
        </Field>
        <Field label="Mobile number" error={shown.phone}>
          {(props) => <Input {...props} type="tel" value={details.phone} onChange={(event) => setDetails({ ...details, phone: event.target.value })} />}
        </Field>
      </div>
      {duplicates.data?.map((match) => (
        <p key={match.id} role="status" className="mb-4 rounded-lg bg-warning-soft px-3 py-2 text-warning-strong">
          This looks like{' '}
          <Link className="font-semibold underline" to={`/customers/${match.id}`} onClick={onClose}>
            {match.customer_name}
          </Link>
          , who is already saved{match.is_archived ? ' (archived)' : ''}. You can still save this one.
        </p>
      ))}
      <CustomerFields value={details} errors={shown} onChange={(change) => setDetails((current) => ({ ...current, ...change }))} />
    </Dialog>
  )
}
