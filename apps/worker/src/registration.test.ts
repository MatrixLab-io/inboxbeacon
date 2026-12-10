import { describe, expect, it } from 'vitest'
import { handle } from './app'
import { memoryStore } from './memory-store'
import { hashToken } from './token'

const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const NOW = 1_800_000_000_000
const HOUR = 3_600_000
const DAY = 24 * HOUR

function client(db = memoryStore()) {
  const call = async (method: string, path: string, init: { body?: unknown; raw?: string; auth?: string; at?: number } = {}) => {
    const pending: Promise<unknown>[] = []
    const headers: Record<string, string> = { 'user-agent': BROWSER }
    if (init.auth) headers.authorization = `Bearer ${init.auth}`
    const body = init.raw ?? (init.body === undefined ? undefined : JSON.stringify(init.body))
    const res = await handle(new Request(`https://t.example${path}`, { method, headers, body }), db.store, {
      now: init.at ?? NOW,
      defer: (p) => void pending.push(p),
    })
    await Promise.all(pending)
    return res
  }
  const install = async () => (await (await call('POST', '/v1/installations')).json()) as { id: string; credential: string }
  return { ...db, call, install }
}

describe('POST /v1/installations', () => {
  it('returns a credential once and stores only its hash', async () => {
    const c = client()
    const res = await c.call('POST', '/v1/installations')
    const body = (await res.json()) as { id: string; credential: string }

    expect(res.status).toBe(201)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(body.credential).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect([...c.installations.keys()]).toEqual([await hashToken(body.credential)])
    expect(JSON.stringify([...c.installations])).not.toContain(body.credential)
  })

  it('gives every installation a different credential', async () => {
    const c = client()
    expect((await c.install()).credential).not.toBe((await c.install()).credential)
  })

  it('rejects other methods', async () => {
    expect((await client().call('GET', '/v1/installations')).status).toBe(405)
  })
})

describe('POST /v1/tokens', () => {
  const hashes = (n: number) => Promise.all(Array.from({ length: n }, (_, i) => hashToken(`token-number-${i}-padding-xx`)))

  it('requires a valid credential', async () => {
    const c = client()
    const body = { tokenHashes: await hashes(1), expiresInDays: 90 }
    expect((await c.call('POST', '/v1/tokens', { body })).status).toBe(401)
    expect((await c.call('POST', '/v1/tokens', { body, auth: 'not-a-real-credential-0000000000' })).status).toBe(401)
    expect(c.tokens.size).toBe(0)
  })

  it('registers hashes for the installation with the chosen expiry', async () => {
    const c = client()
    const { id, credential } = await c.install()
    const tokenHashes = await hashes(3)
    const res = await c.call('POST', '/v1/tokens', { auth: credential, body: { tokenHashes, expiresInDays: 30 } })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ registered: 3, expiresAt: NOW + 30 * DAY })
    expect([...c.tokens.keys()]).toEqual(tokenHashes)
    expect([...c.tokens.values()].every((t) => t.installationId === id && t.revokedAt === null)).toBe(true)
  })

  it('ignores hashes that are already registered, including by someone else', async () => {
    const c = client()
    const first = await c.install()
    const second = await c.install()
    const tokenHashes = await hashes(2)
    await c.call('POST', '/v1/tokens', { auth: first.credential, body: { tokenHashes, expiresInDays: 90 } })

    const again = await c.call('POST', '/v1/tokens', { auth: second.credential, body: { tokenHashes, expiresInDays: 180 } })
    expect(await again.json()).toMatchObject({ registered: 0 })
    expect([...c.tokens.values()].every((t) => t.installationId === first.id && t.expiresAt === NOW + 90 * DAY)).toBe(true)
  })

  it('rejects bad input without storing anything', async () => {
    const c = client()
    const { credential: auth } = await c.install()
    const [good] = await hashes(1)
    const bad: unknown[] = [
      { tokenHashes: [], expiresInDays: 90 },
      { tokenHashes: 'nope', expiresInDays: 90 },
      { tokenHashes: ['a raw token, not a hash'], expiresInDays: 90 },
      { tokenHashes: [good.toUpperCase()], expiresInDays: 90 },
      { tokenHashes: [good], expiresInDays: 365 },
      { tokenHashes: [good] },
      { tokenHashes: await hashes(101), expiresInDays: 90 },
      [],
      null,
    ]
    for (const body of bad) expect((await c.call('POST', '/v1/tokens', { auth, body })).status).toBe(400)
    expect((await c.call('POST', '/v1/tokens', { auth, raw: '{not json' })).status).toBe(400)
    expect((await c.call('POST', '/v1/tokens', { auth, raw: JSON.stringify({ pad: 'x'.repeat(17_000) }) })).status).toBe(400)
    expect(c.tokens.size).toBe(0)
  })
})

describe('register, then open', () => {
  it('records an event only for a registered token and only by its hash', async () => {
    const c = client()
    const { credential } = await c.install()
    const token = 'q7Jm2xYbT4n9KcR1vWz8Ae'
    const tokenHash = await hashToken(token)

    await c.call('GET', `/o/${token}.gif`, { at: NOW + HOUR })
    expect(c.events).toHaveLength(0)

    await c.call('POST', '/v1/tokens', { auth: credential, body: { tokenHashes: [tokenHash], expiresInDays: 30 } })
    const res = await c.call('GET', `/o/${token}.gif`, { at: NOW + HOUR })

    expect(res.headers.get('content-type')).toBe('image/gif')
    expect(c.events).toEqual([{ tokenHash, at: NOW + HOUR, kind: 'detected', reason: null }])
    expect(JSON.stringify([...c.tokens, ...c.events])).not.toContain(token)
  })

  it('stops recording once the chosen expiry has passed', async () => {
    const c = client()
    const { credential } = await c.install()
    const token = 'q7Jm2xYbT4n9KcR1vWz8Ae'
    await c.call('POST', '/v1/tokens', { auth: credential, body: { tokenHashes: [await hashToken(token)], expiresInDays: 30 } })
    await c.call('GET', `/o/${token}.gif`, { at: NOW + 31 * DAY })
    expect(c.events).toHaveLength(0)
  })
})
