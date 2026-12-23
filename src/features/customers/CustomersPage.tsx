import { Archive, ArchiveRestore, Eye, FilePlus2, Pencil, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/app/AppLayout'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/form'
import { EmptyState, Initials, Pagination, QueryView, SearchInput, Table, Td, Th } from '@/components/ui/layout'
import { ActionMenu } from '@/components/ui/menu'
import { formatINR } from '@/domain/currency'
import { formatDate } from '@/lib/dates'
import { useDebounced } from '@/lib/useDebounced'
import { useUrlFilters } from '@/lib/useUrlFilters'
import { type Customer, CUSTOMER_PAGE_SIZE, useCustomerList } from './api'
import { CustomerDialog } from './CustomerDialog'
import { useArchive } from './useArchive'

export function CustomersPage() {
  const navigate = useNavigate()
  const [params, set] = useUrlFilters()
  const [editing, setEditing] = useState<Customer | null>(null)
  const archive = useArchive()
  const search = params.get('q') ?? ''
  const archived = params.get('archived') === '1'
  const list = useCustomerList(useDebounced(search), archived, Math.max(1, Math.trunc(Number(params.get('page'))) || 1))
  const adding = params.has('add')

  return (
    <>
      <PageHeader title="Customers">
        <Button onClick={() => set({ add: '1' })}>
          <UserPlus /> <span className="max-sm:sr-only">Add customer</span>
        </Button>
      </PageHeader>
      <section className="surface">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:px-6">
          <SearchInput
            aria-label="Search customers"
            placeholder="Search name, company, phone or email"
            className="min-w-56 flex-1"
            value={search}
            onChange={(event) => set({ q: event.target.value })}
          />
          <Switch label="Show archived" checked={archived} onChange={(event) => set({ archived: event.target.checked ? '1' : '' })} />
        </div>
        <QueryView query={list}>
          {({ rows, total, page }) =>
            rows.length ? (
              <>
                <Table label="Customers">
                  <thead>
                    <tr>
                      <Th>Customer</Th>
                      <Th className="max-sm:hidden">Contact</Th>
                      <Th className="max-lg:hidden">Address</Th>
                      <Th className="text-right">Quotations</Th>
                      <Th className="text-right max-sm:hidden">Total value</Th>
                      <Th className="max-md:hidden">Last quotation</Th>
                      <Th className="w-12">
                        <span className="sr-only">Actions</span>
                      </Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((customer) => (
                      <tr key={customer.id} className="transition-colors hover:bg-muted">
                        <Td className="max-w-64">
                          <div className="flex items-center gap-3">
                          <span className="max-sm:hidden"><Initials name={customer.customer_name} /></span>
                          <div className="min-w-0">
                          <Link to={`/customers/${customer.id}`} className="block truncate font-semibold text-brand underline-offset-2 hover:underline">
                            {customer.customer_name}
                          </Link>
                          <span className="block truncate text-[13px] text-muted-foreground">{customer.company_name}</span>
                          <span className="block text-[13px] text-muted-foreground sm:hidden">{customer.phone}</span>
                          </div>
                          </div>
                        </Td>
                        <Td className="max-w-52 max-sm:hidden">
                          {customer.phone}
                          <span className="block truncate text-[13px] text-muted-foreground">{customer.email}</span>
                        </Td>
                        <Td className="max-w-64 truncate max-lg:hidden">{[customer.billing_address, customer.city].filter(Boolean).join(', ')}</Td>
                        <Td className="text-right tabular-nums">{customer.quotation_count}</Td>
                        <Td className="text-right whitespace-nowrap tabular-nums max-sm:hidden">{formatINR(customer.quotation_value)}</Td>
                        <Td className="whitespace-nowrap max-md:hidden">{formatDate(customer.last_quotation_date) || 'None'}</Td>
                        <Td className="py-1">
                          <ActionMenu
                            label={`Actions for ${customer.customer_name}`}
                            items={[
                              { label: 'View', icon: <Eye />, onSelect: () => navigate(`/customers/${customer.id}`) },
                              { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(customer) },
                              !archived && { label: 'Create quotation', icon: <FilePlus2 />, onSelect: () => navigate(`/quotations/new?customer=${customer.id}`) },
                              archived
                                ? { label: 'Restore', icon: <ArchiveRestore />, onSelect: () => archive(customer) }
                                : { label: 'Archive', icon: <Archive />, onSelect: () => archive(customer) },
                            ]}
                          />
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                <Pagination page={page} pageSize={CUSTOMER_PAGE_SIZE} total={total} onChange={(next) => set({ page: String(next) })} />
              </>
            ) : search || archived ? (
              <EmptyState title="No customers match" />
            ) : (
              <EmptyState title="No customers yet" action={<Button onClick={() => set({ add: '1' })}>Add customer</Button>}>
                Customers are also saved automatically with their first quotation.
              </EmptyState>
            )
          }
        </QueryView>
      </section>
      {adding && <CustomerDialog onClose={() => set({ add: '', page: params.get('page') ?? '' })} />}
      {editing && <CustomerDialog customer={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
