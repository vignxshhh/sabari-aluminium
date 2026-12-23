import { ChevronDown } from 'lucide-react'
import { type ComponentProps, type CSSProperties, type ReactNode, useId } from 'react'
import { cn } from '@/lib/cn'

const control =
  'w-full rounded-lg border border-input bg-card px-3 text-base text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-muted-foreground/60 focus:border-ring focus:ring-3 focus:ring-ring/20 focus:outline-none aria-invalid:border-destructive aria-invalid:focus:ring-destructive/20 read-only:border-border read-only:bg-muted disabled:border-border disabled:bg-muted disabled:text-muted-foreground md:text-sm'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input autoComplete="off" className={cn(control, 'h-10', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={3} className={cn(control, 'py-2 leading-relaxed', className)} {...props} />
}

/** The browser's own list, which works best on phones and with a keyboard, in our own frame. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <div className={cn('relative w-full', className)}>
      <select className={cn(control, 'h-10 cursor-pointer appearance-none truncate bg-card pr-9 read-only:border-input read-only:bg-card disabled:bg-muted')} {...props} />
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </div>
  )
}

const TICK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='white' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m3.5 8.5 3 3 6-7'/%3E%3C/svg%3E")`

export function Checkbox({ label, className, ...props }: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label className={cn('flex min-h-6 cursor-pointer items-center gap-2.5', className)}>
      <input
        type="checkbox"
        className="size-[18px] shrink-0 cursor-pointer appearance-none rounded-[5px] border border-input bg-card transition-colors hover:border-brand checked:border-brand checked:bg-brand checked:bg-(image:--tick)"
        style={{ '--tick': TICK } as CSSProperties}
        {...props}
      />
      <span>{label}</span>
    </label>
  )
}

/** For a setting that is on or off. The knob stretches as it slides, then settles. */
export function Switch({ label, className, ...props }: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label className={cn('group flex min-h-6 cursor-pointer items-center gap-2.5', className)}>
      <span className="relative h-[22px] w-9 shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer absolute inset-0 cursor-pointer appearance-none rounded-full bg-input transition-colors duration-200 hover:bg-muted-foreground/60 checked:bg-brand checked:hover:bg-brand"
          {...props}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-[3px] left-[3px] h-4 w-4 rounded-full bg-white shadow-surface transition-[translate,width] duration-250 ease-out group-active:w-5 peer-checked:translate-x-3.5 group-active:peer-checked:translate-x-2.5"
        />
      </span>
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
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': message ? messageId : undefined })}
      {message && (
        <p id={messageId} role={error ? 'alert' : undefined} className={cn('mt-1.5 text-[13px]', error ? 'text-destructive' : 'text-muted-foreground')}>
          {message}
        </p>
      )}
    </div>
  )
}
