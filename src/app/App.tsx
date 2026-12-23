import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useRouteError } from 'react-router-dom'
import { toast, Toaster } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmProvider } from '@/components/ui/dialog'
import { EmptyState, ErrorState, Loading } from '@/components/ui/layout'
import { AuthCard, ForgotPasswordPage, LoginPage, ResetPasswordPage } from '@/features/auth/AuthPages'
import { AuthProvider, useAuth, useIsAdmin, useProfileQuery } from '@/features/auth/AuthProvider'
import { clearDrafts } from '@/lib/drafts'
import { isConfigured, supabase } from '@/lib/supabase'
import { AppLayout, PageHeader } from './AppLayout'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // The Supabase library already retries failed reads.
      retry: false,
      // Without this, screens wait silently while offline instead of saying so.
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
  },
  // Any failed change is reported unless the screen handles it itself.
  mutationCache: new MutationCache({
    onError: (error, _variables, _result, mutation) => {
      if (!mutation.meta?.silent) toast.error(error.message)
    },
  }),
})

/** Lets only signed-in, active people into the app. The database enforces the same rule. */
function RequireUser() {
  const { session, isRecovering } = useAuth()
  const location = useLocation()
  const profile = useProfileQuery()
  if (session === undefined) return <Loading />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (isRecovering) return <Navigate to="/reset-password" replace />
  if (profile.error && !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
  if (!profile.data) return <Loading />
  if (!profile.data.is_active) {
    return (
      <AuthCard title="Your account is not active">
        <p className="mb-4">Ask an admin to activate {profile.data.email} in Settings → Staff, then try again.</p>
        <div className="flex gap-2">
          <Button onClick={() => profile.refetch()} loading={profile.isFetching}>
            Try again
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              clearDrafts()
              void supabase.auth.signOut({ scope: 'local' })
            }}
          >
            Log out
          </Button>
        </div>
      </AuthCard>
    )
  }
  return <AppLayout />
}

function RequireAdmin() {
  if (useIsAdmin()) return <Outlet />
  return (
    <>
      <PageHeader title="Settings" />
      <EmptyState title="Only an admin can open this page" />
    </>
  )
}

function RouteError() {
  const error = useRouteError()
  console.error(error)
  return (
    <AuthCard title="Something went wrong">
      <p className="mb-4">Unsaved quotation work is kept on this computer and will be offered when you reopen it.</p>
      <Button onClick={() => window.location.reload()}>Reload the app</Button>
    </AuthCard>
  )
}

function SetupNeeded() {
  return (
    <AuthCard title="Connect the database">
      <p>
        Copy <code>.env.example</code> to <code>.env</code>, add the Supabase project URL and public key, then restart the app. The steps are in
        README.md.
      </p>
    </AuthCard>
  )
}

const page = (load: () => Promise<Record<string, unknown>>, name: string) =>
  lazy(async () => ({ default: (await load())[name] as React.ComponentType }))

const Dashboard = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage')

const Quotations = page(() => import('@/features/quotations/list/QuotationsPage'), 'QuotationsPage')
const Customers = page(() => import('@/features/customers/CustomersPage'), 'CustomersPage')
const Customer = page(() => import('@/features/customers/CustomerPage'), 'CustomerPage')
const Products = page(() => import('@/features/products/ProductsPage'), 'ProductsPage')
const Templates = page(() => import('@/features/products/TemplatesPage'), 'TemplatesPage')
const Settings = page(() => import('@/features/settings/SettingsPage'), 'SettingsPage')
const Quotation = page(() => import('@/features/quotations/view/QuotationPage'), 'QuotationPage')
const QuotationEditor = page(() => import('@/features/quotations/builder/QuotationEditorPage'), 'QuotationEditorPage')

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      {
        element: <RequireUser />,
        children: [
          { path: '/', element: <Dashboard /> },
          { path: '/quotations', element: <Quotations /> },
          { path: '/quotations/new', element: <QuotationEditor /> },
          { path: '/quotations/:id', element: <Quotation /> },
          { path: '/quotations/:id/edit', element: <QuotationEditor /> },
          { path: '/customers', element: <Customers /> },
          { path: '/customers/:id', element: <Customer /> },
          { path: '/products', element: <Products /> },
          { path: '/templates', element: <Templates /> },
          { element: <RequireAdmin />, children: [{ path: '/settings', element: <Settings /> }] },
          {
            path: '*',
            element: (
              <>
                <PageHeader title="Page not found" />
                <EmptyState title="This page does not exist" />
              </>
            ),
          },
        ],
      },
    ],
  },
])

export function App() {
  if (!isConfigured) return <SetupNeeded />
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ConfirmProvider>
          <RouterProvider router={router} />
          <Toaster position="top-center" richColors closeButton />
        </ConfirmProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
