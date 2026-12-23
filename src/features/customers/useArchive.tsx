import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/dialog'
import { type Customer, useArchiveCustomer } from './api'

export function useArchive() {
  const confirm = useConfirm()
  const archive = useArchiveCustomer()
  return async ({ id, customer_name: name, is_archived: isArchived }: Customer) => {
    if (
      !isArchived &&
      !(await confirm({
        title: `Archive ${name}?`,
        description: 'They will no longer appear when creating quotations. Their existing quotations are kept.',
        confirmLabel: 'Archive',
      }))
    )
      return
    archive.mutate({ id, archived: !isArchived }, { onSuccess: () => toast.success(`${name} ${isArchived ? 'restored' : 'archived'}`) })
  }
}
