import { Archive, ArchiveRestore, Copy, Tag, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/dialog'
import type { MenuItem } from '@/components/ui/menu'
import { STATUS_LABELS } from '@/domain/options'
import type { StoredStatus } from '@/domain/types'
import { useIsAdmin } from '@/features/auth/AuthProvider'
import { type QuotationListItem, useDeleteQuotation, useSetArchived, useSetStatus } from './api'

type Target = Pick<QuotationListItem, 'id' | 'quotation_number' | 'version' | 'status' | 'revision_number' | 'archived_at'>
const NEXT: StoredStatus[] = ['sent', 'accepted', 'rejected', 'cancelled']

/** The menu items that the list and the view page have in common. */
export function useQuotationActions(onDeleted?: () => void) {
  const navigate = useNavigate()
  const confirm = useConfirm()
  const isAdmin = useIsAdmin()
  const setStatus = useSetStatus()
  const setArchived = useSetArchived()
  const remove = useDeleteQuotation()

  return (quotation: Target): (MenuItem | false)[] => {
    const { id, version, status, quotation_number: number } = quotation
    const duplicate = { label: 'Duplicate', icon: <Copy />, onSelect: () => navigate(`/quotations/new?copy=${id}`) }
    if (quotation.archived_at) {
      return [
        duplicate,
        {
          label: 'Restore from archive',
          icon: <ArchiveRestore />,
          onSelect: () => setArchived.mutate({ id, archived: false }, { onSuccess: () => toast.success(`${number} restored`) }),
        },
      ]
    }
    return [
      duplicate,
      ...NEXT.filter((next) => next !== status && !(next === 'sent' && status === 'expired')).map((next) => ({
        label: `Mark as ${STATUS_LABELS[next]}`,
        icon: <Tag />,
        onSelect: () =>
          setStatus.mutate({ id, status: next, version }, { onSuccess: () => toast.success(`${number} marked as ${STATUS_LABELS[next]}`) }),
      })),
      {
        label: 'Archive',
        icon: <Archive />,
        onSelect: async () => {
          const agreed = await confirm({
            title: `Archive ${number}?`,
            description: 'It will be hidden from the list but not deleted. You can restore it at any time.',
            confirmLabel: 'Archive',
          })
          if (agreed) setArchived.mutate({ id, archived: true }, { onSuccess: () => toast.success(`${number} archived`) })
        },
      },
      isAdmin &&
        status === 'draft' &&
        quotation.revision_number === 0 && {
          label: 'Delete',
          icon: <Trash2 />,
          danger: true,
          onSelect: async () => {
            const agreed = await confirm({
              title: `Delete ${number}?`,
              description: 'This draft will be permanently deleted. Its number will not be used again.',
              confirmLabel: 'Delete draft',
              danger: true,
            })
            if (!agreed) return
            remove.mutate(id, {
              onSuccess: () => {
                toast.success(`${number} deleted`)
                onDeleted?.()
              },
            })
          },
        },
    ]
  }
}
