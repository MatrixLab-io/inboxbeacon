import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Bell, Check, Coffee, FlaskConical, History, LayoutDashboard, Monitor, Moon, PanelTopOpen, Settings, Sun } from 'lucide-react'
import { fmtRel } from '@inboxbeacon/ui'
import { supportUrl } from '../env'
import { useStore } from '../state/store'
import type { Scenario, ThemePref } from '@inboxbeacon/ui'
import { Arcs, Logo } from '@inboxbeacon/ui'
import { cx, IconButton, Menu, MenuItem, StatusIcon, Toaster } from '@inboxbeacon/ui'

const NAV = [
  { to: '/', label: 'Dashboard', short: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/history', label: 'Tracking history', short: 'History', icon: History, end: false },
  { to: '/notifications', label: 'Notifications', short: 'Alerts', icon: Bell, end: false },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings, end: false },
]

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'normal', label: 'Sample data' },
  { id: 'empty', label: 'No tracked emails' },
  { id: 'no-provider', label: 'No provider connected' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
]

const THEMES: { id: ThemePref; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'Match system', icon: Monitor },
]

function pageTitle(path: string): string {
  if (path.startsWith('/history/')) return 'Email details'
  if (path.startsWith('/extension')) return 'Extension popup'
  return NAV.find((n) => (n.end ? path === n.to : path.startsWith(n.to)))?.label ?? 'InboxBeacon'
}

function DemoMenu() {
  const { scenario, setScenario } = useStore()
  const navigate = useNavigate()
  return (
    <Menu
      width="w-72"
      button={({ toggle, open }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-subtle bg-surface px-3 shadow-lift text-[13px] font-medium text-muted hover:bg-sunken hover:text-fg"
        >
          <FlaskConical size={14} aria-hidden />
          Demo data
        </button>
      )}
    >
      {(close) => (
        <div className="py-1.5">
          <p className="px-3 pt-1.5 pb-2 text-[13px] text-muted">
            This prototype shows generated sample data. Nothing here comes from real tracking.
          </p>
          <div className="border-t border-line pt-1.5">
            <div className="px-3 py-1 text-xs font-medium text-subtle">Preview a state</div>
            {SCENARIOS.map((s) => (
              <MenuItem
                key={s.id}
                selected={scenario === s.id}
                onClick={() => {
                  setScenario(s.id)
                  close()
                }}
              >
                <span className="w-4">{scenario === s.id && <Check size={15} className="text-accent" />}</span>
                {s.label}
              </MenuItem>
            ))}
          </div>
          <div className="mt-1.5 border-t border-line pt-1.5">
            <MenuItem
              onClick={() => {
                navigate('/extension')
                close()
              }}
            >
              <PanelTopOpen size={15} className="w-4" />
              Preview the extension popup
            </MenuItem>
          </div>
        </div>
      )}
    </Menu>
  )
}

function BellMenu() {
  const { notices, unread, view, setNoticeRead } = useStore()
  const navigate = useNavigate()
  return (
    <Menu
      width="w-80"
      button={({ toggle, open }) => (
        <IconButton
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          aria-expanded={open}
          onClick={toggle}
          className="relative"
        >
          <Bell size={18} />
          {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent ring-2 ring-canvas" />}
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
            <span className="font-semibold">Recent activity</span>
            <span className="text-[13px] text-muted">{unread} unread</span>
          </div>
          {notices.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted">No activity yet.</p>
          ) : (
            notices.slice(0, 5).map((n) => {
              const email = view.emails.find((e) => e.id === n.emailId)
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setNoticeRead(n.id, true)
                    navigate(`/history/${n.emailId}`)
                    close()
                  }}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-sunken"
                >
                  <StatusIcon status={n.kind} size={13} />
                  <span className="min-w-0 flex-1">
                    <span className={cx('block truncate text-[13px]', !n.read && 'font-semibold')}>
                      {n.kind === 'detected' ? 'Detected open' : 'Possible automated open'}
                      {n.recipientName ? `, ${n.recipientName}` : ''}
                    </span>
                    <span className="block truncate text-xs text-muted">{email?.subject}</span>
                  </span>
                  <span className="tnum shrink-0 text-xs text-subtle">{fmtRel(n.at)}</span>
                </button>
              )
            })
          )}
          <Link
            to="/notifications"
            onClick={close}
            className="block border-t border-line px-3 py-2.5 text-center text-[13px] font-medium text-accent hover:bg-sunken"
          >
            Open notification center
          </Link>
        </div>
      )}
    </Menu>
  )
}

function ThemeMenu() {
  const { theme, setTheme } = useStore()
  const Current = THEMES.find((t) => t.id === theme)!.icon
  return (
    <Menu
      width="w-44"
      button={({ toggle, open }) => (
        <IconButton label="Theme" aria-expanded={open} onClick={toggle}>
          <Current size={18} />
        </IconButton>
      )}
    >
      {(close) => (
        <div className="py-1.5">
          {THEMES.map((t) => (
            <MenuItem
              key={t.id}
              selected={theme === t.id}
              onClick={() => {
                setTheme(t.id)
                close()
              }}
            >
              <t.icon size={15} />
              <span className="flex-1">{t.label}</span>
              {theme === t.id && <Check size={15} className="text-accent" />}
            </MenuItem>
          ))}
        </div>
      )}
    </Menu>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  const { view, unread, toasts, dismissToast, demo } = useStore()
  const support = supportUrl()

  return (
    <div className="min-h-dvh lg:pl-[252px]">
      {/* Sidebar: desktop */}
      <aside className="fixed inset-y-3 left-3 hidden w-[228px] flex-col overflow-hidden rounded-[20px] border border-edge bg-surface shadow-panel lg:flex">
        <Arcs size={230} color="var(--ib-accent)" />
        <Link to="/" className="relative mx-3 mt-4 mb-5 rounded-control px-2 py-1.5">
          <Logo />
        </Link>
        <nav aria-label="Main" className="relative flex flex-col gap-0.5 px-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cx(
                  'flex h-11 items-center gap-2.5 rounded-control px-3 text-sm transition-colors',
                  isActive ? 'bg-soft font-semibold text-fg' : 'font-medium text-muted hover:bg-sunken hover:text-fg',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <n.icon size={17} className={isActive ? 'text-accent' : ''} aria-hidden />
                  <span className="flex-1">{n.label}</span>
                  {n.to === '/notifications' && unread > 0 && (
                    <span className="tnum rounded-full bg-primary px-1.5 text-xs font-semibold text-on-primary">{unread}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="relative mt-auto space-y-1 p-3 text-[13px]">
          <Link
            to="/settings?tab=provider"
            className="flex items-center gap-2.5 rounded-control bg-sunken px-3 py-2.5 font-medium text-muted hover:text-fg"
          >
            <span
              className={cx(
                'size-2 rounded-full',
                view.providerConnected ? 'ping bg-[#00D645] text-[#00D645] outline-3 outline-[rgba(0,214,69,0.25)]' : 'bg-line',
              )}
              aria-hidden
            />
            {view.providerConnected ? 'Zoho Mail connected' : 'No provider connected'}
          </Link>
          {support && (
            <a
              href={support}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 rounded-control px-3 py-2 text-muted hover:bg-sunken hover:text-fg"
            >
              <Coffee size={15} aria-hidden />
              Buy me a coffee
            </a>
          )}
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-canvas/90 px-4 backdrop-blur lg:px-8">
        <Link to="/" className="mr-1 lg:hidden" aria-label="InboxBeacon dashboard">
          <Logo className="[&>span]:hidden sm:[&>span]:inline" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-[-0.02em] lg:text-2xl">{pageTitle(pathname)}</h1>
        {demo && <DemoMenu />}
        <BellMenu />
        <ThemeMenu />
      </header>

      <main className="mx-auto w-full max-w-[1180px] px-4 pt-3 pb-24 lg:px-8 lg:pb-12">
        <Outlet />
      </main>

      {/* Tab bar: tablet and mobile */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface lg:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              cx(
                'relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                isActive ? 'text-accent' : 'text-muted',
              )
            }
          >
            <n.icon size={19} aria-hidden />
            {n.short}
            {n.to === '/notifications' && unread > 0 && <span className="absolute top-2 left-1/2 ml-2 size-2 rounded-full bg-accent" />}
          </NavLink>
        ))}
      </nav>

      <Toaster toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
