import { describe, expect, it } from 'vitest'
import type { TrackedEmail } from '@inboxbeacon/ui'
import type { Client, ServerEvent } from './api'
import { DEFAULT_STATE, loadState, memoryArea } from './storage'
import { syncEvents } from './sync'

const T0 = 1_800_000_000_000
const email = (id: string, tokenId: string, recipients = 1): TrackedEmail => ({
  id,
  subject: `Subject ${id}`,
  from: { name: 'Sam', email: 'sam@example.com' },
  recipients: Array.from({ length: recipients }, (_, i) => ({
    id: `${id}-r${i}`,
    name: `Person ${i}`,
    email: `p${i}@example.com`,
    role: 'to' as const,
  })),
  sentAt: T0,
  sendMode: recipients === 1 ? 'individual' : 'shared',
  events: [],
  revoked: false,
  tokenId,
})
const ev = (id: number, tokenHash: string, kind: ServerEvent['kind'] = 'detected', reason: string | null = null): ServerEvent => ({
  id,
  tokenHash,
  at: T0 + id * 60_000,
  kind,
  reason,
})

/** A server holding a fixed list of events, paged like the worker. */
function server(events: ServerEvent[], { fail = false } = {}) {
  const calls: [string, number, number][] = []
  const client = {
    events: async (credential: string, after = 0, limit = 100) => {
      calls.push([credential, after, limit])
      if (fail) throw new Error('offline')
      const page = events.filter((e) => e.id > after).slice(0, limit)
      return { events: page, next: page.at(-1)?.id ?? after, more: events.filter((e) => e.id > after).length > limit }
    },
  } as unknown as Client
  return { calls, clientFor: () => client }
}

const setup = (emails: TrackedEmail[], extra: Record<string, unknown> = {}) =>
  memoryArea({ ...DEFAULT_STATE, installation: { id: 'i', credential: 'cred' }, emails, ...extra })

describe('syncEvents', () => {
  it('does nothing before the first tracked email', async () => {
    const s = server([ev(1, 'h1')])
    expect(await syncEvents(memoryArea(), s.clientFor)).toEqual({ fetched: 0, added: 0, notices: 0, created: [] })
    expect(s.calls).toEqual([])
  })

  it('adds events to the matching email, attributed when there is one recipient', async () => {
    const area = setup([email('a', 'h1'), email('b', 'h2', 2)])
    await syncEvents(area, server([ev(1, 'h1'), ev(2, 'h2'), ev(3, 'h1', 'automated', 'soon_after_send')]).clientFor)
    const { emails } = await loadState(area)
    expect(emails[0].events).toEqual([
      { id: 'srv-1', at: T0 + 60_000, kind: 'detected', recipientId: 'a-r0' },
      { id: 'srv-3', at: T0 + 180_000, kind: 'automated', recipientId: 'a-r0', reason: 'soon_after_send' },
    ])
    expect(emails[1].events).toEqual([{ id: 'srv-2', at: T0 + 120_000, kind: 'detected', recipientId: null }])
  })

  it('continues from the cursor and never adds an event twice', async () => {
    const area = setup([email('a', 'h1')])
    const s = server([ev(1, 'h1'), ev(2, 'h1')])
    await syncEvents(area, s.clientFor)
    expect(await syncEvents(area, s.clientFor)).toMatchObject({ fetched: 0, added: 0 })
    expect(s.calls.map((c) => c[1])).toEqual([0, 2])
    expect((await loadState(area)).emails[0].events).toHaveLength(2)

    // Even if the cursor were lost, events already stored are not duplicated.
    await area.set({ eventsCursor: 0 })
    await syncEvents(area, s.clientFor)
    expect((await loadState(area)).emails[0].events).toHaveLength(2)
  })

  it('reads every page', async () => {
    const area = setup([email('a', 'h1')])
    const many = Array.from({ length: 250 }, (_, i) => ev(i + 1, 'h1'))
    expect(await syncEvents(area, server(many).clientFor)).toMatchObject({ fetched: 250, added: 250 })
    expect((await loadState(area)).eventsCursor).toBe(250)
  })

  it('skips events for emails no longer in history but moves past them', async () => {
    const area = setup([email('a', 'h1')])
    expect(await syncEvents(area, server([ev(1, 'deleted'), ev(2, 'h1')]).clientFor)).toMatchObject({ fetched: 2, added: 1 })
    expect((await loadState(area)).eventsCursor).toBe(2)
  })

  it('notifies on the first detected open only, by default', async () => {
    const area = setup([email('a', 'h1')])
    await syncEvents(area, server([ev(1, 'h1', 'automated'), ev(2, 'h1'), ev(3, 'h1')]).clientFor)
    const { notices } = await loadState(area)
    expect(notices).toEqual([{ id: 'n-srv-2', emailId: 'a', at: T0 + 120_000, kind: 'detected', recipientName: 'Person 0', read: false }])
  })

  it('notifies on every detected open when asked, newest first, never for automated ones', async () => {
    const area = setup([email('a', 'h1'), email('b', 'h2', 2)], { preferences: { ...DEFAULT_STATE.preferences, notifyEveryOpen: true } })
    await syncEvents(area, server([ev(1, 'h1'), ev(2, 'h2'), ev(3, 'h1', 'automated'), ev(4, 'h1')]).clientFor)
    expect((await loadState(area)).notices.map((n) => [n.id, n.recipientName])).toEqual([
      ['n-srv-4', 'Person 0'],
      ['n-srv-2', null],
      ['n-srv-1', 'Person 0'],
    ])
  })

  it('does not notify when both open preferences are off', async () => {
    const area = setup([email('a', 'h1')], { preferences: { ...DEFAULT_STATE.preferences, notifyFirstOpen: false } })
    expect(await syncEvents(area, server([ev(1, 'h1')]).clientFor)).toMatchObject({ added: 1, notices: 0 })
  })

  it('changes nothing when the server cannot be reached', async () => {
    const area = setup([email('a', 'h1')], { eventsCursor: 7 })
    await expect(syncEvents(area, server([], { fail: true }).clientFor)).rejects.toThrow('offline')
    const state = await loadState(area)
    expect(state.eventsCursor).toBe(7)
    expect(state.emails[0].events).toEqual([])
  })
})
