import {
  ArrowLeft,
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
import { AppMark } from '@/components/Logo'
import { Button, buttonStyles } from '@/components/ui/button'
import { useConfirm } from '@/components/ui/dialog'
import { Initials, Loading } from '@/components/ui/layout'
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
  { to: '/products', label: 'Products & Materials', icon: Boxes, startsGroup: true },
  { to: '/templates', label: 'Specification Templates', icon: LayoutTemplate },
  { to: '/settings', label: 'Settings', icon: Settings, adminOnly: true, startsGroup: true },
]

const HeaderContext = createContext<HTMLElement | null>(null)

interface PageHeaderProps {
  title: string
  /** The list this page was opened from. */
  back?: { to: string; label: string }
  children?: ReactNode
}

/** Sets the page title shown in the header, with optional buttons beside it. */
export function PageHeader({ title, back, children }: PageHeaderProps) {
  const slot = useContext(HeaderContext)
  useEffect(() => {
    document.title = `${title} | Sabari Aluminium`
  }, [title])
  return (
    slot &&
    createPortal(
      <>
        {back && (
          <Link to={back.to} aria-label={`Back to ${back.label}`} title={`Back to ${back.label}`} className={buttonStyles({ variant: 'ghost', size: 'icon', className: '-ml-2 text-muted-foreground' })}>
            <ArrowLeft />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">{title}</h1>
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

  const name = profile.full_name || profile.email
  const row = 'flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-muted-foreground transition-colors hover:bg-card/70 hover:text-foreground'

  return (
    <div className="flex min-h-dvh">
      <a href="#content" className="sr-only z-50 rounded bg-card p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {menuOpen && <div className="fixed inset-0 z-30 animate-fade bg-[#0b211f]/45 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r bg-sidebar lg:sticky lg:top-0 lg:h-dvh',
          menuOpen ? 'shadow-popover' : 'max-lg:hidden',
          collapsed && 'lg:w-16',
        )}
      >
        <div className={cn('flex h-16 items-center gap-3 px-4', collapsed && 'lg:justify-center lg:px-0')}>
          <AppMark className={cn('size-9 shrink-0', collapsed && 'lg:hidden')} />
          <div className={cn('min-w-0 flex-1', collapsed && 'lg:hidden')}>
            <p className="truncate text-[15px] leading-tight font-semibold tracking-tight">Sabari Aluminium</p>
            <p className="text-xs text-muted-foreground">Quotation Management</p>
          </div>
          <button type="button" onClick={toggle} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} className="rounded-md p-1.5 text-muted-foreground hover:bg-card/70 hover:text-foreground max-lg:hidden">
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </button>
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="rounded-md p-1.5 text-muted-foreground hover:bg-card/70 lg:hidden">
            <X className="size-5" />
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {items.map(({ to, label, icon: Icon, startsGroup }) => {
            const current = isCurrent(to, pathname)
            return (
              <NavLink
                key={to}
                to={to}
                title={collapsed ? label : undefined}
                aria-current={current ? 'page' : undefined}
                className={cn(row, startsGroup && 'mt-5', current && 'bg-card font-semibold text-primary shadow-surface hover:bg-card hover:text-primary')}
              >
                <Icon className="size-[18px] shrink-0" strokeWidth={current ? 2.2 : 1.8} aria-hidden />
                <span className={cn(collapsed && 'lg:sr-only')}>{label}</span>
              </NavLink>
            )
          })}
        </nav>
        <div className="border-t p-3">
          <div className={cn('mb-1.5 flex items-center gap-3 px-1.5 py-1', collapsed && 'lg:hidden')}>
            <Initials name={name} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              <p className="text-xs text-muted-foreground">{profile.role === 'admin' ? 'Admin' : 'Employee'}</p>
            </div>
          </div>
          <button type="button" onClick={() => setChangingPassword(true)} title={collapsed ? 'Change password' : undefined} className={row}>
            <KeyRound className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
            <span className={cn(collapsed && 'lg:sr-only')}>Change password</span>
          </button>
          <button type="button" onClick={logOut} title={collapsed ? 'Log out' : undefined} className={row}>
            <LogOut className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
            <span className={cn(collapsed && 'lg:sr-only')}>Log out</span>
          </button>
        </div>
      </aside>
      {changingPassword && <PasswordDialog onClose={() => setChangingPassword(false)} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b bg-background">
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 lg:px-8">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="-ml-2 lg:hidden" onClick={() => setMenuOpen(true)}>
              <Menu />
            </Button>
            <div ref={setHeader} className="flex min-w-0 flex-1 items-center gap-2" />
          </div>
        </header>
        <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 p-4 outline-none lg:px-8 lg:py-6">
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
