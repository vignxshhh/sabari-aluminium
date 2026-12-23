import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CompanySnapshot } from '@/domain/company'
import type { QuotationContent, QuotationStatus, StoredStatus } from '@/domain/types'
import { AppError, containsFilter, supabase, unwrap } from '@/lib/supabase'

export type SavedContent = QuotationContent & { company: CompanySnapshot }

export interface Quotation {
  id: string
  quotation_number: string
  customer_id: string | null
  customer_name: string
  quotation_date: string
  valid_until: string | null
  status: StoredStatus
  content: SavedContent
  grand_total: number
  revision_number: number
  version: number
  issued_at: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
}

export interface QuotationListItem {
  id: string
  quotation_number: string
  customer_id: string | null
  customer_name: string
  project_name: string
  quotation_date: string
  grand_total: number
  status: QuotationStatus
  revision_number: number
  version: number
  issued_at: string | null
  archived_at: string | null
  updated_at: string
}

export interface Revision {
  id: string
  revision_number: number
  created_at: string
  snapshot: Quotation
}

export interface SaveRequest {
  id: string
  content: QuotationContent
  status: StoredStatus
  version: number
  /** The same key must be reused when retrying the same save. */
  saveKey: string
  expectedTotal: string
}

export const saveQuotation = (request: SaveRequest) =>
  unwrap<Quotation>(
    supabase
      .rpc('save_quotation', {
        p_id: request.id,
        p_content: request.content,
        p_status: request.status,
        p_expected_version: request.version,
        p_save_key: request.saveKey,
        p_expected_total: request.expectedTotal,
      })
      .single(),
  )

export const fetchQuotation = (id: string) =>
  unwrap<Quotation>(supabase.from('quotations').select('*').eq('id', id).single())

/** The version now in the database, and the key of the save that produced it. */
export const fetchLastSave = (id: string) =>
  unwrap<{ version: number; last_save_key: string }>(
    supabase.from('quotations').select('version, last_save_key').eq('id', id).single(),
  )

export const useQuotation = (id: string | null | undefined) =>
  useQuery({
    queryKey: ['quotations', 'one', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const reply = await supabase.from('quotations').select('*').eq('id', id!).maybeSingle()
      const quotation = await unwrap<Quotation | null>(Promise.resolve(reply))
      if (!quotation) throw new AppError('This quotation could not be found.')
      return quotation
    },
  })

export const useRevisions = (id: string) =>
  useQuery({
    queryKey: ['quotations', 'revisions', id],
    queryFn: () =>
      unwrap<Revision[]>(
        supabase
          .from('quotation_revisions')
          .select('id, revision_number, created_at, snapshot')
          .eq('quotation_id', id)
          .order('revision_number', { ascending: false }),
      ),
  })

export type SortColumn = 'quotation_number' | 'customer_name' | 'quotation_date' | 'grand_total' | 'updated_at'

export interface QuotationFilters {
  search: string
  status: QuotationStatus | ''
  from: string
  to: string
  min: string
  max: string
  archived: boolean
  customerId?: string
  sort: SortColumn
  ascending: boolean
  page: number
}

export const QUOTATION_PAGE_SIZE = 20

export const useQuotationList = (filters: QuotationFilters) =>
  useQuery({
    queryKey: ['quotations', 'list', filters],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { page } = filters
      let query = supabase
        .from('quotation_list')
        .select('*', { count: 'exact' })
        .order(filters.sort, { ascending: filters.ascending })
        .order('id')
        .range((page - 1) * QUOTATION_PAGE_SIZE, page * QUOTATION_PAGE_SIZE - 1)
      query = filters.archived ? query.not('archived_at', 'is', null) : query.is('archived_at', null)
      if (filters.search.trim()) {
        query = query.or(containsFilter(['quotation_number', 'customer_name', 'project_name'], filters.search))
      }
      if (filters.status) query = query.eq('status', filters.status)
      if (filters.from) query = query.gte('quotation_date', filters.from)
      if (filters.to) query = query.lte('quotation_date', filters.to)
      if (filters.min) query = query.gte('grand_total', filters.min)
      if (filters.max) query = query.lte('grand_total', filters.max)
      if (filters.customerId) query = query.eq('customer_id', filters.customerId)
      const reply = await query
      return { rows: await unwrap<QuotationListItem[]>(Promise.resolve(reply)), total: reply.count ?? 0 }
    },
  })

/** Refreshes everything that shows quotation figures. */
export function useRefreshQuotations() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(['quotations', 'customers', 'dashboard'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
}

export function useSetStatus() {
  const refresh = useRefreshQuotations()
  return useMutation({
    mutationFn: ({ id, status, version }: { id: string; status: StoredStatus; version: number }) =>
      unwrap<Quotation>(
        supabase.rpc('set_quotation_status', { p_id: id, p_status: status, p_expected_version: version }).single(),
      ),
    onSettled: refresh,
  })
}

export function useSetArchived() {
  const refresh = useRefreshQuotations()
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      unwrap<null>(supabase.rpc('set_quotation_archived', { p_id: id, p_archived: archived })),
    onSuccess: refresh,
  })
}

export function useDeleteQuotation() {
  const refresh = useRefreshQuotations()
  return useMutation({
    mutationFn: (id: string) => unwrap<null>(supabase.rpc('delete_quotation', { p_id: id })),
    onSuccess: refresh,
  })
}
