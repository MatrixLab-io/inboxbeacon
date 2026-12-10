import type { Notice, Person, Settings, TrackedEmail } from '@inboxbeacon/ui'
import { buildDemo, DEFAULT_SETTINGS, DEMO_SENDER } from '../data/mock'

export interface Snapshot {
  emails: TrackedEmail[]
  notices: Notice[]
  settings: Settings
  /** The sending account, once known. */
  account: Person | null
}

/**
 * Where the dashboard's data lives. The pages never talk to it directly: the
 * store loads a snapshot, applies changes locally and passes them on.
 */
export interface DataSource {
  /** demo: generated sample data, with the demo controls shown. live: real tracking data. */
  kind: 'demo' | 'live'
  /**
   * Settings this source cannot apply yet. Their controls are shown disabled, so
   * nothing appears to work that does not. providerConnected stands for
   * disconnecting, browserPermission for turning notifications off.
   */
  unavailable?: readonly (keyof Settings)[]
  load(): Promise<Snapshot>
  /** Persists changed parts of the snapshot. */
  save(patch: Partial<Pick<Snapshot, 'emails' | 'notices' | 'settings'>>): Promise<void>
  /** Stops tracking for these emails on the tracking server. */
  revoke(emails: TrackedEmail[]): Promise<void>
  /** Deletes these emails' tokens and events from the tracking server. Local history is removed by the store. */
  remove(emails: TrackedEmail[]): Promise<void>
  /** Starts connecting the mail provider. */
  connectProvider(): Promise<void>
  /** Calls back when the data changes outside the dashboard. Returns an unsubscribe function. */
  subscribe?(onChange: () => void): () => void
}

/** Generated sample data, kept in memory. Nothing is sent anywhere. */
export function demoSource(now = Date.now()): DataSource {
  let snapshot: Snapshot = { ...buildDemo(now), settings: DEFAULT_SETTINGS, account: DEMO_SENDER }
  return {
    kind: 'demo',
    load: async () => snapshot,
    save: async (patch) => {
      snapshot = { ...snapshot, ...patch }
    },
    revoke: async () => {},
    remove: async () => {},
    connectProvider: async () => {},
  }
}
