import { CreateQuotationLink, PageHeader } from '@/app/AppLayout'

export function DashboardPage() {
  return (
    <PageHeader title="Dashboard">
      <CreateQuotationLink />
    </PageHeader>
  )
}
