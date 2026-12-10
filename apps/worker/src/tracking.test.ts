import { describe, expect, it } from 'vitest'
import { classify, type AutomatedReason, type EventKind } from './classify'
import worker, { pixelResponse, type Env } from './index'
import type { Store, TokenRecord } from './store'
import { hashToken, isToken } from './token'
import { DEFAULT_CONFIG, recordOpen } from './tracking'

const TOKEN = 'q7Jm2xYbT4n9KcR1vWz8Ae'
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const SENT = 1_000_000
const HOUR = 3_600_000

interface Recorded {
  tokenHash: string
  at: number
  kind: EventKind
  reason: AutomatedReason | null
}

async function memoryStore(token: Partial<TokenRecord> | null = {}) {
  const hash = await hashToken(TOKEN)
  const record: TokenRecord | null = token && { createdAt: SENT, expiresAt: SENT + 90 * 24 * HOUR, revokedAt: null, ...token }
  const events: Recorded[] = []
  const store: Store = {
    findToken: async (h) => (h === hash ? record : null),
    lastEventAt: async (h) => events.filter((e) => e.tokenHash === h).reduce<number | null>((m, e) => Math.max(m ?? 0, e.at), null),
    addEvent: async (tokenHash, at, kind, reason) => void events.push({ tokenHash, at, kind, reason }),
  }
  return { store, events, hash }
}

const open = (now: number, userAgent: string | null = BROWSER, token = TOKEN) => ({ token, userAgent, now })

describe('token', () => {
  it('accepts only URL-safe tokens of a sensible length', () => {
    expect(isToken(TOKEN)).toBe(true)
    expect(isToken('short')).toBe(false)
    expect(isToken('has spaces and symbols!!!!!')).toBe(false)
    expect(isToken('a'.repeat(65))).toBe(false)
  })

  it('hashes to 64 hex characters and never to the token itself', async () => {
    const hash = await hashToken(TOKEN)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hash).not.toContain(TOKEN)
  })
})

describe('classify', () => {
  const at = (userAgent: string | null, msSinceRegistered = HOUR) => classify({ userAgent, msSinceRegistered, soonAfterSendMs: 10_000 })

  it('treats an ordinary mail client request as a detected open', () => {
    expect(at(BROWSER)).toEqual({ kind: 'detected', reason: null })
  })

  it('does not flag image proxies that fetch when a person opens the email', () => {
    expect(at('Mozilla/5.0 (Windows NT 5.1; rv:11.0) Gecko Firefox/11.0 (via ggpht.com GoogleImageProxy)').kind).toBe('detected')
  })

  it('flags scanners, scripted clients and a missing user agent', () => {
    for (const agent of ['Barracuda Sentinel (EE)', 'curl/8.7.1', 'python-requests/2.32', 'SomeLinkBot/1.0 (bot)', '', null]) {
      expect(at(agent)).toEqual({ kind: 'automated', reason: 'automated_user_agent' })
    }
  })

  it('flags a request that arrives seconds after sending', () => {
    expect(at(BROWSER, 4_000)).toEqual({ kind: 'automated', reason: 'soon_after_send' })
  })
})

describe('recordOpen', () => {
  it('records a detected open against the token hash only', async () => {
    const { store, events, hash } = await memoryStore()
    expect(await recordOpen(store, open(SENT + HOUR))).toBe('recorded')
    expect(events).toEqual([{ tokenHash: hash, at: SENT + HOUR, kind: 'detected', reason: null }])
    expect(JSON.stringify(events)).not.toContain(TOKEN)
  })

  it('records a possible automated open with its reason', async () => {
    const { store, events } = await memoryStore()
    await recordOpen(store, open(SENT + 3_000))
    expect(events[0]).toMatchObject({ kind: 'automated', reason: 'soon_after_send' })
  })

  it('records nothing for malformed, unknown, revoked or expired tokens', async () => {
    const known = await memoryStore()
    expect(await recordOpen(known.store, open(SENT + HOUR, BROWSER, 'nope'))).toBe('invalid')
    expect(await recordOpen(known.store, open(SENT + HOUR, BROWSER, 'Zz' + TOKEN.slice(2)))).toBe('unknown')
    expect(known.events).toHaveLength(0)

    const revoked = await memoryStore({ revokedAt: SENT + 5 })
    expect(await recordOpen(revoked.store, open(SENT + HOUR))).toBe('revoked')
    expect(revoked.events).toHaveLength(0)

    const expired = await memoryStore({ expiresAt: SENT + HOUR })
    expect(await recordOpen(expired.store, open(SENT + HOUR))).toBe('expired')
    expect(expired.events).toHaveLength(0)
  })

  it('counts repeat requests inside the window once', async () => {
    const { store, events } = await memoryStore()
    const first = SENT + HOUR
    expect(await recordOpen(store, open(first))).toBe('recorded')
    expect(await recordOpen(store, open(first + 4_000))).toBe('duplicate')
    expect(await recordOpen(store, open(first + DEFAULT_CONFIG.dedupeMs))).toBe('recorded')
    expect(events).toHaveLength(2)
  })
})

describe('worker', () => {
  // A database that fails on use: the response must not depend on it.
  const env = {
    DB: {
      prepare: () => {
        throw new Error('no database in this test')
      },
    },
  } as unknown as Env
  const run = async (path: string, method = 'GET') => {
    const pending: Promise<unknown>[] = []
    const ctx = {
      waitUntil: (p: Promise<unknown>) => void pending.push(p),
      passThroughOnException: () => {},
    } as unknown as ExecutionContext
    const response = await worker.fetch(new Request(`https://t.example${path}`, { method }), env, ctx)
    await Promise.all(pending)
    return response
  }

  it('serves a 1x1 GIF that is never cached', async () => {
    const res = pixelResponse()
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect(res.headers.get('content-type')).toBe('image/gif')
    expect(res.headers.get('cache-control')).toContain('no-store')
    expect(new TextDecoder().decode(bytes.slice(0, 6))).toBe('GIF89a')
    expect([bytes[6], bytes[8]]).toEqual([1, 1])
  })

  it('answers identically for any token, even when recording fails', async () => {
    const a = await run(`/o/${TOKEN}.gif`)
    const b = await run('/o/not-a-real-token.gif')
    expect([a.status, b.status]).toEqual([200, 200])
    expect(new Uint8Array(await a.arrayBuffer())).toEqual(new Uint8Array(await b.arrayBuffer()))
    expect([...a.headers]).toEqual([...b.headers])
  })

  it('returns 404 for anything else', async () => {
    expect((await run('/')).status).toBe(404)
    expect((await run(`/o/${TOKEN}.png`)).status).toBe(404)
    expect((await run(`/o/${TOKEN}.gif`, 'POST')).status).toBe(404)
  })
})
