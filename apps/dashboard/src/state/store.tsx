import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { buildDemo, DEFAULT_SETTINGS } from '../data/mock'
import type { Notice, Scenario, Settings, ThemePref, TrackedEmail } from '../types'

export interface Toast {
  id: number
  title?: string
  message: string
}

interface View {
  state: 'ready' | 'loading' | 'error'
  emails: TrackedEmail[]
  providerConnected: boolean
}

interface Store {
  view: View
  notices: Notice[]
  unread: number
  settings: Settings
  scenario: Scenario
  theme: ThemePref
  toasts: Toast[]
  setScenario: (s: Scenario) => void
  retry: () => void
  setTheme: (t: ThemePref) => void
  updateSettings: (patch: Partial<Settings>) => void
  connectProvider: () => void
  deleteEmails: (ids: string[]) => void
  revokeEmail: (id: string) => void
  revokeAll: () => void
  clearHistory: () => void
  restoreDemo: () => void
  setNoticeRead: (id: string, read: boolean) => void
  markAllRead: () => void
  dismissNotice: (id: string) => void
  toast: (message: string, title?: string) => void
  dismissToast: (id: number) => void
}

const Ctx = createContext<Store | null>(null)

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const demo = useMemo(() => buildDemo(Date.now()), [])
  const [emails, setEmails] = useState(demo.emails)
  const [notices, setNotices] = useState(demo.notices)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [scenario, setScenario] = useState<Scenario>('normal')
  const [theme, setThemeState] = useState<ThemePref>(() => (localStorage.getItem('ib-theme') as ThemePref) || 'system')
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextToast = useRef(1)

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches))
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  const setTheme = useCallback((t: ThemePref) => {
    localStorage.setItem('ib-theme', t)
    setThemeState(t)
  }, [])

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (message: string, title?: string) => {
      const id = nextToast.current++
      setToasts((t) => [...t.slice(-2), { id, message, title }])
      window.setTimeout(() => dismissToast(id), 4200)
    },
    [dismissToast],
  )

  const store = useMemo<Store>(() => {
    const hidden = scenario === 'empty' || scenario === 'no-provider'
    const view: View = {
      state: scenario === 'loading' ? 'loading' : scenario === 'error' ? 'error' : 'ready',
      emails: hidden ? [] : emails,
      providerConnected: settings.providerConnected && scenario !== 'no-provider',
    }
    const visibleNotices = hidden ? [] : notices
    return {
      view,
      notices: visibleNotices,
      unread: visibleNotices.filter((n) => !n.read).length,
      settings,
      scenario,
      theme,
      toasts,
      setScenario,
      retry: () => {
        setScenario('loading')
        window.setTimeout(() => setScenario('normal'), 900)
      },
      setTheme,
      updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
      connectProvider: () => {
        setSettings((s) => ({ ...s, providerConnected: true }))
        if (scenario === 'no-provider') setScenario('normal')
      },
      deleteEmails: (ids) => {
        const drop = new Set(ids)
        setEmails((list) => list.filter((e) => !drop.has(e.id)))
        setNotices((list) => list.filter((n) => !drop.has(n.emailId)))
      },
      revokeEmail: (id) => setEmails((list) => list.map((e) => (e.id === id ? { ...e, revoked: true } : e))),
      revokeAll: () => setEmails((list) => list.map((e) => ({ ...e, revoked: true }))),
      clearHistory: () => {
        setEmails([])
        setNotices([])
      },
      restoreDemo: () => {
        const fresh = buildDemo(Date.now())
        setEmails(fresh.emails)
        setNotices(fresh.notices)
        setScenario('normal')
      },
      setNoticeRead: (id, read) => setNotices((list) => list.map((n) => (n.id === id ? { ...n, read } : n))),
      markAllRead: () => setNotices((list) => list.map((n) => ({ ...n, read: true }))),
      dismissNotice: (id) => setNotices((list) => list.filter((n) => n.id !== id)),
      toast,
      dismissToast,
    }
  }, [emails, notices, settings, scenario, theme, toasts, setTheme, toast, dismissToast])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
