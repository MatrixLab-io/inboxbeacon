import type { Store } from './store'
import { isHash, randomId, sha256Hex } from './token'

const DAY = 86_400_000

/** Token lifetimes a client may ask for, matching the Privacy setting. */
export const EXPIRY_DAYS = [30, 90, 180] as const
/** Most tokens accepted in one request: one email with a copy per recipient. */
export const MAX_TOKENS_PER_REQUEST = 100

export interface Installation {
  id: string
  /** Returned once. Only its hash is stored, so it cannot be recovered. */
  credential: string
}

export async function createInstallation(store: Store, now: number): Promise<Installation> {
  const id = randomId(12)
  const credential = randomId(32)
  await store.createInstallation(id, await sha256Hex(credential), now)
  return { id, credential }
}

/** Resolves an `Authorization: Bearer <credential>` header to an installation id. */
export async function authenticate(store: Store, authorization: string | null): Promise<string | null> {
  const match = /^Bearer ([A-Za-z0-9_-]{20,128})$/.exec(authorization ?? '')
  return match ? store.findInstallation(await sha256Hex(match[1])) : null
}

export type RegisterResult = { ok: true; registered: number; expiresAt: number } | { ok: false; error: string }

/**
 * Registers tracking tokens by hash. The client hashes each token itself, so
 * the server does not see a token until its image is requested.
 */
export async function registerTokens(store: Store, installationId: string, body: unknown, now: number): Promise<RegisterResult> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, error: 'Body must be a JSON object.' }
  const { tokenHashes, expiresInDays } = body as { tokenHashes?: unknown; expiresInDays?: unknown }

  if (!Array.isArray(tokenHashes) || tokenHashes.length === 0) return { ok: false, error: 'tokenHashes must be a non-empty array.' }
  if (tokenHashes.length > MAX_TOKENS_PER_REQUEST) return { ok: false, error: `At most ${MAX_TOKENS_PER_REQUEST} tokens per request.` }
  if (!tokenHashes.every(isHash)) return { ok: false, error: 'Each token hash must be 64 lowercase hex characters.' }
  if (!EXPIRY_DAYS.includes(expiresInDays as (typeof EXPIRY_DAYS)[number])) {
    return { ok: false, error: `expiresInDays must be one of ${EXPIRY_DAYS.join(', ')}.` }
  }

  const expiresAt = now + (expiresInDays as number) * DAY
  const registered = await store.addTokens(installationId, [...new Set(tokenHashes)], now, expiresAt)
  return { ok: true, registered, expiresAt }
}

export type Selection = { ok: true; tokenHashes: string[] | null } | { ok: false; error: string }

/**
 * Reads which tokens a revoke or delete request is about: a list of hashes,
 * or `{ "all": true }` for every token of the installation. Never both.
 */
export function parseSelection(body: unknown): Selection {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, error: 'Body must be a JSON object.' }
  const { tokenHashes, all } = body as { tokenHashes?: unknown; all?: unknown }

  if (all !== undefined) {
    if (all !== true || tokenHashes !== undefined) return { ok: false, error: 'Send either "all": true or tokenHashes, not both.' }
    return { ok: true, tokenHashes: null }
  }
  if (!Array.isArray(tokenHashes) || tokenHashes.length === 0) return { ok: false, error: 'tokenHashes must be a non-empty array.' }
  if (tokenHashes.length > MAX_TOKENS_PER_REQUEST) return { ok: false, error: `At most ${MAX_TOKENS_PER_REQUEST} tokens per request.` }
  if (!tokenHashes.every(isHash)) return { ok: false, error: 'Each token hash must be 64 lowercase hex characters.' }
  return { ok: true, tokenHashes: [...new Set(tokenHashes)] }
}
