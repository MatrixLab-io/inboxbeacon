import { describe, expect, it } from 'vitest'
import type { Notice, TrackedEmail } from '@inboxbeacon/ui'
import {
  createClient,
  DEFAULT_SERVER_URL,
  HOSTED_SERVER_OLD_URL,
  HOSTED_SERVER_URL,
  newToken,
  normalizeServerUrl,
  pixelUrl,
  serverAddresses,
  ServerError,
  sha256Hex,
} from './api'
import { SELF_OPEN_RULE_IDS, selfOpenRules } from './self-opens'
import { DEFAULT_STATE, loadState, memoryArea, savePreferences } from './storage'
import { recentActivity, todaySummary } from './summary'
import { isZohoMailUrl, ZOHO_MAIL_HOSTS, ZOHO_MAIL_URL } from './zoho'
import manifest from '../public/manifest.json'

describe('tokens', () => {
  it('makes URL-safe tokens the server accepts, different every time', () => {
    const a = newToken()
    expect(a).toMatch(/^[A-Za-z0-9_-]{24}$/)
    expect(newToken()).not.toBe(a)
  })

  it('hashes to 64 lowercase hex characters', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('builds the tracking image address', () => {
    expect(pixelUrl('https://t.example', 'tok')).toBe('https://t.example/o/tok.gif')
  })
})

describe('normalizeServerUrl', () => {
  it('keeps only the origin of an https address', () => {
    expect(normalizeServerUrl(' https://t.example/some/path?x=1 ')).toBe('https://t.example')
  })

  it('allows http only for local development', () => {
    expect(normalizeServerUrl('http://localhost:8787')).toBe('http://localhost:8787')
    expect(normalizeServerUrl('http://t.example')).toBeNull()
  })

  it('rejects anything that is not a web address', () => {
    for (const bad of ['', 'not a url', 'ftp://t.example', 'javascript:alert(1)']) expect(normalizeServerUrl(bad)).toBeNull()
  })
})

describe('client errors', () => {
  const reply =
    (status: number, body: unknown, headers: Record<string, string> = {}) =>
    async () =>
      new Response(JSON.stringify(body), { status, headers })

  it('raises the server’s message and status', async () => {
    const client = createClient('https://t.example', reply(401, { error: 'Missing or invalid credential.' }))
    await expect(client.events('x')).rejects.toMatchObject({ name: 'ServerError', status: 401, message: 'Missing or invalid credential.' })
  })

  it('carries the retry delay when rate limited', async () => {
    const client = createClient('https://t.example', reply(429, { error: 'Too many requests.' }, { 'retry-after': '60' }))
    const error = await client.createInstallation().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ServerError)
    expect((error as ServerError).retryAfter).toBe(60)
  })

  it('copes with a non-JSON error body', async () => {
    const client = createClient('https://t.example', async () => new Response('<html>bad gateway</html>', { status: 502 }))
    await expect(client.events('x')).rejects.toMatchObject({ status: 502, message: 'The tracking server answered 502.' })
  })
})

describe('storage', () => {
  it('starts empty, with no provider connected and no installation', async () => {
    const state = await loadState(memoryArea())
    expect(state).toEqual(DEFAULT_STATE)
    expect(state.emails).toEqual([])
    expect(state.preferences.providerConnected).toBe(false)
    expect(state.installation).toBeNull()
  })

  it('fills in preferences missing from older stored data', async () => {
    const state = await loadState(memoryArea({ preferences: { trackNewEmails: false } }))
    expect(state.preferences).toEqual({ ...DEFAULT_STATE.preferences, trackNewEmails: false })
  })

  it('saves a preference without touching the rest', async () => {
    const area = memoryArea({ serverUrl: 'https://own.example' })
    await savePreferences(area, { notifyEveryOpen: true })
    const state = await loadState(area)
    expect(state.preferences).toEqual({ ...DEFAULT_STATE.preferences, notifyEveryOpen: true })
    expect(state.serverUrl).toBe('https://own.example')
  })

  it('moves an install that stored the hosted server\u2019s old address to its new one', async () => {
    const credential = { id: 'i', credential: 'c' }
    const state = await loadState(memoryArea({ serverUrl: HOSTED_SERVER_OLD_URL, installation: credential }))
    expect(state.serverUrl).toBe(HOSTED_SERVER_URL)
    expect(state.installation).toEqual(credential)
  })
})

describe('server addresses', () => {
  it('uses the hosted server on its own domain', () => {
    expect(DEFAULT_SERVER_URL).toBe('https://api.inboxbeacon.app')
  })

  it('treats the hosted server\u2019s old address as the same server', () => {
    expect(serverAddresses(HOSTED_SERVER_URL)).toEqual([HOSTED_SERVER_URL, HOSTED_SERVER_OLD_URL])
  })

  it('gives a self-hosted server only its own address', () => {
    expect(serverAddresses('https://own.example')).toEqual(['https://own.example'])
  })
})

describe('popup summary', () => {
  const now = new Date(2026, 11, 10, 15, 0).getTime()
  const today = (h: number) => new Date(2026, 11, 10, h, 0).getTime()
  const yesterday = new Date(2026, 11, 9, 20, 0).getTime()

  const email = (id: string, sentAt: number, events: [number, 'detected' | 'automated'][], unavailableReason?: string): TrackedEmail => ({
    id,
    subject: `Subject ${id}`,
    from: { name: 'Sam', email: 'sam@example.com' },
    recipients: [{ id: 'r', name: 'Priya Nair', email: 'priya@example.com', role: 'to' }],
    sentAt,
    sendMode: 'individual',
    events: events.map(([at, kind], i) => ({ id: `${id}-${i}`, at, kind, recipientId: 'r' })),
    unavailableReason,
    revoked: false,
    tokenId: `ibt_${id}`,
  })
  const notice = (id: string, emailId: string, at: number, read: boolean, recipientName: string | null = 'Priya Nair'): Notice => ({
    id,
    emailId,
    at,
    kind: 'detected',
    recipientName,
    read,
  })

  it('counts today only, and never counts automated requests as detected opens', () => {
    const emails = [
      email('a', today(9), [
        [today(10), 'detected'],
        [today(11), 'automated'],
      ]),
      email('b', yesterday, [
        [yesterday + 1000, 'detected'],
        [today(8), 'detected'],
      ]),
      email('c', today(12), [], 'Sent as plain text'),
    ]
    const notices = [notice('n1', 'a', today(10), false), notice('n2', 'b', today(8), true)]
    expect(todaySummary(emails, notices, now)).toEqual({ tracked: 1, detected: 2, unread: 1 })
  })

  it('lists the newest activity first and handles missing emails and recipients', () => {
    const emails = [email('a', today(9), [])]
    const notices = [
      notice('old', 'a', today(9), true),
      notice('new', 'gone', today(11), false, null),
      notice('mid', 'a', today(10), false),
    ]
    expect(recentActivity(emails, notices, 2)).toEqual([
      { id: 'new', kind: 'detected', who: 'Recipient not attributable', subject: 'Email no longer in history', at: today(11) },
      { id: 'mid', kind: 'detected', who: 'Priya Nair', subject: 'Subject a', at: today(10) },
    ])
  })
})

describe('Zoho Mail detection', () => {
  it('accepts the web app on every data centre', () => {
    for (const host of ZOHO_MAIL_HOSTS) expect(isZohoMailUrl(`https://${host}/zm/#mail/folder/inbox`)).toBe(true)
    expect(isZohoMailUrl(ZOHO_MAIL_URL)).toBe(true)
  })

  it('rejects look-alikes, other Zoho pages and other schemes', () => {
    const bad = [
      undefined,
      '',
      'not a url',
      'http://mail.zoho.com/zm/',
      'https://mail.zoho.com.evil.example/zm/',
      'https://evil.example/zm/?x=mail.zoho.com',
      'https://accounts.zoho.com/zm/',
      'https://mail.zoho.com/other/',
    ]
    for (const url of bad) expect(isZohoMailUrl(url)).toBe(false)
  })

  it('keeps the manifest matches in step with the host list', () => {
    expect(manifest.content_scripts[0].matches).toEqual(ZOHO_MAIL_HOSTS.map((host) => `https://${host}/zm/*`))
  })
})

describe('blocking the sender\u2019s own opens', () => {
  const rules = selfOpenRules(HOSTED_SERVER_URL)

  it('blocks only tracking images, only when requested from Zoho Mail, on both hosted addresses', () => {
    expect(rules.map((rule) => rule.id)).toEqual(SELF_OPEN_RULE_IDS)
    for (const [i, address] of [HOSTED_SERVER_URL, HOSTED_SERVER_OLD_URL].entries()) {
      expect(rules[i].action).toEqual({ type: 'block' })
      expect(rules[i].condition).toEqual({
        urlFilter: `|${address}/o/`,
        resourceTypes: ['image'],
        initiatorDomains: [...ZOHO_MAIL_HOSTS],
      })
    }
  })

  it('follows a different tracking server', () => {
    const own = selfOpenRules('https://own.example')
    expect(own).toHaveLength(1)
    expect(own[0].condition.urlFilter).toBe('|https://own.example/o/')
  })

  it('has the host access the rules need: both hosted addresses and every Zoho Mail host', () => {
    expect(manifest.permissions).toEqual(['storage', 'alarms', 'notifications', 'declarativeNetRequestWithHostAccess'])
    expect(manifest.host_permissions).toEqual([
      `${HOSTED_SERVER_URL}/*`,
      `${HOSTED_SERVER_OLD_URL}/*`,
      ...ZOHO_MAIL_HOSTS.map((host) => `https://${host}/*`),
    ])
  })
})
