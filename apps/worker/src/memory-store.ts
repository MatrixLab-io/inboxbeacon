import type { AutomatedReason, EventKind } from './classify'
import type { Store, TokenRecord } from './store'

export interface StoredEvent {
  tokenHash: string
  at: number
  kind: EventKind
  reason: AutomatedReason | null
}

/** In-memory Store for tests. Exposes its tables so tests can inspect what was kept. */
export function memoryStore() {
  const installations = new Map<string, { id: string; createdAt: number }>()
  const tokens = new Map<string, TokenRecord & { installationId: string }>()
  const events: StoredEvent[] = []
  // Ids live beside the events so tests can compare stored events without them.
  const ids = new WeakMap<StoredEvent, number>()
  let nextId = 1
  const mine = (installationId: string, hashes: string[] | null) =>
    [...tokens].filter(([hash, t]) => t.installationId === installationId && (hashes === null || hashes.includes(hash)))

  const store: Store = {
    findToken: async (hash) => tokens.get(hash) ?? null,
    lastEventAt: async (hash) => events.filter((e) => e.tokenHash === hash).reduce<number | null>((m, e) => Math.max(m ?? 0, e.at), null),
    addEvent: async (tokenHash, at, kind, reason) => {
      const event = { tokenHash, at, kind, reason }
      ids.set(event, nextId++)
      events.push(event)
    },
    createInstallation: async (id, credentialHash, now) => void installations.set(credentialHash, { id, createdAt: now }),
    findInstallation: async (credentialHash) => installations.get(credentialHash)?.id ?? null,
    addTokens: async (installationId, hashes, createdAt, expiresAt) => {
      let added = 0
      for (const hash of hashes) {
        if (tokens.has(hash)) continue
        tokens.set(hash, { installationId, createdAt, expiresAt, revokedAt: null })
        added++
      }
      return added
    },
    listEvents: async (installationId, afterId, limit) =>
      events
        .map((e) => ({ id: ids.get(e)!, ...e }))
        .filter((e) => e.id > afterId && tokens.get(e.tokenHash)?.installationId === installationId)
        .slice(0, limit),
    revokeTokens: async (installationId, hashes, now) => {
      const open = mine(installationId, hashes).filter(([, t]) => t.revokedAt === null)
      for (const [, t] of open) t.revokedAt = now
      return open.length
    },
    deleteTokens: async (installationId, hashes) => {
      const gone = mine(installationId, hashes).map(([hash]) => hash)
      for (const hash of gone) tokens.delete(hash)
      events.splice(0, events.length, ...events.filter((e) => !gone.includes(e.tokenHash)))
      return gone.length
    },
  }
  return { store, installations, tokens, events }
}
