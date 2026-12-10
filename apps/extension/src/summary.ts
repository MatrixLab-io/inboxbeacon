import { detectedOpens, startOfDay, type Notice, type TrackedEmail } from '@inboxbeacon/ui'

export interface TodaySummary {
  tracked: number
  detected: number
  unread: number
}

/** The three figures at the top of the popup. "Today" is the local calendar day. */
export function todaySummary(emails: TrackedEmail[], notices: Notice[], now: number): TodaySummary {
  const start = startOfDay(now)
  return {
    tracked: emails.filter((e) => e.sentAt >= start && !e.unavailableReason).length,
    detected: emails.reduce((n, e) => n + detectedOpens(e).filter((v) => v.at >= start).length, 0),
    unread: notices.filter((n) => !n.read).length,
  }
}

export interface ActivityItem {
  id: string
  kind: Notice['kind']
  who: string
  subject: string
  at: number
}

/** The most recent notices, newest first, joined to the subject of their email. */
export function recentActivity(emails: TrackedEmail[], notices: Notice[], limit = 4): ActivityItem[] {
  const subjects = new Map(emails.map((e) => [e.id, e.subject]))
  return [...notices]
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map((n) => ({
      id: n.id,
      kind: n.kind,
      who: n.recipientName ?? 'Recipient not attributable',
      subject: subjects.get(n.emailId) ?? 'Email no longer in history',
      at: n.at,
    }))
}
