import { describe, expect, it } from 'vitest'
import { handle } from './app'
import type { EventsPage } from './events'
import { memoryStore } from './memory-store'
import { hashToken } from './token'

const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const NOW = 1_800_000_000_000
const HOUR = 3_600_000

async function setup() {
  const db = memoryStore()
  const call = async (method: string, path: string, init: { body?: unknown; auth?: string; at?: number } = {}) => {
    const pending: Promise<unknown>[] = []
    const headers: Record<string, string> = { 'user-agent': BROWSER }
    if (init.auth) headers.authorization = `Bearer ${init.auth}`
    const res = await handle(
      new Request(`https://t.example${path}`, { method, headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) }),
      db.store,
      { now: init.at ?? NOW, defer: (p) => void pending.push(p) },
    )
    await Promise.all(pending)
    return res
  }
  /** Creates an installation with one registered token. */
  const installation = async (token: string) => {
    const { credential } = (await (await call('POST', '/v1/installations')).json()) as { credential: string }
    const tokenHash = await hashToken(token)
    await call('POST', '/v1/tokens', { auth: credential, body: { tokenHashes: [tokenHash], expiresInDays: 90 } })
    return { credential, token, tokenHash }
  }
  const open = (token: string, hoursLater: number) => call('GET', `/o/${token}.gif`, { at: NOW + hoursLater * HOUR })
  const events = async (auth: string, query = '') => (await (await call('GET', `/v1/events${query}`, { auth })).json()) as EventsPage
  return { ...db, call, installation, open, events }
}

describe('GET /v1/events', () => {
  it('requires a valid credential', async () => {
    const t = await setup()
    expect((await t.call('GET', '/v1/events')).status).toBe(401)
    expect((await t.call('GET', '/v1/events', { auth: 'not-a-real-credential-0000000000' })).status).toBe(401)
    expect((await t.call('POST', '/v1/events')).status).toBe(405)
  })

  it('returns recorded events oldest first, by token hash', async () => {
    const t = await setup()
    const a = await t.installation('aaaaaaaaaaaaaaaaaaaaaaaa')
    await t.open(a.token, 1)
    await t.open(a.token, 2)

    const page = await t.events(a.credential)
    expect(page.events).toEqual([
      { id: 1, tokenHash: a.tokenHash, at: NOW + HOUR, kind: 'detected', reason: null },
      { id: 2, tokenHash: a.tokenHash, at: NOW + 2 * HOUR, kind: 'detected', reason: null },
    ])
    expect(page).toMatchObject({ next: 2, more: false })
    expect(JSON.stringify(page)).not.toContain(a.token)
  })

  it('never returns another installation’s events', async () => {
    const t = await setup()
    const a = await t.installation('aaaaaaaaaaaaaaaaaaaaaaaa')
    const b = await t.installation('bbbbbbbbbbbbbbbbbbbbbbbb')
    await t.open(a.token, 1)
    await t.open(b.token, 2)
    await t.open(a.token, 3)

    expect((await t.events(a.credential)).events.map((e) => e.id)).toEqual([1, 3])
    expect((await t.events(b.credential)).events.map((e) => e.tokenHash)).toEqual([b.tokenHash])
  })

  it('pages with after and limit so a client can poll for new events only', async () => {
    const t = await setup()
    const a = await t.installation('aaaaaaaaaaaaaaaaaaaaaaaa')
    for (let h = 1; h <= 5; h++) await t.open(a.token, h)

    const first = await t.events(a.credential, '?limit=2')
    expect(first.events.map((e) => e.id)).toEqual([1, 2])
    expect(first).toMatchObject({ next: 2, more: true })

    const rest = await t.events(a.credential, `?after=${first.next}&limit=10`)
    expect(rest.events.map((e) => e.id)).toEqual([3, 4, 5])
    expect(rest).toMatchObject({ next: 5, more: false })

    const nothingNew = await t.events(a.credential, `?after=${rest.next}`)
    expect(nothingNew).toEqual({ events: [], next: 5, more: false })
  })

  it('rejects malformed paging values', async () => {
    const t = await setup()
    const a = await t.installation('aaaaaaaaaaaaaaaaaaaaaaaa')
    for (const query of ['?limit=0', '?limit=501', '?limit=abc', '?after=-1', '?after=1.5', '?after=']) {
      expect((await t.call('GET', `/v1/events${query}`, { auth: a.credential })).status).toBe(400)
    }
  })
})
