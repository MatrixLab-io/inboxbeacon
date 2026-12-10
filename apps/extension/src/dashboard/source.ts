import type { DataSource, Snapshot } from '@inboxbeacon/dashboard/source'
import type { Notice, Settings, TrackedEmail } from '@inboxbeacon/ui'
import type { Client } from '../api'
import type { Notifier } from '../notification-check'
import { loadState, type Area, type ExtensionState } from '../storage'
import { EXPIRY_DAYS } from '../tracking'
import { ZOHO_MAIL_URL } from '../zoho'

/** Settings the extension does not apply yet; the dashboard shows them disabled. */
export const UNAVAILABLE: readonly (keyof Settings)[] = [
  'providerConnected',
  'individualSend',
  'dedupeWindow',
  'tokenExpiry',
  'autoDelete',
  'notifyAutomated',
  'quietHours',
  'browserPermission',
]

export interface LiveOptions {
  clientFor: (serverUrl: string) => Client
  notifier: Notifier | null
  openTab: (url: string) => void
  /** Calls back when chrome.storage.local changes. Returns an unsubscribe function. */
  watch?: (onChange: () => void) => () => void
}

/** What the extension really does for settings the dashboard cannot change. */
function settingsOf(state: ExtensionState, permission: string | null): Settings {
  const p = state.preferences
  return {
    providerConnected: p.providerConnected,
    trackByDefault: p.trackNewEmails,
    individualSend: 'never',
    flagAutomated: p.flagAutomated,
    dedupeWindow: '1m',
    tokenExpiry: String(EXPIRY_DAYS) as Settings['tokenExpiry'],
    autoDelete: 'never',
    notifyFirstOpen: p.notifyFirstOpen,
    notifyEveryOpen: p.notifyEveryOpen,
    notifyAutomated: false,
    quietHours: false,
    browserPermission: permission === 'granted' ? 'granted' : permission === 'denied' ? 'denied' : 'default',
  }
}

/**
 * Applies the dashboard's version of a list to what is stored now. The
 * background may have added items or events since the dashboard loaded, so
 * only the dashboard's own changes are taken: items it removed, and the fields
 * it edits. Items it never saw are kept.
 */
export function mergeList<T extends { id: string }>(stored: T[], next: T[], seen: Set<string>, edit: (stored: T, next: T) => T): T[] {
  const byId = new Map(next.map((item) => [item.id, item]))
  return stored.flatMap((item) => {
    const changed = byId.get(item.id)
    if (changed) return [edit(item, changed)]
    return seen.has(item.id) ? [] : [item]
  })
}

/** The dashboard's data, read from and written to the extension's local storage. */
export function liveSource(area: Area, options: LiveOptions): DataSource {
  let seenEmails = new Set<string>()
  let seenNotices = new Set<string>()

  const tokensOf = (emails: TrackedEmail[]) => emails.filter((e) => e.tokenId && !e.unavailableReason).map((e) => e.tokenId)
  const onServer = async (emails: TrackedEmail[], call: (client: Client, credential: string, hashes: string[]) => Promise<unknown>) => {
    const hashes = tokensOf(emails)
    const state = await loadState(area)
    // Without an installation no token was ever registered.
    if (hashes.length === 0 || !state.installation) return
    await call(options.clientFor(state.serverUrl), state.installation.credential, hashes)
  }

  return {
    kind: 'live',
    unavailable: UNAVAILABLE,
    async load(): Promise<Snapshot> {
      const state = await loadState(area)
      const permission = await options.notifier?.getPermissionLevel().catch(() => null)
      seenEmails = new Set(state.emails.map((e) => e.id))
      seenNotices = new Set(state.notices.map((n) => n.id))
      const latest = state.emails.reduce<TrackedEmail | null>((a, e) => (!a || e.sentAt > a.sentAt ? e : a), null)
      return {
        emails: state.emails,
        notices: state.notices,
        settings: settingsOf(state, permission ?? null),
        account: latest?.from ?? null,
      }
    },
    async save(patch) {
      const state = await loadState(area)
      const items: Partial<ExtensionState> = {}
      if (patch.settings) {
        const s = patch.settings
        items.preferences = {
          ...state.preferences,
          trackNewEmails: s.trackByDefault,
          flagAutomated: s.flagAutomated,
          notifyFirstOpen: s.notifyFirstOpen,
          notifyEveryOpen: s.notifyEveryOpen,
        }
      }
      if (patch.emails) items.emails = mergeList(state.emails, patch.emails, seenEmails, (e, n) => ({ ...e, revoked: n.revoked }))
      if (patch.notices)
        items.notices = mergeList<Notice>(state.notices, patch.notices, seenNotices, (stored, n) => ({ ...stored, read: n.read }))
      await area.set(items)
    },
    revoke: (emails) => onServer(emails, (client, credential, hashes) => client.revoke(credential, hashes)),
    remove: (emails) => onServer(emails, (client, credential, hashes) => client.remove(credential, hashes)),
    connectProvider: async () => options.openTab(ZOHO_MAIL_URL),
    subscribe: options.watch,
  }
}
