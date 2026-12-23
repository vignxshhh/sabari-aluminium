import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Company } from '@/domain/company'
import { supabase, unwrap } from '@/lib/supabase'

export const useCompany = () =>
  useQuery({
    queryKey: ['company'],
    queryFn: () => unwrap<Company>(supabase.from('company').select('*').single()),
  })

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (changes: Partial<Company>) =>
      unwrap<Company>(supabase.from('company').update(changes).eq('id', 1).select().single()),
    onSuccess: (company) => queryClient.setQueryData(['company'], company),
  })
}
