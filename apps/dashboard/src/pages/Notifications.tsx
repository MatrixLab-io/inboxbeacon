import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bell, Bot, Check, MailOpen, X } from 'lucide-react'
import { NoProvider } from '../components/states'
import { Button, Callout, cx, EmptyState, ErrorState, Panel, SettingRow, Skeleton, Switch, Tabs } from '@inboxbeacon/ui'
import { fmtRel, noticeTitle, requestNotificationPermission } from '@inboxbeacon/ui'
import { useStore } from '../state/store'
import { Gated } from '../components/NotAvailable'
import type { Notice } from '@inboxbeacon/ui'

type Tab = 'activity' | 'prefs'
type Filter = 'all' | 'unread'

export default function Notifications() {
  const { unread } = useStore()
  // The tab lives in the URL so other screens can link straight to Preferences.
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'prefs' ? 'prefs' : 'activity'
  const setTab = (t: Tab) => setParams(t === 'prefs' ? { tab: 'prefs' } : {}, { replace: true })

  return (
    <div className="rise flex flex-col gap-4">
      <Tabs
        label="Notifications"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'activity', label: `Activity (${unread} unread)` },
          { id: 'prefs', label: 'Preferences' },
        ]}
      />
      {tab === 'activity' ? <Activity /> : <Preferences />}
    </div>
  )
}

function Activity() {
  const { view, notices, unread, retry, markAllRead, toast } = useStore()
  const [filter, setFilter] = useState<Filter>('all')

  if (view.state === 'loading') return <ActivitySkeleton />
  if (view.state === 'error') return <ErrorState onRetry={retry} />
  if (!view.providerConnected)
    return (
      <Panel>
        <NoProvider />
      </Panel>
    )

  const shown = filter === 'all' ? notices : notices.filter((n) => !n.read)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Show" className="flex rounded-full border border-edge bg-surface p-[3px] shadow-lift">
          {(['all', 'unread'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cx(
                'min-h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors',
                filter === f ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg',
              )}
            >
              {f === 'all' ? 'All' : 'Unread'}
            </button>
          ))}
        </div>
        <Button
          disabled={unread === 0}
          onClick={() => {
            markAllRead()
            toast('All notifications marked as read.')
          }}
        >
          <Check size={15} aria-hidden />
          Mark all as read
        </Button>
      </div>

      <Panel className="overflow-hidden">
        {shown.length === 0 ? (
          <EmptyState
            icon={<Bell size={22} />}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            body={
              filter === 'unread'
                ? 'You have seen everything. New activity will appear here.'
                : 'When an open is detected on a tracked email, it will appear here.'
            }
          />
        ) : (
          <ul>
            {shown.map((n) => (
              <NoticeRow key={n.id} notice={n} />
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}

function NoticeRow({ notice: n }: { notice: Notice }) {
  const { view, setNoticeRead, dismissNotice } = useStore()
  const subject = view.emails.find((e) => e.id === n.emailId)?.subject ?? 'Email no longer in history'

  return (
    <li
      className={cx(
        'flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line py-2.5 pr-3 pl-4 transition-colors last:border-b-0',
        !n.read && 'bg-sunken',
      )}
    >
      <span
        className={cx('size-2 shrink-0 rounded-full bg-accent text-accent transition-opacity', n.read ? 'opacity-0' : 'ping')}
        aria-hidden
      />
      <span
        className="grid size-[30px] shrink-0 place-items-center rounded-full"
        style={{ color: `var(--st-${n.kind}-ic, var(--st-${n.kind}-fg))`, background: `var(--st-${n.kind}-bg)` }}
        aria-hidden
      >
        {n.kind === 'detected' ? <MailOpen size={14} /> : <Bot size={14} />}
      </span>
      <Link to={`/history/${n.emailId}`} onClick={() => setNoticeRead(n.id, true)} className="min-w-0 flex-[1_1_260px]">
        <span className={cx('block', !n.read && 'font-semibold')}>
          {noticeTitle(n)}
          {!n.read && <span className="sr-only"> (unread)</span>}
        </span>
        <span className="block text-[13px] text-muted">{subject}</span>
      </Link>
      <time dateTime={new Date(n.at).toISOString()} className="text-[13px] whitespace-nowrap text-subtle">
        {fmtRel(n.at)}
      </time>
      <button
        type="button"
        onClick={() => setNoticeRead(n.id, !n.read)}
        className="min-h-11 rounded-control px-2.5 text-[13px] font-medium text-accent hover:bg-soft"
      >
        {n.read ? 'Mark as unread' : 'Mark as read'}
      </button>
      <button
        type="button"
        aria-label={`Dismiss notification about ${subject}`}
        onClick={() => dismissNotice(n.id)}
        className="grid size-11 place-items-center rounded-control text-subtle hover:bg-soft hover:text-fg"
      >
        <X size={16} aria-hidden />
      </button>
    </li>
  )
}

function Preferences() {
  const { settings, available, updateSettings, toast } = useStore()
  const [unsupported, setUnsupported] = useState(() => typeof Notification === 'undefined')
  const permission = settings.browserPermission

  const turnOn = async () => {
    const result = await requestNotificationPermission()
    if (result === 'unsupported') return setUnsupported(true)
    updateSettings({ browserPermission: result })
    if (result === 'granted') toast('Browser notifications are on.')
  }

  const sendTest = () => {
    try {
      new Notification('InboxBeacon test notification', { body: 'Browser notifications are working on this device.' })
      toast('Test notification sent.')
    } catch {
      toast('Your browser did not allow the test notification.')
    }
  }

  return (
    <>
      <Panel title="Browser notifications" className="overflow-hidden">
        {unsupported ? (
          <div className="px-4 py-3">
            <Callout tone="warn">This browser does not support notifications. Activity still appears in the Activity tab.</Callout>
          </div>
        ) : permission === 'granted' ? (
          <SettingRow title="Browser notifications are on" description="Notifications appear on this device while your browser is running.">
            <div className="flex flex-wrap gap-2">
              <Button onClick={sendTest}>Send a test notification</Button>
              {available('browserPermission') && (
                <Button variant="ghost" onClick={() => updateSettings({ browserPermission: 'default' })}>
                  Turn off
                </Button>
              )}
            </div>
          </SettingRow>
        ) : permission === 'denied' ? (
          <div className="flex flex-col items-start gap-2.5 px-4 py-3">
            <Callout tone="warn">
              Notifications are blocked for this site. Allow them in your browser’s site settings, then try again.
            </Callout>
            <Button onClick={turnOn}>Try again</Button>
          </div>
        ) : (
          <SettingRow
            title="Browser notifications are off"
            description="Turn them on to get a notification on this device when an open is detected. Your browser will ask for permission."
          >
            <Button variant="primary" onClick={turnOn}>
              Turn on browser notifications
            </Button>
          </SettingRow>
        )}
      </Panel>

      <Panel title="Notify me about" className="overflow-hidden">
        <div className="divide-y divide-line">
          <SettingRow title="First detected open" description="One notification the first time an email’s tracking image is requested.">
            <Switch
              label="First detected open"
              checked={settings.notifyFirstOpen}
              onChange={(v) => updateSettings({ notifyFirstOpen: v })}
            />
          </SettingRow>
          <SettingRow title="Every detected open" description="A notification for each later detected open as well.">
            <Switch
              label="Every detected open"
              checked={settings.notifyEveryOpen}
              onChange={(v) => updateSettings({ notifyEveryOpen: v })}
            />
          </SettingRow>
          <SettingRow
            title="Possible automated opens"
            description="Requests that look like privacy proxies, security scanners or pre-fetching."
          >
            <Gated on={available('notifyAutomated')}>
              {(disabled) => (
                <Switch
                  disabled={disabled}
                  label="Possible automated opens"
                  checked={settings.notifyAutomated}
                  onChange={(v) => updateSettings({ notifyAutomated: v })}
                />
              )}
            </Gated>
          </SettingRow>
          <SettingRow title="Quiet hours" description="Hold notifications between 10:00 PM and 7:00 AM.">
            <Gated on={available('quietHours')}>
              {(disabled) => (
                <Switch
                  disabled={disabled}
                  label="Quiet hours"
                  checked={settings.quietHours}
                  onChange={(v) => updateSettings({ quietHours: v })}
                />
              )}
            </Gated>
          </SettingRow>
        </div>
      </Panel>
    </>
  )
}

function ActivitySkeleton() {
  return (
    <Panel>
      <div className="divide-y divide-line" aria-busy="true" aria-label="Loading notifications">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <Skeleton className="size-[30px] rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    </Panel>
  )
}
