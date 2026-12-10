import { classify } from './classify'
import type { Store } from './store'
import { hashToken, isToken } from './token'

export interface TrackingConfig {
  /** Requests for the same token inside this window count once. */
  dedupeMs: number
  /** Requests this soon after the token was registered are treated as automated. */
  soonAfterSendMs: number
}

export const DEFAULT_CONFIG: TrackingConfig = { dedupeMs: 60_000, soonAfterSendMs: 10_000 }

export type OpenOutcome = 'recorded' | 'invalid' | 'unknown' | 'revoked' | 'expired' | 'duplicate'

/**
 * Records one tracking image request. The outcome is for logs and tests only:
 * the HTTP response is identical in every case.
 */
export async function recordOpen(
  store: Store,
  request: { token: string; userAgent: string | null; now: number },
  config: TrackingConfig = DEFAULT_CONFIG,
): Promise<OpenOutcome> {
  if (!isToken(request.token)) return 'invalid'

  const tokenHash = await hashToken(request.token)
  const token = await store.findToken(tokenHash)
  if (!token) return 'unknown'
  if (token.revokedAt !== null) return 'revoked'
  if (request.now >= token.expiresAt) return 'expired'

  const last = await store.lastEventAt(tokenHash)
  if (last !== null && request.now - last < config.dedupeMs) return 'duplicate'

  const { kind, reason } = classify({
    userAgent: request.userAgent,
    msSinceRegistered: request.now - token.createdAt,
    soonAfterSendMs: config.soonAfterSendMs,
  })
  await store.addEvent(tokenHash, request.now, kind, reason)
  return 'recorded'
}
