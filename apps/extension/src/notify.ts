import { noticeTitle, type Notice, type TrackedEmail } from '@inboxbeacon/ui'

/** Individual notifications shown for one fetch at most; the rest are summed up in one. */
export const MAX_SHOWN = 3
export const SUMMARY_ID = 'inboxbeacon-more'

export interface BrowserNotification {
  /** The notice id, so a click can mark that notice read. SUMMARY_ID for the summary. */
  id: string
  title: string
  message: string
}

/** What to show for notices just created, newest first. Never for possible automated opens. */
export function notificationsFor(created: Notice[], emails: TrackedEmail[]): BrowserNotification[] {
  const subjects = new Map(emails.map((e) => [e.id, e.subject]))
  const detected = created.filter((n) => n.kind === 'detected').sort((a, b) => b.at - a.at)
  const shown = detected.slice(0, MAX_SHOWN).map((n) => ({
    id: n.id,
    title: noticeTitle(n),
    message: subjects.get(n.emailId) ?? 'Email no longer in history',
  }))
  const rest = detected.length - shown.length
  if (rest > 0)
    shown.push({
      id: SUMMARY_ID,
      title: `${rest} more detected ${rest === 1 ? 'open' : 'opens'}`,
      message: 'Open InboxBeacon to see them.',
    })
  return shown
}
