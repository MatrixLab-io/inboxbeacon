/**
 * Client for the InboxBeacon tracking server. Pure: no extension APIs, so it
 * is tested directly against the worker's request handler.
 */

/** The hosted tracking server. */
export const HOSTED_SERVER_URL = 'https://api.inboxbeacon.app'
/**
 * The hosted server's first address: the same Worker and data. Emails sent
 * before the move carry tracking images on it, so it is still treated as the
 * hosted server.
 */
export const HOSTED_SERVER_OLD_URL = 'https://inboxbeacon-worker.imtiazepu-official.workers.dev'

/** Self-hosting: set this to your Worker's address. See the self-hosting docs. */
export const DEFAULT_SERVER_URL = HOSTED_SERVER_URL

/** Every address that reaches the server at serverUrl: tracking images on any of them belong to it. */
export const serverAddresses = (serverUrl: string): string[] =>
  serverUrl === HOSTED_SERVER_URL ? [HOSTED_SERVER_URL, HOSTED_SERVER_OLD_URL] : [serverUrl]

export type ExpiryDays = 30 | 90 | 180

export interface Installation {
  id: string
  credential: string
}

export interface ServerEvent {
  id: number
  tokenHash: string
  at: number
  kind: 'detected' | 'automated'
  reason: string | null
}

export interface EventsPage {
  events: ServerEvent[]
  next: number
  more: boolean
}

/** A request the server answered with an error status. */
export class ServerError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Seconds to wait before retrying, when the server said so. */
    readonly retryAfter: number | null = null,
  ) {
    super(message)
    this.name = 'ServerError'
  }
}

/** A new random tracking token: 24 URL-safe characters, carrying no information. */
export function newToken(): string {
  const raw = crypto.getRandomValues(new Uint8Array(18))
  return btoa(String.fromCharCode(...raw))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Returns the server origin, or null unless the value is an https URL (http is allowed for localhost). */
export function normalizeServerUrl(value: string): string | null {
  try {
    const url = new URL(value.trim())
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null
    return url.origin
  } catch {
    return null
  }
}

/** The address of the tracking image for a token. This is what goes into an email. */
export const pixelUrl = (serverUrl: string, token: string): string => `${serverUrl}/o/${token}.gif`

type Fetch = (input: string, init?: RequestInit) => Promise<Response>

export function createClient(serverUrl: string, fetchImpl: Fetch = (input, init) => fetch(input, init)) {
  async function call<T>(method: 'GET' | 'POST', path: string, options: { credential?: string; body?: unknown } = {}): Promise<T> {
    const headers: Record<string, string> = {}
    if (options.credential) headers.authorization = `Bearer ${options.credential}`
    if (options.body !== undefined) headers['content-type'] = 'application/json'
    const res = await fetchImpl(`${serverUrl}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    if (!res.ok) {
      const retry = Number(res.headers.get('retry-after'))
      throw new ServerError(
        res.status,
        data?.error ?? `The tracking server answered ${res.status}.`,
        Number.isFinite(retry) && retry > 0 ? retry : null,
      )
    }
    return data as T
  }

  return {
    createInstallation: () => call<Installation>('POST', '/v1/installations'),

    /** Registers tokens by hash, so the server does not see a token before its image is requested. */
    async registerTokens(credential: string, tokens: string[], expiresInDays: ExpiryDays) {
      const tokenHashes = await Promise.all(tokens.map(sha256Hex))
      return call<{ registered: number; expiresAt: number }>('POST', '/v1/tokens', { credential, body: { tokenHashes, expiresInDays } })
    },

    events: (credential: string, after = 0, limit = 100) =>
      call<EventsPage>('GET', `/v1/events?after=${after}&limit=${limit}`, { credential }),

    /** `null` revokes every token of the installation. */
    revoke: (credential: string, tokenHashes: string[] | null) =>
      call<{ revoked: number }>('POST', '/v1/tokens/revoke', { credential, body: tokenHashes ? { tokenHashes } : { all: true } }),

    /** `null` deletes every token of the installation and their events. */
    remove: (credential: string, tokenHashes: string[] | null) =>
      call<{ deleted: number }>('POST', '/v1/tokens/delete', { credential, body: tokenHashes ? { tokenHashes } : { all: true } }),
  }
}

export type Client = ReturnType<typeof createClient>
