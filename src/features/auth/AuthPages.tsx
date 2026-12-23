import { type FormEvent, type ReactNode, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/form'
import { Loading } from '@/components/ui/layout'
import { passwordProblem } from '@/domain/password'
import { sendPasswordReset, signIn, updatePassword, useAuth } from './AuthProvider'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="text-2xl font-bold text-primary">Sabari Aluminium</p>
          <p className="text-muted">Quotation Management System</p>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-xs">
          <h1 className="mb-4 text-lg font-semibold">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  )
}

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
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-danger">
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
      <form onSubmit={onSubmit} className="space-y-4">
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
          <Link to="/forgot-password" className="text-secondary underline">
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
        <form onSubmit={onSubmit} className="space-y-4">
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
        <Link to="/login" className="text-secondary underline">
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
          <Link to="/forgot-password" className="text-secondary underline">
            Send a new link
          </Link>
        </p>
      </AuthCard>
    )
  }
  return (
    <AuthCard title="Choose a new password">
      <form onSubmit={onSubmit} className="space-y-4">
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
