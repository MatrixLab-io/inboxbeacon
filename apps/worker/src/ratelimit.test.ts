import { describe, expect, it } from 'vitest'
import { handle, type RateBucket } from './app'
import { limiter } from './index'
import { memoryStore } from './memory-store'
import { hashToken } from './token'

const NOW = 1_800_000_000_000

/** A limiter that allows `max` calls per key in each bucket and records the keys it saw. */
function counting(max: Record<RateBucket, number>) {
  const seen: [RateBucket, string][] = []
  const allow = async (bucket: RateBucket, key: string) => {
    seen.push([bucket, key])
    return seen.filter(([b, k]) => b === bucket && k === key).length <= max[bucket]
  }
  return { allow, seen }
}

function client(allow: (bucket: RateBucket, key: string) => Promise<boolean>) {
  const db = memoryStore()
  const call = async (method: string, path: string, init: { body?: unknown; auth?: string; from?: string | null } = {}) => {
    const pending: Promise<unknown>[] = []
    const headers: Record<string, string> = { 'user-agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15' }
    if (init.auth) headers.authorization = `Bearer ${init.auth}`
    const res = await handle(
      new Request(`https://t.example${path}`, { method, headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) }),
      db.store,
      { now: NOW, defer: (p) => void pending.push(p), allow, clientAddress: init.from === undefined ? '203.0.113.7' : init.from },
    )
    await Promise.all(pending)
    return res
  }
  return { ...db, call }
}

describe('rate limiting', () => {
  it('limits installation creation per client address and says when to retry', async () => {
    const { allow, seen } = counting({ install: 2, api: 99 })
    const c = client(allow)

    expect((await c.call('POST', '/v1/installations')).status).toBe(201)
    expect((await c.call('POST', '/v1/installations')).status).toBe(201)
    const limited = await c.call('POST', '/v1/installations')
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBe('60')
    expect(c.installations.size).toBe(2)

    // Another address has its own allowance.
    expect((await c.call('POST', '/v1/installations', { from: '198.51.100.9' })).status).toBe(201)

    // The address is only ever used hashed.
    expect(seen.every(([, key]) => /^[0-9a-f]{64}$/.test(key))).toBe(true)
    expect(JSON.stringify(seen)).not.toContain('203.0.113.7')
  })

  it('still limits when the client address is unknown', async () => {
    const c = client(counting({ install: 1, api: 99 }).allow)
    expect((await c.call('POST', '/v1/installations', { from: null })).status).toBe(201)
    expect((await c.call('POST', '/v1/installations', { from: null })).status).toBe(429)
  })

  it('limits authenticated calls per installation, not across installations', async () => {
    const c = client(counting({ install: 99, api: 2 }).allow)
    const make = async () => ((await (await c.call('POST', '/v1/installations')).json()) as { credential: string }).credential
    const a = await make()
    const b = await make()

    expect((await c.call('GET', '/v1/events', { auth: a })).status).toBe(200)
    expect((await c.call('GET', '/v1/events', { auth: a })).status).toBe(200)
    expect((await c.call('GET', '/v1/events', { auth: a })).status).toBe(429)
    expect((await c.call('POST', '/v1/tokens/revoke', { auth: a, body: { all: true } })).status).toBe(429)
    expect((await c.call('GET', '/v1/events', { auth: b })).status).toBe(200)
  })

  it('does not spend an installation’s allowance on requests with a bad credential', async () => {
    const { allow, seen } = counting({ install: 99, api: 1 })
    const c = client(allow)
    expect((await c.call('GET', '/v1/events', { auth: 'not-a-real-credential-0000000000' })).status).toBe(401)
    expect(seen).toEqual([])
  })

  it('never limits the tracking image', async () => {
    const c = client(async () => false)
    const { credential } = (await (await client(async () => true).call('POST', '/v1/installations')).json()) as { credential: string }
    expect(credential).toBeTruthy()

    const token = 'q7Jm2xYbT4n9KcR1vWz8Ae'
    c.tokens.set(await hashToken(token), { installationId: 'i1', createdAt: NOW - 3_600_000, expiresAt: NOW + 3_600_000, revokedAt: null })
    for (let i = 0; i < 3; i++) {
      const res = await c.call('GET', `/o/${token}.gif`)
      expect([res.status, res.headers.get('content-type')]).toEqual([200, 'image/gif'])
    }
    expect(c.events).toHaveLength(1)
  })
})

describe('limiter bindings', () => {
  const binding = (success: boolean, keys: string[] = []) => ({ limit: async ({ key }: { key: string }) => (keys.push(key), { success }) })

  it('allows everything when no binding is configured', async () => {
    expect(await limiter({})('install', 'k')).toBe(true)
    expect(await limiter({})('api', 'k')).toBe(true)
  })

  it('uses the binding for its own bucket only', async () => {
    const install: string[] = []
    const api: string[] = []
    const allow = limiter({ INSTALL_LIMITER: binding(false, install), API_LIMITER: binding(true, api) })
    expect(await allow('install', 'a')).toBe(false)
    expect(await allow('api', 'b')).toBe(true)
    expect([install, api]).toEqual([['a'], ['b']])
  })

  it('allows the request when the limiter itself fails', async () => {
    const broken = { limit: async () => Promise.reject(new Error('limiter down')) }
    expect(await limiter({ API_LIMITER: broken })('api', 'k')).toBe(true)
  })
})
