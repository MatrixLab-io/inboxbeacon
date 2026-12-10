import { describe, expect, it, vi } from 'vitest'
import type { Notice, TrackedEmail } from '@inboxbeacon/ui'
import type { Client } from '../api'
import { DEFAULT_STATE, loadState, memoryArea } from '../storage'
import { liveSource, mergeList, UNAVAILABLE } from './source'

const email = (id: string, sentAt: number, extra: Partial<TrackedEmail> = {}): TrackedEmail => ({
  id,
  subject: `Subject ${id}`,
  from: { name: `Sender ${id}`, email: `${id}@example.com` },
  recipients: [],
  sentAt,
  sendMode: 'shared',
  events: [],
  revoked: false,
  tokenId: `hash-${id}`,
  ...extra,
})
const notice = (id: string, read = false): Notice => ({ id, emailId: 'a', at: 1, kind: 'detected', recipientName: null, read })

function setup(stored: Record<string, unknown> = {}) {
  const area = memoryArea({ ...DEFAULT_STATE, ...stored })
  const revoke = vi.fn(async () => ({ revoked: 1 }))
  const remove = vi.fn(async () => ({ deleted: 1 }))
  const clientFor = vi.fn(() => ({ revoke, remove }) as unknown as Client)
  const openTab = vi.fn()
  const source = liveSource(area, { clientFor, notifier: { getPermissionLevel: async () => 'granted', create: async () => '' }, openTab })
  return { area, source, revoke, remove, clientFor, openTab }
}

describe('mergeList', () => {
  it('keeps items added since the dashboard loaded and drops the ones it removed', () => {
    const merged = mergeList(
      [email('a', 1), email('b', 2), email('c', 3)],
      [email('a', 1, { revoked: true })],
      new Set(['a', 'b']),
      (stored, next) => ({ ...stored, revoked: next.revoked }),
    )
    expect(merged.map((e) => [e.id, e.revoked])).toEqual([
      ['a', true],
      ['c', false],
    ])
  })
})

describe('liveSource', () => {
  it('loads stored data with the settings the extension really applies', async () => {
    const { source } = setup({
      emails: [email('a', 1), email('b', 2)],
      notices: [notice('n1')],
      preferences: { ...DEFAULT_STATE.preferences, providerConnected: true, trackNewEmails: false },
    })
    const snapshot = await source.load()
    expect(source.kind).toBe('live')
    expect(source.unavailable).toEqual(UNAVAILABLE)
    expect(snapshot.emails).toHaveLength(2)
    expect(snapshot.account?.email).toBe('b@example.com')
    expect(snapshot.settings).toMatchObject({
      providerConnected: true,
      trackByDefault: false,
      individualSend: 'never',
      tokenExpiry: '90',
      notifyAutomated: false,
      browserPermission: 'granted',
    })
  })

  it('has no account before the first tracked email', async () => {
    expect((await setup().source.load()).account).toBeNull()
  })

  it('saves preferences and keeps events the background added meanwhile', async () => {
    const { area, source } = setup({ emails: [email('a', 1)], notices: [notice('n1')] })
    const snapshot = await source.load()
    // The background records an event and a new email after the dashboard loaded.
    const event = { id: 'srv-1', at: 5, kind: 'detected' as const, recipientId: null }
    await area.set({ emails: [email('a', 1, { events: [event] }), email('b', 2)], notices: [notice('n1'), notice('n2')] })

    await source.save({
      emails: [{ ...snapshot.emails[0], revoked: true }],
      notices: [{ ...snapshot.notices[0], read: true }],
      settings: { ...snapshot.settings, trackByDefault: false, notifyEveryOpen: true },
    })

    const state = await loadState(area)
    expect(state.emails.map((e) => [e.id, e.revoked, e.events.length])).toEqual([
      ['a', true, 1],
      ['b', false, 0],
    ])
    expect(state.notices.map((n) => [n.id, n.read])).toEqual([
      ['n1', true],
      ['n2', false],
    ])
    expect(state.preferences).toMatchObject({ trackNewEmails: false, notifyEveryOpen: true })
  })

  it('revokes and deletes token hashes on the tracking server', async () => {
    const { source, revoke, remove, clientFor } = setup({ installation: { id: 'i', credential: 'secret' } })
    const emails = [email('a', 1), email('b', 2, { unavailableReason: 'Not rich text', tokenId: '' })]
    await source.revoke(emails)
    await source.remove(emails)
    expect(clientFor).toHaveBeenCalledWith(DEFAULT_STATE.serverUrl)
    expect(revoke).toHaveBeenCalledWith('secret', ['hash-a'])
    expect(remove).toHaveBeenCalledWith('secret', ['hash-a'])
  })

  it('contacts nothing without an installation', async () => {
    const { source, clientFor } = setup()
    await source.revoke([email('a', 1)])
    expect(clientFor).not.toHaveBeenCalled()
  })

  it('opens Zoho Mail to connect', async () => {
    const { source, openTab } = setup()
    await source.connectProvider()
    expect(openTab).toHaveBeenCalledWith('https://mail.zoho.com/zm/')
  })
})
