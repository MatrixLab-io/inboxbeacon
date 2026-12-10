import { useEffect, useState, type ReactNode } from 'react'
import { Bell, Bot, MailOpen, Plug, Send, Settings as SettingsIcon, type LucideIcon } from 'lucide-react'
import { Arcs, Button, cx, fmtRel, Mark, Switch } from '@inboxbeacon/ui'
import { loadState, savePreferences, type Area, type ExtensionState, type Preferences } from '../storage'
import { SYNC_NOW } from '../messages'
import { recentActivity, todaySummary } from '../summary'
import { ZOHO_MAIL_URL } from '../zoho'

type Tab = 'activity' | 'prefs'

/** Opens a page in a new tab: through the extension API when present, otherwise as a normal link would. */
function openTab(url: string) {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) void chrome.tabs.create({ url })
  else window.open(url, '_blank', 'noopener')
}

export function Popup({ area }: { area: Area }) {
  const [state, setState] = useState<ExtensionState | null>(null)

  useEffect(() => {
    let active = true
    const reload = () => void loadState(area).then((s) => active && setState(s))
    reload()
    // Fetch new events now rather than waiting for the next scheduled run, and
    // follow any change the background writes while the popup is open.
    const extension = typeof chrome !== 'undefined' && chrome.runtime?.id
    if (extension) {
      void chrome.runtime.sendMessage({ type: SYNC_NOW }).catch(() => {})
      chrome.storage.onChanged.addListener(reload)
    }
    return () => {
      active = false
      if (extension) chrome.storage.onChanged.removeListener(reload)
    }
  }, [area])

  if (!state) return <Shell connected={false} />

  const update = async (patch: Partial<Preferences>) => {
    const preferences = await savePreferences(area, patch)
    setState((s) => s && { ...s, preferences })
  }

  return (
    <Shell connected={state.preferences.providerConnected}>
      {state.preferences.providerConnected ? <Connected state={state} update={update} /> : <NoProvider />}
    </Shell>
  )
}

function Shell({ connected, children }: { connected: boolean; children?: ReactNode }) {
  return (
    <div className="flex h-[560px] w-[380px] flex-col overflow-hidden bg-surface text-fg">
      <header className="relative flex items-center gap-2.5 overflow-hidden bg-ink px-4 py-3.5 text-white">
        <Arcs size={120} />
        <Mark size={28} />
        <span className="flex-1 text-[15px] font-bold">InboxBeacon</span>
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-[3px] text-xs font-medium">
          <span className={cx('size-[7px] rounded-full', connected ? 'bg-beam' : 'bg-[#B8BCDB]')} aria-hidden />
          {connected ? 'Zoho Mail' : 'No provider'}
        </span>
      </header>
      {children}
      <footer className="mt-auto flex gap-2 border-t border-line px-4 py-3">
        {/* The dashboard is not part of the extension yet, so these do nothing and say so. */}
        <button
          type="button"
          disabled
          title="The dashboard is not available from the extension yet"
          className="flex min-h-11 flex-1 items-center justify-center rounded-control bg-primary font-semibold text-on-primary disabled:opacity-50"
        >
          Open dashboard
        </button>
        <button
          type="button"
          disabled
          aria-label="Settings"
          title="Settings are not available from the extension yet"
          className="grid size-11 place-items-center rounded-control border border-line text-muted disabled:opacity-50"
        >
          <SettingsIcon size={17} aria-hidden />
        </button>
      </footer>
    </div>
  )
}

function NoProvider() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <span className="mb-3.5 grid size-[52px] place-items-center rounded-full bg-soft text-accent">
        <Plug size={24} aria-hidden />
      </span>
      <h1 className="text-[17px] font-bold">Connect a mail provider</h1>
      <p className="mt-1.5 mb-[18px] max-w-[30ch] text-muted">
        InboxBeacon tracks emails you send from a connected provider. Zoho Mail is supported first.
      </p>
      <Button variant="primary" onClick={() => openTab(ZOHO_MAIL_URL)}>
        Connect Zoho Mail
      </Button>
      <p className="mt-3.5 max-w-[34ch] text-xs text-subtle">Opens Zoho Mail. InboxBeacon connects once your mailbox is open.</p>
      <p className="mt-1 text-xs text-subtle">Gmail and Outlook are planned, not available yet.</p>
    </div>
  )
}

function Connected({ state, update }: { state: ExtensionState; update: (patch: Partial<Preferences>) => void }) {
  const [tab, setTab] = useState<Tab>('activity')
  const [now] = useState(() => Date.now())
  const { preferences: p, emails, notices } = state
  const today = todaySummary(emails, notices, now)
  const activity = recentActivity(emails, notices)

  return (
    <>
      <h1 className="sr-only">InboxBeacon extension</h1>
      <div className="flex items-center justify-between gap-3 py-1.5 pr-4 pl-4">
        <div>
          <div className="font-semibold">Track new emails</div>
          <div className="text-xs text-muted">
            {p.trackNewEmails ? 'On for emails you send from Zoho Mail' : 'Paused. New emails are not tracked.'}
          </div>
        </div>
        <Switch label="Track new emails" checked={p.trackNewEmails} onChange={(v) => update({ trackNewEmails: v })} />
      </div>

      <div className="px-4 pb-3">
        <div className="mb-1.5 text-xs font-semibold text-muted">Today</div>
        <div className="flex gap-2">
          <Figure value={today.tracked} label="Tracked" icon={Send} full={`${today.tracked} emails tracked today`} />
          <Figure value={today.detected} label="Detected" icon={MailOpen} full={`${today.detected} detected opens today`} />
          <Figure value={today.unread} label="Unread" icon={Bell} full={`${today.unread} unread notifications`} />
        </div>
      </div>

      <div role="tablist" aria-label="Popup sections" className="flex gap-5 border-b border-line px-4">
        {(
          [
            ['activity', 'Recent activity'],
            ['prefs', 'Preferences'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cx(
              '-mb-px min-h-10 border-b-2 px-0.5 text-[13px] font-semibold',
              tab === id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'activity' ? (
        <div key="activity" className="rise min-h-0 flex-1 overflow-y-auto py-1.5">
          {activity.length === 0 ? (
            <p className="px-4 py-6 text-center text-[13px] text-muted">
              No activity yet. When an open is detected on a tracked email, it appears here.
            </p>
          ) : (
            <ul>
              {activity.map((a) => (
                <li key={a.id} className="flex items-center gap-2.5 px-4 py-2">
                  <span
                    className="grid size-7 shrink-0 place-items-center rounded-full"
                    style={{ color: `var(--st-${a.kind}-fg)`, background: `var(--st-${a.kind}-bg)` }}
                    title={a.kind === 'detected' ? 'Detected open' : 'Possible automated open'}
                  >
                    {a.kind === 'detected' ? <MailOpen size={13} aria-hidden /> : <Bot size={13} aria-hidden />}
                    <span className="sr-only">{a.kind === 'detected' ? 'Detected open' : 'Possible automated open'}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{a.who}</span>
                    <span className="block truncate text-xs text-muted">{a.subject}</span>
                  </span>
                  <span className="text-xs whitespace-nowrap text-subtle">{fmtRel(a.at, now)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div key="prefs" className="rise py-1.5">
          <Pref label="Notify on first detected open" checked={p.notifyFirstOpen} onChange={(v) => update({ notifyFirstOpen: v })} />
          <Pref label="Notify on every detected open" checked={p.notifyEveryOpen} onChange={(v) => update({ notifyEveryOpen: v })} />
          <Pref label="Flag possible automated opens" checked={p.flagAutomated} onChange={(v) => update({ flagAutomated: v })} />
          <p className="mx-4 mt-1.5 text-xs text-muted">More options are in the dashboard settings.</p>
        </div>
      )}
    </>
  )
}

function Figure({ value, label, icon: Icon, full }: { value: number; label: string; icon: LucideIcon; full: string }) {
  return (
    <div aria-label={full} className="min-w-0 flex-1 rounded-control bg-sunken px-3 py-2.5">
      <div className="flex items-center justify-between gap-1.5">
        <span className="tnum text-[22px] leading-none font-bold">{value}</span>
        <span className="grid size-6 place-items-center rounded-full bg-surface text-accent">
          <Icon size={13} aria-hidden />
        </span>
      </div>
      <div className="mt-1.5 text-xs whitespace-nowrap text-muted">{label}</div>
    </div>
  )
}

function Pref({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 py-0.5 pr-4 pl-4">
      <span className="text-[13px] font-medium">{label}</span>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  )
}
