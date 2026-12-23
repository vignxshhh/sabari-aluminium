import {
  Boxes,
  FilePlus2,
  Files,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { createContext, type ReactNode, Suspense, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Button, buttonStyles } from '@/components/ui/button'
import { useConfirm } from '@/components/ui/dialog'
import { Loading } from '@/components/ui/layout'
import { useProfile } from '@/features/auth/AuthProvider'
import { PasswordDialog } from '@/features/auth/PasswordDialog'
import { cn } from '@/lib/cn'
import { clearDrafts, hasDrafts } from '@/lib/drafts'
import { supabase } from '@/lib/supabase'

const NAVIGATION = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/quotations/new', label: 'Create Quotation', icon: FilePlus2 },
  { to: '/quotations', label: 'All Quotations', icon: Files },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/products', label: 'Products & Materials', icon: Boxes },
  { to: '/templates', label: 'Specification Templates', icon: LayoutTemplate },
  { to: '/settings', label: 'Settings', icon: Settings, adminOnly: true },
]

const HeaderContext = createContext<HTMLElement | null>(null)

/** Sets the page title shown in the header, with optional buttons beside it. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  const slot = useContext(HeaderContext)
  useEffect(() => {
    document.title = `${title} | Sabari Aluminium`
  }, [title])
  return (
    slot &&
    createPortal(
      <>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h1>
        {children}
      </>,
      slot,
    )
  )
}

export const CreateQuotationLink = () => (
  <Link to="/quotations/new" className={buttonStyles()}>
    <FilePlus2 /> <span className="max-sm:sr-only">Create Quotation</span>
  </Link>
)

function isCurrent(to: string, path: string) {
  if (to === '/quotations') return path.startsWith(to) && path !== '/quotations/new'
  return to === '/' ? path === '/' : path.startsWith(to)
}

export function AppLayout() {
  const profile = useProfile()
  const confirm = useConfirm()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar') === 'collapsed')
  const [menuOpen, setMenuOpen] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [header, setHeader] = useState<HTMLElement | null>(null)
  const items = useMemo(() => NAVIGATION.filter((item) => !item.adminOnly || profile.role === 'admin'), [profile.role])

  useEffect(() => setMenuOpen(false), [pathname])
  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  const toggle = () => {
    localStorage.setItem('sidebar', collapsed ? 'open' : 'collapsed')
    setCollapsed(!collapsed)
  }
  const logOut = async () => {
    if (
      hasDrafts() &&
      !(await confirm({
        title: 'Log out with unsaved work?',
        description: 'There is an unsaved quotation on this computer. Logging out will discard it.',
        confirmLabel: 'Discard and log out',
        danger: true,
      }))
    )
      return
    clearDrafts()
    await supabase.auth.signOut({ scope: 'local' })
  }

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only z-50 rounded bg-white p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {menuOpen && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-primary text-white lg:sticky lg:top-0 lg:h-dvh',
          menuOpen ? '' : 'max-lg:hidden',
          collapsed && 'lg:w-16',
        )}
      >
        <div className="flex h-16 items-center justify-between px-4">
          <div className={cn(collapsed && 'lg:hidden')}>
            <p className="font-bold">Sabari Aluminium</p>
            <p className="text-xs text-teal-100">Quotation Management</p>
          </div>
          <button type="button" onClick={toggle} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} className="rounded-md p-1.5 hover:bg-white/10 max-lg:hidden">
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </button>
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="rounded-md p-1.5 hover:bg-white/10 lg:hidden">
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              aria-current={isCurrent(to, pathname) ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-3 rounded-lg px-3 text-teal-50 hover:bg-white/10 focus-visible:outline-white',
                isCurrent(to, pathname) && 'bg-white/15 font-medium text-white',
              )}
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              <span className={cn(collapsed && 'lg:sr-only')}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/15 p-3">
          <div className={cn('mb-2 px-3', collapsed && 'lg:hidden')}>
            <p className="truncate font-medium">{profile.full_name || profile.email}</p>
            <p className="text-xs text-teal-100">{profile.role === 'admin' ? 'Admin' : 'Employee'}</p>
          </div>
          <button
            type="button"
            onClick={() => setChangingPassword(true)}
            title={collapsed ? 'Change password' : undefined}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 hover:bg-white/10"
          >
            <KeyRound className="size-[18px] shrink-0" aria-hidden />
            <span className={cn(collapsed && 'lg:sr-only')}>Change password</span>
          </button>
          <button type="button" onClick={logOut} title={collapsed ? 'Log out' : undefined} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 hover:bg-white/10">
            <LogOut className="size-[18px] shrink-0" aria-hidden />
            <span className={cn(collapsed && 'lg:sr-only')}>Log out</span>
          </button>
        </div>
      </aside>
      {changingPassword && <PasswordDialog onClose={() => setChangingPassword(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-white px-4 lg:px-6">
          <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden" onClick={() => setMenuOpen(true)}>
            <Menu />
          </Button>
          <div ref={setHeader} className="flex min-w-0 flex-1 items-center gap-2" />
        </header>
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 p-4 outline-none lg:p-6">
          <HeaderContext.Provider value={header}>
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </HeaderContext.Provider>
        </main>
      </div>
    </div>
  )
}
