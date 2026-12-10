import { describe, expect, it } from 'vitest'
import { statusOf } from '@inboxbeacon/ui'
import { newToken, sha256Hex, type Client } from './api'
import { EMAIL_SENT, type EmailSentMessage } from './messages'
import { loadState, memoryArea } from './storage'
import { isEmailSent, recordSentEmail } from './tracking'

const message = (over: Partial<EmailSentMessage> = {}): EmailSentMessage => ({
  type: EMAIL_SENT,
  token: newToken(),
  sentAt: 1_800_000_000_000,
  subject: 'Invoice #1042',
  from: { name: 'Sam Carter', email: 'sam@carter.example' },
  recipients: [{ name: 'Priya Nair', email: 'priya@example.com', role: 'to' }],
  ...over,
})

function fakeServer({ fail = false } = {}) {
  const calls: string[] = []
  const registered: string[][] = []
  const urls: string[] = []
  const client = {
    createInstallation: async () => {
      calls.push('install')
      if (fail) throw new Error('offline')
      return { id: 'inst', credential: 'cred' }
    },
    registerTokens: async (credential: string, tokens: string[]) => {
      calls.push(`register:${credential}`)
      registered.push(tokens)
      return { registered: tokens.length, expiresAt: 0 }
    },
  } as unknown as Client
  return { calls, registered, urls, clientFor: (url: string) => (urls.push(url), client) }
}

describe('isEmailSent', () => {
  it('accepts a well formed message, with or without a token', () => {
    expect(isEmailSent(message())).toBe(true)
    expect(isEmailSent(message({ token: null, unavailableReason: 'x' }))).toBe(true)
  })

  it('rejects malformed messages', () => {
    const bad = [
      null,
      'x',
      {},
      message({ token: 'has spaces and/slashes' }),
      { ...message(), from: null },
      { ...message(), recipients: [{ name: 'a', email: 'a@b.c', role: 'owner' }] },
      { ...message(), sentAt: 'now' },
    ]
    for (const value of bad) expect(isEmailSent(value)).toBe(false)
  })
})

describe('recordSentEmail', () => {
  it('creates an installation once, registers the token and saves the email locally', async () => {
    const area = memoryArea()
    const server = fakeServer()
    const first = message()
    const email = await recordSentEmail(area, server.clientFor, first)
    await recordSentEmail(area, server.clientFor, message({ subject: 'Second' }))

    expect(server.calls).toEqual(['install', 'register:cred', 'register:cred'])
    expect(server.registered[0]).toEqual([first.token])
    expect(email).toMatchObject({
      subject: 'Invoice #1042',
      sendMode: 'individual',
      events: [],
      revoked: false,
      tokenId: await sha256Hex(first.token!),
    })
    expect(email.unavailableReason).toBeUndefined()
    expect(statusOf(email)).toBe('none')

    const state = await loadState(area)
    expect(state.installation).toEqual({ id: 'inst', credential: 'cred' })
    expect(state.emails.map((e) => e.subject)).toEqual(['Second', 'Invoice #1042'])
  })

  it('never stores the raw token', async () => {
    const area = memoryArea()
    const sent = message()
    await recordSentEmail(area, fakeServer().clientFor, sent)
    expect(JSON.stringify(await loadState(area))).not.toContain(sent.token)
  })

  it('uses the configured tracking server', async () => {
    const server = fakeServer()
    await recordSentEmail(memoryArea({ serverUrl: 'https://own.example' }), server.clientFor, message())
    expect(server.urls).toEqual(['https://own.example'])
  })

  it('marks the email shared when it has several recipients', async () => {
    const recipients = [
      { name: 'A', email: 'a@example.com', role: 'to' as const },
      { name: 'B', email: 'b@example.com', role: 'cc' as const },
    ]
    const email = await recordSentEmail(memoryArea(), fakeServer().clientFor, message({ recipients }))
    expect(email.sendMode).toBe('shared')
    expect(new Set(email.recipients.map((r) => r.id)).size).toBe(2)
  })

  it('saves the email as unavailable when the server cannot be reached', async () => {
    const area = memoryArea()
    const email = await recordSentEmail(area, fakeServer({ fail: true }).clientFor, message())
    expect(statusOf(email)).toBe('unavailable')
    expect(email.unavailableReason).toMatch(/could not be reached/)
    expect((await loadState(area)).installation).toBeNull()
  })

  it('saves a message without an image as unavailable and does not contact the server', async () => {
    const server = fakeServer()
    const email = await recordSentEmail(
      memoryArea(),
      server.clientFor,
      message({ token: null, unavailableReason: 'Not rich text.', subject: '' }),
    )
    expect(server.calls).toEqual([])
    expect(email).toMatchObject({ unavailableReason: 'Not rich text.', tokenId: '', subject: '(no subject)' })
  })
})
