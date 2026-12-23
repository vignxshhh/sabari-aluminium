import { type QueryClient, queryOptions } from '@tanstack/react-query'
import type { BrandImage, CompanySnapshot } from '@/domain/company'
import { newId } from '@/domain/factory'
import { AppError, supabase, toAppError } from '@/lib/supabase'
import { toDataUrl } from '@/pdf/render'

export const BRAND_IMAGES: BrandImage[] = ['logo', 'artwork', 'letterhead', 'signature']

/** True when the server answered that there is no such file, rather than failing to answer. */
function isNotFound(error: object) {
  const reply = 'originalError' in error ? error.originalError : error
  const status = reply && typeof reply === 'object' && 'status' in reply ? Number(reply.status) : 0
  return status === 400 || status === 404
}

/** Uploaded files never change once saved (a replacement gets a new path), so they are kept in memory. */
export const assetQuery = (path: string | null | undefined) =>
  queryOptions({
    queryKey: ['asset', path],
    enabled: Boolean(path),
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('assets').download(path!)
      if (error && isNotFound(error)) return null
      if (error) throw new AppError('A logo, letterhead or signature image could not be loaded. Check the internet connection and try again.')
      return toDataUrl(data)
    },
  })

/**
 * The company's uploaded images as data URLs, ready for the PDF. Files that no longer exist, such as
 * after restoring a backup into a new project, are listed so the person can be told.
 */
export async function loadBrandImages(queryClient: QueryClient, company: CompanySnapshot) {
  const found = BRAND_IMAGES.filter((name) => company[`${name}_path`])
  const images = await Promise.all(found.map((name) => queryClient.fetchQuery(assetQuery(company[`${name}_path`]))))
  const loaded = found.map((name, index) => ({ name, image: images[index] }))
  return {
    images: Object.fromEntries(loaded.filter(({ image }) => image).map(({ name, image }) => [name, image])) as Partial<Record<BrandImage, string>>,
    missingImages: loaded.filter(({ image }) => !image).map(({ name }) => name),
  }
}

export const missingImagesText = (names: BrandImage[]) =>
  `The ${names.join(' and ')} used when this quotation was made is no longer stored, so it is left out of the PDF.`

/** A4 at 300 dots per inch. Larger pictures only make the PDF heavier. */
const MAX_PIXELS = 3508

/**
 * Checks, straightens and uploads a picture, and returns its path. Drawing it again fixes phone
 * photos that are stored sideways and proves that the file really is an image.
 */
export async function uploadImage(folder: 'branding' | 'products', file: File): Promise<string> {
  if (!['image/png', 'image/jpeg'].includes(file.type)) throw new AppError('Choose a PNG or JPEG image.')
  if (file.size > 5 * 1024 * 1024) throw new AppError('This image is larger than 5 MB. Choose a smaller one.')
  const picture = await createImageBitmap(file).catch(() => {
    throw new AppError('This file could not be read as an image.')
  })
  const scale = Math.min(1, MAX_PIXELS / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, 0.92))
  if (!blob) throw new AppError('This image could not be prepared. Try a smaller one.')
  if (blob.size > 5 * 1024 * 1024) throw new AppError('This image is too detailed. Save it as a JPEG and try again.')

  const path = `${folder}/${newId()}.${file.type === 'image/png' ? 'png' : 'jpg'}`
  const { error } = await supabase.storage.from('assets').upload(path, blob, { contentType: file.type })
  if (error) throw new AppError(`The image could not be uploaded. ${toAppError(error).message}`)
  return path
}
