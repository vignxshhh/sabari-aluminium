import { ArrowDown, ArrowUp, Download, Eye, MessageCircle, Pencil, Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { StatusBadge, Table, Td, Th } from '@/components/ui/layout'
import { ActionMenu } from '@/components/ui/menu'
import { formatINR } from '@/domain/currency'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/dates'
import { type QuotationListItem, type SortColumn } from '../api'
import { useDownloadPdf } from '../usePdf'
import { useQuotationActions } from '../useQuotationActions'

interface Sorting {
  column: SortColumn
  ascending: boolean
  onSort: (column: SortColumn) => void
}

/** Used by All Quotations, the dashboard and the customer page. */
export function QuotationTable({ rows, sorting, hideCustomer }: { rows: QuotationListItem[]; sorting?: Sorting; hideCustomer?: boolean }) {
  const navigate = useNavigate()
  const menuFor = useQuotationActions()
  const download = useDownloadPdf()

  return (
    <Table label="Quotations">
      <thead>
        <tr>
          <Heading sorting={sorting} column="quotation_number">Number</Heading>
          {!hideCustomer && <Heading sorting={sorting} column="customer_name" className="max-sm:hidden">Customer</Heading>}
          <Th className="max-lg:hidden">Project</Th>
          <Heading sorting={sorting} column="quotation_date" className="max-sm:hidden">Date</Heading>
          <Heading sorting={sorting} column="grand_total" className="text-right max-sm:px-1">Amount</Heading>
          <Th className="max-sm:hidden">Status</Th>
          <Heading sorting={sorting} column="updated_at" className="max-xl:hidden">Last updated</Heading>
          <Th className="w-12">
            <span className="sr-only">Actions</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const page = `/quotations/${row.id}`
          return (
            <tr key={row.id} className="transition-colors last:[&>td]:border-b-0 hover:bg-muted">
              <Td className="whitespace-nowrap max-sm:pr-2">
                <Link to={page} className="font-semibold text-brand tabular-nums underline-offset-2 hover:underline">
                  {row.quotation_number}
                </Link>
                {row.revision_number > 0 && <span className="ml-1 text-xs text-muted-foreground">Rev. {row.revision_number}</span>}
                {!hideCustomer && <span className="block max-w-44 truncate sm:hidden">{row.customer_name || 'No name yet'}</span>}
                <span className="mt-1 block sm:hidden">
                  <StatusBadge status={row.status} />
                </span>
              </Td>
              {!hideCustomer && <Td className="max-w-56 truncate max-sm:hidden">{row.customer_name || <span className="text-muted-foreground">No name yet</span>}</Td>}
              <Td className="max-w-48 truncate max-lg:hidden">{row.project_name}</Td>
              <Td className="whitespace-nowrap max-sm:hidden">{formatDate(row.quotation_date)}</Td>
              <Td className="text-right font-semibold whitespace-nowrap tabular-nums max-sm:px-1">{formatINR(row.grand_total)}</Td>
              <Td className="max-sm:hidden">
                <StatusBadge status={row.status} />
              </Td>
              <Td className="whitespace-nowrap text-muted-foreground max-xl:hidden">{formatDateTime(row.updated_at)}</Td>
              <Td className="py-1 max-sm:px-1">
                <ActionMenu
                  label={`Actions for ${row.quotation_number}`}
                  items={[
                    { label: 'View', icon: <Eye />, onSelect: () => navigate(page) },
                    !row.archived_at && { label: 'Edit', icon: <Pencil />, onSelect: () => navigate(`${page}/edit`) },
                    { label: 'Download PDF', icon: <Download />, disabled: download.isPending, onSelect: () => download.mutate(row.id) },
                    { label: 'Print', icon: <Printer />, onSelect: () => navigate(`${page}?open=print`) },
                    { label: 'Share on WhatsApp', icon: <MessageCircle />, onSelect: () => navigate(`${page}?open=share`) },
                    ...menuFor(row),
                  ]}
                />
              </Td>
            </tr>
          )
        })}
      </tbody>
    </Table>
  )
}

function Heading({ sorting, column, className, children }: { sorting?: Sorting; column: SortColumn; className?: string; children: ReactNode }) {
  if (!sorting) return <Th className={className}>{children}</Th>
  const active = sorting.column === column
  return (
    <Th className={cn('max-sm:px-2 max-sm:first:pl-4', className)} aria-sort={active ? (sorting.ascending ? 'ascending' : 'descending') : undefined}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => sorting.onSort(column)}>
        {children}
        {active && (sorting.ascending ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />)}
      </button>
    </Th>
  )
}
