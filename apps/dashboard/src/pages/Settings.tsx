import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bell, Bot, Coffee, Database, Download, Inbox, MailOpen, Plug, ShieldCheck, Star, Trash2, type LucideIcon } from 'lucide-react'
import { useConnectProvider } from '../components/states'
import { Gated } from '../components/NotAvailable'
import { Button, Callout, ConfirmDialog, cx, Select, SettingRow, Switch } from '@inboxbeacon/ui'
import { download, fmtBytes, historyBytes, REPO_URL, STORAGE_QUOTA_BYTES, toCsv } from '@inboxbeacon/ui'
import { supportUrl } from '../env'
import { useStore } from '../state/store'

const TABS = [
  { id: 'provider', label: 'Provider', icon: Plug },
  { id: 'tracking', label: 'Tracking', icon: MailOpen },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  { id: 'data', label: 'Your data', icon: Database },
  { id: 'ai', label: 'AI clients', icon: Bot },
  { id: 'support', label: 'Support', icon: Coffee },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[]

type TabId = (typeof TABS)[number]['id']

const SECTION: Record<TabId, () => ReactNode> = {
  provider: Provider,
  tracking: Tracking,
  notifications: NotificationPrefs,
  privacy: Privacy,
  data: YourData,
  ai: AiClients,
  support: Support,
}

export default function Settings() {
  // The section lives in the URL so other screens can link straight to it.
  const [params, setParams] = useSearchParams()
  const tab: TabId = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'provider'
  const Section = SECTION[tab]

  return (
    <div className="flex flex-wrap items-start gap-5">
      <div role="tablist" aria-label="Settings sections" className="flex flex-[1_1_200px] flex-wrap gap-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="settings-panel"
            onClick={() => setParams({ tab: id }, { replace: true })}
            className={cx(
              'flex min-h-11 flex-[1_1_180px] items-center gap-2.5 rounded-control px-3.5 text-left font-medium transition-colors',
              tab === id ? 'bg-surface text-fg shadow-panel' : 'text-muted hover:bg-sunken hover:text-fg',
            )}
          >
            <Icon size={17} className={tab === id ? 'text-accent' : 'text-subtle'} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div
        key={tab}
        id="settings-panel"
        role="tabpanel"
        aria-labelledby={`settings-tab-${tab}`}
        className="rise flex min-w-0 flex-[5_1_520px] flex-col gap-5"
      >
        <Section />
      </div>
    </div>
  )
}

/* ---------- Building blocks ---------- */
function Card({
  title,
  description,
  aside,
  children,
}: {
  title: string
  description?: ReactNode
  aside?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-panel border border-edge bg-surface shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-4 py-3.5">
        <div className="min-w-0 flex-[1_1_320px]">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="mt-0.5 max-w-[64ch] text-[13px] text-muted">{description}</p>}
        </div>
        {aside}
      </div>
      {children && <div className="divide-y divide-line border-t border-line">{children}</div>}
    </section>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: 'var(--st-none-fg)', background: 'var(--st-none-bg)' }}
    >
      {children}
    </span>
  )
}

function ItemRow({ icon, name, text, children }: { icon: ReactNode; name: string; text: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-3">
      {icon}
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="font-medium">{name}</div>
        <div className="text-[13px] text-muted">{text}</div>
      </div>
      {children}
    </div>
  )
}

const ProviderIcon = () => (
  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-sunken text-muted" aria-hidden>
    <Inbox size={18} />
  </span>
)

/* ---------- Sections ---------- */
function Provider() {
  const { view, account, available, updateSettings, toast } = useStore()
  const connect = useConnectProvider()
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <Card title="Mail provider" description="InboxBeacon tracks emails you send from a connected provider.">
        {view.providerConnected ? (
          <ItemRow
            icon={<ProviderIcon />}
            name="Zoho Mail"
            text={
              account ? (
                <>
                  Connected as <span className="font-mono text-xs">{account.email}</span>
                </>
              ) : (
                'Connected. Your address shows here after your first tracked email.'
              )
            }
          >
            <Gated on={available('providerConnected')}>
              {(disabled) => (
                <Button disabled={disabled} onClick={() => setConfirming(true)}>
                  Disconnect
                </Button>
              )}
            </Gated>
          </ItemRow>
        ) : (
          <ItemRow icon={<ProviderIcon />} name="Zoho Mail" text="Not connected. Tracking is paused until you connect.">
            <Button variant="primary" onClick={connect}>
              Connect Zoho Mail
            </Button>
          </ItemRow>
        )}
        <ItemRow icon={<ProviderIcon />} name="Gmail" text="Support is planned for a later release.">
          <Chip>Planned, not available yet</Chip>
        </ItemRow>
        <ItemRow icon={<ProviderIcon />} name="Microsoft Outlook" text="Support is planned for a later release.">
          <Chip>Planned, not available yet</Chip>
        </ItemRow>
      </Card>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          updateSettings({ providerConnected: false })
          toast('Zoho Mail disconnected.')
        }}
        title="Disconnect Zoho Mail?"
        body="New emails won’t be tracked until you connect again. Your existing history stays in this browser."
        confirmLabel="Disconnect"
      />
    </>
  )
}

function Tracking() {
  const { settings, available, updateSettings } = useStore()
  return (
    <Card title="Tracking preferences">
      <SettingRow title="Track new emails by default" description="You can still turn tracking off for a single email before sending.">
        <Switch
          label="Track new emails by default"
          checked={settings.trackByDefault}
          onChange={(v) => updateSettings({ trackByDefault: v })}
        />
      </SettingRow>
      <SettingRow
        title="Emails with several recipients"
        description="Opens can be tied to a recipient only when each one gets their own copy. InboxBeacon never changes how an email is sent without asking."
      >
        <Gated on={available('individualSend')}>
          {(disabled) => (
            <Select
              disabled={disabled}
              label="Emails with several recipients"
              value={settings.individualSend}
              onChange={(v) => updateSettings({ individualSend: v })}
              options={[
                { value: 'ask', label: 'Ask before sending separate copies' },
                { value: 'never', label: 'Always send one shared copy' },
              ]}
            />
          )}
        </Gated>
      </SettingRow>
      <SettingRow
        title="Flag possible automated opens"
        description="Label requests from privacy proxies, security scanners and pre-fetching separately instead of counting them as detected opens."
      >
        <Switch
          label="Flag possible automated opens"
          checked={settings.flagAutomated}
          onChange={(v) => updateSettings({ flagAutomated: v })}
        />
      </SettingRow>
      <SettingRow title="Ignore repeat requests" description="Requests for the same email inside this window count once.">
        <Gated on={available('dedupeWindow')}>
          {(disabled) => (
            <Select
              disabled={disabled}
              label="Ignore repeat requests within"
              value={settings.dedupeWindow}
              onChange={(v) => updateSettings({ dedupeWindow: v })}
              options={[
                { value: '30s', label: 'Within 30 seconds' },
                { value: '1m', label: 'Within 1 minute' },
                { value: '5m', label: 'Within 5 minutes' },
              ]}
            />
          )}
        </Gated>
      </SettingRow>
    </Card>
  )
}

function NotificationPrefs() {
  const { settings, available, updateSettings } = useStore()
  return (
    <Card title="Notification preferences" description="Browser permission is managed in the notification center.">
      <SettingRow title="First detected open" description="One notification the first time an email’s tracking image is requested.">
        <Switch label="First detected open" checked={settings.notifyFirstOpen} onChange={(v) => updateSettings({ notifyFirstOpen: v })} />
      </SettingRow>
      <SettingRow title="Every detected open" description="A notification for each later detected open as well.">
        <Switch label="Every detected open" checked={settings.notifyEveryOpen} onChange={(v) => updateSettings({ notifyEveryOpen: v })} />
      </SettingRow>
      <SettingRow title="Possible automated opens" description="Requests that look like proxies, scanners or pre-fetching.">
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
      <div className="px-4 py-3">
        <Link to="/notifications?tab=prefs" className="text-[13px] font-medium text-accent hover:underline">
          Open the notification center
        </Link>
      </div>
    </Card>
  )
}

function Where({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex-[1_1_240px] px-4 py-3.5">
      <div className="font-medium">{title}</div>
      <ul className="mt-1.5 list-disc pl-[18px] text-[13px] text-muted">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  )
}

function Privacy() {
  const { settings, available, updateSettings } = useStore()
  return (
    <>
      <Card title="Privacy">
        <SettingRow title="Tracking tokens expire after" description="Requests for an expired token are ignored.">
          <Gated on={available('tokenExpiry')}>
            {(disabled) => (
              <Select
                disabled={disabled}
                label="Tracking tokens expire after"
                value={settings.tokenExpiry}
                onChange={(v) => updateSettings({ tokenExpiry: v })}
                options={[
                  { value: '30', label: '30 days' },
                  { value: '90', label: '90 days' },
                  { value: '180', label: '180 days' },
                ]}
              />
            )}
          </Gated>
        </SettingRow>
        <SettingRow title="Delete history automatically" description="Removes old tracking records from this browser.">
          <Gated on={available('autoDelete')}>
            {(disabled) => (
              <Select
                disabled={disabled}
                label="Delete history automatically"
                value={settings.autoDelete}
                onChange={(v) => updateSettings({ autoDelete: v })}
                options={[
                  { value: 'never', label: 'Never' },
                  { value: '90', label: 'After 90 days' },
                  { value: '365', label: 'After 1 year' },
                ]}
              />
            )}
          </Gated>
        </SettingRow>
      </Card>
      <Card title="Where your data lives">
        <div className="flex flex-wrap">
          <Where
            title="In this browser only"
            items={['Email subjects', 'Sender and recipient details', 'Tracking history and activity', 'Your preferences']}
          />
          <Where
            title="On the tracking server"
            items={['Hashed tracking tokens', 'Open event types and timestamps', 'Minimal technical data needed to prevent abuse']}
          />
        </div>
        <div className="px-4 py-3">
          <Callout>Email subjects, recipient addresses and message bodies are not sent to the tracking server.</Callout>
        </div>
      </Card>
    </>
  )
}

function YourData() {
  const { view, revokeAll, clearHistory, toast } = useStore()
  const [confirm, setConfirm] = useState<'revoke' | 'delete' | null>(null)
  const emails = view.emails
  const count = `${emails.length} ${emails.length === 1 ? 'email' : 'emails'}`
  const bytes = historyBytes(emails)
  const percent = Math.max(1, Math.round((bytes / STORAGE_QUOTA_BYTES) * 100))
  const empty = emails.length === 0

  return (
    <>
      <Card title="Your data" description="Tracking history is stored locally in this browser.">
        <div className="px-4 py-3">
          <div className="flex justify-between text-[13px]">
            <span className="font-medium">Local storage used</span>
            <span className="text-muted">{empty ? 'Nothing stored' : `About ${fmtBytes(bytes)} of ${fmtBytes(STORAGE_QUOTA_BYTES)}`}</span>
          </div>
          <div
            role="img"
            aria-label={empty ? 'No local storage used' : `About ${percent} percent of local storage used`}
            className="mt-2 h-2 rounded-full bg-sunken"
          >
            {!empty && <div className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(2, percent)}%` }} />}
          </div>
        </div>
        <SettingRow title="Export tracking history" description="Download every tracked email and its activity.">
          <div className="flex gap-2">
            <Button
              disabled={empty}
              onClick={() => {
                download('inboxbeacon-history.json', JSON.stringify(emails, null, 2), 'application/json')
                toast(`Exported ${count} as JSON.`)
              }}
            >
              <Download size={15} aria-hidden />
              Export JSON
            </Button>
            <Button
              disabled={empty}
              onClick={() => {
                download('inboxbeacon-history.csv', toCsv(emails), 'text/csv')
                toast(`Exported ${count} as CSV.`)
              }}
            >
              <Download size={15} aria-hidden />
              Export CSV
            </Button>
          </div>
        </SettingRow>
        <SettingRow title="Revoke all tracking tokens" description="Stops tracking for every email sent so far. History is kept.">
          <Button disabled={empty} onClick={() => setConfirm('revoke')}>
            Revoke tokens
          </Button>
        </SettingRow>
        <SettingRow title="Delete all tracking history" description="Removes every record from this browser and revokes all tokens.">
          <Button variant="danger" disabled={empty} onClick={() => setConfirm('delete')}>
            <Trash2 size={15} aria-hidden />
            Delete history
          </Button>
        </SettingRow>
      </Card>
      <ConfirmDialog
        open={confirm === 'revoke'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          revokeAll()
          toast('All tracking tokens revoked.')
        }}
        title="Revoke all tracking tokens?"
        body="Tracking stops for every email sent so far. Later requests are ignored. This can’t be undone."
        confirmLabel="Revoke tokens"
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          clearHistory()
          toast('Tracking history deleted.')
        }}
        title="Delete all tracking history?"
        body="Every tracked email and its activity is removed from this browser, and all tracking tokens are revoked. This can’t be undone."
        confirmLabel="Delete history"
        danger
      />
    </>
  )
}

const CLIENTS = [
  { glyph: 'C', name: 'Claude Desktop', text: 'Mac and Windows app' },
  { glyph: '>_', name: 'Claude Code', text: 'Terminal' },
  { glyph: 'Cu', name: 'Cursor', text: 'Code editor' },
]

function AiClients() {
  return (
    <Card
      title="Connect an AI client"
      description="Ask your AI assistant about your tracking history. Read only, runs on this computer, and can be turned off at any time."
      aside={<Chip>Planned, not available yet</Chip>}
    >
      {CLIENTS.map((c) => (
        <ItemRow
          key={c.name}
          icon={
            <span
              className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-soft font-mono text-xs font-medium text-accent"
              aria-hidden
            >
              {c.glyph}
            </span>
          }
          name={c.name}
          text={c.text}
        >
          <Chip>Planned</Chip>
        </ItemRow>
      ))}
      <div className="flex flex-col gap-2.5 px-4 py-3">
        <div className="font-medium">What it will be able to answer</div>
        <ul className="list-disc pl-[18px] text-[13px] text-muted">
          <li>Which emails from this week have no detected open?</li>
          <li>When was the invoice to Priya last opened?</li>
          <li>Summarise activity on my follow-ups.</li>
        </ul>
        <Callout>
          Planned, not built yet. It will connect through a small local helper using the Model Context Protocol, so your history is not
          uploaded to the tracking server. Anything your assistant reads is sent to that assistant’s provider. Answers keep the same wording
          as the app: a detected open is never reported as “read”.
        </Callout>
      </div>
    </Card>
  )
}

function Support() {
  const coffee = supportUrl()
  return (
    <Card
      title="Support the project"
      description="InboxBeacon is free and open source under the MIT license. Every feature works without donating."
    >
      {coffee && (
        <SettingRow title="Buy me a coffee" description="An optional way to support development. Opens in a new tab.">
          <a
            href={coffee}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-1.5 rounded-control border border-line bg-surface px-4 text-sm font-medium shadow-lift hover:bg-sunken"
          >
            <Coffee size={15} aria-hidden />
            Buy me a coffee
          </a>
        </SettingRow>
      )}
      <SettingRow
        title="Give it a star if you like it"
        description={
          <>
            A star on GitHub helps other people find InboxBeacon.{' '}
            <span className="font-mono text-xs">github.com/MatrixLab-io/inboxbeacon</span>
          </>
        }
      >
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-4 font-semibold text-on-primary shadow-lift hover:opacity-90"
        >
          <Star size={16} fill="#FFC53D" stroke="#FFC53D" aria-hidden />
          Star on GitHub
        </a>
      </SettingRow>
    </Card>
  )
}
