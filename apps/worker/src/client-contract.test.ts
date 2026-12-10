import { describe, expect, it } from 'vitest'
// The extension's client, run against the real request handler: if either
// side changes the contract, this fails.
import { createClient, newToken, pixelUrl, ServerError, sha256Hex } from '../../extension/src/api'
import { handle } from './app'
import { memoryStore } from './memory-store'

const SERVER = 'https://t.example'
const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const HOUR = 3_600_000

function connect() {
  const db = memoryStore()
  let now = 1_800_000_000_000
  const send = async (input: string, init?: RequestInit) => {
    const pending: Promise<unknown>[] = []
    const res = await handle(new Request(input, init), db.store, { now, defer: (p) => void pending.push(p) })
    await Promise.all(pending)
    return res
  }
  return {
    ...db,
    client: createClient(SERVER, send),
    /** What a recipient's mail client does. */
    openImage: (token: string) => send(pixelUrl(SERVER, token), { headers: { 'user-agent': BROWSER } }),
    wait: (ms: number) => void (now += ms),
  }
}

describe('extension client against the worker', () => {
  it('tracks an email end to end', async () => {
    const t = connect()
    const { credential } = await t.client.createInstallation()
    const token = newToken()

    expect(await t.client.registerTokens(credential, [token], 90)).toMatchObject({ registered: 1 })
    t.wait(HOUR)
    expect((await t.openImage(token)).headers.get('content-type')).toBe('image/gif')

    const page = await t.client.events(credential)
    expect(page.events).toEqual([
      { id: 1, tokenHash: await sha256Hex(token), at: 1_800_000_000_000 + HOUR, kind: 'detected', reason: null },
    ])
    expect(page).toMatchObject({ next: 1, more: false })
    expect(await t.client.events(credential, page.next)).toEqual({ events: [], next: 1, more: false })
  })

  it('stops tracking after revoke and removes everything after delete', async () => {
    const t = connect()
    const { credential } = await t.client.createInstallation()
    const [kept, stopped] = [newToken(), newToken()]
    await t.client.registerTokens(credential, [kept, stopped], 30)
    t.wait(HOUR)
    await t.openImage(stopped)

    expect(await t.client.revoke(credential, [await sha256Hex(stopped)])).toEqual({ revoked: 1 })
    t.wait(HOUR)
    await t.openImage(stopped)
    await t.openImage(kept)
    expect((await t.client.events(credential)).events).toHaveLength(2)

    expect(await t.client.remove(credential, null)).toEqual({ deleted: 2 })
    expect((await t.client.events(credential)).events).toEqual([])
    expect(await t.client.revoke(credential, null)).toEqual({ revoked: 0 })
  })

  it('surfaces server errors as ServerError', async () => {
    const t = connect()
    await expect(t.client.events('not-a-real-credential-0000000000')).rejects.toBeInstanceOf(ServerError)
    const { credential } = await t.client.createInstallation()
    await expect(t.client.registerTokens(credential, [], 90)).rejects.toMatchObject({ status: 400 })
  })
})
