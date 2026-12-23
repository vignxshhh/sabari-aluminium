import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Checkbox, Field, Input, Select } from '@/components/ui/form'
import { ActiveBadge, Card, QueryView, Table, Td, Th } from '@/components/ui/layout'
import type { Profile } from '@/features/auth/AuthProvider'
import { supabase, unwrap } from '@/lib/supabase'

export function StaffTab() {
  const [editing, setEditing] = useState<Profile | null>(null)
  const staff = useQuery({
    queryKey: ['staff'],
    queryFn: () => unwrap<Profile[]>(supabase.from('profiles').select('*').order('is_active', { ascending: false }).order('email')),
  })
  return (
    <Card title="Staff">
      <p className="mb-4 text-muted">
        To add someone, create their login in the Supabase dashboard (Authentication → Users → Add user). They then appear here as inactive, and you can switch them on.
      </p>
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
                    <span className="font-medium">{person.full_name || 'No name yet'}</span>
                    <span className="block text-[13px] text-muted">{person.email}</span>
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
      {editing && <StaffDialog person={editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}

function StaffDialog({ person, onClose }: { person: Profile; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(person.full_name)
  const [role, setRole] = useState(person.role)
  const [active, setActive] = useState(person.is_active)
  const save = useMutation({
    mutationFn: () =>
      unwrap<null>(supabase.rpc('set_staff_access', { p_user_id: person.id, p_full_name: name.trim(), p_role: role, p_is_active: active })),
    onSuccess: async () => {
      toast.success('Staff access saved')
      onClose()
      await Promise.all(['staff', 'profile'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
    },
  })
  return (
    <Dialog
      open
      isForm
      onClose={onClose}
      title="Staff access"
      description={person.email}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={() => save.mutate()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name">{(control) => <Input {...control} maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />}</Field>
        <Field label="Role" hint="Admins can change settings, products and staff, and export data.">
          {(control) => (
            <Select {...control} value={role} onChange={(event) => setRole(event.target.value as Profile['role'])}>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </Select>
          )}
        </Field>
        <Checkbox label="Can use the app" checked={active} onChange={(event) => setActive(event.target.checked)} />
      </div>
    </Dialog>
  )
}
