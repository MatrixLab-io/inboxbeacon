import type { EventKind, Notice, Recipient, TrackedEmail, TrackingStatus, TrackEvent } from './types'

export const MIN = 60_000
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR

export const STATUS_LABEL: Record<TrackingStatus, string> = {
  detected: 'Detected open',
  automated: 'Possible automated open',
  none: 'No detected open',
  unavailable: 'Tracking unavailable',
}

export const REPO_URL = 'https://github.com/MatrixLab-io/inboxbeacon'

export const detectedOpens = (e: TrackedEmail): TrackEvent[] => e.events.filter((v) => v.kind === 'detected')

export function statusOf(e: TrackedEmail): TrackingStatus {
  if (e.unavailableReason) return 'unavailable'
  if (e.events.length === 0) return 'none'
  return e.events.some((v) => v.kind === 'detected') ? 'detected' : 'automated'
}

export function firstOpen(e: TrackedEmail): number | null {
  const o = detectedOpens(e)
  return o.length ? o[0].at : null
}

export function lastOpen(e: TrackedEmail): number | null {
  const o = detectedOpens(e)
  return o.length ? o[o.length - 1].at : null
}

export function recipientLabel(e: TrackedEmail): string {
  const [first, ...rest] = e.recipients
  return rest.length ? `${first.name} +${rest.length}` : first.name
}

const dtShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const dtFull = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
})
const dDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

export const fmtDateTime = (ts: number | null) => (ts == null ? '–' : dtShort.format(ts))
export const fmtFull = (ts: number) => dtFull.format(ts)
export const fmtDay = (ts: number) => dDay.format(ts)

export function fmtRel(ts: number, now = Date.now()): string {
  const d = now - ts
  if (d < MIN) return 'just now'
  if (d < HOUR) return `${Math.floor(d / MIN)}m ago`
  if (d < DAY) return `${Math.floor(d / HOUR)}h ago`
  if (d < 7 * DAY) return `${Math.floor(d / DAY)}d ago`
  return fmtDay(ts)
}

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function download(filename: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`

export function toCsv(emails: TrackedEmail[]): string {
  const head = ['Subject', 'Recipients', 'Sent', 'Status', 'First detected open', 'Last detected open', 'Detected opens']
  const iso = (t: number | null) => (t == null ? '' : new Date(t).toISOString())
  const rows = emails.map((e) => [
    e.subject,
    e.recipients.map((r) => r.email).join('; '),
    iso(e.sentAt),
    STATUS_LABEL[statusOf(e)],
    iso(firstOpen(e)),
    iso(lastOpen(e)),
    detectedOpens(e).length,
  ])
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

/* ---------- Email details ---------- */
const dtStamp = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
})
const dtLong = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const dDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export const fmtStamp = (ts: number) => dtStamp.format(ts)
export const fmtLong = (ts: number) => dtLong.format(ts)
export const fmtDate = (ts: number) => dDate.format(ts)

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function fmtDuration(ms: number): string {
  if (ms < MIN) return 'less than a minute'
  if (ms < HOUR) return plural(Math.floor(ms / MIN), 'minute')
  if (ms < DAY) return plural(Math.floor(ms / HOUR), 'hour')
  return plural(Math.floor(ms / DAY), 'day')
}

/** Elapsed time in at most two units, e.g. "8 seconds", "5 hours 16 minutes", "1 day 7 hours". */
export function fmtElapsed(ms: number): string {
  const two = (n: number, big: string, rest: number, small: string) => (rest ? `${plural(n, big)} ${plural(rest, small)}` : plural(n, big))
  if (ms < MIN) return plural(Math.max(0, Math.floor(ms / 1000)), 'second')
  if (ms < HOUR) return plural(Math.floor(ms / MIN), 'minute')
  if (ms < DAY) return two(Math.floor(ms / HOUR), 'hour', Math.floor((ms % HOUR) / MIN), 'minute')
  return two(Math.floor(ms / DAY), 'day', Math.floor((ms % DAY) / HOUR), 'hour')
}

export const automatedOpens = (e: TrackedEmail): TrackEvent[] => e.events.filter((v) => v.kind === 'automated')

export const tokenExpiresAt = (e: TrackedEmail, days: number): number => e.sentAt + days * DAY

export interface RecipientActivity {
  recipient: Recipient
  /** null when the email went out as one shared copy, so opens can't be tied to a recipient. */
  opens: number | null
  last: number | null
}

export function recipientActivity(e: TrackedEmail): RecipientActivity[] {
  return e.recipients.map((recipient) => {
    if (e.sendMode === 'shared') return { recipient, opens: null, last: null }
    const mine = detectedOpens(e).filter((v) => v.recipientId === recipient.id)
    return { recipient, opens: mine.length, last: mine.length ? mine[mine.length - 1].at : null }
  })
}

export interface TimelineEntry {
  id: string
  at: number
  kind: 'sent' | EventKind
  title: string
  /** What happened, in plain words. */
  text: string
  /** The recipient whose copy the event came from; null for the send or a shared copy. */
  recipient: Recipient | null
  /** How the event counts towards detected opens. */
  counted: string
  /** What the event can and can't tell. */
  note: string
}

const OPEN_NOTE = 'A detected open means the tracking image was requested. It does not confirm that a person read the email.'
const AUTOMATED_NOTE =
  'Mail security scanners often fetch images before the recipient sees the email, so this request is kept apart from detected opens.'

/** The send followed by every event, oldest first, described in plain words. */
export function timeline(e: TrackedEmail): TimelineEntry[] {
  const recipient = (id: string | null) => (e.sendMode === 'shared' ? null : (e.recipients.find((r) => r.id === id) ?? null))
  const count = e.recipients.length
  const sentText =
    count === 1
      ? `Sent from Zoho Mail to ${e.recipients[0].name}.`
      : e.sendMode === 'individual'
        ? `Sent from Zoho Mail as a separate copy for each of ${count} recipients, each with its own tracking image.`
        : `Sent from Zoho Mail as one copy shared by ${count} recipients.`
  const sentNote =
    count === 1
      ? 'Opens are recorded when the tracking image in this email is requested.'
      : e.sendMode === 'individual'
        ? 'Opens can be tied to a recipient because each one received their own copy.'
        : 'This email went out as one shared copy, so an open can’t be tied to a recipient.'

  const opens = detectedOpens(e)
  const totals = new Map<string | null, number>()
  for (const v of opens) {
    const key = recipient(v.recipientId)?.id ?? null
    totals.set(key, (totals.get(key) ?? 0) + 1)
  }
  const seen = new Map<string | null, number>()
  const entries: TimelineEntry[] = [
    {
      id: 'sent',
      at: e.sentAt,
      kind: 'sent',
      title: 'Email sent',
      text: sentText,
      recipient: null,
      counted: 'Not an open',
      note: sentNote,
    },
  ]

  for (const v of e.events) {
    const r = recipient(v.recipientId)
    if (v.kind === 'automated') {
      const reason = v.reason ? `${v.reason.replace(/\.$/, '')}. ` : ''
      entries.push({
        id: v.id,
        at: v.at,
        kind: 'automated',
        title: r ? `Possible automated open, ${r.name}’s copy` : 'Possible automated open',
        text: `${reason}Not counted as a detected open.`,
        recipient: r,
        counted: 'Not counted as a detected open',
        note: AUTOMATED_NOTE,
      })
      continue
    }
    const key = r?.id ?? null
    const nth = (seen.get(key) ?? 0) + 1
    seen.set(key, nth)
    let lead = ''
    if (v === opens[0]) lead = 'First detected open. '
    else if (v === opens[opens.length - 1]) lead = 'Most recent detected open. '
    else if (r && nth === 1 && count > 1) lead = 'First detected open of this recipient’s copy. '
    const requested = r ? `The tracking image in ${r.name}’s copy was requested` : 'The tracking image was requested'
    entries.push({
      id: v.id,
      at: v.at,
      kind: 'detected',
      title: r ? `Detected open, ${r.name}` : 'Detected open',
      text: `${lead}${requested}${nth > 1 ? ' again' : ''}.`,
      recipient: r,
      counted: `Detected open, ${nth} of ${totals.get(key)}${r && count > 1 ? ` for ${r.name}` : ''}`,
      note: OPEN_NOTE,
    })
  }
  return entries
}

/* ---------- Settings ---------- */
/** Browser extension local storage allowance used for the usage meter. */
export const STORAGE_QUOTA_BYTES = 10 * 1024 * 1024

/** Size of the tracking history as it would be stored, in bytes. */
export const historyBytes = (emails: TrackedEmail[]): number => new TextEncoder().encode(JSON.stringify(emails)).length

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

/* ---------- Notifications ---------- */
export function noticeTitle(n: Pick<Notice, 'kind' | 'recipientName'>): string {
  const what = n.kind === 'detected' ? 'Detected open' : 'Possible automated open'
  return `${what}, ${n.recipientName ?? 'recipient not attributable'}`
}

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported'

/** Asks the browser for permission to show notifications. Never throws. */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof Notification === 'undefined') return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}
