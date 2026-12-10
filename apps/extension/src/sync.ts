import type { Notice, TrackEvent, TrackedEmail } from '@inboxbeacon/ui'
import type { Client, ServerEvent } from './api'
import { loadState, type Area } from './storage'

/** Pages fetched per run at most, so one run stays short; the next run continues from the cursor. */
const MAX_PAGES = 10
const PAGE_SIZE = 100

export interface SyncResult {
  fetched: number
  added: number
  notices: number
  /** The notification entries this run created. */
  created: Notice[]
}

const eventId = (e: ServerEvent) => `srv-${e.id}`

/**
 * Fetches events after the stored cursor and adds them to the matching local
 * emails. Writes nothing if the server cannot be reached, so the next run
 * retries from the same cursor.
 */
export async function syncEvents(area: Area, clientFor: (serverUrl: string) => Client): Promise<SyncResult> {
  const state = await loadState(area)
  const result: SyncResult = { fetched: 0, added: 0, notices: 0, created: [] }
  if (!state.installation) return result

  const client = clientFor(state.serverUrl)
  const fetched: ServerEvent[] = []
  let cursor = state.eventsCursor
  for (let page = 0; page < MAX_PAGES; page++) {
    const { events, next, more } = await client.events(state.installation.credential, cursor, PAGE_SIZE)
    fetched.push(...events)
    cursor = next
    if (!more) break
  }
  result.fetched = fetched.length
  if (fetched.length === 0 && cursor === state.eventsCursor) return result

  // Re-read so emails saved while fetching are not lost.
  const latest = await loadState(area)
  const { preferences: prefs } = latest
  const byToken = new Map(latest.emails.filter((e) => e.tokenId).map((e) => [e.tokenId, e]))
  const changed = new Map<string, TrackedEmail>()
  const notices: Notice[] = []

  for (const event of fetched) {
    const original = byToken.get(event.tokenHash)
    if (!original) continue
    const email = changed.get(original.id) ?? { ...original, events: [...original.events] }
    if (email.events.some((v) => v.id === eventId(event))) continue
    const firstDetected = event.kind === 'detected' && !email.events.some((v) => v.kind === 'detected')
    const recipient = email.sendMode === 'individual' ? (email.recipients[0] ?? null) : null
    const added: TrackEvent = {
      id: eventId(event),
      at: event.at,
      kind: event.kind,
      recipientId: recipient?.id ?? null,
      ...(event.reason && { reason: event.reason }),
    }
    email.events.push(added)
    changed.set(email.id, email)
    result.added++

    if (event.kind === 'detected' && (prefs.notifyEveryOpen || (prefs.notifyFirstOpen && firstDetected))) {
      notices.push({
        id: `n-${added.id}`,
        emailId: email.id,
        at: event.at,
        kind: 'detected',
        recipientName: recipient?.name ?? null,
        read: false,
      })
    }
  }

  for (const email of changed.values()) email.events.sort((a, b) => a.at - b.at)
  result.notices = notices.length
  result.created = notices
  await area.set({
    eventsCursor: cursor,
    emails: latest.emails.map((e) => changed.get(e.id) ?? e),
    notices: [...notices.reverse(), ...latest.notices],
  })
  return result
}
