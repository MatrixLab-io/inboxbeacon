import { describe, expect, it } from 'vitest'
// Recording a sent email, run against the worker's real request handler.
// Excluded from this package's type check (tsconfig.json) because the worker
// is typed against Cloudflare's runtime; Vitest still runs it.
import { handle } from '../../worker/src/app'
import { memoryStore } from '../../worker/src/memory-store'
import { createClient, newToken, pixelUrl } from './api'
import { EMAIL_SENT } from './messages'
import { loadState, memoryArea } from './storage'
import { syncEvents } from './sync'
import { recordSentEmail } from './tracking'

const SERVER = 'https://t.example'
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'

describe('sent email against the worker', () => {
  it('brings opens back under the stored token id, and sends nothing about the email', async () => {
    const db = memoryStore()
    let now = 1_800_000_000_000
    const send = async (input: string, init?: RequestInit) => {
      const pending: Promise<unknown>[] = []
      const res = await handle(new Request(input, init), db.store, { now, defer: (p) => void pending.push(p) })
      await Promise.all(pending)
      return res
    }
    const client = createClient(SERVER, send)
    const area = memoryArea({ serverUrl: SERVER })
    const token = newToken()

    const email = await recordSentEmail(area, () => client, {
      type: EMAIL_SENT,
      token,
      sentAt: now,
      subject: 'Invoice',
      from: { name: 'Sam', email: 'sam@example.com' },
      recipients: [{ name: 'Priya', email: 'priya@example.com', role: 'to' }],
    })
    expect(email.unavailableReason).toBeUndefined()

    now += 3_600_000
    await send(pixelUrl(SERVER, token), { headers: { 'user-agent': BROWSER } })

    const { installation } = await loadState(area)
    const { events } = await client.events(installation!.credential)
    expect(events.map((e) => [e.tokenHash, e.kind])).toEqual([[email.tokenId, 'detected']])
    expect(JSON.stringify([[...db.installations], [...db.tokens], db.events])).not.toMatch(/Invoice|Priya|sam@example/)

    // The extension's own fetch puts the open on the email.
    expect(await syncEvents(area, () => client)).toMatchObject({ fetched: 1, added: 1, notices: 1 })
    const synced = (await loadState(area)).emails[0]
    expect(synced.events.map((e) => [e.kind, e.recipientId])).toEqual([['detected', synced.recipients[0].id]])
  })
})
