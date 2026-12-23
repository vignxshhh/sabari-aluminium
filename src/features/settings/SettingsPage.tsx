import type { ComponentType } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/app/AppLayout'
import { QueryView } from '@/components/ui/layout'
import type { Company } from '@/domain/company'
import { cn } from '@/lib/cn'
import { useCompany } from './api'
import { BrandingTab } from './BrandingTab'
import { CompanyTab } from './CompanyTab'
import { DataTab } from './DataTab'
import { DefaultsTab } from './DefaultsTab'
import { OptionsTab } from './OptionsTab'
import { PrintingTab } from './PrintingTab'
import { StaffTab } from './StaffTab'
import { TermsTab } from './TermsTab'

const TABS: Record<string, { label: string; Tab: ComponentType<{ company: Company }> }> = {
  company: { label: 'Company', Tab: CompanyTab },
  branding: { label: 'Branding', Tab: BrandingTab },
  defaults: { label: 'Quotation defaults', Tab: DefaultsTab },
  terms: { label: 'Terms', Tab: TermsTab },
  options: { label: 'Material options', Tab: OptionsTab },
  printing: { label: 'Printing', Tab: PrintingTab },
  staff: { label: 'Staff', Tab: StaffTab },
  data: { label: 'Data', Tab: DataTab },
}

export function SettingsPage() {
  const company = useCompany()
  const [params] = useSearchParams()
  const wanted = params.get('tab') ?? ''
  const current = wanted in TABS ? wanted : 'company'
  const { Tab } = TABS[current]!
  return (
    <>
      <PageHeader title="Settings" />
      <nav aria-label="Settings sections" className="mb-5 flex gap-1 overflow-x-auto border-b">
        {Object.entries(TABS).map(([name, { label }]) => (
          <Link
            key={name}
            to={`/settings?tab=${name}`}
            aria-current={name === current ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-2 border-transparent px-3 py-2.5 font-medium whitespace-nowrap text-muted hover:text-ink focus-visible:-outline-offset-2',
              name === current && 'border-secondary text-primary',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <QueryView query={company}>{(data) => <Tab key={current} company={data} />}</QueryView>
    </>
  )
}
