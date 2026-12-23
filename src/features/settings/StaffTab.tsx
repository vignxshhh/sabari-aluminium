import { FunctionsHttpError } from '@supabase/supabase-js'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select, Switch } from '@/components/ui/form'
import { ActiveBadge, Card, Initials, QueryView, Table, Td, Th } from '@/components/ui/layout'
import { passwordProblem } from '@/domain/password'
import { contactFields } from '@/domain/validation'
import { type Profile, useProfile } from '@/features/auth/AuthProvider'
import { AppError, supabase, unwrap } from '@/lib/supabase'

export function StaffTab() {
  const [editing, setEditing] = useState<Profile | 'new' | null>(null)
  const staff = useQuery({
    queryKey: ['staff'],
    queryFn: () => unwrap<Profile[]>(supabase.from('profiles').select('*').order('is_active', { ascending: false }).order('email')),
  })
  return (
    <Card
      flush
      title="Staff"
      description='When someone leaves, open their record and switch off "Can use the app". Their quotations stay.'
      action={
        <Button size="sm" onClick={() => setEditing('new')}>
          <UserPlus /> Add staff
        </Button>
      }
    >
      <QueryView query={staff}>
        {(people) => (
          <Table label="Staff">
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Role</Th>
                <Th>Access</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <Td>
                    <span className="flex items-center gap-3">
                      <Initials name={person.full_name || person.email} />
                      <span className="min-w-0">
                        <span className="font-semibold">{person.full_name || 'No name yet'}</span>
                        <span className="block text-[13px] text-muted-foreground">{person.email}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>{person.role === 'admin' ? 'Admin' : 'Employee'}</Td>
                  <Td>
                    <ActiveBadge active={person.is_active} />
                  </Td>
                  <Td className="text-right">
                    <Button variant="outline" size="sm" aria-label={`Change ${person.email}`} onClick={() => setEditing(person)}>
                      Change
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </QueryView>
      {editing && <StaffDialog person={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}

/** Saves the login itself, through the server function in supabase/functions/staff. */
async function saveLogin(login: { id?: string; email: string; password: string }): Promise<string> {
  const { data, error } = await supabase.functions.invoke<{ id: string }>('staff', { body: login })
  if (!error) return data!.id
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response
    const reply = (await response.json().catch(() => null)) as { error?: string } | null
    if (reply?.error) throw new AppError(reply.error)
    if (response.status === 404) throw new AppError('Adding staff is not set up yet. See "Staff function" in the README.')
  }
  throw new AppError('Could not reach the server. Check the internet connection and try again.', 'network')
}

/** Adds a staff member, or changes the one given. */
function StaffDialog({ person, onClose }: { person?: Profile; onClose: () => void }) {
  const queryClient = useQueryClient()
  const isSelf = useProfile().id === person?.id
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({
    name: person?.full_name ?? '',
    email: person?.email ?? '',
    password: '',
    role: person?.role ?? ('employee' as Profile['role']),
    active: person?.is_active ?? true,
  })
  const change = (values: Partial<typeof form>) => setForm((current) => ({ ...current, ...values }))
  const email = form.email.trim().toLowerCase()
  const problems = {
    name: form.name.trim() ? undefined : 'Enter the name',
    email: email && contactFields.email.safeParse(email).success ? undefined : 'Enter a valid email address',
    password: person && !form.password ? undefined : passwordProblem(form.password, email),
  }
  const save = useMutation({
    mutationFn: async () => {
      const id = !person || form.password || email !== person.email ? await saveLogin({ id: person?.id, email, password: form.password }) : person.id
      await unwrap<null>(supabase.rpc('set_staff_access', { p_user_id: id, p_full_name: form.name.trim(), p_role: form.role, p_is_active: form.active }))
    },
    onSuccess: () => {
      toast.success(person ? 'Staff access saved' : `${form.name.trim()} can now log in`)
      onClose()
    },
    // Also after a failure, as a login may exist even if its access could not be set.
    onSettled: () => Promise.all(['staff', 'profile'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
  return (
    <Dialog
      open
      isForm
      onClose={onClose}
      title={person ? 'Staff access' : 'Add staff'}
      description={person?.email}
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
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" required error={submitted ? problems.name : undefined}>
          {(control) => <Input {...control} autoFocus maxLength={200} value={form.name} onChange={(event) => change({ name: event.target.value })} />}
        </Field>
        <Field label="Email" required hint="Used to log in" error={submitted ? problems.email : undefined}>
          {(control) => <Input {...control} type="email" autoComplete="off" maxLength={200} value={form.email} onChange={(event) => change({ email: event.target.value })} />}
        </Field>
        {!isSelf && (
          <Field
            label={person ? 'New password' : 'Password'}
            required={!person}
            hint={person ? 'Leave blank to keep the current one' : 'At least 10 characters, with letters and numbers. Tell them in person; they can change it after logging in.'}
            error={submitted ? problems.password : undefined}
          >
            {(control) => <Input {...control} autoComplete="off" spellCheck={false} maxLength={72} value={form.password} onChange={(event) => change({ password: event.target.value })} />}
          </Field>
        )}
        <Field label="Role" hint="Admins can change settings, products and staff, and export data.">
          {(control) => (
            <Select {...control} value={form.role} onChange={(event) => change({ role: event.target.value as Profile['role'] })}>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </Select>
          )}
        </Field>
        <Switch label="Can use the app" checked={form.active} onChange={(event) => change({ active: event.target.checked })} />
      </div>
    </Dialog>
  )
}
