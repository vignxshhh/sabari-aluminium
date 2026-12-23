import { useMutation, useQuery } from '@tanstack/react-query'
import { ImageUp, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { assetQuery, uploadImage } from '@/features/settings/assets'
import { Button } from './ui/button'

interface ImageFieldProps {
  label: string
  hint?: string
  folder: 'branding' | 'products'
  path: string | null
  onChange: (path: string | null) => void
}

/** Uploads an image as soon as it is chosen. The caller saves the resulting path. */
export function ImageField({ label, hint, folder, path, onChange }: ImageFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const image = useQuery(assetQuery(path))
  const upload = useMutation({ mutationFn: (file: File) => uploadImage(folder, file), onSuccess: onChange })
  return (
    <div>
      <p className="mb-1 text-[13px] font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-24 w-36 place-items-center overflow-hidden rounded-lg border border-dashed bg-muted p-1 text-xs text-muted-foreground">
          {image.data && path ? <img src={image.data} alt={label} className="max-h-full max-w-full object-contain" /> : path && !image.error ? 'Loading…' : image.error ? 'Could not load' : 'No image'}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            aria-label={`Choose ${label.toLowerCase()}`}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) upload.mutate(file)
            }}
          />
          <Button variant="outline" size="sm" loading={upload.isPending} onClick={() => input.current?.click()}>
            <ImageUp /> {path ? 'Replace' : 'Upload'}
          </Button>
          {path && (
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              <Trash2 /> Remove
            </Button>
          )}
        </div>
      </div>
      <p className="mt-1 text-[13px] text-muted-foreground">{hint ?? 'PNG or JPEG, up to 5 MB.'}</p>
    </div>
  )
}
