import type { AutomatedReason, EventKind } from './classify'

export interface TokenRecord {
  createdAt: number
  expiresAt: number
  revokedAt: number | null
}

/** Storage the tracking logic needs. D1 in production, in memory in tests. */
export interface Store {
  findToken(tokenHash: string): Promise<TokenRecord | null>
  lastEventAt(tokenHash: string): Promise<number | null>
  addEvent(tokenHash: string, at: number, kind: EventKind, reason: AutomatedReason | null): Promise<void>
}

export function d1Store(db: D1Database): Store {
  return {
    async findToken(tokenHash) {
      const row = await db
        .prepare('SELECT created_at, expires_at, revoked_at FROM tokens WHERE token_hash = ?')
        .bind(tokenHash)
        .first<{ created_at: number; expires_at: number; revoked_at: number | null }>()
      return row ? { createdAt: row.created_at, expiresAt: row.expires_at, revokedAt: row.revoked_at } : null
    },
    async lastEventAt(tokenHash) {
      const row = await db.prepare('SELECT MAX(at) AS at FROM events WHERE token_hash = ?').bind(tokenHash).first<{ at: number | null }>()
      return row?.at ?? null
    },
    async addEvent(tokenHash, at, kind, reason) {
      await db.prepare('INSERT INTO events (token_hash, at, kind, reason) VALUES (?, ?, ?, ?)').bind(tokenHash, at, kind, reason).run()
    },
  }
}
