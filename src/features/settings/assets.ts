import { type QueryClient, queryOptions } from '@tanstack/react-query'
import type { BrandImage, CompanySnapshot } from '@/domain/company'
import { AppError, supabase } from '@/lib/supabase'
import { toDataUrl } from '@/pdf/render'

export const BRAND_IMAGES: BrandImage[] = ['logo', 'artwork', 'letterhead', 'signature']

/** Uploaded files never change once saved (a replacement gets a new path), so they are kept in memory. */
export const assetQuery = (path: string | null | undefined) =>
  queryOptions({
    queryKey: ['asset', path],
    enabled: Boolean(path),
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('assets').download(path!)
      if (error) throw new AppError('A logo, letterhead or signature image could not be loaded. Check the internet connection and try again.')
      return toDataUrl(data)
    },
  })

/** The company's uploaded images as data URLs, ready for the PDF. */
export async function loadBrandImages(queryClient: QueryClient, company: CompanySnapshot) {
  const found = BRAND_IMAGES.filter((name) => company[`${name}_path`])
  const images = await Promise.all(found.map((name) => queryClient.fetchQuery(assetQuery(company[`${name}_path`]))))
  return Object.fromEntries(found.map((name, index) => [name, images[index]!])) as Partial<Record<BrandImage, string>>
}
