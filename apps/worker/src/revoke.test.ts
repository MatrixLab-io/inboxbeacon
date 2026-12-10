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
  /** Creates an installation and registers the given tokens for it. */
  const installation = async (...tokens: string[]) => {
    const { credential } = (await (await call('POST', '/v1/installations')).json()) as { credential: string }
    const hashes = await Promise.all(tokens.map(hashToken))
    await call('POST', '/v1/tokens', { auth: credential, body: { tokenHashes: hashes, expiresInDays: 90 } })
    return { credential, tokens, hashes }
  }
  const open = (token: string, hoursLater: number) => call('GET', `/o/${token}.gif`, { at: NOW + hoursLater * HOUR })
  const post = async (path: string, auth: string, body: unknown, at = NOW) => (await call('POST', path, { auth, body, at })).json()
  const read = async (auth: string) => ((await (await call('GET', '/v1/events', { auth })).json()) as EventsPage).events
  return { ...db, call, installation, open, post, read }
}

const A1 = 'aaaaaaaaaaaaaaaaaaaaaaa1'
const A2 = 'aaaaaaaaaaaaaaaaaaaaaaa2'
const B1 = 'bbbbbbbbbbbbbbbbbbbbbbb1'

describe('POST /v1/tokens/revoke', () => {
  it('stops recording for the revoked token and keeps earlier events', async () => {
    const t = await setup()
    const a = await t.installation(A1, A2)
    await t.open(A1, 1)

    expect(await t.post('/v1/tokens/revoke', a.credential, { tokenHashes: [a.hashes[0]] }, NOW + 2 * HOUR)).toEqual({ revoked: 1 })
    await t.open(A1, 3)
    await t.open(A2, 3)

    expect((await t.read(a.credential)).map((e) => [e.tokenHash, e.at])).toEqual([
      [a.hashes[0], NOW + HOUR],
      [a.hashes[1], NOW + 3 * HOUR],
    ])
    expect(t.tokens.get(a.hashes[0])?.revokedAt).toBe(NOW + 2 * HOUR)
  })

  it('revokes every token of the installation with all, once', async () => {
    const t = await setup()
    const a = await t.installation(A1, A2)
    expect(await t.post('/v1/tokens/revoke', a.credential, { all: true })).toEqual({ revoked: 2 })
    expect(await t.post('/v1/tokens/revoke', a.credential, { all: true })).toEqual({ revoked: 0 })
  })

  it('never touches another installation’s tokens', async () => {
    const t = await setup()
    const a = await t.installation(A1)
    const b = await t.installation(B1)

    expect(await t.post('/v1/tokens/revoke', a.credential, { tokenHashes: b.hashes })).toEqual({ revoked: 0 })
    expect(await t.post('/v1/tokens/revoke', a.credential, { all: true })).toEqual({ revoked: 1 })
    expect(t.tokens.get(b.hashes[0])?.revokedAt).toBeNull()
  })
})

describe('POST /v1/tokens/delete', () => {
  it('removes the tokens and every event recorded for them', async () => {
    const t = await setup()
    const a = await t.installation(A1, A2)
    await t.open(A1, 1)
    await t.open(A2, 2)

    expect(await t.post('/v1/tokens/delete', a.credential, { tokenHashes: [a.hashes[0]] })).toEqual({ deleted: 1 })
    expect((await t.read(a.credential)).map((e) => e.tokenHash)).toEqual([a.hashes[1]])
    expect(t.tokens.has(a.hashes[0])).toBe(false)

    await t.open(A1, 5)
    expect(t.events).toHaveLength(1)
  })

  it('removes everything for the installation with all, and nothing of anyone else', async () => {
    const t = await setup()
    const a = await t.installation(A1, A2)
    const b = await t.installation(B1)
    await t.open(A1, 1)
    await t.open(B1, 1)

    expect(await t.post('/v1/tokens/delete', b.credential, { tokenHashes: a.hashes })).toEqual({ deleted: 0 })
    expect(await t.post('/v1/tokens/delete', a.credential, { all: true })).toEqual({ deleted: 2 })
    expect(await t.read(a.credential)).toEqual([])
    expect([...t.tokens.keys()]).toEqual(b.hashes)
    expect(t.events.map((e) => e.tokenHash)).toEqual(b.hashes)
  })

  it('keeps event ids stable for other installations after a delete', async () => {
    const t = await setup()
    const a = await t.installation(A1)
    const b = await t.installation(B1)
    await t.open(A1, 1)
    await t.open(B1, 1)
    await t.post('/v1/tokens/delete', a.credential, { all: true })
    expect((await t.read(b.credential)).map((e) => e.id)).toEqual([2])
  })
})

describe('revoke and delete input', () => {
  it('requires a credential and POST', async () => {
    const t = await setup()
    for (const path of ['/v1/tokens/revoke', '/v1/tokens/delete']) {
      expect((await t.call('POST', path, { body: { all: true } })).status).toBe(401)
      expect((await t.call('GET', path)).status).toBe(405)
    }
  })

  it('rejects unclear or malformed selections without changing anything', async () => {
    const t = await setup()
    const a = await t.installation(A1)
    const bad: unknown[] = [
      {},
      { all: false },
      { all: 'yes' },
      { all: true, tokenHashes: a.hashes },
      { tokenHashes: [] },
      { tokenHashes: ['x'] },
      [],
      null,
    ]
    for (const path of ['/v1/tokens/revoke', '/v1/tokens/delete']) {
      for (const body of bad) expect((await t.call('POST', path, { auth: a.credential, body })).status).toBe(400)
    }
    expect(t.tokens.get(a.hashes[0])?.revokedAt).toBeNull()
  })
})
