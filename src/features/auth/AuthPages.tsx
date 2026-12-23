import { type FormEvent, type ReactNode, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppMark } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/form'
import { Loading } from '@/components/ui/layout'
import { passwordProblem } from '@/domain/password'
import { sendPasswordReset, signIn, updatePassword, useAuth } from './AuthProvider'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center gap-3">
          <AppMark className="size-10" />
          <div>
            <p className="text-lg leading-tight font-semibold tracking-tight">Sabari Aluminium</p>
            <p className="text-[13px] text-muted-foreground">Quotation Management System</p>
          </div>
        </div>
        <div className="m-auto w-full max-w-sm py-10">
          <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
          {children}
        </div>
      </main>
      <div className="hidden items-center justify-center bg-primary p-12 text-white lg:flex" aria-hidden>
        <WindowDrawing />
      </div>
    </div>
  )
}

/** A two-track sliding window, 9 by 6 feet, drawn the way it is measured on site. */
const WindowDrawing = () => (
  <svg viewBox="0 0 560 420" className="w-full max-w-2xl" fill="none" stroke="currentColor" strokeWidth={2}>
    <g>
      <rect x={70} y={30} width={450} height={300} />
      <rect x={80} y={40} width={430} height={280} strokeWidth={1.2} strokeOpacity={0.6} />
      <rect x={82} y={42} width={222} height={276} fill="currentColor" fillOpacity={0.08} />
      <rect x={94} y={54} width={198} height={252} fill="currentColor" fillOpacity={0.07} strokeWidth={1.2} />
      <rect x={286} y={42} width={222} height={276} fill="currentColor" fillOpacity={0.08} />
      <rect x={298} y={54} width={198} height={252} fill="currentColor" fillOpacity={0.07} strokeWidth={1.2} />
      <path d="M100 170v36M490 170v36" strokeWidth={4} strokeLinecap="round" strokeOpacity={0.8} />
    </g>
    <g strokeWidth={1.4} strokeOpacity={0.75}>
      <path d="M158 180h70m-9-6 9 6-9 6M432 180h-70m9-6-9 6 9 6" />
      <path d="M130 270l40-40M144 276l30-30M340 120l40-40M354 126l30-30" strokeOpacity={0.45} />
      <path d="M70 342v34M520 342v34M70 366h185M335 366h185M76 360l-12 12M526 360l-12 12" />
      <path d="M58 30H24M58 330H24M34 30v124M34 206v124M40 24 28 36M40 324l-12 12" />
    </g>
    <g fill="currentColor" stroke="none" fontSize={20} fontWeight={500} textAnchor="middle">
      <text x={295} y={373}>9′-0″</text>
      <text x={34} y={187}>6′-0″</text>
    </g>
  </svg>
)

/** Runs a form action, tracking the busy state and any error message. */
function useSubmit(action: (data: FormData) => Promise<unknown>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      await action(new FormData(event.currentTarget))
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, onSubmit }
}

const FormError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-destructive">
      {message}
    </p>
  ) : null

export function LoginPage() {
  const { session } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const { busy, error, onSubmit } = useSubmit((data) => signIn(String(data.get('email')), String(data.get('password'))))
  if (session) return <Navigate to={from} replace />
  return (
    <AuthCard title="Log in">
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Email">
          {(props) => <Input {...props} name="email" type="email" autoComplete="username" required autoFocus />}
        </Field>
        <Field label="Password">
          {(props) => <Input {...props} name="password" type="password" autoComplete="current-password" required />}
        </Field>
        <FormError message={error} />
        <Button type="submit" loading={busy} className="w-full">
          Log in
        </Button>
        <p className="text-center">
          <Link to="/forgot-password" className="font-medium text-brand underline-offset-4 hover:underline">
            Forgot password?
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const { busy, error, onSubmit } = useSubmit(async (data) => {
    await sendPasswordReset(String(data.get('email')))
    setSent(true)
  })
  return (
    <AuthCard title="Reset your password">
      {sent ? (
        <p role="status">If that email has an account, a reset link is on its way. Check the spam folder too.</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Email" hint="We will email you a link to choose a new password.">
            {(props) => <Input {...props} name="email" type="email" autoComplete="username" required autoFocus />}
          </Field>
          <FormError message={error} />
          <Button type="submit" loading={busy} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-4 text-center">
        <Link to="/login" className="font-medium text-brand underline-offset-4 hover:underline">
          Back to log in
        </Link>
      </p>
    </AuthCard>
  )
}

export function ResetPasswordPage() {
  const { session, finishRecovery } = useAuth()
  const navigate = useNavigate()
  const { busy, error, onSubmit } = useSubmit(async (data) => {
    const password = String(data.get('password'))
    if (password !== data.get('repeat')) throw new Error('The two passwords do not match.')
    const problem = passwordProblem(password, session?.user.email)
    if (problem) throw new Error(`${problem}.`)
    await updatePassword(password)
    finishRecovery()
    toast.success('Password changed')
    navigate('/', { replace: true })
  })
  if (session === undefined) return <Loading />
  if (!session) {
    return (
      <AuthCard title="This link has expired">
        <p>
          Reset links work once and for a short time.{' '}
          <Link to="/forgot-password" className="font-medium text-brand underline-offset-4 hover:underline">
            Send a new link
          </Link>
        </p>
      </AuthCard>
    )
  }
  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="New password" hint="At least 10 characters, with letters and numbers">
          {(props) => <Input {...props} name="password" type="password" autoComplete="new-password" minLength={10} required autoFocus />}
        </Field>
        <Field label="Repeat new password">
          {(props) => <Input {...props} name="repeat" type="password" autoComplete="new-password" minLength={10} required />}
        </Field>
        <FormError message={error} />
        <Button type="submit" loading={busy} className="w-full">
          Save password
        </Button>
      </form>
    </AuthCard>
  )
}
