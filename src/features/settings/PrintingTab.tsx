import { useMutation } from '@tanstack/react-query'
import { MarginFields, marginText, parseMargins } from '@/components/MarginFields'
import { NumberInput } from '@/components/NumberInput'
import { Button } from '@/components/ui/button'
import { Field, Select, Switch } from '@/components/ui/form'
import { type Company, PRINT_MODES, type PrintPreferences, printPreferences } from '@/domain/company'
import { printPdf, renderCalibration } from '@/pdf/render'
import { SamplePreview } from './SamplePreview'
import { SettingsCard, useSettingsForm } from './SettingsForm'

const SHOW = {
  showNumber: 'Quotation number',
  showWords: 'Amount in words',
  showSignature: 'Uploaded signature',
  showPageNumbers: 'Page numbers',
} satisfies Partial<Record<keyof PrintPreferences, string>>

export function PrintingTab({ company }: { company: Company }) {
  const saved = printPreferences(company.print_preferences)
  const form = useSettingsForm(() => ({ ...saved, first: marginText(saved.first), next: marginText(saved.next), headerHeight: String(saved.headerHeight) }))
  const { values, change } = form
  const first = parseMargins(values.first)
  const next = parseMargins(values.next)
  const headerProblem = values.headerHeight && Number(values.headerHeight) >= 10 && Number(values.headerHeight) <= 150 ? undefined : '10 to 150'
  const print: PrintPreferences | null = first && next && !headerProblem ? { ...values, first, next, headerHeight: Number(values.headerHeight) } : null
  const test = useMutation({ mutationFn: async () => printPdf(await renderCalibration(first!)) })
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <SettingsCard
        title="Printing"
        intro="Shared by everyone, on A4 paper. A computer with its own saved alignment keeps using that."
        form={form}
        onSave={print && (() => form.save({ print_preferences: print }))}
      >
        <Field label="When printing on letterhead">
          {(control) => (
            <Select {...control} value={values.letterheadMode} onChange={(event) => change({ letterheadMode: event.target.value as PrintPreferences['letterheadMode'] })}>
              <option value="letterhead_first">{PRINT_MODES.letterhead_first.label}</option>
              <option value="letterhead_all">{PRINT_MODES.letterhead_all.label}</option>
            </Select>
          )}
        </Field>
        <MarginFields legend="Letterhead page" value={values.first} onChange={(margins) => change({ first: margins })} />
        <MarginFields legend="Plain pages" value={values.next} onChange={(margins) => change({ next: margins })} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" disabled={!first} loading={test.isPending} onClick={() => test.mutate()}>
            Print test page
          </Button>
          <span className="text-[13px] text-muted-foreground">Print it on your letterhead at 100% to check the margins.</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Text size">
            {(control) => (
              <Select {...control} value={values.fontSize} onChange={(event) => change({ fontSize: Number(event.target.value) })}>
                {[8, 9, 10, 11, 12, 13, 14].map((size) => (
                  <option key={size} value={size}>
                    {size} pt{size === 10 ? ' (normal)' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Uploaded letterhead height (mm)" hint="Used only when a full letterhead image is uploaded" error={headerProblem}>
            {(control) => <NumberInput {...control} value={values.headerHeight} onValue={(headerHeight) => change({ headerHeight })} />}
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 font-medium">Show on the quotation</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(SHOW) as (keyof typeof SHOW)[]).map((name) => (
              <Switch key={name} label={SHOW[name]} checked={values[name]} onChange={(event) => change({ [name]: event.target.checked })} />
            ))}
          </div>
        </fieldset>
      </SettingsCard>
      <SamplePreview company={company} print={print ?? saved} mode={values.letterheadMode} />
    </div>
  )
}
