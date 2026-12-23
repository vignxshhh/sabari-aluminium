import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/form'
import { passwordProblem } from '@/domain/password'
import { signIn, updatePassword, useProfile } from './AuthProvider'

/** Changes your own password. The current one is checked, in case the computer was left logged in. */
export function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { email } = useProfile()
  const [values, setValues] = useState({ current: '', next: '', repeat: '' })
  const [submitted, setSubmitted] = useState(false)
  const problems = {
    current: values.current ? undefined : 'Enter your current password',
    next: passwordProblem(values.next, email),
    repeat: values.repeat === values.next ? undefined : 'The two passwords do not match',
  }
  const save = useMutation({
    mutationFn: async () => {
      await signIn(email, values.current)
      await updatePassword(values.next)
    },
    onSuccess: () => {
      toast.success('Password changed')
      onClose()
    },
  })
  const field = (name: keyof typeof values, label: string, autoComplete: string) => (
    <Field label={label} error={submitted ? problems[name] : undefined}>
      {(props) => (
        <Input {...props} type="password" autoComplete={autoComplete} maxLength={72} value={values[name]} onChange={(event) => setValues({ ...values, [name]: event.target.value })} />
      )}
    </Field>
  )
  return (
    <Dialog
      open
      isForm
      onClose={onClose}
      title="Change password"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={save.isPending}
            onClick={() => {
              setSubmitted(true)
              if (!Object.values(problems).some(Boolean)) save.mutate()
            }}
          >
            Change password
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {field('current', 'Current password', 'current-password')}
        {field('next', 'New password', 'new-password')}
        {field('repeat', 'Repeat new password', 'new-password')}
      </div>
    </Dialog>
  )
}
