import { Building2, Database, FileCog, Image, ListChecks, type LucideIcon, Printer, ScrollText, UsersRound } from 'lucide-react'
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

const TABS: Record<string, { label: string; icon: LucideIcon; Tab: ComponentType<{ company: Company }> }> = {
  company: { label: 'Company', icon: Building2, Tab: CompanyTab },
  branding: { label: 'Branding', icon: Image, Tab: BrandingTab },
  defaults: { label: 'Quotation defaults', icon: FileCog, Tab: DefaultsTab },
  terms: { label: 'Terms', icon: ScrollText, Tab: TermsTab },
  options: { label: 'Material options', icon: ListChecks, Tab: OptionsTab },
  printing: { label: 'Printing', icon: Printer, Tab: PrintingTab },
  staff: { label: 'Staff', icon: UsersRound, Tab: StaffTab },
  data: { label: 'Data', icon: Database, Tab: DataTab },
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
      <div className="grid items-start gap-5 xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-8">
        <nav aria-label="Settings sections" className="-mx-4 flex gap-1 overflow-x-auto px-4 py-1 lg:-mx-8 lg:px-8 xl:sticky xl:top-22 xl:mx-0 xl:flex-col xl:p-0">
          {Object.entries(TABS).map(([name, { label, icon: Icon }]) => (
            <Link
              key={name}
              to={`/settings?tab=${name}`}
              aria-current={name === current ? 'page' : undefined}
              className={cn(
                'flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
                name === current && 'bg-secondary font-semibold text-primary hover:text-primary',
              )}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          <QueryView query={company}>{(data) => <Tab key={current} company={data} />}</QueryView>
        </div>
      </div>
    </>
  )
}
