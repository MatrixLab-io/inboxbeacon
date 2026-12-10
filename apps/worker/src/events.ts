import type { EventRecord, Store } from './store'

export const DEFAULT_EVENTS_PER_PAGE = 100
export const MAX_EVENTS_PER_PAGE = 500

export interface Page {
  after: number
  limit: number
}

const wholeNumber = (value: string | null): number | null => (value !== null && /^\d{1,15}$/.test(value) ? Number(value) : null)

/** Reads `after` and `limit` from the query string. Returns null when either is malformed. */
export function parsePage(params: URLSearchParams): Page | null {
  const after = params.has('after') ? wholeNumber(params.get('after')) : 0
  const limit = params.has('limit') ? wholeNumber(params.get('limit')) : DEFAULT_EVENTS_PER_PAGE
  if (after === null || limit === null || limit < 1 || limit > MAX_EVENTS_PER_PAGE) return null
  return { after, limit }
}

export interface EventsPage {
  events: EventRecord[]
  /** Pass as `after` to get the next events. Unchanged when there was nothing new. */
  next: number
  /** True when more events are waiting beyond this page. */
  more: boolean
}

export async function readEvents(store: Store, installationId: string, page: Page): Promise<EventsPage> {
  // One extra row tells us whether another page exists without a second query.
  const rows = await store.listEvents(installationId, page.after, page.limit + 1)
  const events = rows.slice(0, page.limit)
  return { events, next: events.length ? events[events.length - 1].id : page.after, more: rows.length > page.limit }
}
