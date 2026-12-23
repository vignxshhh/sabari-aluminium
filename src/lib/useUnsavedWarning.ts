import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import { useConfirm } from '@/components/ui/dialog'

/** Asks before leaving a page or tab that has unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  const confirm = useConfirm()
  const blocker = useBlocker(
    ({ currentLocation: from, nextLocation: to }) => dirty && from.pathname + from.search !== to.pathname + to.search,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void confirm({
      title: 'Leave without saving?',
      description: 'The changes on this page are not saved.',
      confirmLabel: 'Leave and discard changes',
      cancelLabel: 'Keep editing',
      danger: true,
    }).then((leave) => (leave ? blocker.proceed() : blocker.reset()))
  }, [blocker, confirm])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
}
