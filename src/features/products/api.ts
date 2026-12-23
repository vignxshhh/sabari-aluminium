import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { emptySpecifications } from '@/domain/factory'
import type { SpecList } from '@/domain/options'
import type { PricingMethod, Specifications } from '@/domain/types'
import { AppError, supabase, unwrap } from '@/lib/supabase'

export interface Product {
  id: string
  product_name: string
  category: string
  description: string
  pricing_method: PricingMethod
  default_rate: number | null
  default_specifications: Partial<Specifications>
  image_path: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Template {
  id: string
  template_name: string
  category: string
  product_id: string | null
  specifications: Partial<Specifications>
  description: string
  pricing_method: PricingMethod | null
  rate: number | null
  is_active: boolean
}

export const fullSpecifications = (saved: Partial<Specifications>): Specifications => ({
  ...emptySpecifications(),
  ...saved,
})

/** The catalogue is small, so it is loaded once and searched in the browser. */
export const useProducts = () =>
  useQuery({
    queryKey: ['products'],
    queryFn: () => unwrap<Product[]>(supabase.from('products').select('*').order('product_name')),
  })

export const useTemplates = () =>
  useQuery({
    queryKey: ['templates'],
    queryFn: () => unwrap<Template[]>(supabase.from('specification_templates').select('*').order('template_name')),
  })

function useSaveRow<T extends { id: string }>(table: string, key: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...rest }: Partial<T>) => {
      const values: Record<string, unknown> = rest
      return unwrap<T>(
        id
          ? supabase.from(table).update(values).eq('id', id).select().single()
          : supabase.from(table).insert(values).select().single(),
      )
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [key] }),
  })
}
export const useSaveProduct = () => useSaveRow<Product>('products', 'products')
export const useSaveTemplate = () => useSaveRow<Template>('specification_templates', 'templates')

export interface SpecOption {
  id: string
  list_name: SpecList
  value: string
}

/** Custom values staff have added to the specification lists. */
export const useSpecOptions = () =>
  useQuery({
    queryKey: ['spec-options'],
    queryFn: () => unwrap<SpecOption[]>(supabase.from('spec_options').select('id, list_name, value').order('created_at')),
  })

export function useAddSpecOption() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (option: Omit<SpecOption, 'id'>) => {
      const { error } = await supabase.from('spec_options').insert(option)
      // 23505: someone already added the same value, which is fine.
      if (error && error.code !== '23505') {
        throw new AppError('The custom value is used here, but could not be saved to the list.')
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['spec-options'] }),
  })
}

export function useSaveSpecOption() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...option }: Omit<SpecOption, 'id'> & { id?: string }) => {
      const table = supabase.from('spec_options')
      return unwrap<SpecOption>(
        id ? table.update({ value: option.value }).eq('id', id).select().single() : table.insert(option).select().single(),
      )
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['spec-options'] }),
  })
}

export function useDeleteSpecOption() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => unwrap<null>(supabase.from('spec_options').delete().eq('id', id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['spec-options'] }),
  })
}
