import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { buildDemo, DEFAULT_SETTINGS } from '../data/mock'
import type { Notice, Person, Scenario, Settings, ThemePref, Toast, TrackedEmail } from '@inboxbeacon/ui'
import { demoSource, type DataSource } from './source'

interface View {
  state: 'ready' | 'loading' | 'error'
  emails: TrackedEmail[]
  providerConnected: boolean
}

interface Store {
  view: View
  /** False for a setting the data source cannot apply yet. */
  available: (setting: keyof Settings) => boolean
  /** True with generated sample data: the demo controls are shown. */
  demo: boolean
  account: Person | null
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

export function StoreProvider({ children, source: given }: { children: ReactNode; source?: DataSource }) {
  const source = useMemo(() => given ?? demoSource(), [given])
  const [emails, setEmailsState] = useState<TrackedEmail[]>([])
  const [notices, setNoticesState] = useState<Notice[]>([])
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS)
  const [account, setAccount] = useState<Person | null>(null)
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading')
  const [scenario, setScenario] = useState<Scenario>('normal')
  const [theme, setThemeState] = useState<ThemePref>(() => (localStorage.getItem('ib-theme') as ThemePref) || 'system')
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextToast = useRef(1)

  const reload = useCallback(async () => {
    try {
      const snapshot = await source.load()
      setEmailsState(snapshot.emails)
      setNoticesState(snapshot.notices)
      setSettingsState(snapshot.settings)
      setAccount(snapshot.account)
      setLoad('ready')
    } catch {
      setLoad('error')
    }
  }, [source])

  useEffect(() => {
    void reload()
    return source.subscribe?.(() => void reload())
  }, [source, reload])

  // Changes apply on screen at once and are then saved; a failed save reloads the saved data.
  const persist = useCallback(
    (patch: Parameters<DataSource['save']>[0]) => {
      source.save(patch).catch(() => void reload())
    },
    [source, reload],
  )
  const setEmails = useCallback(
    (next: (list: TrackedEmail[]) => TrackedEmail[]) =>
      setEmailsState((list) => {
        const value = next(list)
        persist({ emails: value })
        return value
      }),
    [persist],
  )
  const setNotices = useCallback(
    (next: (list: Notice[]) => Notice[]) =>
      setNoticesState((list) => {
        const value = next(list)
        persist({ notices: value })
        return value
      }),
    [persist],
  )
  const setSettings = useCallback(
    (next: (s: Settings) => Settings) =>
      setSettingsState((s) => {
        const value = next(s)
        persist({ settings: value })
        return value
      }),
    [persist],
  )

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
      state: scenario === 'loading' || load === 'loading' ? 'loading' : scenario === 'error' || load === 'error' ? 'error' : 'ready',
      emails: hidden ? [] : emails,
      providerConnected: settings.providerConnected && scenario !== 'no-provider',
    }
    const visibleNotices = hidden ? [] : notices
    // Local history has already changed; say so when the tracking server did not follow.
    const serverFailed = () => toast('The tracking server could not be reached. Tokens on it were not changed.')

    return {
      view,
      demo: source.kind === 'demo',
      available: (setting) => !source.unavailable?.includes(setting),
      account,
      notices: visibleNotices,
      unread: visibleNotices.filter((n) => !n.read).length,
      settings,
      scenario,
      theme,
      toasts,
      setScenario,
      retry: () => {
        if (load === 'error') {
          setLoad('loading')
          void reload()
          return
        }
        setScenario('loading')
        window.setTimeout(() => setScenario('normal'), 900)
      },
      setTheme,
      updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
      connectProvider: () => {
        void source.connectProvider()
        if (source.kind === 'demo') setSettings((s) => ({ ...s, providerConnected: true }))
        if (scenario === 'no-provider') setScenario('normal')
      },
      deleteEmails: (ids) => {
        const drop = new Set(ids)
        void source.remove(emails.filter((e) => drop.has(e.id))).catch(serverFailed)
        setEmails((list) => list.filter((e) => !drop.has(e.id)))
        setNotices((list) => list.filter((n) => !drop.has(n.emailId)))
      },
      revokeEmail: (id) => {
        void source.revoke(emails.filter((e) => e.id === id)).catch(serverFailed)
        setEmails((list) => list.map((e) => (e.id === id ? { ...e, revoked: true } : e)))
      },
      revokeAll: () => {
        void source.revoke(emails.filter((e) => !e.revoked)).catch(serverFailed)
        setEmails((list) => list.map((e) => ({ ...e, revoked: true })))
      },
      clearHistory: () => {
        void source.remove(emails).catch(serverFailed)
        setEmails(() => [])
        setNotices(() => [])
      },
      restoreDemo: () => {
        if (source.kind !== 'demo') return
        const fresh = buildDemo(Date.now())
        setEmails(() => fresh.emails)
        setNotices(() => fresh.notices)
        setScenario('normal')
      },
      setNoticeRead: (id, read) => setNotices((list) => list.map((n) => (n.id === id ? { ...n, read } : n))),
      markAllRead: () => setNotices((list) => list.map((n) => ({ ...n, read: true }))),
      dismissNotice: (id) => setNotices((list) => list.filter((n) => n.id !== id)),
      toast,
      dismissToast,
    }
  }, [
    emails,
    notices,
    settings,
    account,
    load,
    source,
    reload,
    setEmails,
    setNotices,
    setSettings,
    scenario,
    theme,
    toasts,
    setTheme,
    toast,
    dismissToast,
  ])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}
