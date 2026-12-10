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

  const store: Store = {
    findToken: async (hash) => tokens.get(hash) ?? null,
    lastEventAt: async (hash) => events.filter((e) => e.tokenHash === hash).reduce<number | null>((m, e) => Math.max(m ?? 0, e.at), null),
    addEvent: async (tokenHash, at, kind, reason) => void events.push({ tokenHash, at, kind, reason }),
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
        .map((e, i) => ({ id: i + 1, ...e }))
        .filter((e) => e.id > afterId && tokens.get(e.tokenHash)?.installationId === installationId)
        .slice(0, limit),
  }
  return { store, installations, tokens, events }
}
