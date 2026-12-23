import { memo } from 'react'
import { Disclosure } from '@/components/ui/disclosure'
import { Field, Input, Select } from '@/components/ui/form'
import { Card } from '@/components/ui/layout'
import { STATUS_LABELS } from '@/domain/options'
import type { QuotationContent, StoredStatus } from '@/domain/types'
import { useErrors } from './errors'

type Details = Pick<QuotationContent, 'quotationDate' | 'validUntil' | 'projectName' | 'referenceNumber' | 'preparedBy'>

interface DetailsSectionProps extends Details {
  number: string | null
  status: StoredStatus
  onStatus: (status: StoredStatus) => void
  onChange: (change: Partial<QuotationContent>) => void
}

const STATUSES: StoredStatus[] = ['draft', 'sent', 'accepted', 'rejected', 'cancelled']

export const DetailsSection = memo(function DetailsSection({ number, status, onStatus, onChange, ...details }: DetailsSectionProps) {
  const errors = useErrors()
  const input = (name: keyof Details, label: string, type = 'text') => (
    <Field label={label} error={errors[name]}>
      {(props) => <Input {...props} type={type} value={details[name]} onChange={(event) => onChange({ [name]: event.target.value })} />}
    </Field>
  )
  return (
    <Card title="Quotation details">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Quotation number">
          {(props) => <Input {...props} readOnly className="bg-slate-50" value={number ?? 'Assigned on save'} />}
        </Field>
        {input('quotationDate', 'Date', 'date')}
        <Field label="Status">
          {(props) => (
            <Select {...props} value={status} onChange={(event) => onStatus(event.target.value as StoredStatus)}>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Disclosure
        className="mt-4"
        openWhen={Boolean(errors.validUntil)}
        summary={
          <>
            Validity, project and reference
            <span className="ml-2 font-normal text-muted">{details.projectName}</span>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {input('validUntil', 'Valid until', 'date')}
          {input('projectName', 'Project name')}
          {input('referenceNumber', 'Reference number')}
          {input('preparedBy', 'Prepared by')}
        </div>
      </Disclosure>
    </Card>
  )
})
