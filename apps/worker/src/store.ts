import type { AutomatedReason, EventKind } from './classify'

export interface TokenRecord {
  createdAt: number
  expiresAt: number
  revokedAt: number | null
}

export interface EventRecord {
  /** Increases with every recorded event, so it doubles as a paging cursor. */
  id: number
  tokenHash: string
  at: number
  kind: EventKind
  reason: AutomatedReason | null
}

/** Storage the tracking logic needs. D1 in production, in memory in tests. */
export interface Store {
  findToken(tokenHash: string): Promise<TokenRecord | null>
  lastEventAt(tokenHash: string): Promise<number | null>
  addEvent(tokenHash: string, at: number, kind: EventKind, reason: AutomatedReason | null): Promise<void>
  createInstallation(id: string, credentialHash: string, now: number): Promise<void>
  /** Returns the installation id for a credential hash, or null. */
  findInstallation(credentialHash: string): Promise<string | null>
  /** Registers token hashes and returns how many were new. Existing hashes are left untouched. */
  addTokens(installationId: string, tokenHashes: string[], createdAt: number, expiresAt: number): Promise<number>
  /** Events for one installation's tokens with an id above `afterId`, oldest first. */
  listEvents(installationId: string, afterId: number, limit: number): Promise<EventRecord[]>
  /** Revokes the installation's tokens that are not yet revoked. `null` means all of them. Returns how many changed. */
  revokeTokens(installationId: string, tokenHashes: string[] | null, now: number): Promise<number>
  /** Deletes the installation's tokens and their events. `null` means all of them. Returns how many tokens were deleted. */
  deleteTokens(installationId: string, tokenHashes: string[] | null): Promise<number>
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
    async createInstallation(id, credentialHash, now) {
      await db.prepare('INSERT INTO installations (id, credential_hash, created_at) VALUES (?, ?, ?)').bind(id, credentialHash, now).run()
    },
    async findInstallation(credentialHash) {
      const row = await db.prepare('SELECT id FROM installations WHERE credential_hash = ?').bind(credentialHash).first<{ id: string }>()
      return row?.id ?? null
    },
    async addTokens(installationId, tokenHashes, createdAt, expiresAt) {
      if (tokenHashes.length === 0) return 0
      const insert = db.prepare(
        'INSERT OR IGNORE INTO tokens (token_hash, installation_id, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, NULL)',
      )
      const results = await db.batch(tokenHashes.map((hash) => insert.bind(hash, installationId, createdAt, expiresAt)))
      return results.reduce((n, r) => n + (r.meta.changes ?? 0), 0)
    },
    async listEvents(installationId, afterId, limit) {
      const { results } = await db
        .prepare(
          `SELECT e.id, e.token_hash, e.at, e.kind, e.reason
             FROM events e JOIN tokens t ON t.token_hash = e.token_hash
            WHERE t.installation_id = ? AND e.id > ?
            ORDER BY e.id
            LIMIT ?`,
        )
        .bind(installationId, afterId, limit)
        .all<{ id: number; token_hash: string; at: number; kind: EventKind; reason: AutomatedReason | null }>()
      return results.map((r) => ({ id: r.id, tokenHash: r.token_hash, at: r.at, kind: r.kind, reason: r.reason }))
    },
    // Lists are sent as one statement per hash: D1 limits bound values per statement.
    async revokeTokens(installationId, tokenHashes, now) {
      if (tokenHashes === null) {
        const all = await db
          .prepare('UPDATE tokens SET revoked_at = ? WHERE installation_id = ? AND revoked_at IS NULL')
          .bind(now, installationId)
          .run()
        return all.meta.changes ?? 0
      }
      if (tokenHashes.length === 0) return 0
      const update = db.prepare('UPDATE tokens SET revoked_at = ? WHERE token_hash = ? AND installation_id = ? AND revoked_at IS NULL')
      const results = await db.batch(tokenHashes.map((hash) => update.bind(now, hash, installationId)))
      return results.reduce((n, r) => n + (r.meta.changes ?? 0), 0)
    },
    // Events are deleted explicitly and first, so nothing depends on cascade settings.
    async deleteTokens(installationId, tokenHashes) {
      if (tokenHashes === null) {
        const [, tokens] = await db.batch([
          db
            .prepare('DELETE FROM events WHERE token_hash IN (SELECT token_hash FROM tokens WHERE installation_id = ?)')
            .bind(installationId),
          db.prepare('DELETE FROM tokens WHERE installation_id = ?').bind(installationId),
        ])
        return tokens.meta.changes ?? 0
      }
      if (tokenHashes.length === 0) return 0
      const events = db.prepare(
        'DELETE FROM events WHERE token_hash IN (SELECT token_hash FROM tokens WHERE token_hash = ? AND installation_id = ?)',
      )
      const tokens = db.prepare('DELETE FROM tokens WHERE token_hash = ? AND installation_id = ?')
      const results = await db.batch(tokenHashes.flatMap((hash) => [events.bind(hash, installationId), tokens.bind(hash, installationId)]))
      return results.reduce((n, r, i) => n + (i % 2 === 1 ? (r.meta.changes ?? 0) : 0), 0)
    },
  }
}
