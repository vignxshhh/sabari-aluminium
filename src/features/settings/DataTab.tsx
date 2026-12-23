import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/form'
import { Card } from '@/components/ui/layout'
import { formatDateTime } from '@/lib/dates'
import { type Backup, downloadBackup, downloadCsv, EXPORTS, readBackup, restoreBackup } from './dataFiles'

const NAMES = { quotations: 'Quotations', customers: 'Customers', products: 'Products' }

export function DataTab() {
  const input = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup | null>(null)
  const exportCsv = useMutation({ mutationFn: downloadCsv })
  const save = useMutation({ mutationFn: downloadBackup })
  const read = useMutation({ mutationFn: readBackup, onSuccess: setBackup })
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card title="Export to a spreadsheet">
        <p className="mb-4 text-muted-foreground">CSV files open in Excel and Google Sheets. They contain customer details, so store them safely.</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(EXPORTS) as (keyof typeof EXPORTS)[]).map((name) => (
            <Button key={name} variant="outline" loading={exportCsv.isPending && exportCsv.variables === name} disabled={exportCsv.isPending} onClick={() => exportCsv.mutate(name)}>
              <Download /> {NAMES[name]}
            </Button>
          ))}
        </div>
      </Card>
      <Card title="Backup">
        <p className="mb-4 text-muted-foreground">
          Contains all quotations with their history, customers, products, templates and settings. It does not contain logins or uploaded images. Download one every week and keep a copy
          away from this computer.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button loading={save.isPending} onClick={() => save.mutate()}>
            <Download /> Download backup
          </Button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Choose backup file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) read.mutate(file)
            }}
          />
          <Button variant="outline" loading={read.isPending} onClick={() => input.current?.click()}>
            <Upload /> Restore from a backup
          </Button>
        </div>
      </Card>
      {backup && <RestoreDialog backup={backup} onClose={() => setBackup(null)} />}
    </div>
  )
}

function RestoreDialog({ backup, onClose }: { backup: Backup; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [includeCompany, setIncludeCompany] = useState(false)
  const restore = useMutation({
    mutationFn: () => restoreBackup(backup, includeCompany),
    onSuccess: () => queryClient.invalidateQueries(),
  })
  const { data: result } = restore
  return (
    <Dialog
      open
      isForm
      onClose={onClose}
      title={result ? 'Restore finished' : 'Restore this backup?'}
      description={result ? undefined : `Made on ${formatDateTime(backup.createdAt)}`}
      footer={
        result ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button loading={restore.isPending} onClick={() => restore.mutate()}>
              Restore missing records
            </Button>
          </>
        )
      }
    >
      {result ? (
        <p>
          Added {result.quotations} quotations, {result.revisions} earlier versions, {result.customers} customers, {result.products} products and {result.templates} templates.
          Records that already existed were not changed.
        </p>
      ) : (
        <div className="space-y-4">
          <p>
            The file has {backup.quotations.length} quotations, {backup.customers.length} customers, {backup.products.length} products and {backup.specification_templates.length} templates.
          </p>
          <p>Only records missing from this app are added. Nothing already here is changed or deleted.</p>
          {backup.company && (
            <Checkbox
              label="Also replace the company details and settings with those in the backup"
              checked={includeCompany}
              onChange={(event) => setIncludeCompany(event.target.checked)}
            />
          )}
        </div>
      )}
    </Dialog>
  )
}
