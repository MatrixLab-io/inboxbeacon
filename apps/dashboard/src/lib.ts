import type { TrackedEmail, TrackingStatus, TrackEvent } from './types'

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

/** Returns the configured support URL, or null when unset or not https. */
export function supportUrl(): string | null {
  const raw = import.meta.env.VITE_BUY_ME_A_COFFEE_URL?.trim()
  return raw && raw.startsWith('https://') ? raw : null
}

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
