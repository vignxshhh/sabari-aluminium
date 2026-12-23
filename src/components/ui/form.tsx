import { type ComponentProps, type ReactNode, useId } from 'react'
import { cn } from '@/lib/cn'

const control =
  'w-full rounded-lg border bg-white px-3 text-base text-ink placeholder:text-slate-400 aria-invalid:border-danger disabled:bg-slate-50 disabled:text-muted md:text-sm'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input autoComplete="off" className={cn(control, 'h-10', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={3} className={cn(control, 'py-2 leading-relaxed', className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(control, 'h-10', className)} {...props} />
}

export function Checkbox({ label, className, ...props }: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label className={cn('flex min-h-6 cursor-pointer items-center gap-2', className)}>
      <input type="checkbox" className="size-4 shrink-0 accent-secondary" {...props} />
      <span>{label}</span>
    </label>
  )
}

interface FieldProps {
  label: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  /** Receives the props that connect the control to its label and message. */
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}

export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': message ? messageId : undefined })}
      {message && (
        <p id={messageId} role={error ? 'alert' : undefined} className={cn('mt-1 text-[13px]', error ? 'text-danger' : 'text-muted')}>
          {message}
        </p>
      )}
    </div>
  )
}
