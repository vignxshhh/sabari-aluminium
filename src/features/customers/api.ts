import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CustomerDetails } from '@/domain/types'
import { normalisePhone } from '@/domain/validation'
import { containsFilter, supabase, unwrap } from '@/lib/supabase'

export interface Customer {
  id: string
  customer_name: string
  company_name: string
  phone: string
  alternate_phone: string
  email: string
  billing_address: string
  site_address: string
  city: string
  pincode: string
  gstin: string
  notes: string
  is_archived: boolean
}
export interface CustomerSummary extends Customer {
  quotation_count: number
  quotation_value: number
  last_quotation_date: string | null
}

export const customerToDetails = (customer: Customer): CustomerDetails => ({
  name: customer.customer_name,
  companyName: customer.company_name,
  phone: customer.phone,
  alternatePhone: customer.alternate_phone,
  email: customer.email,
  billingAddress: customer.billing_address,
  siteAddress: customer.site_address,
  siteSameAsBilling: !customer.site_address || customer.site_address === customer.billing_address,
  city: customer.city,
  pincode: customer.pincode,
  gstin: customer.gstin,
  notes: customer.notes,
})

const detailsToRow = (details: CustomerDetails) => ({
  customer_name: details.name.trim(),
  company_name: details.companyName.trim(),
  phone: details.phone.trim(),
  alternate_phone: details.alternatePhone.trim(),
  email: details.email.trim(),
  billing_address: details.billingAddress.trim(),
  site_address: (details.siteSameAsBilling ? details.billingAddress : details.siteAddress).trim(),
  city: details.city.trim(),
  pincode: details.pincode.trim(),
  gstin: details.gstin.trim().toUpperCase(),
  notes: details.notes.trim(),
})

const SEARCH_COLUMNS = ['customer_name', 'company_name', 'phone', 'email']

export const useCustomerSearch = (text: string, enabled: boolean) =>
  useQuery({
    queryKey: ['customers', 'search', text],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => {
      let query = supabase.from('customers').select('*').eq('is_archived', false).order('customer_name').limit(8)
      if (text.trim()) query = query.or(containsFilter(SEARCH_COLUMNS, text))
      return unwrap<Customer[]>(query)
    },
  })

/** Existing customers with the same mobile number, or the same name and address. */
export function useDuplicateCustomers(details: CustomerDetails, exceptId: string | null, enabled = true) {
  const phone = normalisePhone(details.phone)
  const name = details.name.trim()
  const address = details.billingAddress.trim()
  const byPhone = phone.length === 10
  const byName = Boolean(name && address)
  return useQuery({
    queryKey: ['customers', 'duplicates', phone, name, address, exceptId],
    enabled: enabled && (byPhone || byName),
    queryFn: async () => {
      const found = new Map<string, Customer>()
      if (byPhone) {
        // Saved numbers may contain spaces, so match the digits loosely and then exactly.
        const loose = `%${[...phone].join('%')}%`
        const rows = await unwrap<Customer[]>(supabase.from('customers').select('*').ilike('phone', loose).limit(20))
        rows.filter((row) => normalisePhone(row.phone) === phone).forEach((row) => found.set(row.id, row))
      }
      if (byName) {
        const same = (a: string, b: string) => a.trim().toLowerCase() === b.toLowerCase()
        const rows = await unwrap<Customer[]>(
          supabase.from('customers').select('*').or(containsFilter(['customer_name'], name)).limit(50),
        )
        rows
          .filter((row) => same(row.customer_name, name) && same(row.billing_address, address))
          .forEach((row) => found.set(row.id, row))
      }
      return [...found.values()].filter((row) => row.id !== exceptId)
    },
  })
}

export const useCustomer = (id: string | null | undefined) =>
  useQuery({
    queryKey: ['customers', 'one', id],
    enabled: Boolean(id),
    queryFn: () => unwrap<CustomerSummary>(supabase.from('customer_summary').select('*').eq('id', id!).single()),
  })

export const CUSTOMER_PAGE_SIZE = 20

export const useCustomerList = (search: string, archived: boolean, page: number) =>
  useQuery({
    queryKey: ['customers', 'list', search, archived, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let query = supabase
        .from('customer_summary')
        .select('*', { count: 'exact' })
        .eq('is_archived', archived)
        .order('customer_name')
        .order('id')
        .range((page - 1) * CUSTOMER_PAGE_SIZE, page * CUSTOMER_PAGE_SIZE - 1)
      if (search.trim()) query = query.or(containsFilter(SEARCH_COLUMNS, search))
      const reply = await query
      return { rows: await unwrap<CustomerSummary[]>(Promise.resolve(reply)), total: reply.count ?? 0 }
    },
  })

export function useSaveCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, details }: { id: string | null; details: CustomerDetails }) => {
      const table = supabase.from('customers')
      const row = detailsToRow(details)
      return unwrap<Customer>(id ? table.update(row).eq('id', id).select().single() : table.insert(row).select().single())
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customers'] }),
  })
}

export function useArchiveCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      unwrap<Customer>(supabase.from('customers').update({ is_archived: archived }).eq('id', id).select().single()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customers'] }),
  })
}
